// The Last Lighthouse — canvas rendering. Every scene is painted in code:
// layered gradients, shapes and a little seeded shimmer. Nothing is loaded
// from the network. One contain-fit transform maps the virtual 1280x720
// stage onto the canvas; the UI lives in the same virtual space, so a
// screenshot at any 16:9 size is a true render of the game.
import { GROUND_Y, ITEMS, PALETTE, SCENE_NAMES, VIEW } from './config.js';
import { hotspotLabel, objective, sceneHotspots } from './world.js';

const UI = {
  topBarH: 44,
  dialogue: { x: 40, y: 536, w: 1200, h: 92 },
  inventory: { x: 40, y: 636, w: 1200, h: 76 },
  slot: 58,
  slotGap: 10,
};

export function dialogueRect() {
  return UI.dialogue;
}
export function inventoryRect() {
  return UI.inventory;
}

/** Inventory slot rects (virtual coords), 4 slots. */
export function slotRects() {
  const rects = [];
  const startX = UI.inventory.x + 14;
  const y = UI.inventory.y + (UI.inventory.h - UI.slot) / 2;
  for (let i = 0; i < 4; i += 1) {
    rects.push({ x: startX + i * (UI.slot + UI.slotGap), y, w: UI.slot, h: UI.slot });
  }
  return rects;
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function vgrad(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [at, color] of stops) g.addColorStop(at, color);
  return g;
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

// ------------------------------------------------------------ item icons
export function drawItemIcon(ctx, itemId, x, y, size) {
  const s = size;
  const cx = x + s / 2;
  const cy = y + s / 2;
  ctx.save();
  ctx.lineWidth = Math.max(2, s * 0.05);
  if (itemId === 'key') {
    ctx.strokeStyle = '#c9a227';
    ctx.fillStyle = '#c9a227';
    ctx.beginPath();
    ctx.arc(cx - s * 0.16, cy - s * 0.1, s * 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx - s * 0.16, cy - s * 0.1, s * 0.07, 0, Math.PI * 2);
    ctx.fillStyle = '#3a2f10';
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.05, cy);
    ctx.lineTo(cx + s * 0.3, cy + s * 0.22);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx + s * 0.16, cy + s * 0.1);
    ctx.lineTo(cx + s * 0.16, cy + s * 0.24);
    ctx.moveTo(cx + s * 0.26, cy + s * 0.18);
    ctx.lineTo(cx + s * 0.26, cy + s * 0.3);
    ctx.stroke();
  } else if (itemId === 'cloth') {
    ctx.fillStyle = '#dfe9ee';
    rr(ctx, x + s * 0.14, y + s * 0.22, s * 0.72, s * 0.56, s * 0.08);
    ctx.fill();
    ctx.strokeStyle = '#8aa5b1';
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + s * 0.14, y + s * 0.4);
    ctx.lineTo(x + s * 0.86, y + s * 0.4);
    ctx.moveTo(x + s * 0.14, y + s * 0.58);
    ctx.lineTo(x + s * 0.86, y + s * 0.58);
    ctx.stroke();
  } else if (itemId === 'oil') {
    ctx.fillStyle = '#7a3b2e';
    rr(ctx, x + s * 0.2, y + s * 0.3, s * 0.5, s * 0.5, s * 0.08);
    ctx.fill();
    ctx.strokeStyle = '#4a2318';
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + s * 0.62, y + s * 0.34);
    ctx.lineTo(x + s * 0.86, y + s * 0.18);
    ctx.lineTo(x + s * 0.86, y + s * 0.3);
    ctx.stroke();
    ctx.fillStyle = '#c9a227';
    ctx.fillRect(x + s * 0.4, y + s * 0.2, s * 0.16, s * 0.12);
    ctx.fillStyle = '#ffd97a';
    ctx.beginPath();
    ctx.arc(x + s * 0.45, y + s * 0.55, s * 0.08, 0, Math.PI * 2);
    ctx.fill();
  } else if (itemId === 'matches') {
    ctx.fillStyle = '#a33327';
    rr(ctx, x + s * 0.18, y + s * 0.28, s * 0.64, s * 0.44, s * 0.06);
    ctx.fill();
    ctx.fillStyle = '#f4ead2';
    ctx.fillRect(x + s * 0.26, y + s * 0.38, s * 0.48, s * 0.24);
    ctx.strokeStyle = '#e8c39a';
    ctx.lineWidth = Math.max(2, s * 0.06);
    ctx.beginPath();
    ctx.moveTo(x + s * 0.3, y + s * 0.24);
    ctx.lineTo(x + s * 0.62, y + s * 0.14);
    ctx.stroke();
    ctx.fillStyle = '#7a2a1a';
    ctx.beginPath();
    ctx.arc(x + s * 0.64, y + s * 0.13, s * 0.05, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// ------------------------------------------------------------ Mara
function drawMara(ctx, world) {
  const m = world.mara;
  const bob = m.walking ? Math.abs(Math.sin(m.bob)) * 4 : Math.sin(world.time * 1.6) * 1.2;
  const x = m.x;
  const y = GROUND_Y - bob;
  const f = m.facing;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(f, 1);
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 4, 26, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  // cloak
  ctx.fillStyle = PALETTE.maraCloak;
  ctx.beginPath();
  ctx.moveTo(-22, 0);
  ctx.quadraticCurveTo(-26, -52, -12, -72);
  ctx.lineTo(12, -72);
  ctx.quadraticCurveTo(26, -52, 22, 0);
  ctx.quadraticCurveTo(0, 6, -22, 0);
  ctx.fill();
  // hood + face
  ctx.fillStyle = PALETTE.maraHood;
  ctx.beginPath();
  ctx.arc(0, -78, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.maraSkin;
  ctx.beginPath();
  ctx.arc(2, -76, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1c1a22';
  ctx.beginPath();
  ctx.arc(6, -78, 1.8, 0, Math.PI * 2);
  ctx.arc(12, -78, 1.8, 0, Math.PI * 2);
  ctx.fill();
  // satchel
  ctx.fillStyle = '#6d4c33';
  ctx.fillRect(-24, -46, 12, 16);
  // lantern in hand
  const glow = ctx.createRadialGradient(20, -40, 2, 20, -40, 26);
  glow.addColorStop(0, 'rgba(255,217,122,0.85)');
  glow.addColorStop(1, 'rgba(255,217,122,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(20, -40, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c9a227';
  ctx.fillRect(14, -48, 12, 16);
  ctx.fillStyle = '#ffd97a';
  ctx.fillRect(16, -45, 8, 10);
  // boots
  const swing = m.walking ? Math.sin(m.bob) * 7 : 0;
  ctx.fillStyle = '#2e2118';
  ctx.fillRect(-14 + swing, -8, 10, 8);
  ctx.fillRect(4 - swing, -8, 10, 8);
  ctx.restore();
}

// ------------------------------------------------------------ scenes
function paintSkySea(ctx, world) {
  const t = world.time;
  // storm sky
  ctx.fillStyle = vgrad(ctx, 0, 0, 0, 430, [[0, PALETTE.skyTop], [0.6, PALETTE.skyMid], [1, PALETTE.skyLow]]);
  ctx.fillRect(0, 0, VIEW.width, 430);
  // low storm clouds
  ctx.fillStyle = 'rgba(44,42,74,0.55)';
  for (let i = 0; i < 5; i += 1) {
    const cx = ((i * 317 + t * 6) % 1500) - 110;
    ctx.beginPath();
    ctx.ellipse(cx, 90 + (i % 3) * 46, 150, 30, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // sea
  ctx.fillStyle = vgrad(ctx, 0, 430, 0, 720, [[0, PALETTE.seaMid], [1, PALETTE.seaDeep]]);
  ctx.fillRect(0, 430, VIEW.width, 290);
  ctx.strokeStyle = 'rgba(207,227,232,0.5)';
  ctx.lineWidth = 3;
  for (let row = 0; row < 4; row += 1) {
    ctx.beginPath();
    for (let x = 0; x <= VIEW.width; x += 16) {
      const y = 462 + row * 62 + Math.sin((x + t * 34 + row * 90) * 0.012) * 7;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // far rocks
  ctx.fillStyle = '#232030';
  ctx.beginPath();
  ctx.moveTo(0, 430);
  ctx.lineTo(120, 392);
  ctx.lineTo(210, 430);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(1080, 430);
  ctx.lineTo(1180, 398);
  ctx.lineTo(1280, 430);
  ctx.closePath();
  ctx.fill();
}

function paintCliff(ctx, world) {
  paintSkySea(ctx, world);
  // cliff ledge Mara walks on
  ctx.fillStyle = vgrad(ctx, 0, 500, 0, 720, [[0, PALETTE.cliffTop], [1, PALETTE.cliffRock]]);
  ctx.beginPath();
  ctx.moveTo(0, 520);
  ctx.lineTo(0, 500);
  ctx.quadraticCurveTo(320, 488, 640, 500);
  ctx.quadraticCurveTo(980, 512, 1280, 498);
  ctx.lineTo(1280, 720);
  ctx.lineTo(0, 720);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  for (let i = 0; i < 14; i += 1) {
    const x = (i * 97 + 31) % 1240;
    ctx.fillRect(x, 540 + ((i * 53) % 90), 26, 5);
  }
  // lighthouse tower (right)
  ctx.fillStyle = PALETTE.towerStone;
  ctx.beginPath();
  ctx.moveTo(920, 520);
  ctx.lineTo(940, 150);
  ctx.lineTo(1060, 150);
  ctx.lineTo(1080, 520);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.towerBand;
  ctx.fillRect(930, 300, 140, 26);
  ctx.fillRect(922, 420, 156, 22);
  // gallery + lamp room
  ctx.fillStyle = '#241f28';
  ctx.fillRect(928, 108, 144, 46);
  ctx.fillStyle = world.flags.lampLit ? PALETTE.lampGlow : '#3a3f52';
  ctx.beginPath();
  ctx.arc(1000, 96, 34, 0, Math.PI * 2);
  ctx.fill();
  if (world.flags.lampLit) {
    const glow = ctx.createRadialGradient(1000, 96, 6, 1000, 96, 130);
    glow.addColorStop(0, 'rgba(255,217,122,0.9)');
    glow.addColorStop(1, 'rgba(255,217,122,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(1000, 96, 130, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.towerRoof;
  ctx.beginPath();
  ctx.moveTo(918, 112);
  ctx.lineTo(1000, 62);
  ctx.lineTo(1082, 112);
  ctx.closePath();
  ctx.fill();
  // door
  ctx.fillStyle = '#3a2a1e';
  rr(ctx, 952, 396, 96, 124, 6);
  ctx.fill();
  ctx.fillStyle = '#c9a227';
  ctx.beginPath();
  ctx.arc(1032, 462, 5, 0, Math.PI * 2);
  ctx.fill();
  // rowboat (left, beached)
  ctx.fillStyle = '#5a3a28';
  ctx.beginPath();
  ctx.moveTo(120, 500);
  ctx.quadraticCurveTo(230, 470, 340, 500);
  ctx.lineTo(330, 528);
  ctx.quadraticCurveTo(230, 548, 130, 528);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#7a4a30';
  ctx.fillRect(150, 492, 180, 8);
  // signpost
  ctx.fillStyle = '#4a3220';
  ctx.fillRect(640, 430, 10, 96);
  ctx.fillStyle = '#8a6f4d';
  ctx.fillRect(606, 428, 78, 26);
  ctx.fillStyle = '#2e2118';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('LIGHT', 645, 446);
  // seagull on a rock
  const gx = 430 + Math.sin(world.time * 0.7) * 6;
  ctx.fillStyle = '#3a3630';
  ctx.beginPath();
  ctx.moveTo(392, 250);
  ctx.lineTo(430, 214);
  ctx.lineTo(468, 250);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#eef2f4';
  ctx.beginPath();
  ctx.ellipse(gx, 196, 16, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(gx + 12, 188, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8b93c';
  ctx.beginPath();
  ctx.moveTo(gx + 18, 188);
  ctx.lineTo(gx + 26, 190);
  ctx.lineTo(gx + 18, 192);
  ctx.closePath();
  ctx.fill();
  // cottage path marker (left)
  ctx.fillStyle = 'rgba(244,234,210,0.85)';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('the cottage', 24, 470);
}

function paintCottage(ctx, world) {
  // wooden walls + floor
  ctx.fillStyle = vgrad(ctx, 0, 0, 0, 540, [[0, PALETTE.wallWood], [1, PALETTE.wallDark]]);
  ctx.fillRect(0, 0, VIEW.width, 540);
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 2;
  for (let y = 60; y < 540; y += 72) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(VIEW.width, y);
    ctx.stroke();
  }
  ctx.fillStyle = PALETTE.floorWood;
  ctx.fillRect(0, 520, VIEW.width, 200);
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  for (let x = 0; x < VIEW.width; x += 90) ctx.fillRect(x, 560, 3, 160);
  // window with the storm outside
  ctx.fillStyle = '#1d2f45';
  rr(ctx, 520, 90, 240, 170, 10);
  ctx.fill();
  ctx.fillStyle = '#5b5470';
  ctx.fillRect(532, 102, 216, 70);
  ctx.fillStyle = '#2e4a63';
  ctx.fillRect(532, 172, 216, 76);
  ctx.strokeStyle = '#4a3220';
  ctx.lineWidth = 10;
  ctx.strokeRect(520, 90, 240, 170);
  ctx.beginPath();
  ctx.moveTo(640, 90);
  ctx.lineTo(640, 260);
  ctx.moveTo(520, 175);
  ctx.lineTo(760, 175);
  ctx.stroke();
  // bed with the keeper
  ctx.fillStyle = '#5a3a28';
  ctx.fillRect(150, 430, 260, 90);
  ctx.fillStyle = PALETTE.bedCloth;
  rr(ctx, 150, 380, 260, 70, 12);
  ctx.fill();
  ctx.fillStyle = '#e8c39a';
  ctx.beginPath();
  ctx.arc(196, 372, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8e8e8';
  ctx.beginPath();
  ctx.arc(196, 356, 26, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#1c1a22';
  ctx.beginPath();
  ctx.arc(188, 370, 2.5, 0, Math.PI * 2);
  ctx.arc(204, 370, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1c1a22';
  ctx.beginPath();
  ctx.arc(196, 380, 7, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  // bedside drawer
  ctx.fillStyle = '#6d4c33';
  ctx.fillRect(430, 440, 90, 82);
  ctx.fillStyle = '#8a6a45';
  ctx.fillRect(438, 452, 74, 28);
  ctx.fillStyle = '#c9a227';
  ctx.beginPath();
  ctx.arc(475, 466, 5, 0, Math.PI * 2);
  ctx.fill();
  // table with oil can
  ctx.fillStyle = '#5a3a28';
  ctx.fillRect(600, 470, 180, 16);
  ctx.fillRect(612, 486, 12, 40);
  ctx.fillRect(756, 486, 12, 40);
  if (!world.flags.oilTaken) {
    ctx.save();
    ctx.translate(690, 448);
    ctx.fillStyle = '#7a3b2e';
    rr(ctx, -22, -8, 44, 34, 6);
    ctx.fill();
    ctx.fillStyle = '#c9a227';
    ctx.fillRect(-6, -18, 12, 10);
    ctx.restore();
  }
  // chest
  ctx.fillStyle = '#4a3220';
  rr(ctx, 880, 448, 150, 76, 8);
  ctx.fill();
  ctx.fillStyle = '#6d4c33';
  rr(ctx, 880, 448, 150, 30, 8);
  ctx.fill();
  ctx.fillStyle = world.flags.chestOpen ? '#2e4a63' : '#c9a227';
  ctx.fillRect(946, 470, 18, 22);
  if (world.flags.chestOpen) {
    ctx.fillStyle = '#dfe9ee';
    ctx.beginPath();
    ctx.moveTo(900, 448);
    ctx.lineTo(1010, 448);
    ctx.lineTo(990, 420);
    ctx.lineTo(920, 420);
    ctx.closePath();
    ctx.fill();
  }
  // fireplace with fire
  ctx.fillStyle = '#3a3f52';
  ctx.fillRect(1060, 300, 150, 230);
  ctx.fillStyle = '#241f28';
  ctx.fillRect(1082, 420, 106, 100);
  const fl = 1 + Math.sin(world.time * 9) * 0.12 + Math.sin(world.time * 23) * 0.06;
  ctx.fillStyle = PALETTE.fireOrange;
  ctx.beginPath();
  ctx.moveTo(1100, 516);
  ctx.quadraticCurveTo(1110, 470 * fl, 1135, 452);
  ctx.quadraticCurveTo(1160, 470 * fl, 1170, 516);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.fireYellow;
  ctx.beginPath();
  ctx.moveTo(1116, 516);
  ctx.quadraticCurveTo(1124, 484 * fl, 1135, 472);
  ctx.quadraticCurveTo(1146, 484 * fl, 1154, 516);
  ctx.closePath();
  ctx.fill();
  const fireGlow = ctx.createRadialGradient(1135, 480, 8, 1135, 480, 120);
  fireGlow.addColorStop(0, 'rgba(255,154,60,0.35)');
  fireGlow.addColorStop(1, 'rgba(255,154,60,0)');
  ctx.fillStyle = fireGlow;
  ctx.fillRect(1010, 360, 250, 180);
  // matches on the mantel
  if (!world.flags.matchesTaken) {
    ctx.fillStyle = '#a33327';
    ctx.fillRect(1090, 292, 44, 18);
    ctx.fillStyle = '#f4ead2';
    ctx.fillRect(1096, 297, 32, 8);
  }
  // door (left)
  ctx.fillStyle = '#3a2a1e';
  rr(ctx, 24, 330, 96, 196, 6);
  ctx.fill();
  ctx.fillStyle = '#c9a227';
  ctx.beginPath();
  ctx.arc(104, 436, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(244,234,210,0.85)';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('outside →', 24, 320);
}

function paintLamp(ctx, world) {
  // round room walls
  ctx.fillStyle = vgrad(ctx, 0, 0, 0, 540, [[0, '#2a2e42'], [1, PALETTE.roomWall]]);
  ctx.fillRect(0, 0, VIEW.width, 540);
  ctx.fillStyle = '#7a5a3c';
  ctx.fillRect(0, 520, VIEW.width, 200);
  // round window (left) — the sea and the ship
  ctx.fillStyle = '#1d2f45';
  ctx.beginPath();
  ctx.arc(200, 250, 80, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2e4a63';
  ctx.beginPath();
  ctx.arc(200, 250, 70, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#cfe3e8';
  ctx.beginPath();
  ctx.moveTo(150, 268);
  ctx.quadraticCurveTo(200, 258, 250, 268);
  ctx.stroke();
  // the ship, close to the rocks
  ctx.fillStyle = '#14101c';
  ctx.beginPath();
  ctx.moveTo(168, 262);
  ctx.lineTo(232, 262);
  ctx.lineTo(222, 276);
  ctx.lineTo(178, 276);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(196, 232, 4, 32);
  ctx.fillStyle = '#e8b93c';
  ctx.fillRect(200, 236, 16, 10);
  ctx.strokeStyle = '#c9a227';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(200, 250, 80, 0, Math.PI * 2);
  ctx.stroke();
  // the great lens (centre)
  const dirty = !world.flags.lensClean;
  const cx = 640;
  const cy = 250;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = PALETTE.brassDark;
  ctx.beginPath();
  ctx.arc(0, 0, 132, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = dirty ? '#7d7468' : PALETTE.glass;
  ctx.beginPath();
  ctx.arc(0, 0, 118, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = dirty ? '#5d5648' : 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 3;
  for (let r = 24; r <= 118; r += 24) {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (let a = 0; a < 12; a += 1) {
    const ang = (a / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(ang) * 20, Math.sin(ang) * 20);
    ctx.lineTo(Math.cos(ang) * 116, Math.sin(ang) * 116);
    ctx.stroke();
  }
  if (!dirty) {
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath();
    ctx.ellipse(-38, -44, 26, 12, -0.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // lamp (below the lens)
  ctx.fillStyle = '#3a2f10';
  ctx.fillRect(600, 400, 80, 22);
  ctx.fillStyle = PALETTE.brass;
  ctx.beginPath();
  ctx.moveTo(612, 400);
  ctx.lineTo(668, 400);
  ctx.lineTo(660, 360);
  ctx.lineTo(620, 360);
  ctx.closePath();
  ctx.fill();
  if (world.flags.lampLit) {
    const glow = ctx.createRadialGradient(640, 372, 4, 640, 372, 90);
    glow.addColorStop(0, 'rgba(255,217,122,0.95)');
    glow.addColorStop(1, 'rgba(255,217,122,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(640, 372, 90, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.ellipse(640, 372, 12, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    // sweeping beam
    const ang = -0.5 + ((world.time * 0.35) % (Math.PI * 2));
    ctx.save();
    ctx.translate(640, 372);
    ctx.rotate(ang);
    const beam = ctx.createLinearGradient(0, 0, 560, 0);
    beam.addColorStop(0, 'rgba(255,217,122,0.5)');
    beam.addColorStop(1, 'rgba(255,217,122,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.lineTo(560, -90);
    ctx.lineTo(560, 90);
    ctx.lineTo(0, 12);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else {
    ctx.fillStyle = '#8a7a5a';
    ctx.beginPath();
    ctx.ellipse(640, 372, 10, 14, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // brass crank
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(985, 440, 34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(985, 440);
  ctx.lineTo(985, 396);
  ctx.stroke();
  ctx.fillStyle = PALETTE.brass;
  ctx.beginPath();
  ctx.arc(985, 392, 8, 0, Math.PI * 2);
  ctx.fill();
  // stairs down
  ctx.fillStyle = '#4a3220';
  for (let i = 0; i < 5; i += 1) {
    ctx.fillRect(1120 + i * 6, 470 + i * 12, 130 - i * 12, 10);
  }
}

// ------------------------------------------------------------ hotspot markers
function paintHotspots(ctx, world, view) {
  const t = world.time;
  for (const h of sceneHotspots(world)) {
    const s = h.shape;
    const ax = s.kind === 'rect' ? s.x + s.w / 2 : s.x;
    const ay = s.kind === 'rect' ? s.y + s.h / 2 : s.y;
    const pulse = 0.5 + 0.5 * Math.sin(t * 2.4 + ax * 0.01);
    const hovered = view.hover && view.hover.id === h.id;
    ctx.save();
    ctx.strokeStyle = hovered ? 'rgba(232,185,60,0.95)' : `rgba(232,185,60,${0.35 + pulse * 0.4})`;
    ctx.lineWidth = hovered ? 4 : 2.5;
    ctx.beginPath();
    ctx.arc(ax, ay, 16 + pulse * 5, 0, Math.PI * 2);
    ctx.stroke();
    // sparkle
    ctx.fillStyle = hovered ? '#ffd97a' : `rgba(255,217,122,${0.6 + pulse * 0.4})`;
    ctx.beginPath();
    ctx.moveTo(ax, ay - 9);
    ctx.quadraticCurveTo(ax + 2.5, ay - 2.5, ax + 9, ay);
    ctx.quadraticCurveTo(ax + 2.5, ay + 2.5, ax, ay + 9);
    ctx.quadraticCurveTo(ax - 2.5, ay + 2.5, ax - 9, ay);
    ctx.quadraticCurveTo(ax - 2.5, ay - 2.5, ax, ay - 9);
    ctx.fill();
    ctx.restore();
    if (hovered) {
      const label = hotspotLabel(world, h);
      ctx.font = 'bold 16px sans-serif';
      const w = ctx.measureText(label).width + 24;
      const lx = Math.max(8, Math.min(VIEW.width - w - 8, ax - w / 2));
      const ly = Math.max(52, ay - 52);
      ctx.fillStyle = 'rgba(20,16,28,0.92)';
      rr(ctx, lx, ly, w, 32, 8);
      ctx.fill();
      ctx.fillStyle = '#ffd97a';
      ctx.textAlign = 'center';
      ctx.fillText(label, lx + w / 2, ly + 22);
    }
  }
}

// ------------------------------------------------------------ UI
function drawTopBar(ctx, world) {
  ctx.fillStyle = 'rgba(20,16,28,0.82)';
  ctx.fillRect(0, 0, VIEW.width, UI.topBarH);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(SCENE_NAMES[world.scene], 18, 29);
  ctx.fillStyle = '#e8e0c8';
  ctx.font = '16px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(objective(world), VIEW.width - 18, 28);
  ctx.textAlign = 'left';
}

function drawDialogue(ctx, world) {
  const box = UI.dialogue;
  const line = world.dialogueShown;
  ctx.fillStyle = 'rgba(244,234,210,0.96)';
  rr(ctx, box.x, box.y, box.w, box.h, 12);
  ctx.fill();
  ctx.strokeStyle = '#8a6f4d';
  ctx.lineWidth = 2;
  ctx.stroke();
  if (!line) {
    ctx.fillStyle = '#6d5a40';
    ctx.font = 'italic 16px sans-serif';
    ctx.fillText('Click a glowing hotspot — Mara walks over and does the sensible thing.', box.x + 22, box.y + 52);
    return;
  }
  const shown = line.text.slice(0, Math.floor(world.dialogueChar));
  const whoColor = line.who === 'Keeper' ? '#7a4a2a' : line.who === 'Gull' ? '#4a6a7a' : '#2e5238';
  ctx.fillStyle = whoColor;
  ctx.font = 'bold 17px sans-serif';
  ctx.fillText(line.who, box.x + 22, box.y + 28);
  ctx.fillStyle = '#1c1a22';
  ctx.font = '18px sans-serif';
  const lines = wrapText(ctx, shown, box.w - 44);
  lines.slice(0, 2).forEach((ln, i) => ctx.fillText(ln, box.x + 22, box.y + 56 + i * 24));
  if (world.dialogueChar >= line.text.length) {
    ctx.fillStyle = '#8a6f4d';
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(world.dialogue.length > 0 ? 'click ▼' : 'click ✓', box.x + box.w - 16, box.y + box.h - 12);
    ctx.textAlign = 'left';
  }
}

function drawInventory(ctx, world, view) {
  const bar = UI.inventory;
  ctx.fillStyle = 'rgba(20,16,28,0.88)';
  rr(ctx, bar.x, bar.y, bar.w, bar.h, 12);
  ctx.fill();
  ctx.fillStyle = '#e8b93c';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('PACK', bar.x + 14, bar.y + 24);
  const rects = slotRects();
  world.inventory.forEach((itemId, i) => {
    const r = rects[i];
    const selected = world.selected === itemId;
    ctx.fillStyle = selected ? 'rgba(232,185,60,0.35)' : 'rgba(244,234,210,0.12)';
    rr(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    ctx.strokeStyle = selected ? '#ffd97a' : 'rgba(244,234,210,0.4)';
    ctx.lineWidth = selected ? 3 : 1.5;
    ctx.stroke();
    drawItemIcon(ctx, itemId, r.x + 6, r.y + 6, r.w - 12);
  });
  for (let i = world.inventory.length; i < 4; i += 1) {
    const r = rects[i];
    ctx.strokeStyle = 'rgba(244,234,210,0.18)';
    ctx.lineWidth = 1.5;
    rr(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.stroke();
  }
  // selected item name / hint
  const hint = world.selected
    ? `${ITEMS[world.selected].name} — ${ITEMS[world.selected].blurb}`
    : 'Click an item to pick it up in hand, then click a hotspot to use it.';
  ctx.fillStyle = '#e8e0c8';
  ctx.font = '15px sans-serif';
  const hintX = bar.x + 14 + 4 * (UI.slot + UI.slotGap) + 16;
  const hintLines = wrapText(ctx, hint, bar.w - (hintX - bar.x) - 20);
  hintLines.slice(0, 2).forEach((ln, i) => ctx.fillText(ln, hintX, bar.y + 32 + i * 20));
  // hover name
  if (view.hoverItem) {
    ctx.fillStyle = '#ffd97a';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText(ITEMS[view.hoverItem].name, bar.x + 14, bar.y + 62);
  }
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(12,10,20,0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = '#f4ead2';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('The Last Lighthouse', VIEW.width / 2, 250);
  ctx.fillStyle = '#e8b93c';
  ctx.font = 'italic 24px Georgia, serif';
  ctx.fillText('a point-and-click adventure', VIEW.width / 2, 296);
  ctx.fillStyle = '#e8e0c8';
  ctx.font = '18px sans-serif';
  ctx.fillText('The lamp is out. The ship comes tonight. Light it — before the rocks find her.', VIEW.width / 2, 360);
  const pulse = 0.6 + 0.4 * Math.sin(world.time * 3);
  ctx.fillStyle = `rgba(255,217,122,${pulse})`;
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('— click to begin —', VIEW.width / 2, 440);
  ctx.fillStyle = 'rgba(232,224,200,0.75)';
  ctx.font = '15px sans-serif';
  ctx.fillText('Mouse: walk & use · 1–4: pick an item · Space: talk · M: sound · R: restart', VIEW.width / 2, 500);
  ctx.textAlign = 'left';
}

function drawWin(ctx, world) {
  ctx.fillStyle = 'rgba(12,10,20,0.66)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = '#f4ead2';
  rr(ctx, 340, 190, 600, 300, 16);
  ctx.fill();
  ctx.strokeStyle = '#c9a227';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#2e5238';
  ctx.font = 'bold 40px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('The light is lit!', VIEW.width / 2, 268);
  ctx.fillStyle = '#1c1a22';
  ctx.font = '19px sans-serif';
  ctx.fillText('The beam sweeps the black water —', VIEW.width / 2, 316);
  ctx.fillText('and the ship turns, safe, toward the harbour lights.', VIEW.width / 2, 344);
  const secs = Math.max(0, Math.round(world.time - world.startTime));
  ctx.fillStyle = '#6d5a40';
  ctx.font = '16px sans-serif';
  ctx.fillText(`Finished in ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')} · ${world.moves} moves`, VIEW.width / 2, 392);
  const pulse = 0.6 + 0.4 * Math.sin(world.time * 3);
  ctx.fillStyle = `rgba(46,82,56,${pulse})`;
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('— click here, or press R, to play again —', VIEW.width / 2, 448);
  ctx.textAlign = 'left';
}

// ------------------------------------------------------------ main render
export function render(ctx, world, view) {
  const cw = view.canvasW;
  const ch = view.canvasH;
  ctx.save();
  ctx.clearRect(0, 0, cw, ch);
  ctx.fillStyle = '#14101c';
  ctx.fillRect(0, 0, cw, ch);
  const scale = Math.min(cw / VIEW.width, ch / VIEW.height);
  const ox = (cw - VIEW.width * scale) / 2;
  const oy = (ch - VIEW.height * scale) / 2;
  ctx.translate(ox, oy);
  ctx.scale(scale, scale);
  if (world.scene === 'cliff') paintCliff(ctx, world);
  else if (world.scene === 'cottage') paintCottage(ctx, world);
  else paintLamp(ctx, world);
  drawMara(ctx, world);
  paintHotspots(ctx, world, view);
  drawTopBar(ctx, world);
  drawDialogue(ctx, world);
  drawInventory(ctx, world, view);
  if (!world.started) drawTitle(ctx, world);
  if (world.flags.won && !world.dialogueShown && world.dialogue.length === 0) drawWin(ctx, world);
  ctx.restore();
  return { scale, ox, oy };
}

/** Convert a canvas pixel to virtual stage coordinates. */
export function toVirtual(view, px, py) {
  const { scale, ox, oy } = view.fit;
  return { x: (px - ox) / scale, y: (py - oy) / scale };
}
