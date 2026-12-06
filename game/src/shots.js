// The Last Lighthouse — deterministic screenshot staging. Each shot resets
// the world with a fixed seed and a fixed clock, then poses Mara, her pack
// and one full line of dialogue, so the frame is identical on every render.
// Shots are taken at 853x480 (16:9, inside the 1280x480 cap).
import { GROUND_Y } from './config.js';

export const SHOTS = [
  { name: 'play', file: '1-play.jpg', seed: 7, scene: 'cliff', maraX: 560, inventory: ['key', 'oil'], flags: {}, dialogue: { who: 'Mara', text: 'The lamp is out, and the ship comes tonight. Key, oil, matches — then the tower.' } },
  { name: 'cottage', file: '2-cottage.jpg', seed: 7, scene: 'cottage', maraX: 520, inventory: ['oil', 'matches'], flags: { talkedKeeper: true }, dialogue: { who: 'Keeper', text: 'Key, oil, matches, cloth. Then the tower, child — before the rocks find her.' } },
  { name: 'lamp', file: '3-lamp.jpg', seed: 7, scene: 'lamp', maraX: 560, inventory: ['key', 'cloth'], flags: { doorUnlocked: true }, dialogue: { who: 'Mara', text: 'The great lens is grey with salt and soot. It needs the cloth — gently.' } },
  { name: 'win', file: '4-win.jpg', seed: 7, scene: 'lamp', maraX: 560, inventory: ['key', 'cloth'], flags: { doorUnlocked: true, lensClean: true, lampFilled: true, lampLit: true, won: true }, dialogue: { who: 'Mara', text: 'The beam sweeps the black water — and the ship turns, safe, toward the harbour.' } },
];

/** Pose the world for one shot. `world` must be a fresh createWorld(seed). */
export function stageShot(name, world) {
  const shot = SHOTS.find((s) => s.name === name);
  if (!shot) throw new Error(`unknown shot ${name}`);
  world.started = true;
  world.scene = shot.scene;
  world.mara.x = shot.maraX;
  world.mara.y = GROUND_Y;
  world.mara.facing = shot.name === 'play' ? 1 : -1;
  world.mara.walking = false;
  world.mara.targetX = null;
  world.mara.bob = 0;
  world.pending = null;
  world.inventory = [...shot.inventory];
  world.selected = null;
  Object.assign(world.flags, shot.flags);
  world.dialogue = [];
  world.dialogueShown = { ...shot.dialogue };
  world.dialogueChar = shot.dialogue.text.length;
  world.time = 2.0;
  world.startTime = 0;
  return shot;
}
