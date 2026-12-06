// The Last Lighthouse — boot + game loop. Builds the world from the URL
// (?seed=N, ?shot=play|cottage|lamp|win), wires input and sound, then
// runs a clamped-dt loop: update the world, play any sound it queued,
// paint the frame.

import { VIEW_H, VIEW_W } from './config.js';
import { createWorld, snapshot, update } from './world.js';
import { render } from './render.js';
import { attachInput, handleClick } from './input.js';
import { createAudio, playSound } from './audio.js';
import { applyShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') ?? 7) || 7;

const canvas = document.getElementById('game');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const ctx = canvas.getContext('2d');
const world = createWorld(seed);
const audio = createAudio();

const shot = params.get('shot');
if (shot) applyShot(world, shot);

attachInput(canvas, world, audio);

// Debug hook for the automated browser test: read-only state + the
// same click path a real pointer takes.
window.__game = {
  world,
  snapshot: () => snapshot(world),
  clickAt: (x, y) => handleClick(world, audio, x, y),
};

let last = performance.now();
function frame(now) {
  const dt = world.frozen ? 0 : Math.min(0.05, (now - last) / 1000);
  last = now;
  update(world, dt);
  if (world.sound) {
    const name = world.sound;
    world.sound = null;
    audio.muted = world.muted;
    playSound(audio, name);
  }
  render(ctx, world);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
