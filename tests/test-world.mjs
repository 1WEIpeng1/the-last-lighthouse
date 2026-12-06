// Headless logic tests for The Last Lighthouse (world.js).
// Drives the pure game logic with no DOM, canvas or sound: walks Mara
// through the whole 9-step puzzle chain and checks the wrong-use refusals.
// Run: node tests/test-world.mjs
import assert from 'node:assert/strict';
import { HOTSPOTS } from '../game/src/config.js';
import {
  advanceDialogue,
  clickAt,
  createWorld,
  hasItem,
  hotspotAt,
  objective,
  restart,
  startGame,
  step,
} from '../game/src/world.js';

function flushDialogue(world) {
  let guard = 0;
  while ((world.dialogueShown || world.dialogue.length > 0) && guard < 100) {
    advanceDialogue(world);
    guard += 1;
  }
  assert.equal(world.dialogueShown, null);
  assert.equal(world.dialogue.length, 0);
}

function runSteps(world, max = 600) {
  let n = 0;
  while (world.mara.walking && n < max) {
    step(world, 1 / 60);
    n += 1;
  }
  assert.ok(n < max, 'Mara never arrived');
  assert.equal(world.mara.walking, false);
}

function clickHotspot(world, id) {
  flushDialogue(world);
  const h = HOTSPOTS.find((x) => x.id === id && x.scene === world.scene);
  assert.ok(h, `hotspot ${id} not in scene ${world.scene}`);
  const s = h.shape;
  const cx = s.kind === 'rect' ? s.x + s.w / 2 : s.x;
  const cy = s.kind === 'rect' ? s.y + s.h / 2 : s.y;
  clickAt(world, cx, cy);
  runSteps(world);
  flushDialogue(world);
}

function clickGround(world, x, y) {
  flushDialogue(world);
  clickAt(world, x, y);
  runSteps(world);
}

// --- boot -----------------------------------------------------------------
const world = createWorld(7);
assert.equal(world.started, false);
assert.equal(world.scene, 'cliff');
assert.equal(objective(world), 'The lamp is out. Ask the keeper in the cottage what you need.');
startGame(world);
assert.equal(world.started, true);
flushDialogue(world);

// walking to open ground does nothing but walk
clickGround(world, 700, 500);
assert.ok(Math.abs(world.mara.x - 700) < 1);
assert.equal(world.pending, null);

// the locked door refuses without the key
clickHotspot(world, 'door');
assert.equal(world.flags.doorUnlocked, false);
assert.equal(world.scene, 'cliff');

// the gull talks back (two lines)
clickHotspot(world, 'gull');

// to the cottage
clickHotspot(world, 'toCottage');
assert.equal(world.scene, 'cottage');
assert.equal(world.mara.x, 640);

// talk to the keeper
clickHotspot(world, 'keeper');
assert.equal(world.flags.talkedKeeper, true);
assert.equal(objective(world), 'Find the brass key — the keeper said: the bedside drawer.');

// drawer -> key
clickHotspot(world, 'drawer');
assert.ok(hasItem(world, 'key'));
assert.equal(world.flags.drawerOpen, true);
assert.equal(objective(world), 'The chest needs the brass key. Inside: the lens cloth.');

// chest without the key in hand -> locked
clickHotspot(world, 'chest');
assert.equal(world.flags.chestOpen, false);
assert.ok(!hasItem(world, 'cloth'));

// wrong item on the chest -> refused, no state change
world.selected = 'key';
clickHotspot(world, 'chest');
assert.equal(world.flags.chestOpen, true);
assert.ok(hasItem(world, 'cloth'));
assert.equal(world.selected, null, 'using the key consumes the selection');

// table -> oil, fireplace -> matches
clickHotspot(world, 'table');
assert.ok(hasItem(world, 'oil'));
clickHotspot(world, 'fireplace');
assert.ok(hasItem(world, 'matches'));
assert.deepEqual(world.inventory, ['key', 'cloth', 'oil', 'matches']);

// back outside, unlock the tower door
clickHotspot(world, 'toCliff');
assert.equal(world.scene, 'cliff');
world.selected = 'key';
clickHotspot(world, 'door');
assert.equal(world.flags.doorUnlocked, true);
clickHotspot(world, 'door');
assert.equal(world.scene, 'lamp');
assert.equal(world.mara.x, 640);

// lamp before the lens is clean -> refused (even with oil in hand)
world.selected = 'oil';
clickHotspot(world, 'lamp');
assert.equal(world.flags.lampFilled, false);

// wrong item on the lens -> refused, lens stays dirty
world.selected = 'matches';
clickHotspot(world, 'lens');
assert.equal(world.flags.lensClean, false);

// clean the lens with the cloth
world.selected = 'cloth';
clickHotspot(world, 'lens');
assert.equal(world.flags.lensClean, true);
assert.equal(objective(world), 'Fill the lamp with oil.');

// fill the lamp (oil is consumed)
world.selected = 'oil';
clickHotspot(world, 'lamp');
assert.equal(world.flags.lampFilled, true);
assert.ok(!hasItem(world, 'oil'));
assert.equal(objective(world), 'Strike a match — light the lamp!');

// light it
world.selected = 'matches';
clickHotspot(world, 'lamp');
assert.equal(world.flags.lampLit, true);
assert.equal(world.flags.won, true);
assert.ok(!hasItem(world, 'matches'));
assert.deepEqual(world.inventory, ['key', 'cloth']);
assert.equal(objective(world), 'The light is lit. The ship is safe.');

// the win lines played; the lamp answers when clicked again
clickHotspot(world, 'lamp');
assert.equal(world.flags.won, true);

// stairs lead back outside
clickHotspot(world, 'stairs');
assert.equal(world.scene, 'cliff');

// restart resets everything and replays the intro
restart(world);
assert.equal(world.started, true);
assert.equal(world.scene, 'cliff');
assert.equal(world.inventory.length, 0);
assert.equal(world.flags.won, false);
assert.equal(world.flags.doorUnlocked, false);
flushDialogue(world);

// hotspot lookup is scene-aware
const w2 = createWorld(7);
assert.ok(hotspotAt(w2, 960, 400), 'door hotspot found on the cliff');
assert.equal(hotspotAt(w2, 640, 250), null, 'no lamp-room hotspot on the cliff');

console.log('test-world: all checks passed (full puzzle chain + refusals + restart)');
