// The Last Lighthouse — canvas painting. Every scene is drawn in code:
// no images, no network. All ambient motion (gull, boat, flame, stars)
// comes from the seed plus world.time, so a fixed (seed, time) paints the
// same frame every run.

import {
  DIALOGUE,
  HOTSPOTS,
  ITEMS,
  PACK,
  PACK_SLOTS,
  SCENE_BOTTOM,
  SCENE_NAMES,
  SCENE_TOP,
  SLOT,
  TOP_BAR_H,
  VIEW_H,
  VIEW_W,
} from './config.js';
import { objectiveText } from './world.js';
import { rngStream, wobble } from './random.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export function render(ctx, world) {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  if (world.screen === 'title') {
    drawTitle(ctx, world);
    return;
  }
  if (world.scene === 'cliff') drawCliff(ctx, world);
  else if (world.scene === 'cottage') drawCottage(ctx, world);
  else drawLamp(ctx, world);
  drawMara(ctx, world);
  drawHotspots(ctx, world);
  drawTopBar(ctx, world);
  drawDialogue(ctx, world);
  drawPack(ctx, world);
}

// ---- shared bits ----

function drawTopBar(ctx, world) {
  ctx.fillStyle = '#17121e';
  ctx.fillRect(0, 0, VIEW_W, TOP_BAR_H);
  ctx.fillStyle = '#e8c85a';
  ctx.font = 'bold 14px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(SCENE_NAMES[world.scene], 12, TOP_BAR_H / 2 + 1);
  ctx.fillStyle = '#f0e8d8';
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(objectiveText(world), VIEW_W - 12, TOP_BAR_H / 2 + 1);
  ctx.textAlign = 'left';
}

function drawStars(ctx, world, count, top, bottom) {
  const dots = rngStream(world.seed, count * 2);
  for (let i = 0; i < count; i++) {
    const x = dots[i * 2] * VIEW_W;
    const y = top + dots[i * 2 + 1] * (bottom - top);
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(world.time * 0.7 + i * 1.7));
    ctx.fillStyle = `rgba(240, 235, 220, ${0.25 + 0.55 * tw})`;
    ctx.fillRect(x, y, 2, 2);
  }
}

function drawSea(ctx, world, yTop, yBottom) {
  const g = ctx.createLinearGradient(0, yTop, 0, yBottom);
  g.addColorStop(0, '#274b6d');
  g.addColorStop(1, '#16283e');
  ctx.fillStyle = g;
  ctx.fillRect(0, yTop, VIEW_W, yBottom - yTop);
  ctx.strokeStyle = 'rgba(180, 210, 235, 0.35)';
  ctx.lineWidth = 1;
  for (let row = 0; row < 3; row++) {
    const y = yTop + 8 + row * 12;
    ctx.beginPath();
    for (let x = 0; x <= VIEW_W; x += 16) {
      const yy = y + Math.sin(x * 0.03 + world.time * 0.8 + row * 2.1) * 2;
      if (x === 0) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
}

// ---- the cliff path ----

function drawCliff(ctx, world) {
  const sky = ctx.createLinearGradient(0, SCENE_TOP, 0, 300);
  sky.addColorStop(0, '#2c2350');
  sky.addColorStop(0.55, '#6d4a68');
  sky.addColorStop(1, '#c97e5a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, SCENE_TOP, VIEW_W, 300 - SCENE_TOP);
  drawStars(ctx, world, 42, SCENE_TOP + 4, 130);

  // Distant headlands.
  ctx.fillStyle = '#3a2c4a';
  ctx.beginPath();
  ctx.moveTo(0, 252); ctx.lineTo(120, 196); ctx.lineTo(240, 252); ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(700, 252); ctx.lineTo(800, 200); ctx.lineTo(853, 252); ctx.closePath(); ctx.fill();

  drawSea(ctx, world, 250, 302);

  // Ground.
  ctx.fillStyle = '#6b5a44';
  ctx.fillRect(0, 302, VIEW_W, SCENE_BOTTOM - 302);
  ctx.fillStyle = '#57462f';
  ctx.fillRect(0, 302, VIEW_W, 4);

  // The cottage hut (left).
  ctx.fillStyle = '#4a3421';
  ctx.fillRect(10, 258, 58, 44);
  ctx.fillStyle = '#33241a';
  ctx.beginPath();
  ctx.moveTo(4, 260); ctx.lineTo(39, 234); ctx.lineTo(74, 260); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f0c85a';
  ctx.fillRect(30, 272, 16, 30);
  ctx.fillStyle = '#2c1c10';
  ctx.fillRect(30, 272, 16, 30);
  ctx.fillStyle = '#f0c85a';
  ctx.fillRect(42, 284, 3, 3);

  // Rowboat, bobbing on the seed.
  const bob = wobble(world.seed + 5, world.time, 0.9, 3);
  ctx.save();
  ctx.translate(140, 296 + bob);
  ctx.fillStyle = '#7a4a26';
  ctx.beginPath();
  ctx.moveTo(-52, 0); ctx.lineTo(52, 0); ctx.lineTo(40, 14); ctx.lineTo(-40, 14); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5a3418';
  ctx.fillRect(-52, -2, 104, 4);
  ctx.restore();

  // The gull, circling the rock: a pale body with two swept wings.
  const gx = 320 + wobble(world.seed + 11, world.time, 0.5, 14);
  const gy = 88 + wobble(world.seed + 17, world.time, 0.8, 6);
  ctx.fillStyle = '#f2f2ea';
  ctx.beginPath();
  ctx.ellipse(gx, gy, 11, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#f2f2ea';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(gx - 8, gy - 2);
  ctx.quadraticCurveTo(gx - 16, gy - 12, gx - 24, gy - 8);
  ctx.moveTo(gx + 8, gy - 2);
  ctx.quadraticCurveTo(gx + 16, gy - 12, gx + 24, gy - 8);
  ctx.stroke();
  ctx.fillStyle = '#e8a13a';
  ctx.beginPath();
  ctx.moveTo(gx + 10, gy - 1); ctx.lineTo(gx + 16, gy + 1); ctx.lineTo(gx + 10, gy + 3); ctx.closePath(); ctx.fill();
  // Gull's rock.
  ctx.fillStyle = '#4a3a52';
  ctx.beginPath();
  ctx.moveTo(296, 252); ctx.lineTo(320, 226); ctx.lineTo(344, 252); ctx.closePath(); ctx.fill();

  drawLighthouse(ctx, world, 612, 148);

  // Signpost by the path.
  ctx.fillStyle = '#4a3421';
  ctx.fillRect(428, 268, 5, 34);
  ctx.fillStyle = '#8a6a42';
  ctx.fillRect(408, 258, 46, 14);
  ctx.fillStyle = '#2c1c10';
  ctx.font = 'bold 9px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('LIGHT', 431, 268);
  ctx.textAlign = 'left';
}

function drawLighthouse(ctx, world, x, topY) {
  const w = 100;
  const baseY = 312;
  // Tower: cream with two red bands.
  ctx.fillStyle = '#e8dcc0';
  ctx.beginPath();
  ctx.moveTo(x + 14, baseY);
  ctx.lineTo(x + 22, topY + 52);
  ctx.lineTo(x + w - 22, topY + 52);
  ctx.lineTo(x + w - 14, baseY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#a83c2a';
  ctx.fillRect(x + 18, topY + 96, w - 36, 16);
  ctx.fillRect(x + 21, topY + 158, w - 42, 16);
  // Gallery + lamp room.
  ctx.fillStyle = '#241a20';
  ctx.fillRect(x + 8, topY + 34, w - 16, 20);
  ctx.beginPath();
  ctx.moveTo(x + 2, topY + 36); ctx.lineTo(x + w / 2, topY + 6); ctx.lineTo(x + w - 2, topY + 36); ctx.closePath(); ctx.fill();
  if (world.lampLit) {
    const glow = ctx.createRadialGradient(x + w / 2, topY + 44, 4, x + w / 2, topY + 44, 90);
    glow.addColorStop(0, 'rgba(255, 220, 120, 0.9)');
    glow.addColorStop(1, 'rgba(255, 220, 120, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x + w / 2 - 90, topY - 46, 180, 180);
    ctx.fillStyle = '#ffe9a0';
    ctx.fillRect(x + w / 2 - 16, topY + 36, 32, 16);
    // Beam sweeping left over the sea.
    ctx.save();
    ctx.globalAlpha = 0.28;
    ctx.fillStyle = '#ffe9a0';
    ctx.beginPath();
    ctx.moveTo(x + w / 2 - 14, topY + 44);
    ctx.lineTo(0, topY + 10);
    ctx.lineTo(0, topY + 96);
    ctx.lineTo(x + w / 2 - 14, topY + 52);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else {
    ctx.fillStyle = '#1c2733';
    ctx.fillRect(x + w / 2 - 16, topY + 36, 32, 16);
  }
  // Tower door.
  ctx.fillStyle = '#3a2415';
  ctx.fillRect(x + w / 2 - 15, baseY - 52, 30, 52);
  ctx.fillStyle = '#e8c85a';
  ctx.beginPath();
  ctx.arc(x + w / 2 + 9, baseY - 26, 2.5, 0, Math.PI * 2);
  ctx.fill();
}

// ---- the cottage ----

function drawCottage(ctx, world) {
  ctx.fillStyle = '#6a4a2f';
  ctx.fillRect(0, SCENE_TOP, VIEW_W, SCENE_BOTTOM - SCENE_TOP);
  ctx.strokeStyle = 'rgba(40, 22, 10, 0.55)';
  ctx.lineWidth = 1;
  for (let y = SCENE_TOP + 24; y < SCENE_BOTTOM; y += 26) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(VIEW_W, y); ctx.stroke();
  }
  ctx.fillStyle = '#4a3421';
  ctx.fillRect(0, 332, VIEW_W, SCENE_BOTTOM - 332);

  // Window, night outside.
  ctx.fillStyle = '#3a2415';
  ctx.fillRect(378, 56, 108, 88);
  ctx.fillStyle = '#2c3550';
  ctx.fillRect(386, 64, 92, 72);
  ctx.fillStyle = '#3a2415';
  ctx.fillRect(428, 64, 6, 72);
  ctx.fillRect(386, 96, 92, 6);
  ctx.fillStyle = 'rgba(240, 235, 220, 0.8)';
  ctx.fillRect(400, 76, 2, 2);
  ctx.fillRect(452, 84, 2, 2);
  ctx.fillRect(420, 118, 2, 2);

  // Bed + keeper.
  ctx.fillStyle = '#5a3a26';
  ctx.fillRect(92, 268, 116, 44);
  ctx.fillStyle = '#7a4a68';
  ctx.fillRect(92, 252, 116, 22);
  ctx.fillStyle = '#f0e8d8';
  ctx.fillRect(98, 244, 34, 14);
  // Keeper: white hair, kind face, blanket to the chin.
  ctx.fillStyle = '#f0c8a0';
  ctx.beginPath(); ctx.arc(118, 240, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2f2ea';
  ctx.beginPath(); ctx.arc(118, 232, 13, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#241a20';
  ctx.beginPath(); ctx.arc(113, 239, 1.8, 0, Math.PI * 2); ctx.arc(123, 239, 1.8, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#241a20';
  ctx.beginPath(); ctx.arc(118, 246, 4, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();

  // Bedside drawer.
  ctx.fillStyle = '#4a3421';
  ctx.fillRect(232, 272, 58, 60);
  ctx.fillStyle = '#5a4028';
  ctx.fillRect(238, 280, 46, 20);
  ctx.fillStyle = '#e8c85a';
  ctx.beginPath(); ctx.arc(261, 290, 3, 0, Math.PI * 2); ctx.fill();
  if (!world.keyTaken && world.talked) {
    ctx.fillStyle = 'rgba(232, 200, 90, 0.5)';
    ctx.fillRect(238, 280, 46, 20);
  }

  // Table + oil can.
  ctx.fillStyle = '#4a3421';
  ctx.fillRect(384, 296, 96, 8);
  ctx.fillRect(392, 304, 8, 28);
  ctx.fillRect(464, 304, 8, 28);
  if (!world.oilTaken) {
    ctx.fillStyle = '#a83c2a';
    ctx.fillRect(420, 268, 22, 28);
    ctx.fillStyle = '#7a2c1e';
    ctx.beginPath(); ctx.moveTo(442, 272); ctx.lineTo(456, 264); ctx.lineTo(456, 272); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8c85a';
    ctx.fillRect(428, 262, 6, 6);
  }

  // Chest.
  ctx.fillStyle = '#6a4423';
  ctx.fillRect(540, 292, 98, 40);
  ctx.fillStyle = '#7a5230';
  if (world.chestOpen) {
    ctx.save();
    ctx.translate(540, 292);
    ctx.rotate(-0.9);
    ctx.fillRect(0, -26, 98, 12);
    ctx.restore();
    ctx.fillStyle = '#2c1c10';
    ctx.fillRect(548, 294, 82, 10);
  } else {
    ctx.fillRect(540, 282, 98, 12);
    ctx.fillStyle = '#e8c85a';
    ctx.fillRect(584, 290, 10, 8);
  }

  // Fireplace: stone, fire, mantel.
  ctx.fillStyle = '#5a5a66';
  ctx.fillRect(656, 202, 86, 132);
  ctx.fillStyle = '#241a20';
  ctx.fillRect(672, 252, 54, 82);
  const fl = 1 + wobble(world.seed + 23, world.time, 6, 0.25);
  ctx.fillStyle = '#e87e2a';
  ctx.beginPath();
  ctx.moveTo(680, 330);
  ctx.quadraticCurveTo(684, 300 * fl, 699, 292);
  ctx.quadraticCurveTo(714, 300 * fl, 718, 330);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f0c85a';
  ctx.beginPath();
  ctx.moveTo(688, 330);
  ctx.quadraticCurveTo(692, 312, 699, 306);
  ctx.quadraticCurveTo(706, 312, 710, 330);
  ctx.closePath();
  ctx.fill();
  // Matches tin on the mantel, off to the right so it never sits under
  // the hotspot label.
  if (!world.matchesTaken) {
    ctx.fillStyle = '#a83c2a';
    ctx.fillRect(720, 192, 18, 10);
    ctx.fillStyle = '#f0e8d8';
    ctx.fillRect(724, 184, 3, 8);
    ctx.fillRect(729, 184, 3, 8);
  }

  // Tower door (right) + outside door (left).
  ctx.fillStyle = '#3a2415';
  ctx.fillRect(756, 218, 72, 114);
  ctx.strokeStyle = '#241a20';
  ctx.strokeRect(762, 226, 60, 100);
  ctx.fillStyle = world.doorUnlocked ? '#e8c85a' : '#8a7a5a';
  ctx.beginPath(); ctx.arc(768, 276, 3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3a2415';
  ctx.fillRect(8, 228, 56, 104);
  ctx.strokeStyle = '#241a20';
  ctx.strokeRect(14, 236, 44, 88);
  ctx.fillStyle = '#e8c85a';
  ctx.beginPath(); ctx.arc(54, 282, 3, 0, Math.PI * 2); ctx.fill();
}

// ---- the lamp room ----

function drawLamp(ctx, world) {
  ctx.fillStyle = '#232a4a';
  ctx.fillRect(0, SCENE_TOP, VIEW_W, SCENE_BOTTOM - SCENE_TOP);
  ctx.strokeStyle = 'rgba(10, 12, 30, 0.6)';
  for (let x = 40; x < VIEW_W; x += 90) {
    ctx.beginPath(); ctx.moveTo(x, SCENE_TOP); ctx.lineTo(x, SCENE_BOTTOM); ctx.stroke();
  }
  ctx.fillStyle = '#3a2a1a';
  ctx.fillRect(0, 346, VIEW_W, SCENE_BOTTOM - 346);

  // Round window: brass ring, sea, the ship.
  ctx.fillStyle = '#8a6a2a';
  ctx.beginPath(); ctx.arc(124, 172, 68, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#274b6d';
  ctx.beginPath(); ctx.arc(124, 172, 60, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.arc(124, 172, 60, 0, Math.PI * 2); ctx.clip();
  ctx.fillStyle = '#16283e';
  ctx.fillRect(64, 190, 120, 42);
  const shipBob = wobble(world.seed + 31, world.time, 0.7, 2);
  ctx.fillStyle = '#1c1c22';
  ctx.save();
  ctx.translate(124, 196 + shipBob);
  ctx.beginPath(); ctx.moveTo(-30, 0); ctx.lineTo(30, 0); ctx.lineTo(20, 10); ctx.lineTo(-20, 10); ctx.closePath(); ctx.fill();
  ctx.fillRect(-2, -26, 3, 26);
  ctx.beginPath(); ctx.moveTo(1, -26); ctx.lineTo(18, -8); ctx.lineTo(1, -8); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.restore();
  ctx.strokeStyle = '#8a6a2a';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(124, 112); ctx.lineTo(124, 232); ctx.moveTo(64, 172); ctx.lineTo(184, 172); ctx.stroke();
  ctx.lineWidth = 1;

  // The great lens.
  const lx = 428;
  const ly = 190;
  if (world.lampLit) {
    const glow = ctx.createRadialGradient(lx, ly, 10, lx, ly, 190);
    glow.addColorStop(0, 'rgba(255, 230, 150, 0.55)');
    glow.addColorStop(1, 'rgba(255, 230, 150, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(lx - 190, ly - 190, 380, 380);
  }
  ctx.fillStyle = '#8a6a2a';
  ctx.beginPath(); ctx.arc(lx, ly, 104, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = world.lensClean ? '#bfe3f0' : '#8a8578';
  ctx.beginPath(); ctx.arc(lx, ly, 94, 0, Math.PI * 2); ctx.fill();
  if (!world.lensClean) {
    ctx.fillStyle = 'rgba(60, 55, 45, 0.35)';
    const smudges = rngStream(world.seed + 41, 10);
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc(lx - 60 + smudges[i * 2] * 120, ly - 60 + smudges[i * 2 + 1] * 120, 14 + smudges[i] * 10, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.strokeStyle = world.lensClean ? 'rgba(255, 255, 255, 0.75)' : 'rgba(40, 40, 35, 0.5)';
  for (let r = 24; r <= 94; r += 23) {
    ctx.beginPath(); ctx.arc(lx, ly, r, 0, Math.PI * 2); ctx.stroke();
  }
  for (let a = 0; a < 8; a++) {
    const ang = (a / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(lx + Math.cos(ang) * 12, ly + Math.sin(ang) * 12);
    ctx.lineTo(lx + Math.cos(ang) * 94, ly + Math.sin(ang) * 94);
    ctx.stroke();
  }
  ctx.fillStyle = world.lampLit ? '#fff3c0' : '#6a6a5e';
  ctx.beginPath(); ctx.arc(lx, ly, 12, 0, Math.PI * 2); ctx.fill();
  // Lens pedestal.
  ctx.fillStyle = '#5a4a1e';
  ctx.fillRect(lx - 26, ly + 96, 52, 14);
  ctx.fillStyle = '#3a2a1a';
  ctx.fillRect(lx - 34, ly + 110, 68, 8);

  // Beam when lit, sweeping out to the right.
  if (world.lampLit) {
    ctx.save();
    ctx.globalAlpha = 0.3;
    ctx.fillStyle = '#ffe9a0';
    ctx.beginPath();
    ctx.moveTo(lx + 60, ly - 10);
    ctx.lineTo(VIEW_W, ly - 70);
    ctx.lineTo(VIEW_W, ly + 60);
    ctx.lineTo(lx + 60, ly + 10);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Oil lamp on its stand.
  ctx.fillStyle = '#5a4a1e';
  ctx.fillRect(640, 300, 10, 32);
  ctx.fillRect(622, 328, 46, 6);
  ctx.fillStyle = '#c8a13a';
  ctx.beginPath(); ctx.ellipse(645, 292, 20, 12, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(660, 284, 14, 6);
  if (world.lampLit) {
    const fl = 1 + wobble(world.seed + 47, world.time, 7, 0.2);
    ctx.fillStyle = '#f0c85a';
    ctx.beginPath();
    ctx.moveTo(668, 284);
    ctx.quadraticCurveTo(672, 268 * fl, 677, 262);
    ctx.quadraticCurveTo(682, 268 * fl, 686, 284);
    ctx.closePath();
    ctx.fill();
  } else if (world.lampFueled) {
    ctx.fillStyle = '#8a7a5a';
    ctx.font = '10px system-ui, sans-serif';
    ctx.fillText('full', 668, 276);
  }

  // Stairs down.
  ctx.fillStyle = '#4a3421';
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(748 + i * 4, 318 - i * 8, 74 - i * 4, 8);
  }
}

// ---- Mara, hotspots, UI ----

function drawMara(ctx, world) {
  const { x, y, facing, walking } = world.mara;
  const bob = walking ? Math.abs(Math.sin(world.time * 10)) * 2 : 0;
  const top = y - 52 + bob;
  // Lantern glow.
  const glow = ctx.createRadialGradient(x + facing * 16, top + 30, 2, x + facing * 16, top + 30, 34);
  glow.addColorStop(0, 'rgba(255, 220, 130, 0.5)');
  glow.addColorStop(1, 'rgba(255, 220, 130, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 40, top - 6, 90, 70);
  // Cloak.
  ctx.fillStyle = '#3f6b4f';
  ctx.beginPath();
  ctx.moveTo(x - 11, y);
  ctx.quadraticCurveTo(x - 14, top + 18, x - 7, top + 6);
  ctx.quadraticCurveTo(x, top - 2, x + 7, top + 6);
  ctx.quadraticCurveTo(x + 14, top + 18, x + 11, y);
  ctx.closePath();
  ctx.fill();
  // Hood + face.
  ctx.fillStyle = '#35603f';
  ctx.beginPath(); ctx.arc(x, top + 8, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f0c8a0';
  ctx.beginPath(); ctx.arc(x + facing * 3, top + 9, 6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#241a20';
  ctx.beginPath(); ctx.arc(x + facing * 5, top + 8, 1.2, 0, Math.PI * 2); ctx.fill();
  // Lantern in hand.
  ctx.fillStyle = '#2c1c10';
  ctx.fillRect(x + facing * 12, top + 26, 7, 9);
  ctx.fillStyle = '#ffe9a0';
  ctx.fillRect(x + facing * 13, top + 28, 5, 5);
  // Boots.
  ctx.fillStyle = '#2c1c10';
  ctx.fillRect(x - 8, y - 3, 7, 3);
  ctx.fillRect(x + 1, y - 3, 7, 3);
}

function drawHotspots(ctx, world) {
  const list = HOTSPOTS[world.scene];
  ctx.textAlign = 'center';
  list.forEach((h, i) => {
    const cx = h.rect.x + h.rect.w / 2;
    const cy = h.rect.y + h.rect.h / 2;
    const pulse = 7 + Math.sin(world.time * 3 + i * 1.3) * 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = 'rgba(232, 200, 90, 0.9)';
    ctx.fillRect(-pulse / 2, -pulse / 2, pulse, pulse);
    ctx.strokeStyle = '#17121e';
    ctx.lineWidth = 1;
    ctx.strokeRect(-pulse / 2, -pulse / 2, pulse, pulse);
    ctx.restore();
    ctx.fillStyle = 'rgba(240, 232, 216, 0.9)';
    ctx.font = '11px system-ui, sans-serif';
    // Labels sit above the hotspot, except where something already lives
    // there (the fireplace mantel): those go below instead.
    const labelY = h.labelBelow
      ? h.rect.y + h.rect.h + 14
      : h.rect.y - 6 > SCENE_TOP + 8
        ? h.rect.y - 6
        : h.rect.y + h.rect.h + 14;
    ctx.fillText(h.label, cx, labelY);
  });
  ctx.textAlign = 'left';
}

function drawDialogue(ctx, world) {
  const d = world.dialogue;
  ctx.fillStyle = '#f5eeda';
  rr(ctx, DIALOGUE.x, DIALOGUE.y, DIALOGUE.w, DIALOGUE.h, 8);
  ctx.fill();
  ctx.strokeStyle = '#8a7a5a';
  ctx.lineWidth = 1;
  ctx.stroke();
  if (!d) return;
  ctx.fillStyle = '#5a3a1e';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.fillText(d.speaker, DIALOGUE.x + 14, DIALOGUE.y + 18);
  ctx.fillStyle = '#241a20';
  ctx.font = '14px system-ui, sans-serif';
  const shown = d.text.slice(0, Math.floor(d.shown));
  const lines = wrapText(ctx, shown, DIALOGUE.w - 28);
  lines.slice(0, 2).forEach((line, i) => {
    ctx.fillText(line, DIALOGUE.x + 14, DIALOGUE.y + 38 + i * 18);
  });
  if (d.shown >= d.text.length) {
    ctx.fillStyle = '#8a7a5a';
    ctx.font = '11px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('click ✓', DIALOGUE.x + DIALOGUE.w - 10, DIALOGUE.y + DIALOGUE.h - 8);
    ctx.textAlign = 'left';
  }
}

function drawPack(ctx, world) {
  ctx.fillStyle = '#17121e';
  rr(ctx, PACK.x, PACK.y, PACK.w, PACK.h, 8);
  ctx.fill();
  ctx.fillStyle = '#e8c85a';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillText('PACK', PACK.x + 10, PACK.y + 26);
  for (let i = 0; i < PACK_SLOTS; i++) {
    const x = SLOT.x + i * (SLOT.w + SLOT.gap);
    const item = world.inventory[i];
    ctx.fillStyle = '#241c2e';
    rr(ctx, x, SLOT.y, SLOT.w, SLOT.h, 4);
    ctx.fill();
    ctx.strokeStyle = world.held && item === world.held ? '#e8c85a' : '#4a3a5a';
    ctx.lineWidth = world.held && item === world.held ? 2 : 1;
    ctx.stroke();
    if (item) drawItemIcon(ctx, item, x + SLOT.w / 2, SLOT.y + SLOT.h / 2);
  }
  ctx.fillStyle = '#8a7a8a';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('Click an item to pick it up in hand, then click a hotspot to use it.', 300, PACK.y + 26);
}

export function drawItemIcon(ctx, itemId, cx, cy) {
  ctx.save();
  ctx.translate(cx, cy);
  if (itemId === 'key') {
    ctx.strokeStyle = '#e8c85a';
    ctx.fillStyle = '#e8c85a';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(-6, -2, 5, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-1, -2); ctx.lineTo(11, -2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(7, -2); ctx.lineTo(7, 3); ctx.moveTo(11, -2); ctx.lineTo(11, 3); ctx.stroke();
  } else if (itemId === 'cloth') {
    ctx.fillStyle = '#bcd6e8';
    rr(ctx, -11, -7, 22, 14, 3);
    ctx.fill();
    ctx.strokeStyle = '#7a9ab0';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(-11, -1); ctx.lineTo(11, -1); ctx.moveTo(-11, 4); ctx.lineTo(11, 4); ctx.stroke();
  } else if (itemId === 'oil') {
    ctx.fillStyle = '#a83c2a';
    ctx.fillRect(-9, -6, 16, 14);
    ctx.fillStyle = '#7a2c1e';
    ctx.beginPath(); ctx.moveTo(7, -4); ctx.lineTo(13, -8); ctx.lineTo(13, -2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8c85a';
    ctx.fillRect(-3, -10, 5, 4);
  } else if (itemId === 'matches') {
    ctx.fillStyle = '#8a5a2a';
    ctx.fillRect(-10, -5, 20, 10);
    ctx.fillStyle = '#a83c2a';
    ctx.fillRect(-10, -5, 4, 10);
    ctx.strokeStyle = '#f0e8d8';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(0, -2); ctx.lineTo(6, -8); ctx.moveTo(4, 1); ctx.lineTo(10, -5); ctx.stroke();
  }
  ctx.restore();
}

// ---- title screen ----

function drawTitle(ctx, world) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  sky.addColorStop(0, '#1c1840');
  sky.addColorStop(0.6, '#5a3a5e');
  sky.addColorStop(1, '#8a5a4a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawStars(ctx, world, 60, 0, 200);
  drawSea(ctx, world, 300, 380);
  ctx.fillStyle = '#4a3a30';
  ctx.fillRect(0, 380, VIEW_W, VIEW_H - 380);
  drawLighthouse(ctx, { ...world, lampLit: false }, 600, 130);
  ctx.fillStyle = '#f5eeda';
  ctx.textAlign = 'center';
  ctx.font = 'bold 52px Georgia, serif';
  ctx.fillText('The Last Lighthouse', VIEW_W / 2, 130);
  ctx.font = 'italic 18px Georgia, serif';
  ctx.fillStyle = '#e8d8b8';
  ctx.fillText('The lamp is out. The ship comes tonight.', VIEW_W / 2, 168);
  ctx.fillText('You are Mara, the keeper’s apprentice. Light the lamp.', VIEW_W / 2, 196);
  const pulse = 0.6 + 0.4 * Math.sin(world.time * 2.4);
  ctx.fillStyle = `rgba(232, 200, 90, ${pulse})`;
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('— Click to begin —', VIEW_W / 2, 262);
  ctx.fillStyle = '#c8bca8';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('Click a glowing hotspot — Mara walks over and acts. Click a pack item, then a hotspot, to use it.', VIEW_W / 2, 420);
  ctx.fillText('1–4 pick an item · Space advances dialogue · Esc puts an item away · M mutes · R plays again', VIEW_W / 2, 444);
  ctx.textAlign = 'left';
}
