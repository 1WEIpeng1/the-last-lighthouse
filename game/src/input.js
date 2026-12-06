// The Last Lighthouse — input: pointer + keyboard. Converts canvas pixels
// to virtual stage coordinates, tracks hover (for hotspot labels and the
// pointer cursor), and routes clicks to inventory / dialogue / world.
import { hotspotAt, advanceDialogue, clickAt, restart, startGame } from './world.js';
import { inventoryRect, slotRects, toVirtual } from './render.js';

function inside(r, x, y) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

export function createInput(canvas, world, view, audio) {
  const pos = (event) => {
    const rect = canvas.getBoundingClientRect();
    const px = (event.clientX - rect.left) * (canvas.width / rect.width);
    const py = (event.clientY - rect.top) * (canvas.height / rect.height);
    return toVirtual(view, px, py);
  };

  const updateHover = (event) => {
    const v = pos(event);
    view.mouse = v;
    const h = world.started ? hotspotAt(world, v.x, v.y) : null;
    view.hover = h;
    const ir = inventoryRect();
    let hoverItem = null;
    if (inside(ir, v.x, v.y)) {
      slotRects().forEach((r, i) => {
        if (inside(r, v.x, v.y) && world.inventory[i]) hoverItem = world.inventory[i];
      });
    }
    view.hoverItem = hoverItem;
    canvas.style.cursor = h || hoverItem ? 'pointer' : 'default';
  };

  canvas.addEventListener('pointermove', updateHover);
  canvas.addEventListener('pointerdown', (event) => {
    audio.unlock();
    const v = pos(event);
    if (!world.started) {
      startGame(world);
      return;
    }
    // win panel: click anywhere restarts
    if (world.flags.won && !world.dialogueShown && world.dialogue.length === 0) {
      restart(world);
      return;
    }
    // inventory strip: select / deselect an item (works even mid-dialogue)
    const ir = inventoryRect();
    if (inside(ir, v.x, v.y)) {
      let clicked = null;
      slotRects().forEach((r, i) => {
        if (inside(r, v.x, v.y) && world.inventory[i]) clicked = world.inventory[i];
      });
      if (clicked) world.selected = world.selected === clicked ? null : clicked;
      return;
    }
    // dialogue showing: advance it; otherwise walk / use
    if (world.dialogueShown || world.dialogue.length > 0) {
      advanceDialogue(world);
      return;
    }
    clickAt(world, v.x, v.y);
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const k = event.key.toLowerCase();
    if (k === 'm') {
      audio.toggleMute();
      return;
    }
    if (k === 'r' && world.flags.won) {
      restart(world);
      return;
    }
    if (!world.started) {
      if (k === 'enter' || k === ' ') startGame(world);
      return;
    }
    if (k === ' ' || k === 'enter') {
      if (world.dialogueShown || world.dialogue.length > 0) advanceDialogue(world);
      event.preventDefault();
      return;
    }
    if (k === 'escape') {
      world.selected = null;
      return;
    }
    const n = Number(k);
    if (n >= 1 && n <= 4 && world.inventory[n - 1]) {
      const id = world.inventory[n - 1];
      world.selected = world.selected === id ? null : id;
    }
  });

  return { updateHover };
}
