// Emberfall Vale — world data: one hand-laid valley you can cross on foot
// or by trike. Biomes, a river, roads, villages, landmarks, people,
// creatures and the quest chain all live here; rendering only reads it.

export const WORLD = { w: 3600, h: 2600 };

// Deterministic scatter so every visit (and every screenshot) is the same vale.
export function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// The river S-curves from the snowy north down to Lake Lumen in the south.
export const RIVER = [
  [2050, -60], [1980, 320], [2140, 640], [2260, 980], [2180, 1330],
  [2050, 1640], [1980, 1960], [1900, 2280], [1860, 2660],
];
export const LAKE = { x: 1560, y: 2240, rx: 430, ry: 250 };

// Roads: the courier route threads every landmark together.
export const ROADS = [
  // Lanternwick village -> windmill -> stone bridge -> lighthouse shore
  [[620, 1500], [980, 1380], [1330, 1240], [1680, 1180], [2050, 1210], [2380, 1260], [2720, 1420], [2980, 1680]],
  // Village -> Ember Shrine (north-east climb)
  [[700, 1420], [1050, 1080], [1420, 780], [1830, 560], [2260, 430], [2620, 380]],
  // Village -> observatory -> desert arch
  [[760, 1600], [1180, 1760], [1520, 1980], [2050, 2050], [2560, 1980], [3060, 2050], [3320, 1900]],
  // Lake shore path
  [[980, 1900], [1240, 2080], [1560, 2160], [1900, 2100]],
];

export const LANDMARKS = [
  { id: 'clocktower', name: 'Lanternwick Clocktower', x: 620, y: 1330, kind: 'clocktower' },
  { id: 'windmill', name: 'Old Bram Windmill', x: 1330, y: 1120, kind: 'windmill' },
  { id: 'bridge', name: 'Stone Bridge', x: 2150, y: 1210, kind: 'bridge' },
  { id: 'lighthouse', name: 'Lake Lumen Lighthouse', x: 2980, y: 1560, kind: 'lighthouse' },
  { id: 'shrine', name: 'Ember Shrine', x: 2680, y: 360, kind: 'shrine' },
  { id: 'observatory', name: 'Starwatch Observatory', x: 1520, y: 1880, kind: 'observatory' },
  { id: 'arch', name: 'Sun Arch', x: 3320, y: 1820, kind: 'arch' },
  { id: 'falls', name: 'Mistfall', x: 1980, y: 300, kind: 'falls' },
];

export const HOUSES = [
  // Lanternwick village around the plaza
  [430, 1420, 0], [520, 1560, 1], [760, 1460, 2], [840, 1600, 0], [470, 1680, 2],
  [700, 1720, 1], [900, 1420, 1], [360, 1580, 1],
  // Millbrook hamlet by the windmill
  [1180, 1280, 2], [1470, 1300, 0], [1240, 1420, 1],
  // Shore cottages near the lighthouse
  [2820, 1760, 1], [3120, 1780, 0], [2960, 1900, 2],
  // Desert outpost
  [3160, 2140, 2], [2980, 2240, 0],
];

export const NPCS = [
  { id: 'mira', name: 'Mira the Postmistress', x: 660, y: 1500, color: '#e4572e', hat: '#f2c14e',
    lines: ['The Festival of Embers is tonight, courier!', 'Gather 3 ember seeds from the meadow, then ride the route east.'] },
  { id: 'bram', name: 'Old Bram', x: 1380, y: 1200, color: '#5b8e7d', hat: '#8a5a44',
    lines: ['My mill sails turn again — thank you!', 'Take the trike over Stone Bridge and light the lighthouse.'] },
  { id: 'wren', name: 'Wren the Keeper', x: 2920, y: 1640, color: '#3e6fb0', hat: '#e8e3d9',
    lines: ['The beacon drinks ember-light and throws it home.', 'Now climb to the Ember Shrine — thorn sprites nest there.'] },
  { id: 'sable', name: 'Sable the Stargazer', x: 1580, y: 1960, color: '#6c4ab6', hat: '#2e2a4f',
    lines: ['I charted every roof in the vale from this dome.', 'Press M for the full map — the gold route is yours.'] },
  { id: 'pip', name: 'Pip', x: 560, y: 1620, color: '#f2c14e', hat: '#e4572e',
    lines: ['I hid moonpetals all over the vale. 12 of them!', 'Find them all and you are officially the best courier ever.'] },
  { id: 'una', name: 'Una the Fisher', x: 1240, y: 2100, color: '#2a9d8f', hat: '#f4f1de',
    lines: ['Lake Lumen is calmest at dusk.', 'You can wade the shallows, but the trike hates deep water.'] },
];

// Quest chain: each step names its target so the map, minimap and beacon
// can all point the same way. The whole vale is the route.
export const QUESTS = [
  { title: 'Talk to Mira in Lanternwick', target: 'mira', kind: 'talk' },
  { title: 'Gather ember seeds in the meadow', target: null, kind: 'seeds', need: 3 },
  { title: 'Deliver the seeds to Old Bram at the windmill', target: 'bram', kind: 'talk' },
  { title: 'Ride east, cross Stone Bridge, light the lighthouse', target: 'lighthouse', kind: 'reach' },
  { title: 'Clear the thorn sprites at the Ember Shrine', target: 'shrine', kind: 'sprites', need: 3 },
  { title: 'Bring the ember home to the Clocktower', target: 'clocktower', kind: 'reach' },
  { title: 'The Festival of Embers — free roam!', target: null, kind: 'done' },
];

export function distToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
  const cx = ax + t * dx, cy = ay + t * dy;
  return Math.hypot(px - cx, py - cy);
}

export function distToPolyline(px, py, line) {
  let best = 1e9;
  for (let i = 0; i < line.length - 1; i++) {
    best = Math.min(best, distToSegment(px, py, line[i][0], line[i][1], line[i + 1][0], line[i + 1][1]));
  }
  return best;
}

// Biome at a point: snow north, desert east, forest west, meadow heart.
export function biomeAt(x, y) {
  const lakeD = ((x - LAKE.x) / LAKE.rx) ** 2 + ((y - LAKE.y) / LAKE.ry) ** 2;
  if (lakeD < 1) return 'lake';
  if (distToPolyline(x, y, RIVER) < 52) return 'river';
  if (y < 430 - Math.sin(x / 420) * 90) return 'snow';
  if (x > 2920 + Math.sin(y / 380) * 120) return 'desert';
  if (x < 820 && y < 1250) return 'forest';
  if (x > 2350 && y < 900) return 'pine';
  return 'meadow';
}

export function isWater(x, y) {
  const b = biomeAt(x, y);
  return b === 'lake' || b === 'river';
}

// The stone bridge deck crosses the river on the east road.
export function onBridge(x, y) {
  return Math.abs(y - 1210) < 46 && x > 1980 && x < 2330;
}

// Scatter trees, rocks, flowers, seeds, moonpetals and sprites once.
export function buildScatter() {
  const rng = makeRng(20261224);
  const trees = [], rocks = [], flowers = [], tufts = [], cacti = [];
  for (let i = 0; i < 2600; i++) {
    const x = rng() * WORLD.w, y = rng() * WORLD.h;
    const b = biomeAt(x, y);
    if (b === 'lake' || b === 'river') continue;
    if (ROADS.some((r) => distToPolyline(x, y, r) < 34)) continue;
    // Keep plazas, doorsteps and landmark aprons clear of trees and rocks.
    if (Math.hypot(x - 640, y - 1540) < 250) continue;
    if (HOUSES.some(([hx, hy]) => Math.hypot(x - hx, y - hy) < 105)) continue;
    if (LANDMARKS.some((l) => Math.hypot(x - l.x, y - l.y) < 150)) continue;
    const r = rng();
    if (b === 'desert' && r < 0.22) cacti.push({ x, y, s: 0.55 + rng() * 0.5, arm: rng() < 0.7 });
    else if ((b === 'forest' || b === 'pine') && r < 0.72) trees.push({ x, y, s: 0.8 + rng() * 0.7, pine: b === 'pine' || rng() < 0.4, hue: rng() });
    else if (b === 'meadow' && r < 0.16) trees.push({ x, y, s: 0.75 + rng() * 0.6, pine: false, hue: rng() });
    else if (r < 0.30) rocks.push({ x, y, s: 0.5 + rng() * 1.1, seed: rng() * 9 });
    else if (b === 'meadow' && r < 0.62) flowers.push({ x, y, c: ['#ff8fab', '#ffd166', '#c77dff', '#ffffff'][i % 4] });
    else tufts.push({ x, y, seed: rng() * 9, dry: b === 'desert' || b === 'snow' });
  }
  // Ember seeds glow in the meadow south of the village.
  const seeds = [[820, 1860], [1040, 1700], [560, 1960], [1220, 1560], [920, 2050]]
    .map(([x, y], i) => ({ id: i, x, y, taken: false }));
  // Pip's twelve hidden moonpetals, one near every corner of the vale.
  const petalSpots = [[300, 300], [1700, 240], [3300, 420], [250, 1150], [2150, 1210],
    [3050, 1250], [420, 2350], [1560, 2240], [3380, 2350], [2680, 360], [1330, 1120], [3320, 1820]];
  const petals = petalSpots.map(([x, y], i) => ({ id: i, x: x + 40, y: y + 55, taken: false }));
  const sprites = [];
  const spriteHomes = [[2560, 470], [2800, 300], [2660, 560], [1100, 900], [2400, 1750], [900, 600]];
  spriteHomes.forEach(([x, y], i) => sprites.push({
    id: i, x, y, homeX: x, homeY: y, hp: 3, alive: true, phase: rng() * 6.28, hitT: 0,
  }));
  const butterflies = Array.from({ length: 26 }, () => ({
    x: 300 + rng() * 3000, y: 500 + rng() * 1800, phase: rng() * 6.28,
    c: ['#ffb703', '#ff8fab', '#90e0ef'][Math.floor(rng() * 3)],
  }));
  // A small flock grazes the meadow south-west of Lanternwick, and three
  // ducks drift Lake Lumen — the vale is inhabited, not just decorated.
  const sheep = [[300, 1795], [415, 1835], [215, 1845], [505, 1785], [350, 1745], [1150, 1765], [1250, 1815]]
    .map(([x, y], i) => ({ homeX: x, homeY: y, phase: i * 1.7 }));
  const ducks = [[1420, 2190], [1510, 2265], [1660, 2160]]
    .map(([x, y], i) => ({ homeX: x, homeY: y, phase: i * 2.1 }));
  return { trees, rocks, flowers, tufts, cacti, seeds, petals, sprites, butterflies, sheep, ducks };
}
