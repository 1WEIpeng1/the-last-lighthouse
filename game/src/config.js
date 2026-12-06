// The Last Lighthouse — a point-and-click adventure.
// Config: virtual stage, palette, items, dialogue and the hotspot tables
// that drive every scene. All art is drawn in code (render.js); no assets
// are loaded over the network.

export const VIEW = { width: 1280, height: 720 };
export const GROUND_Y = 520; // virtual y of the floor / path Mara walks on

export const PALETTE = {
  // cliff / storm sea
  skyTop: '#2c2a4a',
  skyMid: '#5b5470',
  skyLow: '#8a6f6a',
  seaDeep: '#1d2f45',
  seaMid: '#2e4a63',
  seaFoam: '#cfe3e8',
  cliffRock: '#4a3f3a',
  cliffTop: '#6b5b4e',
  towerStone: '#d8cbb2',
  towerBand: '#8a4a3c',
  towerRoof: '#2e2a33',
  lampGlow: '#ffd97a',
  // cottage
  wallWood: '#6d4c33',
  wallDark: '#4a3220',
  floorWood: '#7a5a3c',
  fireOrange: '#ff9a3c',
  fireYellow: '#ffd76a',
  bedCloth: '#7a4a5a',
  // lamp room
  roomWall: '#3a3f52',
  brass: '#c9a227',
  brassDark: '#8a6d1f',
  glass: '#bfe3ea',
  // character / ui
  maraCloak: '#3f6b4f',
  maraHood: '#2e5238',
  maraSkin: '#e8c39a',
  ink: '#1c1a22',
  paper: '#f4ead2',
  gold: '#e8b93c',
};

// ---------------------------------------------------------------- items
export const ITEMS = {
  key: {
    id: 'key',
    name: 'Brass Key',
    blurb: 'Heavy, warm from the drawer. It fits the lighthouse door — and the old chest.',
  },
  cloth: {
    id: 'cloth',
    name: 'Lens Cloth',
    blurb: 'Soft, oil-stained linen. Just right for the great lens.',
  },
  oil: {
    id: 'oil',
    name: 'Oil Can',
    blurb: 'Lamp oil, almost full. The lamp drinks it gladly.',
  },
  matches: {
    id: 'matches',
    name: 'Matches',
    blurb: 'A box of matches, dry as bone. One spark is all the lamp needs.',
  },
};

// ---------------------------------------------------------------- dialogue
// Lines are { who, text }. `who` is 'Mara' (narration / thought), 'Keeper'
// or 'Gull'. The dialogue box shows them in order.
export const LINES = {
  intro: [
    { who: 'Mara', text: 'The lamp is out. The ship comes tonight, and the keeper is too ill to climb the tower.' },
    { who: 'Mara', text: 'I have to light it myself. First — the cottage. The keeper will know what I need.' },
  ],
  keeperFirst: [
    { who: 'Keeper', text: 'Mara… you came. Good. Listen, child, there is not much time.' },
    { who: 'Keeper', text: 'The brass key is in the bedside drawer. The oil can is on the table. Matches on the mantel.' },
    { who: 'Keeper', text: 'The lens is filthy — clean it with the cloth in my chest, or the light will scatter.' },
    { who: 'Keeper', text: 'Oil the lamp. Then strike a match. The sea does the rest.' },
  ],
  keeperAgain: [
    { who: 'Keeper', text: 'Key, oil, matches, cloth. Then the tower, child. The ship is counting on you.' },
  ],
  doorLocked: [
    { who: 'Mara', text: 'Locked. The keeper keeps the key in his cottage — the bedside drawer, he said.' },
  ],
  doorUnlocked: [
    { who: 'Mara', text: 'The key turns. The tower door swings open — salt air and dark stairs.' },
  ],
  drawerEmpty: [
    { who: 'Mara', text: 'The drawer is empty now. Just dust and an old sea chart.' },
  ],
  gotKey: [
    { who: 'Mara', text: 'The brass key. Heavy, warm. This opens the lighthouse door — and the keeper’s chest.' },
  ],
  chestLocked: [
    { who: 'Mara', text: 'Locked tight. The brass key should fit this too.' },
  ],
  chestOpen: [
    { who: 'Mara', text: 'The lens cloth — soft linen, smelling faintly of oil. The keeper kept it safe for years.' },
  ],
  chestEmpty: [
    { who: 'Mara', text: 'Only the keeper’s logbook now. “The light is the promise,” he wrote.' },
  ],
  gotOil: [
    { who: 'Mara', text: 'The oil can, almost full. Enough for one long, bright night.' },
  ],
  gotMatches: [
    { who: 'Mara', text: 'Matches, dry as bone. One spark is all the lamp needs.' },
  ],
  boat: [
    { who: 'Mara', text: 'The old rowboat. No time for the sea today — the ship comes to us tonight.' },
  ],
  gull: [
    { who: 'Gull', text: 'Kree! Kree! The storm is coming — the lamp must burn tonight!' },
    { who: 'Mara', text: 'Even the gull knows. Light the lamp, before the rocks find the ship.' },
  ],
  sign: [
    { who: 'Mara', text: '“LIGHTHOUSE — 40 STEPS. COTTAGE — THIS WAY.” The keeper painted it himself.' },
  ],
  lensDirty: [
    { who: 'Mara', text: 'The great lens is grey with salt and soot. No light could shine through this.' },
  ],
  lensClean: [
    { who: 'Mara', text: 'The cloth sweeps the salt away — the lens wakes, bright as a held sun.' },
  ],
  lampEmpty: [
    { who: 'Mara', text: 'The lamp is dry. It needs oil first — the can from the cottage table.' },
  ],
  lampFilled: [
    { who: 'Mara', text: 'Oil glugs into the lamp. The wick drinks it in. Now — a spark.' },
  ],
  lampLit: [
    { who: 'Mara', text: 'The match kisses the wick — and the night catches fire. The beam turns, slow and sure.' },
  ],
  crank: [
    { who: 'Mara', text: 'The crank that turns the lens. It still works — the keeper oiled it every spring.' },
  ],
  window: [
    { who: 'Mara', text: 'Through the glass: the ship, close to the rocks now. Light the lamp. Quickly.' },
  ],
  useWrong: [
    { who: 'Mara', text: 'That won’t help here.' },
  ],
  // Contextual wrong-item hints: when Mara tries an item on the wrong
  // puzzle hotspot, she says what that hotspot actually needs instead of
  // the generic refusal above. (world.js picks these in interact().)
  useWrongFor: {
    chest: [
      { who: 'Mara', text: 'The chest is locked — the brass key is what opens it, not this.' },
    ],
    door: [
      { who: 'Mara', text: 'The door wants the brass key. This is not it.' },
    ],
    lens: [
      { who: 'Mara', text: 'The lens needs a soft cloth, not this. The keeper keeps one in his chest.' },
    ],
    lamp: [
      { who: 'Mara', text: 'The lamp drinks oil first, then takes a match. This is neither.' },
    ],
  },
  needClothFirst: [
    { who: 'Mara', text: 'The lens is filthy — the light would scatter. Clean it first, with the keeper’s cloth.' },
  ],
  needOilFirst: [
    { who: 'Mara', text: 'The lamp is dry. Fill it with oil before striking a match.' },
  ],
  win: [
    { who: 'Mara', text: 'The beam sweeps the black water — and the ship turns, safe, toward the harbour lights.' },
    { who: 'Keeper', text: '…I can see it from my window, child. The light is the promise. You kept it.' },
  ],
};

// ---------------------------------------------------------------- hotspots
// A hotspot is { id, scene, shape, label, standX, use }.
// shape: { kind: 'rect', x, y, w, h } or { kind: 'circle', x, y, r }.
// `use` names the interaction in world.js. standX is where Mara walks to.
export const HOTSPOTS = [
  // ---- Cliff Path ----
  { id: 'door', scene: 'cliff', shape: { kind: 'rect', x: 905, y: 300, w: 110, h: 220 }, label: 'Lighthouse Door', standX: 880 },
  { id: 'boat', scene: 'cliff', shape: { kind: 'rect', x: 120, y: 455, w: 220, h: 75 }, label: 'Old Rowboat', standX: 250 },
  { id: 'gull', scene: 'cliff', shape: { kind: 'circle', x: 430, y: 185, r: 42 }, label: 'Seagull', standX: 430 },
  { id: 'sign', scene: 'cliff', shape: { kind: 'rect', x: 610, y: 420, w: 70, h: 110 }, label: 'Signpost', standX: 640 },
  { id: 'toCottage', scene: 'cliff', shape: { kind: 'rect', x: 20, y: 430, w: 110, h: 100 }, label: 'To the Cottage', standX: 90 },
  // ---- Keeper's Cottage ----
  { id: 'keeper', scene: 'cottage', shape: { kind: 'rect', x: 170, y: 330, w: 230, h: 190 }, label: 'Talk to the Keeper', standX: 400 },
  { id: 'drawer', scene: 'cottage', shape: { kind: 'rect', x: 430, y: 430, w: 90, h: 90 }, label: 'Bedside Drawer', standX: 470 },
  { id: 'table', scene: 'cottage', shape: { kind: 'rect', x: 600, y: 380, w: 180, h: 150 }, label: 'Table — Oil Can', standX: 680 },
  { id: 'chest', scene: 'cottage', shape: { kind: 'rect', x: 880, y: 455, w: 150, h: 75 }, label: 'Wooden Chest', standX: 900 },
  { id: 'fireplace', scene: 'cottage', shape: { kind: 'rect', x: 1060, y: 300, w: 150, h: 230 }, label: 'Fireplace — Matches', standX: 1030 },
  { id: 'toCliff', scene: 'cottage', shape: { kind: 'rect', x: 20, y: 330, w: 100, h: 200 }, label: 'Outside — Cliff Path', standX: 90 },
  // ---- Lamp Room ----
  { id: 'lens', scene: 'lamp', shape: { kind: 'circle', x: 640, y: 250, r: 130 }, label: 'The Great Lens', standX: 640 },
  { id: 'lamp', scene: 'lamp', shape: { kind: 'rect', x: 585, y: 400, w: 110, h: 110 }, label: 'The Lamp', standX: 640 },
  { id: 'crank', scene: 'lamp', shape: { kind: 'rect', x: 940, y: 400, w: 90, h: 130 }, label: 'Brass Crank', standX: 930 },
  { id: 'window', scene: 'lamp', shape: { kind: 'circle', x: 200, y: 250, r: 80 }, label: 'Round Window', standX: 260 },
  { id: 'stairs', scene: 'lamp', shape: { kind: 'rect', x: 1120, y: 420, w: 120, h: 110 }, label: 'Stairs Down', standX: 1090 },
];

export const SCENE_NAMES = {
  cliff: 'Cliff Path',
  cottage: "Keeper's Cottage",
  lamp: 'Lamp Room',
};

export const OBJECTIVE = {
  start: 'The lamp is out. Ask the keeper in the cottage what you need.',
  key: 'Find the brass key — the keeper said: the bedside drawer.',
  chest: 'The chest needs the brass key. Inside: the lens cloth.',
  supplies: 'Gather the oil can and the matches, then unlock the tower.',
  tower: 'Unlock the lighthouse door and climb to the lamp room.',
  lens: 'Clean the great lens with the cloth.',
  oil: 'Fill the lamp with oil.',
  light: 'Strike a match — light the lamp!',
  done: 'The light is lit. The ship is safe.',
};
