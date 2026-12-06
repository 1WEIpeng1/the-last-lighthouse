// The Last Lighthouse — screenshot staging. `?shot=play|cottage|lamp|win`
// (plus `?seed=N`) freezes one fixed frame so captures are identical
// every run: the state is written directly, the clock is stopped, and the
// dialogue line is shown in full.

import { LINES, SCENE_START } from './config.js';

function stage(world, scene, flags, inventory, line, maraX) {
  world.screen = 'game';
  world.scene = scene;
  Object.assign(world, flags);
  world.inventory = [...inventory];
  world.held = null;
  world.mara.x = maraX;
  world.mara.y = SCENE_START[scene].y;
  world.mara.tx = maraX;
  world.mara.walking = false;
  world.pending = null;
  world.dialogue = { speaker: line.speaker, text: line.text, shown: line.text.length };
  world.sound = null; // a staged frame never plays a stale effect
  world.time = 1.2;
  world.frozen = true;
}

export function applyShot(world, name) {
  switch (name) {
    case 'play':
      stage(world, 'cliff', {}, ['key', 'oil'], LINES.intro, 400);
      break;
    case 'cottage':
      stage(
        world,
        'cottage',
        { talked: true, keyTaken: true },
        ['key', 'cloth'],
        LINES.keeperFirst,
        350,
      );
      break;
    case 'lamp':
      stage(
        world,
        'lamp',
        {
          talked: true,
          keyTaken: true,
          chestOpen: true,
          clothTaken: true,
          oilTaken: true,
          matchesTaken: true,
          doorUnlocked: true,
        },
        ['key', 'cloth'],
        LINES.lensDirty,
        380,
      );
      break;
    case 'win':
      stage(
        world,
        'lamp',
        {
          talked: true,
          keyTaken: true,
          chestOpen: true,
          clothTaken: true,
          oilTaken: true,
          matchesTaken: true,
          doorUnlocked: true,
          lensClean: true,
          lampFueled: true,
          lampLit: true,
          won: true,
        },
        ['key', 'cloth'],
        LINES.lampLit,
        380,
      );
      break;
    default:
      return false;
  }
  return true;
}
