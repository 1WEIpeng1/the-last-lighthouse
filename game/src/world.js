// The Last Lighthouse — pure game logic. No drawing, no DOM, no sound:
// world.js only moves numbers around, so node can test the whole puzzle
// chain headlessly. The browser (main.js) calls update() every frame and
// reads world.sound to know what to play.

import {
  HOTSPOTS,
  ITEMS,
  LINES,
  OBJECTIVES,
  SCENE_START,
  SLOT,
  PACK_SLOTS,
  wrongItemLine,
} from './config.js';

export const WALK_SPEED = 260; // virtual px per second
export const TYPE_SPEED = 48; // dialogue characters per second

export function createWorld(seed = 7) {
  const world = {
    screen: 'title',
    scene: 'cliff',
    seed,
    time: 0,
    talked: false,
    keyTaken: false,
    chestOpen: false,
    clothTaken: false,
    oilTaken: false,
    matchesTaken: false,
    doorUnlocked: false,
    lensClean: false,
    lampFueled: false,
    lampLit: false,
    won: false,
    inventory: [],
    held: null,
    mara: { x: SCENE_START.cliff.x, y: SCENE_START.cliff.y, tx: SCENE_START.cliff.x, walking: false, facing: 1 },
    pending: null,
    dialogue: null,
    sound: null,
    muted: false,
  };
  return world;
}

// Fresh start after winning (R) or from the title screen.
export function startGame(world) {
  const fresh = createWorld(world.seed);
  fresh.screen = 'game';
  fresh.muted = world.muted;
  Object.assign(world, fresh);
  say(world, LINES.intro);
  world.sound = 'start';
}

export function restart(world) {
  startGame(world);
}

function say(world, line) {
  world.dialogue = { speaker: line.speaker, text: line.text, shown: 0 };
}

export function dialogueTyping(world) {
  return world.dialogue !== null && world.dialogue.shown < world.dialogue.text.length;
}

// Advance the typewriter: first click finishes the line, next dismisses it.
export function advanceDialogue(world) {
  if (!world.dialogue) return false;
  if (dialogueTyping(world)) {
    world.dialogue.shown = world.dialogue.text.length;
    return true;
  }
  world.dialogue = null;
  return true;
}

export function objectiveIndex(world) {
  if (world.won) return 10;
  if (world.lampFueled) return 9;
  if (world.lensClean) return 8;
  if (world.scene === 'lamp') return 7;
  if (world.doorUnlocked) return 6;
  if (world.matchesTaken) return 5;
  if (world.oilTaken) return 4;
  if (world.clothTaken) return 3;
  if (world.keyTaken) return 2;
  if (world.talked) return 1;
  return 0;
}

export function objectiveText(world) {
  return OBJECTIVES[objectiveIndex(world)];
}

// ---- picking ----

function inRect(x, y, r) {
  return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
}

export function hotspotAt(world, x, y) {
  for (const h of HOTSPOTS[world.scene]) {
    if (inRect(x, y, h.rect)) return h.id;
  }
  return null;
}

export function hotspotDef(world, id) {
  return HOTSPOTS[world.scene].find((h) => h.id === id) ?? null;
}

export function packSlotAt(world, x, y) {
  for (let i = 0; i < PACK_SLOTS; i++) {
    const r = { x: SLOT.x + i * (SLOT.w + SLOT.gap), y: SLOT.y, w: SLOT.w, h: SLOT.h };
    if (inRect(x, y, r)) return i;
  }
  return -1;
}

export function packItemAt(world, index) {
  return world.inventory[index] ?? null;
}

// Click a pack slot: pick the item up into Mara's hand, click again to put
// it away. Returns the item id now held (or null).
export function clickPackSlot(world, index) {
  const item = packItemAt(world, index);
  if (!item) {
    world.held = null;
    return null;
  }
  world.held = world.held === item ? null : item;
  world.sound = 'click';
  return world.held;
}

function addItem(world, id) {
  if (world.inventory.length >= PACK_SLOTS) return false;
  if (world.inventory.includes(id)) return false;
  world.inventory.push(id);
  return true;
}

function goToScene(world, scene) {
  world.scene = scene;
  world.mara.x = SCENE_START[scene].x;
  world.mara.y = SCENE_START[scene].y;
  world.mara.tx = world.mara.x;
  world.mara.walking = false;
  world.pending = null;
}

// ---- hotspot clicks ----

// Clicking a hotspot while a line is still typing only finishes the line.
// A wrong held item is refused on the spot (no walk); everything else
// sends Mara walking, and the action runs when she arrives.
export function clickHotspot(world, id) {
  if (world.screen !== 'game') return { type: 'noop' };
  if (dialogueTyping(world)) {
    advanceDialogue(world);
    return { type: 'dialogue' };
  }
  const def = hotspotDef(world, id);
  if (!def) return { type: 'noop' };
  // The lamp's need changes with state: oil first, then a match. Solved
  // hotspots (open chest, unlocked door, clean lens) take any click.
  if (id === 'lamp') return clickLamp(world);
  const solved =
    (id === 'door' && world.doorUnlocked) ||
    (id === 'chest' && world.chestOpen) ||
    (id === 'lens' && world.lensClean);
  if (!solved && def.needs && world.held && world.held !== def.needs) {
    say(world, wrongItemLine(ITEMS[world.held].name, ITEMS[def.needs].name));
    world.sound = 'refuse';
    return { type: 'refused', needs: def.needs, held: world.held };
  }
  if (!solved && def.needs && !world.held) {
    say(world, needsLine(world, id));
    world.sound = 'refuse';
    return { type: 'needs', needs: def.needs };
  }
  world.mara.tx = def.walkX;
  world.mara.walking = true;
  world.pending = { id };
  return { type: 'walking', id };
}

// The lamp wants oil while dry, a match once fuelled, nothing once lit.
function clickLamp(world) {
  const def = hotspotDef(world, 'lamp');
  if (!world.lampFueled) {
    if (world.held === 'oil') return walkTo(world, def, 'lamp');
    if (world.held) {
      say(world, wrongItemLine(ITEMS[world.held].name, ITEMS.oil.name));
      world.sound = 'refuse';
      return { type: 'refused', needs: 'oil', held: world.held };
    }
    say(world, LINES.lampDry);
    world.sound = 'refuse';
    return { type: 'needs', needs: 'oil' };
  }
  if (!world.lampLit) {
    if (world.held === 'matches') return walkTo(world, def, 'lamp');
    if (world.held) {
      say(world, wrongItemLine(ITEMS[world.held].name, ITEMS.matches.name));
      world.sound = 'refuse';
      return { type: 'refused', needs: 'matches', held: world.held };
    }
    say(world, LINES.lampFull);
    world.sound = 'refuse';
    return { type: 'needs', needs: 'matches' };
  }
  return walkTo(world, def, 'lamp');
}

function walkTo(world, def, id) {
  world.mara.tx = def.walkX;
  world.mara.walking = true;
  world.pending = { id };
  return { type: 'walking', id };
}

// The "you need X first" line for a hotspot clicked empty-handed.
function needsLine(world, id) {
  switch (id) {
    case 'chest': return LINES.chestLocked;
    case 'door': return LINES.doorLocked;
    case 'lens': return LINES.lensDirty;
    default: return LINES.intro;
  }
}

// The action itself, run when Mara reaches the hotspot.
function resolveHotspot(world, id) {
  switch (id) {
    case 'keeper': {
      if (!world.talked) {
        world.talked = true;
        say(world, LINES.keeperFirst);
        world.sound = 'success';
      } else {
        say(world, LINES.keeperAgain);
        world.sound = 'click';
      }
      break;
    }
    case 'drawer': {
      if (!world.talked) {
        say(world, LINES.drawerTooSoon);
        world.sound = 'refuse';
      } else if (!world.keyTaken) {
        world.keyTaken = true;
        addItem(world, 'key');
        say(world, LINES.drawerKey);
        world.sound = 'pickup';
      } else {
        say(world, LINES.drawerEmpty);
        world.sound = 'click';
      }
      break;
    }
    case 'chest': {
      if (!world.chestOpen) {
        world.chestOpen = true;
        world.clothTaken = true;
        addItem(world, 'cloth');
        say(world, LINES.chestOpen);
        world.sound = 'pickup';
      } else {
        say(world, LINES.chestEmpty);
        world.sound = 'click';
      }
      break;
    }
    case 'table': {
      if (!world.oilTaken) {
        world.oilTaken = true;
        addItem(world, 'oil');
        say(world, LINES.tableOil);
        world.sound = 'pickup';
      } else {
        say(world, LINES.tableEmpty);
        world.sound = 'click';
      }
      break;
    }
    case 'fireplace': {
      if (!world.matchesTaken) {
        world.matchesTaken = true;
        addItem(world, 'matches');
        say(world, LINES.fireplaceMatches);
        world.sound = 'pickup';
      } else {
        say(world, LINES.fireplaceEmpty);
        world.sound = 'click';
      }
      break;
    }
    case 'door': {
      if (!world.doorUnlocked) {
        world.doorUnlocked = true;
        say(world, LINES.doorUnlock);
        world.sound = 'unlock';
      } else {
        goToScene(world, 'lamp');
        say(world, LINES.doorEnter);
        world.sound = 'success';
      }
      break;
    }
    case 'lens': {
      if (!world.lensClean) {
        world.lensClean = true;
        say(world, LINES.lensClean);
        world.sound = 'success';
      } else {
        say(world, LINES.lensClean);
        world.sound = 'click';
      }
      break;
    }
    case 'lamp': {
      if (!world.lampFueled) {
        world.lampFueled = true;
        say(world, LINES.lampFuel);
        world.sound = 'success';
      } else if (!world.lampLit) {
        world.lampLit = true;
        world.won = true;
        say(world, LINES.lampLit);
        world.sound = 'win';
      } else {
        say(world, LINES.lampLit);
        world.sound = 'click';
      }
      break;
    }
    case 'cottage': {
      goToScene(world, 'cottage');
      say(world, LINES.cottageEnter);
      world.sound = 'click';
      break;
    }
    case 'outside': {
      goToScene(world, 'cliff');
      say(world, LINES.outsideBack);
      world.sound = 'click';
      break;
    }
    case 'stairs': {
      goToScene(world, 'cottage');
      say(world, LINES.stairsDown);
      world.sound = 'click';
      break;
    }
    case 'boat': say(world, LINES.boat); world.sound = 'click'; break;
    case 'gull': say(world, LINES.gull); world.sound = 'click'; break;
    case 'tower': say(world, LINES.tower); world.sound = 'click'; break;
    case 'window': say(world, world.won ? LINES.windowLit : LINES.windowShip); world.sound = 'click'; break;
    default: break;
  }
}

// ---- frame step ----

export function update(world, dt) {
  world.time += dt;
  if (world.dialogue && world.dialogue.shown < world.dialogue.text.length) {
    world.dialogue.shown = Math.min(
      world.dialogue.text.length,
      world.dialogue.shown + dt * TYPE_SPEED,
    );
  }
  if (!world.mara.walking) return;
  const dx = world.mara.tx - world.mara.x;
  const step = WALK_SPEED * dt;
  if (Math.abs(dx) <= step) {
    world.mara.x = world.mara.tx;
    world.mara.walking = false;
    const pending = world.pending;
    world.pending = null;
    if (pending) resolveHotspot(world, pending.id);
  } else {
    world.mara.x += Math.sign(dx) * step;
    world.mara.facing = Math.sign(dx);
  }
}

// True when nothing is animating and no action is queued.
export function isIdle(world) {
  return !world.mara.walking && world.pending === null;
}

// Small snapshot for tests and the debug hook.
export function snapshot(world) {
  return {
    screen: world.screen,
    scene: world.scene,
    talked: world.talked,
    keyTaken: world.keyTaken,
    chestOpen: world.chestOpen,
    clothTaken: world.clothTaken,
    oilTaken: world.oilTaken,
    matchesTaken: world.matchesTaken,
    doorUnlocked: world.doorUnlocked,
    lensClean: world.lensClean,
    lampFueled: world.lampFueled,
    lampLit: world.lampLit,
    won: world.won,
    inventory: [...world.inventory],
    held: world.held,
    maraX: Math.round(world.mara.x),
    walking: world.mara.walking,
    dialogue: world.dialogue ? world.dialogue.text : null,
    dialogueSpeaker: world.dialogue ? world.dialogue.speaker : null,
    dialogueDone: world.dialogue ? world.dialogue.shown >= world.dialogue.text.length : true,
    objective: objectiveText(world),
  };
}
