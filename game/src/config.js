// The Last Lighthouse — static data: canvas size, scenes, hotspots, items,
// dialogue lines and the objective ladder. No logic lives here; world.js
// decides what a click does, render.js decides how it looks.

export const VIEW_W = 853;
export const VIEW_H = 480;

// Layout bands (virtual pixels).
export const TOP_BAR_H = 28;      // scene name + objective
export const SCENE_TOP = 28;
export const SCENE_BOTTOM = 360;  // ground / floor band ends here
export const DIALOGUE = { x: 16, y: 364, w: 821, h: 64 };
export const PACK = { x: 16, y: 432, w: 821, h: 44 };
export const PACK_SLOTS = 4;
export const SLOT = { x: 78, y: 436, w: 40, h: 36, gap: 8 };

// Where Mara stands when a scene opens (feet position).
export const SCENE_START = {
  cliff: { x: 400, y: 302 },
  cottage: { x: 400, y: 332 },
  lamp: { x: 380, y: 346 },
};

export const SCENE_NAMES = {
  cliff: 'Cliff Path',
  cottage: "Keeper's Cottage",
  lamp: 'Lamp Room',
};

// The objective line, one per puzzle stage. The stage is derived from the
// flags in world.js; the last line is the win line.
export const OBJECTIVES = [
  'Talk to the keeper in the cottage.',
  'Find the brass key — the keeper said: the bedside drawer.',
  'Unlock the chest with the brass key.',
  'Take the oil from the table.',
  'Take the matches from the fireplace.',
  'Unlock the tower door with the brass key.',
  'Climb to the lamp room.',
  'Clean the great lens with the cloth.',
  'Fill the lamp with oil.',
  'Light the lamp with a match.',
  'The light is lit. The ship is safe.',
];

// Items. `slot` is the pack slot an item lands in (kept in pickup order).
export const ITEMS = {
  key: { id: 'key', name: 'brass key', short: 'Key' },
  cloth: { id: 'cloth', name: 'cloth', short: 'Cloth' },
  oil: { id: 'oil', name: 'oil', short: 'Oil' },
  matches: { id: 'matches', name: 'matches', short: 'Matches' },
};

// Hotspots. `rect` is the clickable box in virtual pixels, `walkX` is where
// Mara stops to act, `needs` is the item the hotspot wants (null = bare
// hands / talk / look), `label` is the floating caption.
export const HOTSPOTS = {
  cliff: [
    { id: 'cottage', label: 'the cottage', rect: { x: 6, y: 252, w: 66, h: 58 }, walkX: 44, needs: null },
    { id: 'boat', label: 'the rowboat', rect: { x: 88, y: 282, w: 104, h: 34 }, walkX: 140, needs: null },
    { id: 'gull', label: 'the gull', rect: { x: 296, y: 72, w: 48, h: 36 }, walkX: 320, needs: null },
    { id: 'tower', label: 'the lighthouse', rect: { x: 612, y: 148, w: 100, h: 164 }, walkX: 660, needs: null },
  ],
  cottage: [
    { id: 'outside', label: 'outside', rect: { x: 8, y: 228, w: 56, h: 112 }, walkX: 38, needs: null },
    { id: 'keeper', label: 'the keeper', rect: { x: 92, y: 212, w: 116, h: 96 }, walkX: 150, needs: null },
    { id: 'drawer', label: 'the drawer', rect: { x: 232, y: 272, w: 58, h: 56 }, walkX: 262, needs: null },
    { id: 'table', label: 'the table', rect: { x: 384, y: 268, w: 96, h: 58 }, walkX: 432, needs: null },
    { id: 'chest', label: 'the chest', rect: { x: 540, y: 282, w: 98, h: 52 }, walkX: 590, needs: 'key' },
    { id: 'fireplace', label: 'the fireplace', rect: { x: 656, y: 202, w: 86, h: 132 }, walkX: 700, needs: null, labelBelow: true },
    { id: 'door', label: 'the tower door', rect: { x: 756, y: 218, w: 72, h: 116 }, walkX: 792, needs: 'key' },
  ],
  lamp: [
    { id: 'window', label: 'the round window', rect: { x: 58, y: 106, w: 132, h: 132 }, walkX: 124, needs: null },
    { id: 'lens', label: 'the great lens', rect: { x: 326, y: 86, w: 204, h: 214 }, walkX: 428, needs: 'cloth' },
    { id: 'lamp', label: 'the oil lamp', rect: { x: 606, y: 238, w: 92, h: 94 }, walkX: 652, needs: null },
    { id: 'stairs', label: 'the stairs down', rect: { x: 748, y: 288, w: 78, h: 58 }, walkX: 786, needs: null },
  ],
};

// Every line anybody says. `speaker` is shown above the line.
export const LINES = {
  intro: {
    speaker: 'Mara',
    text: 'The lamp is out, and the ship comes tonight. Key, oil, matches — then the tower.',
  },
  keeperFirst: {
    speaker: 'Keeper',
    text: 'Key, oil, matches, cloth. Then the tower, child — before the rocks find her.',
  },
  keeperAgain: {
    speaker: 'Keeper',
    text: 'The drawer by my bed. The key is in it. Hurry, Mara — the tide will not wait.',
  },
  drawerTooSoon: {
    speaker: 'Mara',
    text: 'The keeper should tell me where things are first. Talk to him before I go digging.',
  },
  drawerKey: {
    speaker: 'Mara',
    text: 'The brass key — cold and heavy. It opens the chest and the tower door.',
  },
  drawerEmpty: {
    speaker: 'Mara',
    text: 'Nothing left in the drawer but dust and a bent nail.',
  },
  chestLocked: {
    speaker: 'Mara',
    text: 'Locked tight. The chest needs the brass key.',
  },
  chestOpen: {
    speaker: 'Mara',
    text: 'A soft cloth, folded neat — for the great lens. The keeper wraps it like treasure.',
  },
  chestEmpty: {
    speaker: 'Mara',
    text: 'Empty now, just the smell of cedar.',
  },
  tableOil: {
    speaker: 'Mara',
    text: 'The oil can — full to the brim. The lamp drinks a lot on a storm night.',
  },
  tableEmpty: {
    speaker: 'Mara',
    text: 'Just crumbs and a cold cup of tea.',
  },
  fireplaceMatches: {
    speaker: 'Mara',
    text: 'Matches, dry in their tin. One strike should do it.',
  },
  fireplaceEmpty: {
    speaker: 'Mara',
    text: 'The fire is banked low. It will keep till morning.',
  },
  doorLocked: {
    speaker: 'Mara',
    text: 'The tower door is locked. It needs the brass key.',
  },
  doorUnlock: {
    speaker: 'Mara',
    text: 'The key turns. The tower door stands open — up the winding stair.',
  },
  doorEnter: {
    speaker: 'Mara',
    text: 'Up the winding stair, two steps at a time.',
  },
  lensDirty: {
    speaker: 'Mara',
    text: 'The great lens is grey with salt and soot. It needs a soft cloth — gently.',
  },
  lensClean: {
    speaker: 'Mara',
    text: 'The glass clears, ring by ring, until it shines like a held breath.',
  },
  lampDry: {
    speaker: 'Mara',
    text: 'The lamp is dry. It needs oil before a match will help.',
  },
  lampFuel: {
    speaker: 'Mara',
    text: 'Oil glugs into the lamp. Now it needs a match.',
  },
  lampFull: {
    speaker: 'Mara',
    text: 'The lamp is full of oil. It needs a match.',
  },
  lampLit: {
    speaker: 'Mara',
    text: 'The light catches — and the beam sweeps the black water. The ship turns, safe, toward the harbour.',
  },
  gull: {
    speaker: 'Mara',
    text: 'A gull screams over the rocks. Even the birds know the lamp is out.',
  },
  boat: {
    speaker: 'Mara',
    text: 'The rowboat bobs below the cliff. No one rows out on a night like this.',
  },
  tower: {
    speaker: 'Mara',
    text: 'The tower stands dark. The lamp room is up there — through the cottage.',
  },
  windowShip: {
    speaker: 'Mara',
    text: 'Through the round glass: the ship, close to the rocks. Hurry.',
  },
  windowLit: {
    speaker: 'Mara',
    text: 'Through the round glass: the ship turns away from the rocks. She is safe.',
  },
  stairsDown: {
    speaker: 'Mara',
    text: 'Down the stair, back to the warm cottage.',
  },
  cottageEnter: {
    speaker: 'Mara',
    text: 'Inside: peat smoke, and the keeper coughing in his bed.',
  },
  outsideBack: {
    speaker: 'Mara',
    text: 'Cold air, salt wind. The tower waits.',
  },
};

// Wrong-item refusal. {item} is what Mara is holding, {need} is the item
// name the hotspot actually wants; both are filled in by world.js.
export function wrongItemLine(itemName, needName) {
  return {
    speaker: 'Mara',
    text: `That won't work here. This needs the ${needName} — not the ${itemName}.`,
  };
}
