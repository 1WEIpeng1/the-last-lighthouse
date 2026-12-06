// The Last Lighthouse — boot + game loop.
// ?shot=play|cottage|lamp|win stages a fixed frame for screenshots
// (time frozen, dialogue fully typed). ?seed=N sets the ambient seed.
import { createWorld, step } from './world.js';
import { render } from './render.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '7');
const shotName = params.get('shot');

const world = createWorld(seed);
const audio = createAudio();
const view = { canvasW: 0, canvasH: 0, hover: null, hoverItem: null, mouse: null, fit: { scale: 1, ox: 0, oy: 0 } };

// Debug hook (harmless in play): lets automated checks read the live state.
window.__game = { world, view };

if (shotName) {
  stageShot(shotName, world);
}

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  view.canvasW = canvas.width;
  view.canvasH = canvas.height;
}

window.addEventListener('resize', resize);
resize();

createInput(canvas, world, view, audio);

const SOUNDS = {
  click: () => audio.click(),
  talk: () => audio.talk(),
  step: () => audio.step(),
  pickup: () => audio.pickup(),
  unlock: () => audio.unlock(),
  use: () => audio.use(),
  wrong: () => audio.wrong(),
  ignite: () => audio.ignite(),
  win: () => audio.fanfare(),
};

function drainEvents() {
  if (world.events.length === 0) return;
  const events = world.events.splice(0);
  for (const name of events) {
    const fn = SOUNDS[name];
    if (fn) fn();
  }
}

let last = performance.now();
let acc = 0;
const STEP = 1 / 60;

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (!shotName) {
    acc += dt;
    while (acc >= STEP) {
      step(world, STEP);
      acc -= STEP;
    }
    drainEvents();
  }
  view.fit = render(ctx, world, view);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
