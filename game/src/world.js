// The Last Lighthouse — pure game logic. No drawing, no DOM, no sound:
// a World is plain state, and every player action is a small function that
// returns dialogue lines and mutates flags. main.js wires it to input and
// render.js; shots.js stages fixed states for screenshots; the node test
// in tests/ drives this module headlessly.
import { GROUND_Y, HOTSPOTS, ITEMS, LINES, OBJECTIVE } from './config.js';
import { mulberry32 } from './random.js';

export const WALK_SPEED = 260; // virtual px per second
export const DIALOGUE_CPS = 34; // typewriter characters per second

/** Fresh world. `seed` drives ambient randomness only. */
export function createWorld(seed = 7) {
  return {
    seed,
    rng: mulberry32(seed),
    scene: 'cliff',
    time: 0,
    // Mara, the apprentice
    mara: { x: 640, y: GROUND_Y, facing: 1, walking: false, targetX: null, bob: 0 },
    pending: null, // { hotspotId, itemId } to run when Mara arrives
    inventory: [], // item ids, in pickup order
    selected: null, // selected inventory item id
    flags: {
      talkedKeeper: false,
      drawerOpen: false,
      chestOpen: false,
      oilTaken: false,
      matchesTaken: false,
      doorUnlocked: false,
      lensClean: false,
      lampFilled: false,
      lampLit: false,
      won: false,
    },
    dialogue: [], // queued lines { who, text }
    dialogueShown: null, // current line being typed
    dialogueChar: 0,
    started: false,
    moves: 0,
    startTime: 0,
    events: [], // sound cues drained by main.js each frame
  };
}

function emit(world, name) {
  world.events.push(name);
}

export function hasItem(world, id) {
  return world.inventory.includes(id);
}

export function addItem(world, id) {
  if (!hasItem(world, id)) {
    world.inventory.push(id);
    emit(world, 'pickup');
  }
}

export function removeItem(world, id) {
  world.inventory = world.inventory.filter((x) => x !== id);
}

export function say(world, lines) {
  for (const line of lines) world.dialogue.push(line);
  if (lines.length > 0) emit(world, 'talk');
}

/** Current objective text, from flags. */
export function objective(world) {
  const f = world.flags;
  if (f.won) return OBJECTIVE.done;
  if (f.lampLit) return OBJECTIVE.done;
  if (f.lampFilled) return OBJECTIVE.light;
  if (f.lensClean) return OBJECTIVE.oil;
  if (f.doorUnlocked) return OBJECTIVE.lens;
  if (hasItem(world, 'key') || f.drawerOpen) {
    if (f.chestOpen) return OBJECTIVE.supplies;
    return OBJECTIVE.chest;
  }
  if (f.talkedKeeper) return OBJECTIVE.key;
  return OBJECTIVE.start;
}

/** Hotspots of the current scene. */
export function sceneHotspots(world) {
  return HOTSPOTS.filter((h) => h.scene === world.scene);
}

/** Point-in-hotspot test, in virtual coordinates. */
export function hotspotAt(world, x, y) {
  for (const h of sceneHotspots(world)) {
    const s = h.shape;
    if (s.kind === 'rect') {
      if (x >= s.x && x <= s.x + s.w && y >= s.y && y <= s.y + s.h) return h;
    } else if (x >= s.x - s.r && x <= s.x + s.r && y >= s.y - s.r && y <= s.y + s.r) {
      const dx = x - s.x;
      const dy = y - s.y;
      if (dx * dx + dy * dy <= s.r * s.r) return h;
    }
  }
  return null;
}

/** The label the hover tooltip shows for a hotspot (context-sensitive). */
export function hotspotLabel(world, hotspot) {
  const f = world.flags;
  const item = world.selected;
  if (item) {
    if (hotspot.id === 'chest' && item === 'key' && !f.chestOpen) return 'Unlock the Chest with the Brass Key';
    if (hotspot.id === 'door' && item === 'key' && !f.doorUnlocked) return 'Unlock the Door with the Brass Key';
    if (hotspot.id === 'lens' && item === 'cloth' && !f.lensClean) return 'Clean the Lens with the Cloth';
    if (hotspot.id === 'lamp' && item === 'oil' && !f.lampFilled) return 'Fill the Lamp with Oil';
    if (hotspot.id === 'lamp' && item === 'matches' && f.lampFilled && !f.lampLit) return 'Light the Lamp with a Match';
    return `Use ${ITEMS[item].name} on ${hotspot.label}`;
  }
  switch (hotspot.id) {
    case 'door': return f.doorUnlocked ? 'Enter the Lamp Room' : 'Lighthouse Door (Locked)';
    case 'chest': return f.chestOpen ? 'Wooden Chest (Open)' : 'Wooden Chest (Locked)';
    case 'drawer': return f.drawerOpen ? 'Bedside Drawer (Empty)' : 'Bedside Drawer';
    case 'table': return f.oilTaken ? 'Table' : 'Table — Oil Can';
    case 'fireplace': return f.matchesTaken ? 'Fireplace' : 'Fireplace — Matches';
    case 'keeper': return 'Talk to the Keeper';
    case 'lamp':
      if (f.lampLit) return 'The Lamp (Lit!)';
      if (f.lampFilled) return 'The Lamp (Filled — needs a spark)';
      return 'The Lamp (Dry)';
    case 'lens': return f.lensClean ? 'The Great Lens (Clean)' : 'The Great Lens (Dirty)';
    default: return hotspot.label;
  }
}

// ------------------------------------------------------------ actions
// Each interaction runs when Mara reaches the hotspot. It returns nothing;
// it queues dialogue and mutates flags / inventory.

function actDoor(world, itemId) {
  const f = world.flags;
  if (itemId === 'key' && !f.doorUnlocked) {
    f.doorUnlocked = true;
    world.selected = null;
    emit(world, 'unlock');
    say(world, LINES.doorUnlocked);
    return;
  }
  if (!f.doorUnlocked) {
    say(world, LINES.doorLocked);
    return;
  }
  travel(world, 'lamp');
}

function actDrawer(world) {
  const f = world.flags;
  if (f.drawerOpen) {
    say(world, LINES.drawerEmpty);
    return;
  }
  f.drawerOpen = true;
  addItem(world, 'key');
  say(world, LINES.gotKey);
}

function actChest(world, itemId) {
  const f = world.flags;
  if (f.chestOpen) {
    say(world, LINES.chestEmpty);
    return;
  }
  if (itemId === 'key') {
    f.chestOpen = true;
    world.selected = null;
    emit(world, 'unlock');
    addItem(world, 'cloth');
    say(world, LINES.chestOpen);
    return;
  }
  say(world, LINES.chestLocked);
}

function actTable(world) {
  if (world.flags.oilTaken) return;
  world.flags.oilTaken = true;
  addItem(world, 'oil');
  say(world, LINES.gotOil);
}

function actFireplace(world) {
  if (world.flags.matchesTaken) return;
  world.flags.matchesTaken = true;
  addItem(world, 'matches');
  say(world, LINES.gotMatches);
}

function actKeeper(world) {
  if (!world.flags.talkedKeeper) {
    world.flags.talkedKeeper = true;
    say(world, LINES.keeperFirst);
  } else {
    say(world, LINES.keeperAgain);
  }
}

function actLens(world, itemId) {
  const f = world.flags;
  if (f.lensClean) {
    say(world, [{ who: 'Mara', text: 'The lens is bright as a held sun. It is ready.' }]);
    return;
  }
  if (itemId === 'cloth') {
    f.lensClean = true;
    world.selected = null;
    say(world, LINES.lensClean);
    return;
  }
  say(world, LINES.lensDirty);
}

function actLamp(world, itemId) {
  const f = world.flags;
  if (f.lampLit) {
    say(world, [{ who: 'Mara', text: 'The lamp burns bright. The beam is turning.' }]);
    return;
  }
  if (!f.lensClean) {
    say(world, LINES.needClothFirst);
    return;
  }
  if (!f.lampFilled) {
    if (itemId === 'oil') {
      f.lampFilled = true;
      removeItem(world, 'oil');
      world.selected = null;
      emit(world, 'use');
      say(world, LINES.lampFilled);
      return;
    }
    say(world, LINES.lampEmpty);
    return;
  }
  if (itemId === 'matches') {
    f.lampLit = true;
    f.won = true;
    removeItem(world, 'matches');
    world.selected = null;
    emit(world, 'ignite');
    emit(world, 'win');
    say(world, LINES.lampLit);
    say(world, LINES.win);
    return;
  }
  say(world, LINES.needOilFirst);
}

/** Run a hotspot's action (after Mara walks there). `itemId` is the selected inventory item, if any. */
export function interact(world, hotspotId, itemId = null) {
  const usedItem = itemId || world.selected;
  // Wrong-item use on a puzzle hotspot: a gentle refusal, no state change.
  const puzzleTargets = { chest: 'key', door: 'key', lens: 'cloth', lamp: 'oil' };
  if (usedItem && puzzleTargets[hotspotId] && usedItem !== puzzleTargets[hotspotId]) {
    // Lamp accepts matches only once filled; handled inside actLamp.
    if (!(hotspotId === 'lamp' && usedItem === 'matches')) {
      // A contextual hint beats the generic refusal: Mara says what the
      // hotspot actually needs, so a wrong try still teaches the puzzle.
      say(world, LINES.useWrongFor[hotspotId] ?? LINES.useWrong);
      return;
    }
  }
  switch (hotspotId) {
    case 'door': actDoor(world, usedItem); break;
    case 'drawer': actDrawer(world); break;
    case 'chest': actChest(world, usedItem); break;
    case 'table': actTable(world); break;
    case 'fireplace': actFireplace(world); break;
    case 'keeper': actKeeper(world); break;
    case 'lens': actLens(world, usedItem); break;
    case 'lamp': actLamp(world, usedItem); break;
    case 'crank': say(world, LINES.crank); break;
    case 'window': say(world, LINES.window); break;
    case 'boat': say(world, LINES.boat); break;
    case 'gull': say(world, LINES.gull); break;
    case 'sign': say(world, LINES.sign); break;
    case 'toCottage': travel(world, 'cottage'); break;
    case 'toCliff': travel(world, 'cliff'); break;
    case 'stairs': travel(world, 'cliff'); break;
    default: break;
  }
}

/** Move Mara to another scene (keeps inventory, flags, dialogue). */
export function travel(world, scene) {
  world.scene = scene;
  world.pending = null;
  world.mara.targetX = null;
  world.mara.walking = false;
  world.mara.x = scene === 'cliff' ? 200 : scene === 'cottage' ? 640 : 640;
  world.mara.y = GROUND_Y;
  world.moves += 1;
}

/** Click on the scene: walk to a point, or walk to a hotspot and use it. */
export function clickAt(world, x, y) {
  if (world.dialogueShown || world.dialogue.length > 0) {
    advanceDialogue(world);
    return;
  }
  const hotspot = hotspotAt(world, x, y);
  if (hotspot) {
    world.pending = { hotspotId: hotspot.id, itemId: world.selected };
    world.mara.targetX = hotspot.standX;
    world.mara.walking = true;
    emit(world, 'click');
    return;
  }
  // Walk to open ground.
  world.pending = null;
  world.mara.targetX = Math.max(40, Math.min(1240, x));
  world.mara.walking = true;
  emit(world, 'click');
}

/** Advance the dialogue box (typewriter): first click completes the line, next click shows the next one. */
export function advanceDialogue(world) {
  if (world.dialogueShown) {
    const line = world.dialogueShown;
    if (world.dialogueChar < line.text.length) {
      world.dialogueChar = line.text.length;
      return;
    }
    world.dialogueShown = null;
    world.dialogueChar = 0;
  }
  if (world.dialogue.length > 0) {
    world.dialogueShown = world.dialogue.shift();
    world.dialogueChar = 0;
  }
}

/** Start the game: opening lines. */
export function startGame(world) {
  if (world.started) return;
  world.started = true;
  world.startTime = world.time;
  say(world, LINES.intro);
}

/** Restart after winning. */
export function restart(world) {
  const seed = world.seed;
  const fresh = createWorld(seed);
  Object.assign(world, fresh);
  startGame(world);
}

/** Fixed-step update: walking, typewriter, ambient time. */
export function step(world, dt) {
  world.time += dt;
  const mara = world.mara;
  if (mara.walking && mara.targetX !== null) {
    const dx = mara.targetX - mara.x;
    const dist = Math.abs(dx);
    const stepPx = WALK_SPEED * dt;
    if (dist <= stepPx) {
      mara.x = mara.targetX;
      mara.walking = false;
      mara.targetX = null;
      mara.bob = 0;
      if (world.pending) {
        const { hotspotId, itemId } = world.pending;
        world.pending = null;
        interact(world, hotspotId, itemId);
      }
    } else {
      mara.x += Math.sign(dx) * stepPx;
      mara.facing = Math.sign(dx);
      mara.bob += dt * 11;
      world.stepTimer = (world.stepTimer || 0) + dt;
      if (world.stepTimer >= 0.34) {
        world.stepTimer = 0;
        emit(world, 'step');
      }
    }
  }
  if (world.dialogueShown) {
    const line = world.dialogueShown;
    if (world.dialogueChar < line.text.length) {
      world.dialogueChar = Math.min(line.text.length, world.dialogueChar + DIALOGUE_CPS * dt);
    }
  }
}
