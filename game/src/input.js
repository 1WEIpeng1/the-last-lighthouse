// The Last Lighthouse — pointer + keyboard. The canvas is scaled to fit
// its box, so every pointer event is mapped back into virtual 853×480
// pixels before the world ever sees it.

import { DIALOGUE, PACK, VIEW_H, VIEW_W } from './config.js';
import {
  advanceDialogue,
  clickHotspot,
  clickPackSlot,
  hotspotAt,
  packSlotAt,
  startGame,
} from './world.js';

export function toVirtual(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * VIEW_W,
    y: ((clientY - rect.top) / rect.height) * VIEW_H,
  };
}

// Where a virtual point lands on screen (for tests driving real clicks).
export function toScreen(canvas, vx, vy) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: rect.left + (vx / VIEW_W) * rect.width,
    y: rect.top + (vy / VIEW_H) * rect.height,
  };
}

export function attachInput(canvas, world, audio) {
  canvas.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return; // primary button only; right-clicks pass through
    const p = toVirtual(canvas, event.clientX, event.clientY);
    handleClick(world, audio, p.x, p.y);
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const k = event.key;
    if (world.screen === 'title') {
      if (k === ' ' || k === 'Enter') startGame(world);
      return;
    }
    if (k >= '1' && k <= '4') {
      clickPackSlot(world, Number(k) - 1);
    } else if (k === 'Escape') {
      world.held = null;
    } else if (k === ' ' || k === 'Enter') {
      advanceDialogue(world);
    } else if (k === 'm' || k === 'M') {
      world.muted = !world.muted;
    } else if ((k === 'r' || k === 'R') && world.won) {
      startGame(world);
    }
  });
}

export function handleClick(world, audio, x, y) {
  if (world.screen === 'title') {
    startGame(world);
    return;
  }
  // Pack bar first: it overlaps nothing else.
  if (y >= PACK.y && y < PACK.y + PACK.h) {
    const slot = packSlotAt(world, x, y);
    if (slot >= 0) {
      clickPackSlot(world, slot);
      return;
    }
  }
  // Dialogue box: advance the line, don't walk anywhere.
  if (world.dialogue && y >= DIALOGUE.y && y < DIALOGUE.y + DIALOGUE.h) {
    advanceDialogue(world);
    return;
  }
  const id = hotspotAt(world, x, y);
  if (id) clickHotspot(world, id);
}
