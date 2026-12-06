// The Last Lighthouse — headless logic tests (node, no browser).
// Covers the full 9-step puzzle chain, wrong-item refusals, restart,
// hotspot lookup and the objective ladder.

import {
  advanceDialogue,
  clickHotspot,
  clickPackSlot,
  createWorld,
  hotspotAt,
  isIdle,
  objectiveIndex,
  packSlotAt,
  restart,
  snapshot,
  startGame,
  update,
} from '../game/src/world.js';
import { HOTSPOTS } from '../game/src/config.js';

let passed = 0;
let failed = 0;

function check(name, cond, extra = '') {
  if (cond) {
    passed++;
    console.log(`  ok  ${name}`);
  } else {
    failed++;
    console.log(`FAIL  ${name} ${extra}`);
  }
}

// Step the world until Mara stops walking (or give up after 8s of game time).
function settle(world) {
  for (let i = 0; i < 160; i++) {
    update(world, 0.05);
    if (isIdle(world)) return true;
  }
  return false;
}

// Clear any open dialogue line completely (complete the typing, dismiss).
function clearDialogue(world) {
  let guard = 0;
  while (world.dialogue && guard++ < 4) advanceDialogue(world);
}

// Click a hotspot by id, clearing stale dialogue first, then wait for Mara.
function doHotspot(world, id) {
  clearDialogue(world);
  const res = clickHotspot(world, id);
  if (res.type === 'walking') settle(world);
  return res;
}

// Hold the inventory item at `slot` (0-based). Idempotent: if it is
// already in hand, leave it there instead of toggling it away.
function hold(world, slot) {
  clearDialogue(world);
  const item = world.inventory[slot];
  if (world.held !== item) clickPackSlot(world, slot);
  return world.held;
}

function centerOf(rect) {
  return { x: rect.x + rect.w / 2, y: rect.y + rect.h / 2 };
}

console.log('== full 9-step chain ==');
{
  const w = createWorld(7);
  startGame(w);
  check('starts in cliff, intro line shown', w.scene === 'cliff' && w.dialogue?.speaker === 'Mara');

  doHotspot(w, 'cottage');
  check('enters the cottage', w.scene === 'cottage', JSON.stringify(snapshot(w)));

  doHotspot(w, 'keeper');
  check('talked to the keeper', w.talked === true);
  check('objective is now the drawer', objectiveIndex(w) === 1);

  doHotspot(w, 'drawer');
  check('brass key in pack', w.inventory.includes('key') && w.keyTaken);

  hold(w, 0);
  check('key held in hand', w.held === 'key');
  doHotspot(w, 'chest');
  check('chest opened, cloth in pack', w.chestOpen && w.inventory.includes('cloth'));

  doHotspot(w, 'table');
  check('oil in pack', w.inventory.includes('oil'));
  doHotspot(w, 'fireplace');
  check('matches in pack', w.inventory.includes('matches'));
  check('pack is full at 4 items', w.inventory.length === 4);

  hold(w, 0);
  doHotspot(w, 'door');
  check('tower door unlocked', w.doorUnlocked === true);
  check('key stays in pack after unlocking', w.inventory.includes('key'));

  doHotspot(w, 'door');
  check('climbed to the lamp room', w.scene === 'lamp');

  hold(w, 1);
  check('cloth held', w.held === 'cloth');
  doHotspot(w, 'lens');
  check('lens is clean', w.lensClean === true);

  hold(w, 2);
  check('oil held', w.held === 'oil');
  doHotspot(w, 'lamp');
  check('lamp fuelled', w.lampFueled === true);

  hold(w, 3);
  check('matches held', w.held === 'matches');
  doHotspot(w, 'lamp');
  check('lamp lit — won', w.lampLit === true && w.won === true);
  check('objective is the win line', objectiveIndex(w) === 10);
  check('win line mentions the ship', (w.dialogue?.text ?? '').includes('ship'));
}

console.log('== wrong-item refusals teach the puzzle ==');
{
  const w = createWorld(7);
  startGame(w);
  doHotspot(w, 'cottage');
  // Drawer before talking to the keeper: Mara walks over, then refuses —
  // the key stays put.
  doHotspot(w, 'drawer');
  check('drawer before talking gives no key', w.keyTaken === false);
  check('drawer refusal points at the keeper', (w.dialogue?.text ?? '').includes('keeper'));

  doHotspot(w, 'keeper');
  doHotspot(w, 'drawer');

  // Door with the oil can in hand: wrong item, and it names the brass key.
  doHotspot(w, 'table');
  doHotspot(w, 'fireplace');
  hold(w, 1); // oil
  const r1 = doHotspot(w, 'door');
  check('oil on the tower door is refused', r1.type === 'refused' && r1.needs === 'key');
  check('refusal names the brass key', (w.dialogue?.text ?? '').includes('brass key'));
  check('door still locked after refusal', w.doorUnlocked === false);

  // Chest with the matches in hand: also refused, key still needed.
  hold(w, 2); // matches
  const r1b = doHotspot(w, 'chest');
  check('matches on the chest are refused', r1b.type === 'refused' && r1b.needs === 'key');
  check('chest still shut after refusal', w.chestOpen === false);

  // Unlock, climb, then lamp with a match before any oil: refused, names oil.
  hold(w, 0); // key
  doHotspot(w, 'door');
  check('door unlocked with the key', w.doorUnlocked === true);
  doHotspot(w, 'door');
  check('climbed to the lamp room', w.scene === 'lamp');
  hold(w, 2); // matches
  const r2 = doHotspot(w, 'lamp');
  check('match on a dry lamp is refused', r2.type === 'refused' && r2.needs === 'oil');
  check('refusal names the oil', (w.dialogue?.text ?? '').includes('oil'));
  check('nothing fuelled by the refused match', w.lampFueled === false);

  // Lamp empty-handed: Mara says it needs oil.
  clickPackSlot(w, 2); // put the matches away
  const r3 = doHotspot(w, 'lamp');
  check('dry lamp empty-handed says it needs oil', r3.type === 'needs' && r3.needs === 'oil');
}

console.log('== hotspot lookup + pack slots ==');
{
  const w = createWorld(7);
  startGame(w);
  const cottage = HOTSPOTS.cliff.find((h) => h.id === 'cottage');
  const c = centerOf(cottage.rect);
  check('hotspotAt finds the cottage', hotspotAt(w, c.x, c.y) === 'cottage');
  check('hotspotAt misses empty sky', hotspotAt(w, 400, 100) === null);
  check('packSlotAt finds slot 0', packSlotAt(w, 98, 454) === 0);
  check('packSlotAt misses the hint text', packSlotAt(w, 500, 454) === -1);
  check('empty slot holds nothing', clickPackSlot(w, 0) === null);
}

console.log('== restart ==');
{
  const w = createWorld(7);
  startGame(w);
  doHotspot(w, 'cottage');
  doHotspot(w, 'keeper');
  doHotspot(w, 'drawer');
  check('key picked up before restart', w.inventory.includes('key'));
  restart(w);
  const s = snapshot(w);
  check(
    'restart clears flags, pack and scene',
    s.scene === 'cliff' && s.inventory.length === 0 && !s.talked && !s.keyTaken && !s.won,
    JSON.stringify(s),
  );
  check('restart shows the intro again', s.dialogue?.includes('lamp is out') ?? false);
}

console.log('== dialogue typing ==');
{
  const w = createWorld(7);
  startGame(w);
  check('intro starts typing, not finished', w.dialogue.shown < w.dialogue.text.length);
  update(w, 5);
  check('typing finishes over time', w.dialogue.shown === w.dialogue.text.length);
  advanceDialogue(w);
  check('advance dismisses a finished line', w.dialogue === null);
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
