// Emberfall Vale — renderer. The ground is painted once onto an offscreen
// canvas (biomes, river, lake, roads); every frame the camera crops it and
// the living things — buildings, trees, people, the courier, the trike —
// are drawn as vector sprites sorted by depth, under a day/night tint.
import { WORLD, RIVER, LAKE, ROADS, LANDMARKS, HOUSES, biomeAt, makeRng } from './world.js';

// Palette steps stay close together so the ground reads painted, not tiled.
const BIOME_COLORS = {
  meadow: ['#7cb85a', '#80bc5e', '#78b356', '#84c163'],
  forest: ['#527f46', '#55834a', '#4f7b43', '#58874d'],
  pine: ['#587c5c', '#5c8160', '#547859', '#608564'],
  snow: ['#edf3f7', '#eaf1f6', '#f0f5f9', '#e7eff5'],
  desert: ['#e7c889', '#e5c584', '#ead08f', '#e2c07c'],
  lake: ['#3d8fb8'], river: ['#4aa3c7'],
};

let ground = null;
const GROUND_SCALE = 0.5;

export function buildGround() {
  ground = document.createElement('canvas');
  ground.width = WORLD.w * GROUND_SCALE;
  ground.height = WORLD.h * GROUND_SCALE;
  const g = ground.getContext('2d');
  const rng = makeRng(777);
  const cell = 46;
  for (let y = 0; y < WORLD.h; y += cell) {
    for (let x = 0; x < WORLD.w; x += cell) {
      const b = biomeAt(x + cell / 2, y + cell / 2);
      const palette = BIOME_COLORS[b];
      g.fillStyle = palette[Math.floor(rng() * palette.length)];
      g.fillRect(x * GROUND_SCALE - 1, y * GROUND_SCALE - 1, cell * GROUND_SCALE + 2, cell * GROUND_SCALE + 2);
    }
  }
  // Soft biome mottling so the vale reads painted, not tiled.
  for (let i = 0; i < 900; i++) {
    const x = rng() * WORLD.w, y = rng() * WORLD.h, b = biomeAt(x, y);
    if (b === 'lake' || b === 'river') continue;
    g.globalAlpha = 0.10 + rng() * 0.12;
    g.fillStyle = BIOME_COLORS[b][Math.floor(rng() * 4)];
    g.beginPath();
    g.ellipse(x * GROUND_SCALE, y * GROUND_SCALE, (30 + rng() * 90) * GROUND_SCALE, (20 + rng() * 55) * GROUND_SCALE, rng() * 3, 0, 6.29);
    g.fill();
  }
  g.globalAlpha = 1;
  // Cultivated fields by the village and the mill: wheat gold, tilled
  // brown and vegetable rows, so the vale's people visibly farm it.
  const field = (fx, fy, fw, fh, base, row) => {
    g.save();
    g.beginPath(); g.rect(fx * GROUND_SCALE, fy * GROUND_SCALE, fw * GROUND_SCALE, fh * GROUND_SCALE); g.clip();
    g.fillStyle = base; g.fillRect(fx * GROUND_SCALE, fy * GROUND_SCALE, fw * GROUND_SCALE, fh * GROUND_SCALE);
    g.strokeStyle = row; g.lineWidth = 5 * GROUND_SCALE;
    for (let ry = fy + 14; ry < fy + fh; ry += 26) {
      g.beginPath(); g.moveTo(fx * GROUND_SCALE, ry * GROUND_SCALE); g.lineTo((fx + fw) * GROUND_SCALE, ry * GROUND_SCALE); g.stroke();
    }
    g.restore();
    g.strokeStyle = 'rgba(122,90,55,0.75)'; g.lineWidth = 3 * GROUND_SCALE;
    g.strokeRect(fx * GROUND_SCALE, fy * GROUND_SCALE, fw * GROUND_SCALE, fh * GROUND_SCALE);
  };
  field(180, 1860, 330, 210, '#e3c169', 'rgba(190,150,70,0.55)');
  field(560, 2050, 300, 190, '#8a6a48', 'rgba(110,82,52,0.9)');
  field(1080, 1480, 320, 200, '#6fa653', 'rgba(80,130,60,0.85)');
  field(1520, 1320, 280, 180, '#e3c169', 'rgba(190,150,70,0.55)');
  // Split-rail fences along the field edges.
  g.strokeStyle = 'rgba(122,79,51,0.9)'; g.lineWidth = 4 * GROUND_SCALE; g.lineCap = 'round';
  for (const [fx, fy, fw, fh] of [[180, 1860, 330, 210], [560, 2050, 300, 190], [1080, 1480, 320, 200], [1520, 1320, 280, 180]]) {
    for (let px = fx; px <= fx + fw; px += 46) {
      g.beginPath(); g.moveTo(px * GROUND_SCALE, fy * GROUND_SCALE - 6); g.lineTo(px * GROUND_SCALE, fy * GROUND_SCALE + 6); g.stroke();
      g.beginPath(); g.moveTo(px * GROUND_SCALE, (fy + fh) * GROUND_SCALE - 6); g.lineTo(px * GROUND_SCALE, (fy + fh) * GROUND_SCALE + 6); g.stroke();
    }
    g.beginPath(); g.moveTo(fx * GROUND_SCALE, fy * GROUND_SCALE); g.lineTo((fx + fw) * GROUND_SCALE, fy * GROUND_SCALE); g.stroke();
    g.beginPath(); g.moveTo(fx * GROUND_SCALE, (fy + fh) * GROUND_SCALE); g.lineTo((fx + fw) * GROUND_SCALE, (fy + fh) * GROUND_SCALE); g.stroke();
  }
  // Dune ridges combed across the desert, and speckle texture everywhere:
  // grass flecks, forest-floor dots, snow sparkle, desert pebbles.
  g.strokeStyle = 'rgba(196,152,84,0.55)'; g.lineWidth = 7 * GROUND_SCALE; g.lineCap = 'round';
  for (let i = 0; i < 26; i++) {
    const dx = 2960 + rng() * 560, dy = 240 + rng() * 2200;
    if (biomeAt(dx, dy) !== 'desert') continue;
    g.beginPath(); g.arc(dx * GROUND_SCALE, dy * GROUND_SCALE, (70 + rng() * 90) * GROUND_SCALE, 3.5, 5.9); g.stroke();
  }
  for (let i = 0; i < 5200; i++) {
    const x = rng() * WORLD.w, y = rng() * WORLD.h, b = biomeAt(x, y);
    if (b === 'lake' || b === 'river') continue;
    g.globalAlpha = 0.16 + rng() * 0.22;
    g.fillStyle = b === 'snow' ? '#ffffff' : b === 'desert' ? '#c9a05e'
      : b === 'meadow' ? (rng() < 0.5 ? '#5d9c46' : '#a5d97e') : '#39582f';
    g.beginPath();
    g.ellipse(x * GROUND_SCALE, y * GROUND_SCALE, (2 + rng() * 4) * GROUND_SCALE, (1.4 + rng() * 2.6) * GROUND_SCALE, rng() * 3, 0, 6.29);
    g.fill();
  }
  g.globalAlpha = 1;
  // Sandy shore, then the lake and river water.
  const shore = (w, color) => {
    g.strokeStyle = color; g.lineWidth = w * GROUND_SCALE; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath();
    RIVER.forEach(([x, y], i) => i ? g.lineTo(x * GROUND_SCALE, y * GROUND_SCALE) : g.moveTo(x * GROUND_SCALE, y * GROUND_SCALE));
    g.stroke();
    g.beginPath();
    g.ellipse(LAKE.x * GROUND_SCALE, LAKE.y * GROUND_SCALE, LAKE.rx * GROUND_SCALE, LAKE.ry * GROUND_SCALE, 0, 0, 6.29);
    g.fillStyle = color; g.fill();
  };
  shore(150, '#e6d3a3');
  shore(112, '#57a8cc');
  shore(84, '#6cb9d9');
  // Foam scallops where Lake Lumen laps its beach.
  g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 4 * GROUND_SCALE; g.lineCap = 'round';
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * 6.283;
    const fx = LAKE.x + Math.cos(a) * (LAKE.rx - 16), fy = LAKE.y + Math.sin(a) * (LAKE.ry - 14);
    g.beginPath();
    g.arc(fx * GROUND_SCALE, fy * GROUND_SCALE, 17 * GROUND_SCALE, a + 2.2, a + 4.1);
    g.stroke();
  }
  // Roads: pale dirt with a darker worn centre line.
  for (const pass of [[44, '#d9bd8a'], [34, '#e8d0a0'], [4, '#c9a96f']]) {
    g.strokeStyle = pass[1]; g.lineWidth = pass[0] * GROUND_SCALE; g.lineCap = 'round'; g.lineJoin = 'round';
    if (pass[0] === 4) g.setLineDash([14, 18]);
    for (const road of ROADS) {
      g.beginPath();
      road.forEach(([x, y], i) => i ? g.lineTo(x * GROUND_SCALE, y * GROUND_SCALE) : g.moveTo(x * GROUND_SCALE, y * GROUND_SCALE));
      g.stroke();
    }
    g.setLineDash([]);
  }
  // Village plaza paving.
  g.fillStyle = '#d8c49a';
  g.beginPath(); g.ellipse(640 * GROUND_SCALE, 1540 * GROUND_SCALE, 210 * GROUND_SCALE, 150 * GROUND_SCALE, 0, 0, 6.29); g.fill();
  g.strokeStyle = '#bfa87c'; g.lineWidth = 3;
  for (let r = 40; r < 200; r += 40) {
    g.beginPath(); g.ellipse(640 * GROUND_SCALE, 1540 * GROUND_SCALE, r * GROUND_SCALE, r * 0.72 * GROUND_SCALE, 0, 0, 6.29); g.stroke();
  }
  return ground;
}

function shadow(ctx, x, y, rx) {
  ctx.fillStyle = 'rgba(20,40,25,0.25)';
  ctx.beginPath(); ctx.ellipse(x, y, rx, rx * 0.36, 0, 0, 6.29); ctx.fill();
}

export function drawTree(ctx, t, time) {
  const sway = Math.sin(time * 1.3 + t.x * 0.01) * 2;
  shadow(ctx, t.x, t.y + 4, 26 * t.s);
  ctx.fillStyle = '#7a4f33';
  ctx.fillRect(t.x - 4 * t.s, t.y - 26 * t.s, 8 * t.s, 30 * t.s);
  if (t.pine) {
    const greens = ['#2f5d3a', '#386b44', '#417a4e'];
    for (let i = 0; i < 3; i++) {
      const w = (44 - i * 11) * t.s, top = t.y - (52 + i * 30) * t.s;
      ctx.fillStyle = greens[i];
      ctx.beginPath();
      ctx.moveTo(t.x - w / 2 + sway * i * 0.4, top + 44 * t.s);
      ctx.lineTo(t.x + sway * (i + 1) * 0.4, top);
      ctx.lineTo(t.x + w / 2 + sway * i * 0.4, top + 44 * t.s);
      ctx.closePath(); ctx.fill();
    }
  } else {
    const greens = ['#3e7d3a', '#4c8f42', '#5da34d', '#6fb457'];
    const blobs = [[0, -58, 30], [-24, -40, 22], [24, -42, 23], [-8, -78, 22], [14, -72, 20]];
    blobs.forEach(([dx, dy, r], i) => {
      ctx.fillStyle = greens[(i + Math.floor(t.hue * 4)) % 4];
      ctx.beginPath(); ctx.arc(t.x + dx * t.s + sway, t.y + dy * t.s, r * t.s, 0, 6.29); ctx.fill();
    });
    ctx.fillStyle = 'rgba(255,214,120,0.85)';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(t.x + Math.sin(t.hue * 20 + i * 2.4) * 24 * t.s + sway, t.y - (46 + i * 9) * t.s, 2.6 * t.s, 0, 6.29);
      ctx.fill();
    }
  }
}

const ROOFS = ['#c2503c', '#3e6fb0', '#e08a3c'];
const WALLS = ['#f3e5c8', '#eed9b8', '#f7ecd4'];

export function drawHouse(ctx, x, y, style, time) {
  shadow(ctx, x, y + 34, 62);
  ctx.fillStyle = WALLS[style];
  ctx.fillRect(x - 46, y - 34, 92, 68);
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  ctx.fillRect(x + 20, y - 34, 26, 68);
  // Roof with ridge and chimney smoke.
  ctx.fillStyle = ROOFS[style];
  ctx.beginPath();
  ctx.moveTo(x - 58, y - 28); ctx.lineTo(x, y - 80); ctx.lineTo(x + 58, y - 28);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.20)';
  ctx.beginPath();
  ctx.moveTo(x - 58, y - 28); ctx.lineTo(x, y - 80); ctx.lineTo(x, y - 28);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  ctx.fillRect(x - 58, y - 32, 116, 6);
  ctx.fillStyle = '#8a5a44';
  ctx.fillRect(x + 26, y - 74, 12, 24);
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  for (let i = 0; i < 3; i++) {
    const p = (time * 0.25 + i / 3 + x * 0.001) % 1;
    ctx.beginPath(); ctx.arc(x + 32 + p * 16, y - 80 - p * 34, 5 + p * 8, 0, 6.29); ctx.fill();
  }
  // Door, warm windows, flower box.
  ctx.fillStyle = '#7a4f33'; ctx.fillRect(x - 11, y - 2, 22, 36);
  ctx.fillStyle = '#ffd97a';
  ctx.fillRect(x - 36, y - 16, 16, 16); ctx.fillRect(x + 20, y - 16, 16, 16);
  ctx.strokeStyle = '#7a4f33'; ctx.lineWidth = 2;
  ctx.strokeRect(x - 36, y - 16, 16, 16); ctx.strokeRect(x + 20, y - 16, 16, 16);
  ctx.fillStyle = '#ff8fab';
  for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(x - 34 + i * 4, y + 4, 2.4, 0, 6.29); ctx.fill(); }
  // Window crosses, roof tile rows and a stone doorstep path.
  ctx.strokeStyle = 'rgba(122,79,51,0.85)'; ctx.lineWidth = 2;
  for (const wx of [x - 36, x + 20]) {
    ctx.beginPath(); ctx.moveTo(wx + 8, y - 16); ctx.lineTo(wx + 8, y); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(wx, y - 8); ctx.lineTo(wx + 16, y - 8); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 3;
  for (let i = 1; i < 4; i++) {
    const ry = y - 28 - i * 13, half = 58 - i * 14;
    ctx.beginPath(); ctx.moveTo(x - half, ry); ctx.lineTo(x + half, ry); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(190,175,145,0.9)';
  for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.ellipse(x, y + 42 + i * 13, 15 - i * 2, 6, 0, 0, 6.29); ctx.fill();
  }
  ctx.fillStyle = '#f2c14e'; ctx.beginPath(); ctx.arc(x + 7, y + 16, 2.6, 0, 6.29); ctx.fill();
}

export function drawLandmark(ctx, lm, time, state) {
  const { x, y } = lm;
  if (lm.kind === 'clocktower') {
    shadow(ctx, x, y + 60, 70);
    ctx.fillStyle = '#e9dcc0'; ctx.fillRect(x - 34, y - 150, 68, 210);
    ctx.fillStyle = '#d9c8a4'; ctx.fillRect(x + 10, y - 150, 24, 210);
    ctx.fillStyle = '#3e6fb0';
    ctx.beginPath(); ctx.moveTo(x - 46, y - 146); ctx.lineTo(x, y - 216); ctx.lineTo(x + 46, y - 146); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f2c14e'; ctx.beginPath(); ctx.arc(x, y - 222, 7, 0, 6.29); ctx.fill();
    // Clock face with hands following the in-game day.
    ctx.fillStyle = '#fff8e7'; ctx.beginPath(); ctx.arc(x, y - 108, 27, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#5a4632'; ctx.lineWidth = 3; ctx.stroke();
    const ang = state.dayT * 6.283 - 1.57;
    ctx.beginPath(); ctx.moveTo(x, y - 108); ctx.lineTo(x + Math.cos(ang) * 18, y - 108 + Math.sin(ang) * 18); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, y - 108); ctx.lineTo(x + Math.cos(ang * 12) * 12, y - 108 + Math.sin(ang * 12) * 12); ctx.stroke();
    ctx.fillStyle = '#ffd97a'; ctx.fillRect(x - 10, y - 40, 20, 30);
    // Festival bunting from the tower.
    for (const dir of [-1, 1]) {
      ctx.strokeStyle = 'rgba(90,70,50,0.7)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x, y - 140);
      ctx.quadraticCurveTo(x + dir * 110, y - 96, x + dir * 210, y - 118); ctx.stroke();
      for (let i = 1; i < 9; i++) {
        const t = i / 9, bx = x + dir * 210 * t, by = y - 140 + 44 * Math.sin(t * 3.14) - 22 * t + 8;
        ctx.fillStyle = ['#e4572e', '#f2c14e', '#2a9d8f', '#ff8fab'][i % 4];
        ctx.beginPath(); ctx.moveTo(bx - 8, by); ctx.lineTo(bx + 8, by); ctx.lineTo(bx, by + 16); ctx.closePath(); ctx.fill();
      }
    }
  } else if (lm.kind === 'windmill') {
    shadow(ctx, x, y + 70, 76);
    ctx.fillStyle = '#efe3c8';
    ctx.beginPath(); ctx.moveTo(x - 44, y + 70); ctx.lineTo(x - 26, y - 90); ctx.lineTo(x + 26, y - 90); ctx.lineTo(x + 44, y + 70); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c2503c';
    ctx.beginPath(); ctx.moveTo(x - 36, y - 86); ctx.lineTo(x, y - 138); ctx.lineTo(x + 36, y - 86); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#7a4f33'; ctx.fillRect(x - 12, y + 24, 24, 46);
    ctx.fillStyle = '#ffd97a'; ctx.fillRect(x - 8, y - 56, 16, 18);
    const spin = time * (state.quest >= 3 ? 0.9 : 0.25);
    for (let i = 0; i < 4; i++) {
      const a = spin + i * 1.571;
      ctx.save(); ctx.translate(x, y - 96); ctx.rotate(a);
      ctx.fillStyle = '#f7ecd4'; ctx.fillRect(8, -11, 96, 22);
      ctx.strokeStyle = '#8a5a44'; ctx.lineWidth = 3; ctx.strokeRect(8, -11, 96, 22);
      ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(104, 0); ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = '#5a4632'; ctx.beginPath(); ctx.arc(x, y - 96, 9, 0, 6.29); ctx.fill();
  } else if (lm.kind === 'lighthouse') {
    shadow(ctx, x, y + 80, 66);
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 ? '#f4f1de' : '#d94f3d';
      const wTop = 30 - i * 3, wBot = 33 - i * 3, yy = y + 80 - i * 42;
      ctx.beginPath();
      ctx.moveTo(x - wBot, yy); ctx.lineTo(x - wTop, yy - 42); ctx.lineTo(x + wTop, yy - 42); ctx.lineTo(x + wBot, yy);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#33414f'; ctx.fillRect(x - 20, y - 152, 40, 24);
    const lit = state.quest >= 4;
    ctx.fillStyle = lit ? '#ffe9a3' : '#9fb4c0';
    ctx.beginPath(); ctx.arc(x, y - 140, 13, 0, 6.29); ctx.fill();
    if (lit) {
      const a = time * 0.7;
      const grad = ctx.createRadialGradient(x, y - 140, 4, x, y - 140, 90);
      grad.addColorStop(0, 'rgba(255,233,163,0.85)'); grad.addColorStop(1, 'rgba(255,233,163,0)');
      ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(x, y - 140, 90, 0, 6.29); ctx.fill();
      ctx.fillStyle = 'rgba(255,240,190,0.20)';
      ctx.beginPath(); ctx.moveTo(x, y - 140);
      ctx.lineTo(x + Math.cos(a) * 520, y - 140 + Math.sin(a) * 520 - 60);
      ctx.lineTo(x + Math.cos(a) * 520, y - 140 + Math.sin(a) * 520 + 60);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#33414f';
    ctx.beginPath(); ctx.moveTo(x - 26, y - 150); ctx.lineTo(x, y - 184); ctx.lineTo(x + 26, y - 150); ctx.closePath(); ctx.fill();
  } else if (lm.kind === 'shrine') {
    shadow(ctx, x, y + 46, 110);
    ctx.fillStyle = '#cfd8dc';
    ctx.beginPath(); ctx.ellipse(x, y + 34, 118, 34, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#b8c6cc';
    ctx.beginPath(); ctx.ellipse(x, y + 22, 88, 26, 0, 0, 6.29); ctx.fill();
    for (const dir of [-1, 1]) {
      ctx.fillStyle = '#aebfc6';
      ctx.fillRect(x + dir * 92 - 11, y - 96, 22, 128);
      ctx.fillStyle = '#8fa5ae'; ctx.fillRect(x + dir * 92 - 16, y - 110, 32, 16);
    }
    ctx.fillStyle = '#aebfc6'; ctx.fillRect(x - 108, y - 124, 216, 18);
    // The great ember crystal, pulsing.
    const pulse = 1 + Math.sin(time * 2.2) * 0.05;
    const grad = ctx.createRadialGradient(x, y - 40, 6, x, y - 40, 150);
    grad.addColorStop(0, 'rgba(255,170,80,0.75)'); grad.addColorStop(1, 'rgba(255,120,50,0)');
    ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(x, y - 40, 150, 0, 6.29); ctx.fill();
    ctx.save(); ctx.translate(x, y - 38); ctx.scale(pulse, pulse);
    ctx.fillStyle = '#ff8c42';
    ctx.beginPath(); ctx.moveTo(0, -96); ctx.lineTo(34, -20); ctx.lineTo(18, 52); ctx.lineTo(-18, 52); ctx.lineTo(-34, -20); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffb26b';
    ctx.beginPath(); ctx.moveTo(0, -96); ctx.lineTo(34, -20); ctx.lineTo(0, 10); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff1d6';
    ctx.beginPath(); ctx.moveTo(0, -70); ctx.lineTo(14, -24); ctx.lineTo(0, 2); ctx.lineTo(-14, -24); ctx.closePath(); ctx.fill();
    ctx.restore();
    // Ember motes spiral up off the crystal; festival lanterns hang
    // from the shrine beam so the site glows even before the fight ends.
    for (let i = 0; i < 16; i++) {
      const t = (time * 0.16 + i / 16) % 1;
      const mx = x + Math.sin(t * 9 + i * 2.4) * (26 + t * 54);
      const my = y - 6 - t * 190;
      ctx.fillStyle = `rgba(255,${170 + Math.floor(t * 60)},90,${(0.9 * (1 - t)).toFixed(3)})`;
      ctx.beginPath(); ctx.arc(mx, my, 3.4 - t * 1.6, 0, 6.29); ctx.fill();
    }
    for (const lx of [x - 64, x + 64]) {
      ctx.strokeStyle = 'rgba(90,70,50,0.8)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(lx, y - 106); ctx.lineTo(lx, y - 88); ctx.stroke();
      const halo = ctx.createRadialGradient(lx, y - 76, 2, lx, y - 76, 34);
      halo.addColorStop(0, 'rgba(255,205,110,0.65)'); halo.addColorStop(1, 'rgba(255,180,80,0)');
      ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(lx, y - 76, 34, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#ff9f43';
      ctx.beginPath(); ctx.ellipse(lx, y - 76, 9, 12, 0, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#ffe9a3';
      ctx.beginPath(); ctx.ellipse(lx, y - 76, 4.5, 7.5, 0, 0, 6.29); ctx.fill();
    }
    // Prayer flags strung from the beam to both pillars, and worn stone
    // steps climbing to the crystal: pilgrims come here, not just sprites.
    const flagColors = ['#3e6fb0', '#fff6e3', '#e4572e', '#4c8f42', '#f2c14e'];
    for (const dir of [-1, 1]) {
      ctx.strokeStyle = 'rgba(90,70,50,0.75)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x, y - 118);
      ctx.quadraticCurveTo(x + dir * 58, y - 88, x + dir * 104, y - 104);
      ctx.stroke();
      for (let i = 1; i < 7; i++) {
        const t = i / 7;
        const fx = x + dir * 104 * t;
        const fy = y - 118 + 30 * Math.sin(t * 3.14) - 14 * t + Math.sin(time * 3 + i * 1.4 + dir) * 2;
        ctx.fillStyle = flagColors[i % flagColors.length];
        ctx.beginPath();
        ctx.moveTo(fx - 7, fy); ctx.lineTo(fx + 7, fy);
        ctx.lineTo(fx + 5, fy + 15); ctx.lineTo(fx - 5, fy + 15);
        ctx.closePath(); ctx.fill();
      }
    }
    for (let step = 0; step < 3; step++) {
      ctx.fillStyle = ['#b8c6cc', '#a9bcc4', '#9aadb8'][step];
      ctx.beginPath();
      ctx.ellipse(x, y + 52 + step * 15, 66 - step * 13, 12, 0, 0, 6.29);
      ctx.fill();
      ctx.strokeStyle = 'rgba(90,110,120,0.55)'; ctx.lineWidth = 2; ctx.stroke();
    }
  } else if (lm.kind === 'observatory') {
    shadow(ctx, x, y + 58, 92);
    ctx.fillStyle = '#e6ddf0'; ctx.fillRect(x - 62, y - 30, 124, 88);
    ctx.fillStyle = '#6c4ab6';
    ctx.beginPath(); ctx.arc(x, y - 30, 66, 3.14, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#54388f'; ctx.fillRect(x - 8, y - 108, 16, 44);
    ctx.save(); ctx.translate(x + 6, y - 84); ctx.rotate(-0.6);
    ctx.fillStyle = '#f2c14e'; ctx.fillRect(0, -9, 96, 18);
    ctx.fillStyle = '#c98f1f'; ctx.fillRect(84, -13, 18, 26);
    ctx.restore();
    ctx.fillStyle = '#ffd97a';
    ctx.fillRect(x - 44, y + 4, 18, 22); ctx.fillRect(x + 26, y + 4, 18, 22);
    ctx.fillStyle = '#4a3577'; ctx.fillRect(x - 12, y + 8, 24, 50);
  } else if (lm.kind === 'arch') {
    shadow(ctx, x, y + 40, 120);
    ctx.fillStyle = '#d9a05b';
    ctx.fillRect(x - 104, y - 130, 34, 170); ctx.fillRect(x + 70, y - 130, 34, 170);
    ctx.beginPath(); ctx.arc(x, y - 128, 104, 3.14, 0); ctx.lineTo(x + 70, y - 128);
    ctx.arc(x, y - 128, 70, 0, 3.14, true); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c98a45';
    ctx.fillRect(x - 104, y - 60, 34, 8); ctx.fillRect(x + 70, y - 60, 34, 8);
    ctx.fillStyle = '#f2c14e'; ctx.beginPath(); ctx.arc(x, y - 238, 16, 0, 6.29); ctx.fill();
  } else if (lm.kind === 'falls') {
    ctx.fillStyle = '#9db4bd';
    ctx.beginPath(); ctx.moveTo(x - 130, y + 90); ctx.lineTo(x - 70, y - 120); ctx.lineTo(x + 80, y - 120); ctx.lineTo(x + 140, y + 90); ctx.closePath(); ctx.fill();
    const grad = ctx.createLinearGradient(x, y - 110, x, y + 90);
    grad.addColorStop(0, 'rgba(220,245,255,0.95)'); grad.addColorStop(1, 'rgba(140,205,235,0.9)');
    ctx.fillStyle = grad; ctx.fillRect(x - 30, y - 112, 60, 202);
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      const off = ((time * 130 + i * 55) % 200);
      ctx.beginPath(); ctx.moveTo(x - 20 + i * 13, y - 112 + off); ctx.lineTo(x - 20 + i * 13, y - 92 + off); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    for (let i = 0; i < 5; i++) {
      ctx.beginPath(); ctx.ellipse(x - 44 + i * 22, y + 94, 22, 9, 0, 0, 6.29); ctx.fill();
    }
  } else if (lm.kind === 'bridge') {
    // Deck + parapets over the river; drawn flat so the trike crosses on top.
    ctx.fillStyle = '#b8a88e'; ctx.fillRect(x - 190, y - 40, 380, 80);
    ctx.fillStyle = '#c9b995'; ctx.fillRect(x - 190, y - 30, 380, 60);
    ctx.strokeStyle = '#a08b68'; ctx.lineWidth = 2;
    for (let i = -180; i < 190; i += 30) { ctx.beginPath(); ctx.moveTo(x + i, y - 30); ctx.lineTo(x + i, y + 30); ctx.stroke(); }
    ctx.fillStyle = '#8f7c5c';
    ctx.fillRect(x - 190, y - 48, 380, 12); ctx.fillRect(x - 190, y + 36, 380, 12);
    for (let i = -180; i <= 180; i += 45) {
      ctx.fillStyle = '#7a6850';
      ctx.fillRect(x + i - 5, y - 56, 10, 16); ctx.fillRect(x + i - 5, y + 40, 10, 16);
    }
    // Stone arch faces and river foam where the current meets the piers.
    ctx.fillStyle = '#9a8668';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(x, y + side * 52, 96, 17, 0, side > 0 ? 0 : 3.14, side > 0 ? 3.14 : 6.29);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    for (let i = 0; i < 9; i++) {
      const fx = x - 150 + i * 38 + Math.sin(time * 2.4 + i * 1.7) * 7;
      ctx.beginPath(); ctx.ellipse(fx, y - 64, 13, 4, 0, 0, 6.29); ctx.fill();
      ctx.beginPath(); ctx.ellipse(fx + 14, y + 66, 12, 3.6, 0, 0, 6.29); ctx.fill();
    }
    ctx.font = 'bold 15px Georgia, serif';
    const signW = ctx.measureText('✦ STONE BRIDGE ✦').width + 26;
    ctx.fillStyle = 'rgba(24,32,38,0.78)';
    ctx.beginPath(); ctx.roundRect(x - 68 - signW / 2, y - 112, signW, 28, 14); ctx.fill();
    ctx.strokeStyle = 'rgba(255,209,102,0.7)'; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.fillStyle = '#ffd166'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('✦ STONE BRIDGE ✦', x - 68, y - 97);
  }
}

export function drawPerson(ctx, x, y, opts) {
  const { color, hat, face = 1, walk = 0, scale = 1, scarf = null, satchel = false } = opts;
  ctx.save(); ctx.translate(x, y); ctx.scale(face * scale, scale);
  shadow(ctx, 0, 4, 17);
  const bob = Math.abs(Math.sin(walk)) * 3;
  const legSwing = Math.sin(walk) * 9;
  ctx.strokeStyle = '#4a3b30'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, -16 - bob); ctx.lineTo(legSwing, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -16 - bob); ctx.lineTo(-legSwing, 0); ctx.stroke();
  // Coat body.
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-11, -14 - bob); ctx.lineTo(-9, -44 - bob); ctx.quadraticCurveTo(0, -52 - bob, 9, -44 - bob);
  ctx.lineTo(11, -14 - bob); ctx.quadraticCurveTo(0, -8 - bob, -11, -14 - bob);
  ctx.closePath(); ctx.fill();
  // Arms.
  ctx.strokeStyle = color; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(7, -40 - bob); ctx.lineTo(13, -22 - bob + Math.sin(walk) * 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-7, -40 - bob); ctx.lineTo(-13, -22 - bob - Math.sin(walk) * 4); ctx.stroke();
  // Head, hair, hat.
  ctx.fillStyle = '#f2c49b'; ctx.beginPath(); ctx.arc(0, -56 - bob, 11, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#4a3226'; ctx.beginPath(); ctx.arc(-2, -60 - bob, 10, 2.6, 5.6); ctx.fill();
  ctx.fillStyle = hat;
  ctx.beginPath(); ctx.ellipse(0, -64 - bob, 15, 5, 0, 0, 6.29); ctx.fill();
  ctx.fillRect(-9, -78 - bob, 18, 14);
  ctx.fillStyle = '#33241c'; ctx.beginPath(); ctx.arc(5, -56 - bob, 1.8, 0, 6.29); ctx.fill();
  if (satchel) {
    // The courier's leather satchel, ember seed glowing at its flap.
    ctx.fillStyle = '#8a5f2c'; ctx.fillRect(-19, -34 - bob, 17, 19);
    ctx.strokeStyle = '#6e4a20'; ctx.lineWidth = 2; ctx.strokeRect(-19, -34 - bob, 17, 19);
    ctx.beginPath(); ctx.moveTo(-19, -27 - bob); ctx.lineTo(-2, -27 - bob); ctx.stroke();
    ctx.fillStyle = '#ffb26b'; ctx.beginPath(); ctx.arc(-10, -31 - bob, 3.6, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#6e4a20'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(-12, -34 - bob); ctx.lineTo(8, -48 - bob); ctx.stroke();
  }
  if (scarf) {
    ctx.strokeStyle = scarf; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(-6, -46 - bob);
    ctx.quadraticCurveTo(-20, -42 - bob + Math.sin(walk * 1.4) * 4, -27, -32 - bob + Math.sin(walk * 1.4 + 1) * 5);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawTrike(ctx, x, y, angle, speed, time) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
  shadow(ctx, 0, 12, 40);
  const wheel = (wx, wy) => {
    ctx.fillStyle = '#2b2b30'; ctx.beginPath(); ctx.arc(wx, wy, 13, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#cfd8dc'; ctx.beginPath(); ctx.arc(wx, wy, 5, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#8fa5ae'; ctx.lineWidth = 2;
    const a = time * speed * 0.05;
    ctx.beginPath(); ctx.moveTo(wx - Math.cos(a) * 11, wy - Math.sin(a) * 11); ctx.lineTo(wx + Math.cos(a) * 11, wy + Math.sin(a) * 11); ctx.stroke();
  };
  wheel(-30, 14); wheel(-30, -14); wheel(34, 0);
  // Brass-and-teal body with a courier crate.
  ctx.fillStyle = '#1f7a72';
  ctx.beginPath();
  ctx.moveTo(-38, -14); ctx.quadraticCurveTo(0, -26, 40, -8); ctx.lineTo(46, 0);
  ctx.quadraticCurveTo(0, 20, -38, 14); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2a9d8f';
  ctx.beginPath(); ctx.ellipse(2, -4, 34, 13, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#b07d3c'; ctx.fillRect(-46, -16, 26, 30);
  ctx.strokeStyle = '#8a5f2c'; ctx.lineWidth = 2; ctx.strokeRect(-46, -16, 26, 30);
  ctx.beginPath(); ctx.moveTo(-46, -1); ctx.lineTo(-20, -1); ctx.stroke();
  ctx.fillStyle = '#ff8c42'; ctx.beginPath(); ctx.arc(-33, -6, 6, 0, 6.29); ctx.fill();
  // Seat, handlebar, headlamp.
  ctx.fillStyle = '#5a4632'; ctx.beginPath(); ctx.ellipse(-6, -8, 13, 7, 0, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#33414f'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(30, 0); ctx.lineTo(24, -18); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(16, -20); ctx.lineTo(32, -20); ctx.stroke();
  ctx.fillStyle = '#ffe9a3'; ctx.beginPath(); ctx.arc(46, -2, 6, 0, 6.29); ctx.fill();
  ctx.restore();
}

export function drawSprite(ctx, s, time) {
  const bob = Math.sin(time * 3 + s.phase) * 6;
  const sc = s.scale || 1;
  shadow(ctx, s.x, s.y + 16 * sc, 18 * sc);
  ctx.save(); ctx.translate(s.x, s.y + bob); ctx.scale(sc, sc);
  if (s.hitT > 0) ctx.translate((Math.random() - 0.5) * 6, 0);
  ctx.fillStyle = s.hitT > 0 ? '#ff6b6b' : '#4a6741';
  ctx.beginPath(); ctx.arc(0, 0, 19, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#38502f';
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * 6.283 + s.phase;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 15, Math.sin(a) * 15);
    ctx.lineTo(Math.cos(a) * 30, Math.sin(a) * 30);
    ctx.lineTo(Math.cos(a + 0.35) * 15, Math.sin(a + 0.35) * 15);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#ffe66d';
  ctx.beginPath(); ctx.arc(-6, -3, 3.4, 0, 6.29); ctx.arc(6, -3, 3.4, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#22301c'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(0, 7, 6, 3.5, 5.9); ctx.stroke();
  ctx.restore();
  if (s.hp < 3) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(s.x - 18, s.y - 40 * sc + bob, 36, 6);
    ctx.fillStyle = '#ff6b6b'; ctx.fillRect(s.x - 17, s.y - 39 * sc + bob, 34 * (s.hp / 3), 4);
  }
}

export function drawPickup(ctx, x, y, kind, time) {
  const bob = Math.sin(time * 2.6 + x * 0.02) * 4;
  const glow = ctx.createRadialGradient(x, y + bob, 2, x, y + bob, 34);
  glow.addColorStop(0, kind === 'seed' ? 'rgba(255,160,70,0.8)' : 'rgba(190,220,255,0.8)');
  glow.addColorStop(1, 'rgba(255,160,70,0)');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, y + bob, 34, 0, 6.29); ctx.fill();
  ctx.save(); ctx.translate(x, y + bob);
  if (kind === 'seed') {
    ctx.fillStyle = '#ff8c42';
    ctx.beginPath(); ctx.moveTo(0, -14); ctx.quadraticCurveTo(10, 0, 0, 12); ctx.quadraticCurveTo(-10, 0, 0, -14); ctx.fill();
    ctx.fillStyle = '#fff1d6'; ctx.beginPath(); ctx.arc(0, -2, 4, 0, 6.29); ctx.fill();
  } else {
    ctx.fillStyle = '#dbeafe';
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * 6.283 + time * 0.8;
      ctx.beginPath(); ctx.ellipse(Math.cos(a) * 8, Math.sin(a) * 8, 7, 4, a, 0, 6.29); ctx.fill();
    }
    ctx.fillStyle = '#f2c14e'; ctx.beginPath(); ctx.arc(0, 0, 4, 0, 6.29); ctx.fill();
  }
  ctx.restore();
}

// Snow-capped peaks wall the northern horizon; desert cacti, a grazing
// flock and lake ducks make the biomes feel lived in at a glance.
const PEAKS = [
  [180, 185, 0.95], [560, 135, 1.2], [980, 195, 0.9], [1400, 130, 1.25],
  [1780, 190, 0.95], [2260, 140, 1.15], [2480, 200, 0.85], [3060, 145, 1.1], [3420, 195, 0.9],
];
export function drawPeak(ctx, x, y, s) {
  shadow(ctx, x, y + 46 * s, 120 * s);
  ctx.fillStyle = '#8fa5b5';
  ctx.beginPath();
  ctx.moveTo(x - 130 * s, y + 50 * s); ctx.lineTo(x, y - 150 * s); ctx.lineTo(x + 130 * s, y + 50 * s);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a9bfcd';
  ctx.beginPath();
  ctx.moveTo(x - 130 * s, y + 50 * s); ctx.lineTo(x, y - 150 * s); ctx.lineTo(x - 18 * s, y + 50 * s);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(x - 44 * s, y - 82 * s); ctx.lineTo(x, y - 150 * s); ctx.lineTo(x + 44 * s, y - 82 * s);
  ctx.lineTo(x + 20 * s, y - 96 * s); ctx.lineTo(x, y - 78 * s); ctx.lineTo(x - 22 * s, y - 98 * s);
  ctx.closePath(); ctx.fill();
}

export function drawCactus(ctx, c) {
  shadow(ctx, c.x, c.y + 6, 20 * c.s);
  ctx.fillStyle = '#4a8f5c';
  ctx.beginPath(); ctx.roundRect(c.x - 9 * c.s, c.y - 58 * c.s, 18 * c.s, 62 * c.s, 9 * c.s); ctx.fill();
  if (c.arm) {
    ctx.beginPath(); ctx.roundRect(c.x + 9 * c.s, c.y - 40 * c.s, 20 * c.s, 11 * c.s, 5 * c.s); ctx.fill();
    ctx.beginPath(); ctx.roundRect(c.x + 19 * c.s, c.y - 58 * c.s, 11 * c.s, 28 * c.s, 5 * c.s); ctx.fill();
    ctx.beginPath(); ctx.roundRect(c.x - 27 * c.s, c.y - 30 * c.s, 18 * c.s, 10 * c.s, 5 * c.s); ctx.fill();
    ctx.beginPath(); ctx.roundRect(c.x - 27 * c.s, c.y - 46 * c.s, 10 * c.s, 24 * c.s, 5 * c.s); ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(c.x - 4 * c.s, c.y - 52 * c.s, 3 * c.s, 48 * c.s);
  ctx.fillStyle = '#ff8fab';
  ctx.beginPath(); ctx.arc(c.x, c.y - 62 * c.s, 3.6 * c.s, 0, 6.29); ctx.fill();
}

export function drawSheep(ctx, x, y, time, phase) {
  const graze = Math.sin(time * 0.6 + phase) > 0.25;
  const face = Math.sin(phase * 3.1) >= 0 ? 1 : -1;
  shadow(ctx, x, y + 12, 24);
  ctx.strokeStyle = '#5a4a3a'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  for (const dx of [-13, -5, 8, 15]) {
    ctx.beginPath(); ctx.moveTo(x + dx, y + 4); ctx.lineTo(x + dx, y + 13); ctx.stroke();
  }
  ctx.fillStyle = '#f7f2e4';
  for (const [dx, dy, r] of [[-14, -6, 13], [0, -12, 16], [14, -6, 13], [-6, -18, 12], [8, -17, 12]]) {
    ctx.beginPath(); ctx.arc(x + dx, y + dy, r, 0, 6.29); ctx.fill();
  }
  const headY = graze ? y + 6 : y - 14;
  ctx.fillStyle = '#6b5546';
  ctx.beginPath(); ctx.ellipse(x + face * 26, headY, 9, 7, face * 0.4, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#f7f2e4';
  ctx.beginPath(); ctx.arc(x + face * 22, headY - 7, 6.5, 0, 6.29); ctx.fill();
}

export function drawDuck(ctx, x, y, time, phase) {
  const face = Math.sin(time * 0.14 + phase) >= 0 ? 1 : -1;
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.ellipse(x - face * 16, y + 4, 22 + Math.sin(time * 2 + phase) * 4, 6, 0, 0, 6.29);
  ctx.stroke();
  ctx.fillStyle = '#fdfaf2';
  ctx.beginPath(); ctx.ellipse(x, y, 17, 10, 0, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x - face * 14, y - 3); ctx.lineTo(x - face * 24, y - 11); ctx.lineTo(x - face * 12, y + 3); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8e0cc';
  ctx.beginPath(); ctx.ellipse(x - face * 2, y - 2, 10, 6, face * 0.25, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#fdfaf2';
  ctx.beginPath(); ctx.arc(x + face * 15, y - 10, 7.5, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#f2a03d';
  ctx.beginPath();
  ctx.moveTo(x + face * 20, y - 12); ctx.lineTo(x + face * 29, y - 9); ctx.lineTo(x + face * 20, y - 6);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#33241c';
  ctx.beginPath(); ctx.arc(x + face * 16, y - 11, 1.6, 0, 6.29); ctx.fill();
}

// Scarecrows guard the wheat and hay bales dot the stubble: the fields
// are worked land, not coloured rectangles.
export function drawScarecrow(ctx, x, y, time) {
  shadow(ctx, x, y + 4, 20);
  const sway = Math.sin(time * 1.6 + x * 0.01) * 3;
  ctx.strokeStyle = '#7a4f33'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 72); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - 34, y - 52 + sway * 0.4); ctx.lineTo(x + 34, y - 56 - sway * 0.4); ctx.stroke();
  ctx.fillStyle = '#5b8e7d';
  ctx.beginPath();
  ctx.moveTo(x - 13, y - 8); ctx.lineTo(x - 10, y - 58); ctx.lineTo(x + 10, y - 58); ctx.lineTo(x + 13, y - 8);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#e3c169'; ctx.lineWidth = 3;
  for (const dx of [-30, -18, 18, 30]) {
    ctx.beginPath(); ctx.moveTo(x + dx, y - 54); ctx.lineTo(x + dx + sway * 0.5, y - 38); ctx.stroke();
  }
  ctx.fillStyle = '#f2c49b'; ctx.beginPath(); ctx.arc(x, y - 70, 11, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#e8c98a';
  ctx.beginPath(); ctx.ellipse(x, y - 79, 19, 5, 0, 0, 6.29); ctx.fill();
  ctx.fillRect(x - 10, y - 92, 20, 13);
  ctx.fillStyle = '#33241c';
  ctx.beginPath(); ctx.arc(x - 4, y - 71, 1.7, 0, 6.29); ctx.arc(x + 4, y - 71, 1.7, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#8a5a44'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y - 66, 5, 0.3, 2.8); ctx.stroke();
  // A crow rides one arm, unbothered.
  ctx.fillStyle = '#2e2a3a';
  ctx.beginPath(); ctx.ellipse(x + 30, y - 64 - sway * 0.4, 10, 6.5, -0.3, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(x + 39, y - 70 - sway * 0.4, 5, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#f2a03d';
  ctx.beginPath(); ctx.moveTo(x + 43, y - 71 - sway * 0.4); ctx.lineTo(x + 50, y - 69 - sway * 0.4); ctx.lineTo(x + 43, y - 67 - sway * 0.4); ctx.closePath(); ctx.fill();
}

export function drawHayBale(ctx, x, y) {
  shadow(ctx, x, y + 8, 26);
  ctx.fillStyle = '#e3c169'; ctx.beginPath(); ctx.arc(x, y - 8, 21, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#c49a45'; ctx.lineWidth = 3;
  for (const r of [15, 9, 4]) { ctx.beginPath(); ctx.arc(x, y - 8, r, 0, 6.29); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(150,110,50,0.8)'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(x - 19, y - 18); ctx.lineTo(x + 19, y + 2); ctx.stroke();
}

// Festival lanterns ring the plaza and guard both ends of Stone Bridge.
// Their glow is faint at noon and blooms at dusk, so the vale's day cycle
// is visible in every screenshot, not just in the clock.
const LANTERNS = [
  [470, 1430], [810, 1430], [450, 1660], [830, 1660], [640, 1385], [640, 1705],
  [1975, 1145], [1975, 1275], [2325, 1145], [2325, 1275],
  [1240, 1190], [1420, 1190], [2900, 1490], [3060, 1490],
];
export function drawLantern(ctx, x, y, time, glow) {
  shadow(ctx, x, y + 4, 13);
  ctx.strokeStyle = '#4a3b30'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 62); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x, y - 62); ctx.lineTo(x + 14, y - 62); ctx.stroke();
  const flicker = 0.9 + Math.sin(time * 7 + x * 0.05) * 0.1;
  const halo = ctx.createRadialGradient(x + 14, y - 48, 2, x + 14, y - 48, 46 * flicker);
  halo.addColorStop(0, `rgba(255,205,110,${(0.55 * glow).toFixed(3)})`);
  halo.addColorStop(1, 'rgba(255,180,80,0)');
  ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(x + 14, y - 48, 46 * flicker, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#ff9f43';
  ctx.beginPath(); ctx.ellipse(x + 14, y - 48, 10, 13, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#ffe9a3';
  ctx.beginPath(); ctx.ellipse(x + 14, y - 48, 5.5, 8, 0, 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(160,80,30,0.8)'; ctx.lineWidth = 1.6;
  for (const dx of [-6, 0, 6]) {
    ctx.beginPath(); ctx.moveTo(x + 14 + dx, y - 60); ctx.lineTo(x + 14 + dx, y - 36); ctx.stroke();
  }
  ctx.fillStyle = '#8a5a44'; ctx.fillRect(x + 7, y - 64, 14, 5); ctx.fillRect(x + 7, y - 37, 14, 5);
}

// A small name pill over each villager: the vale is inhabited, and the
// quest giver is findable at a glance.
export function drawNameTag(ctx, x, y, name) {
  ctx.font = 'bold 14px Georgia, serif';
  const w = ctx.measureText(name).width + 18;
  ctx.fillStyle = 'rgba(24,32,38,0.72)';
  ctx.beginPath(); ctx.roundRect(x - w / 2, y - 12, w, 24, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.65)'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = '#fff8e7'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(name, x, y + 1);
}

// Wooden way-signs at every landmark, naming the place in the world itself.
export function drawWaySign(ctx, x, y, name) {
  shadow(ctx, x, y + 4, 16);
  ctx.fillStyle = '#7a4f33'; ctx.fillRect(x - 4, y - 34, 8, 38);
  ctx.font = 'bold 15px Georgia, serif';
  const w = Math.max(86, ctx.measureText(name).width + 22);
  ctx.fillStyle = '#a9743f';
  ctx.beginPath(); ctx.roundRect(x - w / 2, y - 62, w, 30, 6); ctx.fill();
  ctx.strokeStyle = '#7a4f33'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.fillStyle = '#fff3d6'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(name, x, y - 46);
}

// Living sky, drawn in screen space after the world: drifting cloud
// shadows, a skein of birds crossing the vale, and pollen by day that
// turns to fireflies at dusk. All deterministic from time alone.
export function drawAmbientLife(ctx, view, state) {
  const { time } = state;
  for (let i = 0; i < 4; i++) {
    const cx = ((time * (14 + i * 5) + i * 430) % (view.w + 560)) - 280;
    const cy = 90 + i * 150 + Math.sin(time * 0.2 + i * 2) * 26;
    ctx.fillStyle = 'rgba(30,50,40,0.10)';
    for (const [dx, dy, rx] of [[0, 0, 150], [-95, 18, 95], [100, 14, 105]]) {
      ctx.beginPath(); ctx.ellipse(cx + dx, cy + dy, rx, rx * 0.34, 0, 0, 6.29); ctx.fill();
    }
  }
  // Birds: two loose skeins, wings flapping, crossing left to right.
  ctx.strokeStyle = 'rgba(38,52,64,0.55)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  for (let flock = 0; flock < 2; flock++) {
    const fx = ((time * (46 + flock * 17) + flock * 760) % (view.w + 420)) - 210;
    const fy = 120 + flock * 210 + Math.sin(time * 0.5 + flock * 3) * 22;
    for (let i = 0; i < 5; i++) {
      const bx = fx - i * 34, by = fy + Math.abs(i - 2) * 13 + Math.sin(time * 2 + i) * 3;
      const flap = Math.sin(time * 9 + i * 1.3 + flock) * 7;
      ctx.beginPath();
      ctx.moveTo(bx - 13, by - flap); ctx.quadraticCurveTo(bx - 4, by + 3, bx, by);
      ctx.quadraticCurveTo(bx + 4, by + 3, bx + 13, by - flap);
      ctx.stroke();
    }
  }
  // Ember-petals shake loose from the festival trees and drift down
  // across the whole vale, tumbling as they fall.
  for (let i = 0; i < 26; i++) {
    const seed = i * 271.3;
    const fall = (time * (26 + (i % 4) * 7) + seed * 3) % (view.h + 60);
    const px = ((seed * 5.1 + time * 20) % (view.w + 80)) - 40 + Math.sin(time * 1.6 + seed) * 22;
    const py = fall - 30;
    ctx.save(); ctx.translate(px, py); ctx.rotate(time * (1 + (i % 3) * 0.5) + seed);
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255,180,110,0.85)' : 'rgba(255,183,213,0.8)';
    ctx.beginPath(); ctx.ellipse(0, 0, 6.5, 3.6, 0, 0, 6.29); ctx.fill();
    ctx.restore();
  }
  // Pollen / fireflies drifting on the breeze.
  const duskGlow = Math.max(0, Math.sin((state.dayT - 0.6) * 6.283));
  for (let i = 0; i < 34; i++) {
    const seed = i * 137.5;
    const px = (seed * 7 + time * (16 + (i % 5) * 6)) % view.w;
    const py = (seed * 3.1) % view.h + Math.sin(time * 1.4 + seed) * 18;
    const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(time * 2.2 + seed));
    ctx.fillStyle = duskGlow > 0.35
      ? `rgba(255,224,130,${(0.85 * twinkle).toFixed(3)})`
      : `rgba(255,250,220,${(0.5 * twinkle).toFixed(3)})`;
    ctx.beginPath(); ctx.arc(px, py, duskGlow > 0.35 ? 2.8 : 2, 0, 6.29); ctx.fill();
  }
}

// Ember the courier cat: a small orange companion who trots at your heel
// on foot and rides in the trike crate, teal scarf flying. She makes the
// crossing feel shared, not solo.
export function drawCat(ctx, cat, time) {
  const face = cat.face || 1;
  const trot = cat.moving ? Math.sin(cat.walk) : 0;
  const bob = cat.moving ? Math.abs(Math.sin(cat.walk)) * 3 : Math.sin(time * 2.2) * 0.8;
  shadow(ctx, cat.x, cat.y + 4, 17);
  ctx.save(); ctx.translate(cat.x, cat.y - bob); ctx.scale(face, 1);
  // Tail, wagging high.
  ctx.strokeStyle = '#e08a3c'; ctx.lineWidth = 5.5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-14, -12);
  ctx.quadraticCurveTo(-26, -22, -22 + Math.sin(time * 5.2) * 5, -36);
  ctx.stroke();
  ctx.strokeStyle = '#b5651d'; ctx.lineWidth = 5.5;
  ctx.beginPath(); ctx.moveTo(-23 + Math.sin(time * 5.2) * 4, -32);
  ctx.lineTo(-22 + Math.sin(time * 5.2) * 5, -36); ctx.stroke();
  // Legs trot in diagonal pairs; tucked when sitting in the crate.
  ctx.strokeStyle = '#d97e33'; ctx.lineWidth = 5;
  if (cat.sitting) {
    ctx.beginPath(); ctx.moveTo(8, -6); ctx.lineTo(14, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(2, -6); ctx.lineTo(7, 0); ctx.stroke();
  } else {
    for (const [lx, ph] of [[-10, 0], [-4, 3.14], [8, 3.14], [13, 0]]) {
      ctx.beginPath(); ctx.moveTo(lx, -8);
      ctx.lineTo(lx + Math.sin(cat.walk + ph) * (cat.moving ? 6 : 0), 1); ctx.stroke();
    }
  }
  // Body with tabby stripes and a cream chest.
  ctx.fillStyle = '#f0a04b';
  ctx.beginPath(); ctx.ellipse(0, -14, 19, 11.5, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#fdf3e0';
  ctx.beginPath(); ctx.ellipse(11, -11, 8, 7.5, 0, 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(181,101,29,0.85)'; ctx.lineWidth = 3;
  for (const sx of [-9, -2, 5]) {
    ctx.beginPath(); ctx.moveTo(sx, -24); ctx.quadraticCurveTo(sx + 2, -16, sx, -9); ctx.stroke();
  }
  // Head, ears, whiskers, teal scarf to match the courier.
  ctx.fillStyle = '#f0a04b';
  ctx.beginPath(); ctx.arc(17, -24, 10.5, 0, 6.29); ctx.fill();
  for (const ex of [10, 21]) {
    ctx.beginPath(); ctx.moveTo(ex - 4, -31); ctx.lineTo(ex, -41); ctx.lineTo(ex + 5, -30); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffcfd6';
    ctx.beginPath(); ctx.moveTo(ex - 1.6, -32); ctx.lineTo(ex + 0.4, -37.5); ctx.lineTo(ex + 3, -31); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f0a04b';
  }
  ctx.fillStyle = '#33241c';
  ctx.beginPath(); ctx.arc(21, -25, 1.9, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#e4572e';
  ctx.beginPath(); ctx.moveTo(26.5, -21); ctx.lineTo(29.5, -20); ctx.lineTo(26.5, -18.6); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 1.3;
  for (const wy of [-21, -18.5]) {
    ctx.beginPath(); ctx.moveTo(24, wy); ctx.lineTo(34, wy - 1.5); ctx.stroke();
  }
  ctx.strokeStyle = '#2a9d8f'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(8, -17); ctx.quadraticCurveTo(13, -13, 19, -16); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(9, -15);
  ctx.quadraticCurveTo(2 - Math.sin(time * 6) * 3, -10, -2 - Math.sin(time * 6) * 4, -4);
  ctx.stroke();
  ctx.restore();
  if (!cat.sitting) drawNameTag(ctx, cat.x, cat.y - 58, 'Ember 🐾');
}

// Tethered festival balloons bob over the landmarks, striped envelopes
// and pennant strings swaying, ground shadows sliding beneath them: the
// vale is dressed for tonight from the ground to the sky.
const BALLOONS = [
  { x: 980, y: 1510, c1: '#e4572e', c2: '#fff3d6', phase: 0.4 },
  { x: 2570, y: 1390, c1: '#2a9d8f', c2: '#fff3d6', phase: 2.1 },
  { x: 2150, y: 660, c1: '#6c4ab6', c2: '#ffd9ec', phase: 4.0 },
  { x: 2980, y: 1380, c1: '#d94f3d', c2: '#fff3d6', phase: 1.2 },
  { x: 1520, y: 1720, c1: '#3e6fb0', c2: '#ffe9a3', phase: 5.3 },
];
export function drawBalloon(ctx, b, time, duskGlow) {
  const swayX = Math.sin(time * 0.16 + b.phase) * 46;
  const bobY = Math.sin(time * 0.45 + b.phase * 2) * 10;
  const gx = b.x + swayX, gy = b.y;              // tether anchor on the ground
  const ex = gx, ey = gy - 196 + bobY;           // envelope centre
  // Sliding ground shadow + tether line down to the anchor stake.
  ctx.fillStyle = 'rgba(30,50,40,0.16)';
  ctx.beginPath(); ctx.ellipse(gx + 42, gy + 16, 58, 17, 0, 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(90,70,50,0.55)'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(ex, ey + 86);
  ctx.quadraticCurveTo(gx + 14, gy - 70, gx, gy); ctx.stroke();
  ctx.fillStyle = '#7a4f33'; ctx.fillRect(gx - 3, gy - 12, 6, 14);
  // Pennant string under the basket.
  const flagColors = ['#e4572e', '#f2c14e', '#2a9d8f', '#ff8fab'];
  for (let i = 0; i < 5; i++) {
    const fx = ex - 34 + i * 17, fy = ey + 92 + Math.sin(i * 1.2 + time * 2.4) * 2.5;
    ctx.fillStyle = flagColors[(i + Math.floor(b.phase)) % 4];
    ctx.beginPath(); ctx.moveTo(fx - 6, fy); ctx.lineTo(fx + 6, fy); ctx.lineTo(fx, fy + 13); ctx.closePath(); ctx.fill();
  }
  // Ropes and wicker basket with a tiny aeronaut.
  ctx.strokeStyle = 'rgba(90,70,50,0.8)'; ctx.lineWidth = 2;
  for (const dx of [-30, -12, 12, 30]) {
    ctx.beginPath(); ctx.moveTo(ex + dx, ey + 44); ctx.lineTo(ex + dx * 0.55, ey + 76); ctx.stroke();
  }
  ctx.fillStyle = '#a9743f';
  ctx.beginPath();
  ctx.moveTo(ex - 21, ey + 74); ctx.lineTo(ex + 21, ey + 74);
  ctx.lineTo(ex + 16, ey + 96); ctx.lineTo(ex - 16, ey + 96); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(122,79,51,0.9)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(ex - 19, ey + 84); ctx.lineTo(ex + 19, ey + 84); ctx.stroke();
  ctx.fillStyle = '#f2c14e'; ctx.beginPath(); ctx.arc(ex, ey + 68, 8, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#e4572e'; ctx.fillRect(ex - 9, ey + 60, 18, 5);
  // Burner glow, brighter as dusk falls.
  if (duskGlow > 0.15) {
    const halo = ctx.createRadialGradient(ex, ey + 62, 2, ex, ey + 62, 42);
    halo.addColorStop(0, `rgba(255,190,90,${(0.75 * duskGlow).toFixed(3)})`);
    halo.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(ex, ey + 62, 42, 0, 6.29); ctx.fill();
  }
  // Striped envelope: clipped vertical gores with a scalloped skirt.
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(ex, ey - 62);
  ctx.bezierCurveTo(ex + 58, ey - 62, ex + 62, ey - 8, ex + 34, ey + 34);
  ctx.lineTo(ex + 20, ey + 52); ctx.lineTo(ex - 20, ey + 52); ctx.lineTo(ex - 34, ey + 34);
  ctx.bezierCurveTo(ex - 62, ey - 8, ex - 58, ey - 62, ex, ey - 62);
  ctx.closePath(); ctx.clip();
  ctx.fillStyle = b.c2; ctx.fillRect(ex - 64, ey - 64, 128, 118);
  ctx.fillStyle = b.c1;
  for (const [gx0, gw] of [[-62, 26], [-18, 36], [36, 26]]) {
    ctx.beginPath(); ctx.ellipse(ex + gx0 + gw / 2, ey - 4, gw / 2, 62, 0, 0, 6.29); ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath(); ctx.ellipse(ex - 24, ey - 34, 16, 26, -0.4, 0, 6.29); ctx.fill();
  ctx.fillStyle = b.c1; ctx.fillRect(ex - 64, ey + 40, 128, 14);
  ctx.restore();
  ctx.strokeStyle = 'rgba(90,60,40,0.45)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(ex, ey - 6, 57, 58, 0, 0, 6.29); ctx.stroke();
  ctx.fillStyle = '#f2c14e'; ctx.beginPath(); ctx.arc(ex, ey - 64, 6, 0, 6.29); ctx.fill();
}

// Deer graze the pinewood edge and the lake meadow, heads dipping,
// ears flicking — startle them with the courier bell and they bound off.
const DEER = [
  { x: 2300, y: 670, phase: 0.7, antlers: true, face: -1 },
  { x: 2530, y: 710, phase: 2.9, antlers: false, face: -1 },
  { x: 1760, y: 1520, phase: 1.8, antlers: false, face: 1 },
  { x: 1080, y: 2020, phase: 4.4, antlers: true, face: 1 },
];
export function drawDeer(ctx, d, time, startleT) {
  const graze = Math.max(0, Math.sin(time * 0.35 + d.phase * 3)) ** 2;
  const hop = startleT > 0 ? Math.abs(Math.sin((1 - startleT) * 9 + d.phase)) * 16 * startleT : 0;
  const x = d.x + Math.sin(time * 0.07 + d.phase) * 26 + (startleT > 0 ? d.face * (1 - startleT) * 60 : 0);
  const y = d.y + Math.cos(time * 0.05 + d.phase * 1.7) * 12;
  shadow(ctx, x, y + 4, 30);
  ctx.save(); ctx.translate(x, y - hop); ctx.scale(d.face, 1);
  ctx.strokeStyle = '#8a5a44'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  const legSwing = startleT > 0 ? Math.sin(time * 16 + d.phase) * 10 : 0;
  for (const [lx, ph] of [[-18, 0], [-11, 3.14], [15, 3.14], [22, 0]]) {
    ctx.beginPath(); ctx.moveTo(lx, -22);
    ctx.lineTo(lx + Math.sin(ph) * legSwing * 0.4, 0); ctx.stroke();
  }
  ctx.fillStyle = '#b07a52';
  ctx.beginPath(); ctx.ellipse(0, -34, 32, 17, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#fdf3e0';
  for (const [sx, sy] of [[-16, -40], [-4, -30], [8, -42], [16, -32], [-24, -32]]) {
    ctx.beginPath(); ctx.ellipse(sx, sy, 4.5, 3, 0, 0, 6.29); ctx.fill();
  }
  ctx.beginPath(); ctx.ellipse(-31, -44, 7, 9, 0.5, 0, 6.29); ctx.fill(); // tail
  // Neck + head: dips to graze, snaps up alert when startled.
  const headY = -62 + graze * 30 - (startleT > 0 ? 8 : 0);
  const headX = 40 + graze * 8;
  ctx.strokeStyle = '#b07a52'; ctx.lineWidth = 13;
  ctx.beginPath(); ctx.moveTo(24, -42); ctx.quadraticCurveTo(36, -52 + graze * 14, headX, headY); ctx.stroke();
  ctx.fillStyle = '#b07a52';
  ctx.beginPath(); ctx.ellipse(headX + 6, headY - 2, 13, 9, 0.35, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#fdf3e0';
  ctx.beginPath(); ctx.ellipse(headX + 15, headY + 2, 6, 5, 0.35, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#33241c'; ctx.beginPath(); ctx.arc(headX + 19, headY, 2.6, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(headX + 6, headY - 5, 2.4, 0, 6.29); ctx.fill();
  const flick = Math.sin(time * 3 + d.phase * 5) > 0.92 ? -6 : 0;
  ctx.fillStyle = '#b07a52';
  ctx.beginPath(); ctx.ellipse(headX - 4, headY - 12 + flick, 5, 10, -0.6, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#ffcfd6';
  ctx.beginPath(); ctx.ellipse(headX - 4, headY - 12 + flick, 2.4, 6, -0.6, 0, 6.29); ctx.fill();
  if (d.antlers) {
    ctx.strokeStyle = '#7a5c40'; ctx.lineWidth = 3.4;
    for (const dir of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(headX + dir * 3, headY - 10);
      ctx.quadraticCurveTo(headX + dir * 12, headY - 30, headX + dir * 8, headY - 44);
      ctx.moveTo(headX + dir * 8, headY - 26); ctx.lineTo(headX + dir * 18, headY - 34);
      ctx.moveTo(headX + dir * 10, headY - 36); ctx.lineTo(headX + dir * 19, headY - 42);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// Festival market stalls at the village gates: striped awnings, crates of
// produce and hanging lanterns — Lanternwick is dressing for tonight.
export function drawMarketStall(ctx, x, y, awning, goods, time) {
  shadow(ctx, x, y + 26, 62);
  ctx.strokeStyle = '#7a4f33'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  for (const dx of [-46, 46]) {
    ctx.beginPath(); ctx.moveTo(x + dx, y + 24); ctx.lineTo(x + dx, y - 46); ctx.stroke();
  }
  // Counter and crates.
  ctx.fillStyle = '#a9743f'; ctx.fillRect(x - 52, y - 6, 104, 30);
  ctx.fillStyle = '#8a5f2c'; ctx.fillRect(x - 52, y - 6, 104, 7);
  ctx.strokeStyle = 'rgba(90,60,35,0.7)'; ctx.lineWidth = 2;
  for (const dx of [-26, 0, 26]) {
    ctx.beginPath(); ctx.moveTo(x + dx, y + 1); ctx.lineTo(x + dx, y + 24); ctx.stroke();
  }
  // Goods: heaped rounds in three crates.
  goods.forEach((color, ci) => {
    const cx = x - 34 + ci * 34;
    ctx.fillStyle = '#c98f4e'; ctx.fillRect(cx - 15, y - 16, 30, 12);
    ctx.fillStyle = color;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.arc(cx - 10 + (i % 3) * 10, y - 18 - Math.floor(i / 3) * 7, 5.6, 0, 6.29);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath(); ctx.arc(cx - 4, y - 24, 2, 0, 6.29); ctx.fill();
  });
  // Striped awning with a scalloped hem, swaying a breath.
  const sway = Math.sin(time * 1.8 + x * 0.02) * 2;
  for (let i = 0; i < 7; i++) {
    ctx.fillStyle = i % 2 ? '#fff6e3' : awning;
    const ax = x - 62 + i * 18;
    ctx.beginPath();
    ctx.moveTo(ax, y - 44); ctx.lineTo(ax + 12, y - 72 + sway); ctx.lineTo(ax + 30, y - 72 + sway);
    ctx.lineTo(ax + 18, y - 44); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(ax + 9, y - 44, 9, 0, 3.14); ctx.fill();
  }
  // Paper lanterns under the awning corners.
  for (const dx of [-48, 48]) {
    ctx.fillStyle = '#ff9f43';
    ctx.beginPath(); ctx.ellipse(x + dx, y - 34, 7, 9, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#ffe9a3';
    ctx.beginPath(); ctx.ellipse(x + dx, y - 34, 3.6, 5.6, 0, 0, 6.29); ctx.fill();
  }
}

// The maypole on the plaza: ribbons stream from its crown, ready for the
// Festival of Embers dance.
export function drawMaypole(ctx, x, y, time) {
  shadow(ctx, x, y + 6, 30);
  ctx.fillStyle = '#c9b995';
  ctx.beginPath(); ctx.ellipse(x, y + 4, 34, 11, 0, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#7a4f33'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 128); ctx.stroke();
  const colors = ['#e4572e', '#f2c14e', '#2a9d8f', '#ff8fab', '#3e6fb0', '#c77dff'];
  colors.forEach((color, i) => {
    const a = (i / colors.length) * 6.283 + Math.sin(time * 0.7) * 0.08;
    const ex = x + Math.cos(a) * 47, ey = y - 56 + Math.sin(a) * 12;
    ctx.strokeStyle = color; ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.moveTo(x, y - 122);
    ctx.quadraticCurveTo(x + Math.cos(a) * 34, y - 92 + Math.sin(time * 2.4 + i * 1.7) * 5, ex, ey);
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.moveTo(ex - 6, ey); ctx.lineTo(ex + 6, ey); ctx.lineTo(ex, ey + 13); ctx.closePath(); ctx.fill();
  });
  // Wreath and ember orb at the crown.
  ctx.strokeStyle = '#4c8f42'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(x, y - 118, 17, 0, 6.29); ctx.stroke();
  ctx.fillStyle = '#ff8fab';
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * 6.283;
    ctx.beginPath(); ctx.arc(x + Math.cos(a) * 17, y - 118 + Math.sin(a) * 17, 3.6, 0, 6.29); ctx.fill();
  }
  const glow = ctx.createRadialGradient(x, y - 142, 2, x, y - 142, 30);
  glow.addColorStop(0, 'rgba(255,190,100,0.9)'); glow.addColorStop(1, 'rgba(255,150,60,0)');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, y - 142, 30, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#ffb26b'; ctx.beginPath(); ctx.arc(x, y - 142, 8, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#fff1d6'; ctx.beginPath(); ctx.arc(x - 2, y - 145, 3, 0, 6.29); ctx.fill();
}

// Reed beds fringe the riverbanks and fish leap in silver arcs: the
// Ember River is alive where the road crosses it.
export function drawRiverLife(ctx, camX, camY, view, time) {
  const inView = (x, y, m = 90) => x > camX - m && x < camX + view.w + m && y > camY - m && y < camY + view.h + m;
  for (let seg = 0; seg < RIVER.length - 1; seg++) {
    const [ax, ay] = RIVER[seg], [bx, by] = RIVER[seg + 1];
    const len = Math.hypot(bx - ax, by - ay);
    const nx = -(by - ay) / len, ny = (bx - ax) / len;
    for (let d = 30; d < len; d += 64) {
      const t = d / len;
      for (const side of [-1, 1]) {
        const seed = Math.sin(seg * 91.7 + d * 0.37 + side * 4.1) * 43758.5;
        if (seed - Math.floor(seed) < 0.42) continue; // gaps keep it natural
        const rx = ax + (bx - ax) * t + nx * side * 60;
        const ry = ay + (by - ay) * t + ny * side * 60;
        if (!inView(rx, ry)) continue;
        const sway = Math.sin(time * 1.9 + rx * 0.03) * 3;
        ctx.strokeStyle = 'rgba(62,124,66,0.9)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
        for (let blade = -2; blade <= 2; blade++) {
          ctx.beginPath(); ctx.moveTo(rx + blade * 5, ry);
          ctx.quadraticCurveTo(rx + blade * 6 + sway, ry - 20, rx + blade * 8 + sway * 1.6, ry - 34 - Math.abs(blade) * -3);
          ctx.stroke();
        }
        ctx.fillStyle = '#8a5a44';
        ctx.beginPath(); ctx.ellipse(rx + sway * 1.6, ry - 38, 3.4, 8, sway * 0.04, 0, 6.29); ctx.fill();
      }
    }
  }
  // Leaping fish at fixed pools, each on its own slow cycle.
  const pools = [[2110, 1010], [2265, 1415], [2010, 1760], [1470, 2210], [2070, 700]];
  pools.forEach(([px, py], i) => {
    if (!inView(px, py, 140)) return;
    const cycle = (time * 0.14 + [0.1, 0.8, 0.45, 0.62, 0.25][i]) % 1;
    // Splash rings where the fish left and will land.
    ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 2.2;
    for (const sx of [px - 34, px + 34]) {
      ctx.beginPath();
      ctx.ellipse(sx, py + 6, 12 + Math.sin(time * 3 + i) * 3, 4, 0, 0, 6.29);
      ctx.stroke();
    }
    if (cycle > 0.22) return;
    const t = cycle / 0.22;
    const fx = px - 34 + t * 68;
    const fy = py - Math.sin(t * 3.1416) * 46;
    const tilt = Math.cos(t * 3.1416) * -0.9;
    ctx.save(); ctx.translate(fx, fy); ctx.rotate(tilt);
    ctx.fillStyle = '#bfe3f2';
    ctx.beginPath(); ctx.ellipse(0, 0, 17, 6.5, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#7fb8d4';
    ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(-26, -8); ctx.lineTo(-26, 8); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-2, -5); ctx.lineTo(4, -12); ctx.lineTo(8, -4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ff8fab';
    ctx.beginPath(); ctx.ellipse(2, 1, 10, 3, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#22303c'; ctx.beginPath(); ctx.arc(11, -2, 2, 0, 6.29); ctx.fill();
    ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let drop = 0; drop < 5; drop++) {
      ctx.beginPath();
      ctx.arc(fx - 12 + drop * 6, fy + 8 + Math.sin(drop * 2.1 + time * 9) * 3, 2, 0, 6.29);
      ctx.fill();
    }
  });
}

// A fisher's rowboat drifts the Ember River below Stone Bridge (and a
// second on Lake Lumen): bobbing hull, lantern at the bow, rod out over
// lily pads, bobber rings spreading where the line lands.
export function drawBoat(ctx, x, y, time, phase) {
  const bob = Math.sin(time * 1.4 + phase) * 3;
  const tilt = Math.sin(time * 0.9 + phase * 2) * 0.03;
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 2.2;
  for (let i = 0; i < 3; i++) {
    const r = 52 + i * 22 + Math.sin(time * 1.8 + phase + i) * 4;
    ctx.beginPath(); ctx.ellipse(x, y + 16, r, r * 0.24, 0, 0.25, 2.9); ctx.stroke();
  }
  drawPerson(ctx, x - 14, y + 2 + bob, {
    color: '#2a9d8f', hat: '#f4f1de', face: 1, walk: 0, scale: 0.8,
  });
  ctx.save(); ctx.translate(x, y + bob); ctx.rotate(tilt);
  // Hull with plank seams and a teal gunwale.
  ctx.fillStyle = '#8a5f2c';
  ctx.beginPath();
  ctx.moveTo(-58, -8); ctx.quadraticCurveTo(-46, 16, -18, 20);
  ctx.lineTo(34, 20); ctx.quadraticCurveTo(58, 12, 66, -10);
  ctx.quadraticCurveTo(0, 2, -58, -8); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a9743f';
  ctx.beginPath();
  ctx.moveTo(-58, -8); ctx.quadraticCurveTo(0, 4, 66, -10);
  ctx.lineTo(60, -2); ctx.quadraticCurveTo(0, 10, -52, -1); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#1f7a72'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-58, -8); ctx.quadraticCurveTo(0, 4, 66, -10); ctx.stroke();
  ctx.strokeStyle = 'rgba(90,60,35,0.65)'; ctx.lineWidth = 2;
  for (const px of [-34, -8, 18, 42]) {
    ctx.beginPath(); ctx.moveTo(px, 2); ctx.lineTo(px - 3, 17); ctx.stroke();
  }
  // Crate of the morning's catch and a resting oar.
  ctx.fillStyle = '#c98f4e'; ctx.fillRect(-52, -16, 26, 13);
  ctx.fillStyle = '#bfe3f2';
  for (const fx of [-46, -37, -29]) {
    ctx.beginPath(); ctx.ellipse(fx, -16, 6, 3, -0.4, 0, 6.29); ctx.fill();
  }
  ctx.strokeStyle = '#7a4f33'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(28, 8); ctx.lineTo(58, 26); ctx.stroke();
  ctx.fillStyle = '#a9743f';
  ctx.beginPath(); ctx.ellipse(62, 28, 10, 4.5, 0.6, 0, 6.29); ctx.fill();
  // Bow lantern, lit for the festival run home.
  ctx.strokeStyle = '#4a3b30'; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.moveTo(56, -8); ctx.lineTo(56, -34); ctx.stroke();
  const halo = ctx.createRadialGradient(56, -40, 2, 56, -40, 30);
  halo.addColorStop(0, 'rgba(255,205,110,0.75)'); halo.addColorStop(1, 'rgba(255,180,80,0)');
  ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(56, -40, 30, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#ff9f43';
  ctx.beginPath(); ctx.ellipse(56, -40, 7.5, 9.5, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#ffe9a3';
  ctx.beginPath(); ctx.ellipse(56, -40, 4, 6, 0, 0, 6.29); ctx.fill();
  ctx.restore();
  // Rod, line and bobber.
  const tipX = x + 86, tipY = y - 72 + bob;
  ctx.strokeStyle = '#5a4632'; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x + 2, y - 34 + bob);
  ctx.quadraticCurveTo(x + 48, y - 66 + bob, tipX, tipY); ctx.stroke();
  const bobX = x + 104 + Math.sin(time * 1.1 + phase) * 4;
  const bobY = y + 26 + Math.sin(time * 2.2 + phase) * 2;
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(tipX, tipY);
  ctx.quadraticCurveTo(tipX + 16, (tipY + bobY) / 2, bobX, bobY); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(bobX, bobY + 3, 13 + Math.sin(time * 2.6 + phase) * 3, 4, 0, 0, 6.29);
  ctx.stroke();
  ctx.fillStyle = '#e4572e'; ctx.beginPath(); ctx.arc(bobX, bobY, 5, 3.14, 6.29); ctx.fill();
  ctx.fillStyle = '#fff6e3'; ctx.beginPath(); ctx.arc(bobX, bobY, 5, 0, 3.14); ctx.fill();
}

// Lily pads with lotus blooms cluster in the slow water by the boats.
export function drawLilyPad(ctx, x, y, s, bloom, time) {
  const drift = Math.sin(time * 0.7 + x * 0.02) * 2;
  ctx.fillStyle = '#4c9560';
  ctx.beginPath();
  ctx.moveTo(x + drift, y);
  ctx.arc(x + drift, y, 17 * s, 0.5, 5.7);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(46,94,40,0.7)'; ctx.lineWidth = 1.8;
  for (const a of [1.2, 2.4, 3.6, 4.8]) {
    ctx.beginPath(); ctx.moveTo(x + drift, y);
    ctx.lineTo(x + drift + Math.cos(a) * 15 * s, y + Math.sin(a) * 15 * s); ctx.stroke();
  }
  if (bloom) {
    ctx.fillStyle = '#ff8fab';
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * 6.283 + 0.4;
      ctx.beginPath();
      ctx.ellipse(x + drift + Math.cos(a) * 6 * s, y - 3 + Math.sin(a) * 4 * s,
        6 * s, 3.6 * s, a, 0, 6.29);
      ctx.fill();
    }
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.arc(x + drift, y - 3, 3.4 * s, 0, 6.29); ctx.fill();
  }
}

// Festival kites ride the vale breeze over the bridge meadow and the
// shrine road: a child on the string, diamond sail dipping, bow tail
// fluttering behind it.
const KITES = [
  { x: 1750, y: 1380, dx: 60, dy: -250, c1: '#e4572e', c2: '#f2c14e', phase: 0.8, coat: '#c77dff' },
  { x: 3060, y: 735, dx: -158, dy: -278, c1: '#3e6fb0', c2: '#ff8fab', phase: 2.6, coat: '#e4572e' },
  { x: 1180, y: 2050, dx: 142, dy: -272, c1: '#2a9d8f', c2: '#fff3d6', phase: 4.4, coat: '#f2c14e' },
  { x: 330, y: 2060, dx: 150, dy: -280, c1: '#c77dff', c2: '#90e0ef', phase: 5.5, coat: '#2a9d8f' },
];
export function drawKite(ctx, k, time) {
  const swayX = Math.sin(time * 0.55 + k.phase) * 30;
  const dipY = Math.sin(time * 0.9 + k.phase * 2) * 14;
  const kx = k.x + k.dx + swayX, ky = k.y + k.dy + dipY;
  const tilt = Math.sin(time * 0.7 + k.phase) * 0.22 + (k.dx > 0 ? 0.14 : -0.14);
  // Ground shadow sliding under the sail.
  ctx.fillStyle = 'rgba(30,50,40,0.16)';
  ctx.beginPath();
  ctx.ellipse(kx + 36, k.y + 26, 34, 11, 0.3, 0, 6.29); ctx.fill();
  // The child holding the string, spool in hand.
  drawPerson(ctx, k.x, k.y, {
    color: k.coat, hat: '#fff3d6', face: k.dx > 0 ? 1 : -1, walk: 0, scale: 0.72,
  });
  const handX = k.x + (k.dx > 0 ? 12 : -12), handY = k.y - 30;
  ctx.strokeStyle = 'rgba(70,55,40,0.65)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(handX, handY);
  ctx.quadraticCurveTo((handX + kx) / 2 + 24, (handY + ky) / 2 + 34, kx, ky + 30);
  ctx.stroke();
  ctx.fillStyle = '#a9743f'; ctx.fillRect(handX - 5, handY - 4, 10, 8);
  // Diamond sail in two colours with crossed spars.
  ctx.save(); ctx.translate(kx, ky); ctx.rotate(tilt);
  ctx.fillStyle = k.c1;
  ctx.beginPath();
  ctx.moveTo(0, -46); ctx.lineTo(34, -6); ctx.lineTo(0, 40); ctx.closePath(); ctx.fill();
  ctx.fillStyle = k.c2;
  ctx.beginPath();
  ctx.moveTo(0, -46); ctx.lineTo(-34, -6); ctx.lineTo(0, 40); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.moveTo(0, -46); ctx.lineTo(13, -20); ctx.lineTo(0, 2); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(90,60,40,0.7)'; ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(0, -46); ctx.lineTo(0, 40);
  ctx.moveTo(-34, -6); ctx.lineTo(34, -6);
  ctx.stroke();
  ctx.fillStyle = '#fff6e3'; ctx.beginPath(); ctx.arc(0, -6, 4.5, 0, 6.29); ctx.fill();
  ctx.restore();
  // Bow tail streaming and fluttering below the sail.
  const tailColors = ['#e4572e', '#f2c14e', '#2a9d8f', '#ff8fab', '#3e6fb0'];
  let tx = kx, ty = ky + 40;
  ctx.strokeStyle = 'rgba(70,55,40,0.55)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(tx, ty);
  const tailPts = [];
  for (let i = 1; i <= 5; i++) {
    const px = kx - (k.dx > 0 ? 1 : -1) * i * 13 + Math.sin(time * 2.6 + k.phase + i * 1.3) * 9;
    const py = ky + 40 + i * 19;
    tailPts.push([px, py]);
    ctx.quadraticCurveTo(tx, ty + 12, px, py);
    tx = px; ty = py;
  }
  ctx.stroke();
  tailPts.forEach(([px, py], i) => {
    ctx.fillStyle = tailColors[(i + Math.floor(k.phase)) % 5];
    const flutter = Math.sin(time * 5 + i * 1.7 + k.phase) * 3;
    ctx.beginPath();
    ctx.moveTo(px, py); ctx.lineTo(px - 10, py - 5 + flutter); ctx.lineTo(px - 10, py + 6 + flutter);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(px, py); ctx.lineTo(px + 10, py - 5 - flutter); ctx.lineTo(px + 10, py + 6 - flutter);
    ctx.closePath(); ctx.fill();
  });
}

// Sky lanterns rise from every landmark as the light fades — faint
// paper ghosts by day, a slow river of ember-light at dusk, rehearsing
// for the Festival of Embers tonight.
export function drawSkyLanterns(ctx, camX, camY, view, time, glow) {
  const bases = [[620, 1500], [1330, 1120], [2150, 1210], [2680, 380], [2980, 1560], [1520, 1900]];
  bases.forEach(([bx, by], bi) => {
    for (let i = 0; i < 3; i++) {
      const seed = bi * 3.7 + i * 1.93;
      const rise = (time * 15 + seed * 113) % 280;
      const x = bx + Math.sin(seed * 7) * 130 + rise * 0.32 + Math.sin(time * 0.8 + seed * 5) * 12;
      const y = by - 96 - rise;
      if (x < camX - 60 || x > camX + view.w + 60 || y < camY - 60 || y > camY + view.h + 60) continue;
      const fade = Math.sin((rise / 280) * 3.1416);
      const alpha = (0.16 + glow * 0.84) * fade;
      if (alpha < 0.04) continue;
      const s = 0.75 + (i % 3) * 0.22;
      const halo = ctx.createRadialGradient(x, y, 2, x, y, 34 * s);
      halo.addColorStop(0, `rgba(255,196,100,${(0.65 * alpha).toFixed(3)})`);
      halo.addColorStop(1, 'rgba(255,170,80,0)');
      ctx.fillStyle = halo;
      ctx.beginPath(); ctx.arc(x, y, 34 * s, 0, 6.29); ctx.fill();
      ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
      ctx.rotate(Math.sin(time * 0.9 + seed * 4) * 0.08);
      ctx.fillStyle = `rgba(255,${Math.round(150 + glow * 40)},80,${(0.92 * alpha).toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(-8, -13); ctx.quadraticCurveTo(-13, 0, -9, 12);
      ctx.lineTo(9, 12); ctx.quadraticCurveTo(13, 0, 8, -13);
      ctx.quadraticCurveTo(0, -17, -8, -13);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = `rgba(255,240,200,${(0.95 * alpha).toFixed(3)})`;
      ctx.beginPath(); ctx.ellipse(0, 4, 4.2, 6, 0, 0, 6.29); ctx.fill();
      ctx.strokeStyle = `rgba(160,80,30,${(0.8 * alpha).toFixed(3)})`; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(-9, 12); ctx.lineTo(9, 12); ctx.stroke();
      ctx.restore();
    }
  });
}

// One frame of the vale. state carries camera, player, scatter and time.
export function drawWorld(ctx, view, state) {
  const { camX, camY, time } = state;
  ctx.drawImage(ground,
    camX * GROUND_SCALE, camY * GROUND_SCALE, view.w * GROUND_SCALE, view.h * GROUND_SCALE,
    0, 0, view.w, view.h);
  ctx.save();
  ctx.translate(-camX, -camY);

  // Animated water sparkle on river and lake.
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  for (let i = 0; i < 42; i++) {
    const t = (i * 0.618 + time * 0.03) % 1;
    const seg = Math.floor(t * (RIVER.length - 1));
    const f = t * (RIVER.length - 1) - seg;
    const x = RIVER[seg][0] + (RIVER[seg + 1][0] - RIVER[seg][0]) * f + Math.sin(i * 7.3) * 22;
    const y = RIVER[seg][1] + (RIVER[seg + 1][1] - RIVER[seg][1]) * f;
    if (x < camX - 60 || x > camX + view.w + 60 || y < camY - 60 || y > camY + view.h + 60) continue;
    ctx.beginPath(); ctx.moveTo(x - 12, y); ctx.quadraticCurveTo(x, y - 5, x + 12, y); ctx.stroke();
  }

  drawRiverLife(ctx, camX, camY, view, time);

  const inView = (x, y, m = 160) => x > camX - m && x < camX + view.w + m && y > camY - m && y < camY + view.h + m;
  const sc = state.scatter;

  // Rowboats and lily pads in the slow water.
  for (const [bx, by, ph] of [[2215, 1395, 0.6], [1560, 2290, 2.4]]) {
    if (inView(bx, by, 220)) drawBoat(ctx, bx, by, time, ph);
  }
  const lilies = [
    [2135, 1455, 1, true], [2325, 1490, 0.8, false], [2128, 1325, 0.7, false],
    [2340, 1335, 0.9, true], [1420, 2330, 1, true], [1705, 2215, 0.85, false],
    [1505, 2155, 0.75, true], [1760, 2345, 0.9, false],
  ];
  for (const [lx, ly, ls, bloom] of lilies) {
    if (inView(lx, ly, 70)) drawLilyPad(ctx, lx, ly, ls, bloom, time);
  }

  // Ground detail first: tufts, flowers, rocks.
  ctx.strokeStyle = 'rgba(46,94,40,0.75)'; ctx.lineWidth = 2;
  for (const t of sc.tufts) {
    if (!inView(t.x, t.y, 30)) continue;
    const sway = Math.sin(time * 2 + t.seed) * 2;
    ctx.strokeStyle = t.dry ? 'rgba(160,130,70,0.8)' : 'rgba(46,94,40,0.75)';
    ctx.beginPath();
    ctx.moveTo(t.x, t.y); ctx.lineTo(t.x - 4 + sway, t.y - 11);
    ctx.moveTo(t.x + 4, t.y); ctx.lineTo(t.x + 5 + sway, t.y - 13);
    ctx.stroke();
  }
  for (const f of sc.flowers) {
    if (!inView(f.x, f.y, 30)) continue;
    ctx.fillStyle = f.c; ctx.beginPath(); ctx.arc(f.x, f.y, 3.4, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#fff3b0'; ctx.beginPath(); ctx.arc(f.x, f.y, 1.4, 0, 6.29); ctx.fill();
  }

  // Bridge deck sits under everything that crosses it.
  const bridge = LANDMARKS.find((l) => l.kind === 'bridge');
  if (inView(bridge.x, bridge.y, 320)) drawLandmark(ctx, bridge, time, state);

  // Depth-sorted solid things.
  const solids = [];
  for (const t of sc.trees) if (inView(t.x, t.y)) solids.push({ y: t.y, draw: () => drawTree(ctx, t, time) });
  for (const r of sc.rocks) if (inView(r.x, r.y)) solids.push({
    y: r.y, draw: () => {
      shadow(ctx, r.x, r.y + 6, 20 * r.s);
      ctx.fillStyle = '#9aa5a8';
      ctx.beginPath();
      ctx.moveTo(r.x - 20 * r.s, r.y + 6); ctx.lineTo(r.x - 12 * r.s, r.y - 16 * r.s);
      ctx.lineTo(r.x + 6 * r.s, r.y - 24 * r.s); ctx.lineTo(r.x + 20 * r.s, r.y + 6);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#b6c0c2';
      ctx.beginPath(); ctx.moveTo(r.x - 12 * r.s, r.y - 16 * r.s); ctx.lineTo(r.x + 6 * r.s, r.y - 24 * r.s); ctx.lineTo(r.x + 4 * r.s, r.y); ctx.closePath(); ctx.fill();
    },
  });
  for (const [px, py, ps] of PEAKS) if (inView(px, py, 300)) solids.push({ y: py + 40, draw: () => drawPeak(ctx, px, py, ps) });
  for (const c of sc.cacti) if (inView(c.x, c.y)) solids.push({ y: c.y, draw: () => drawCactus(ctx, c) });
  for (const sh of sc.sheep) {
    const sx = sh.homeX + Math.sin(time * 0.11 + sh.phase) * 34;
    const sy = sh.homeY + Math.cos(time * 0.09 + sh.phase * 1.3) * 20;
    if (inView(sx, sy)) solids.push({ y: sy, draw: () => drawSheep(ctx, sx, sy, time, sh.phase) });
  }
  for (const d of sc.ducks) {
    const dx = d.homeX + Math.sin(time * 0.14 + d.phase) * 66;
    const dy = d.homeY + Math.sin(time * 0.3 + d.phase) * 12;
    if (inView(dx, dy)) solids.push({ y: dy, draw: () => drawDuck(ctx, dx, dy, time, d.phase) });
  }
  for (const d of DEER) if (inView(d.x, d.y, 200)) solids.push({ y: d.y, draw: () => drawDeer(ctx, d, time, state.bellT || 0) });
  HOUSES.forEach(([x, y, style]) => { if (inView(x, y, 220)) solids.push({ y: y + 34, draw: () => drawHouse(ctx, x, y, style, time) }); });
  for (const [x, y] of [[1640, 1420], [340, 1960], [1220, 1570]]) {
    if (inView(x, y, 160)) solids.push({ y, draw: () => drawScarecrow(ctx, x, y, time) });
  }
  for (const [x, y] of [[1570, 1470], [1740, 1380], [260, 2020], [440, 1920], [1705, 1465]]) {
    if (inView(x, y, 120)) solids.push({ y, draw: () => drawHayBale(ctx, x, y) });
  }
  for (const lm of LANDMARKS) {
    if (lm.kind === 'bridge') continue;
    if (inView(lm.x, lm.y, 420)) solids.push({ y: lm.y + 60, draw: () => drawLandmark(ctx, lm, time, state) });
  }
  for (const npc of state.npcs) {
    if (!inView(npc.x, npc.y)) continue;
    solids.push({
      y: npc.y, draw: () => {
        drawPerson(ctx, npc.x, npc.y, { color: npc.color, hat: npc.hat, face: npc.face || 1, walk: npc.walk || 0, scale: 1.06 });
        drawNameTag(ctx, npc.x, npc.y - 102, npc.name.replace(/ the .*/, ''));
        if (state.questTargetId === npc.id) drawQuestMark(ctx, npc.x + 52, npc.y - 104, time);
      },
    });
  }
  for (const s of sc.sprites) if (s.alive && inView(s.x, s.y)) solids.push({ y: s.y, draw: () => drawSprite(ctx, s, time) });
  // Festival market at the village gates and the plaza maypole.
  const stalls = [
    [318, 1535, '#e4572e', ['#e4572e', '#f2c14e', '#ff8fab']],
    [992, 1572, '#2a9d8f', ['#7fb069', '#f2c14e', '#c77dff']],
    [1218, 1352, '#3e6fb0', ['#f2a03d', '#e4572e', '#7fb069']],
  ];
  for (const [sx, sy, awning, goods] of stalls) {
    if (inView(sx, sy, 180)) solids.push({ y: sy + 24, draw: () => drawMarketStall(ctx, sx, sy, awning, goods, time) });
  }
  if (inView(312, 1352, 200)) solids.push({ y: 1352, draw: () => drawMaypole(ctx, 312, 1352, time) });
  if (state.cat && inView(state.cat.x, state.cat.y, 120)) {
    solids.push({ y: state.cat.y + 2, draw: () => drawCat(ctx, state.cat, time) });
  }

  const p = state.player;
  if (!p.riding) {
    solids.push({ y: p.y - 1, draw: () => drawTrike(ctx, state.trike.x, state.trike.y, state.trike.angle, 0, time) });
  }
  solids.push({
    y: p.y, draw: () => {
      if (p.riding) {
        drawTrike(ctx, p.x, p.y, p.angle, p.speed, time);
        drawPerson(ctx, p.x - Math.cos(p.angle) * 4, p.y - 16, {
          color: '#e4572e', hat: '#2a9d8f', face: Math.cos(p.angle) >= 0 ? 1 : -1, walk: 0, scarf: '#f2c14e', scale: 1.02, satchel: true,
        });
      } else {
        drawPerson(ctx, p.x, p.y, {
          color: '#e4572e', hat: '#2a9d8f', face: p.face, walk: p.walk, scarf: '#f2c14e', scale: 1.14, satchel: true,
        });
        if (p.swingT > 0) drawSwordSwing(ctx, p, time);
      }
    },
  });
  solids.sort((a, b) => a.y - b.y);
  for (const s of solids) s.draw();

  // Festival balloons float above the rooftops and treetops.
  const balloonGlow = 0.25 + Math.max(0, Math.sin((state.dayT - 0.6) * 6.283)) * 0.9;
  for (const b of BALLOONS) if (inView(b.x, b.y, 340)) drawBalloon(ctx, b, time, balloonGlow);

  // Kites dip over the meadows; sky lanterns rehearse for tonight.
  for (const k of KITES) if (inView(k.x + k.dx, k.y + k.dy, 380)) drawKite(ctx, k, time);
  const lanternSkyGlow = Math.max(0, Math.sin((state.dayT - 0.6) * 6.283));
  drawSkyLanterns(ctx, camX, camY, view, time, lanternSkyGlow);

  // Way-signs name each landmark in-world; lanterns glow harder at dusk.
  const SIGN_OFFSETS = {
    clocktower: [150, 78], windmill: [-150, 96], lighthouse: [-140, 104],
    shrine: [-196, 66], observatory: [150, 84], arch: [-150, 66], falls: [-196, 92],
  };
  for (const lm of LANDMARKS) {
    const off = SIGN_OFFSETS[lm.kind];
    if (!off || !inView(lm.x + off[0], lm.y + off[1], 220)) continue;
    drawWaySign(ctx, lm.x + off[0], lm.y + off[1], lm.name.replace(/^(Lanternwick|Old Bram|Lake Lumen|Starwatch) /, ''));
  }
  const lanternGlow = 0.35 + Math.max(0, Math.sin((state.dayT - 0.6) * 6.283)) * 0.85;
  for (const [lx, ly] of LANTERNS) if (inView(lx, ly, 120)) drawLantern(ctx, lx, ly, time, lanternGlow);

  // Pickups glow above the ground.
  for (const seed of sc.seeds) if (!seed.taken && inView(seed.x, seed.y, 80)) drawPickup(ctx, seed.x, seed.y, 'seed', time);
  for (const petal of sc.petals) if (!petal.taken && inView(petal.x, petal.y, 80)) drawPickup(ctx, petal.x, petal.y, 'petal', time);

  // Butterflies.
  for (const b of sc.butterflies) {
    if (!inView(b.x, b.y, 60)) continue;
    const flap = Math.sin(time * 14 + b.phase) * 0.7;
    ctx.fillStyle = b.c;
    ctx.save(); ctx.translate(b.x, b.y + Math.sin(time * 2 + b.phase) * 8);
    ctx.beginPath(); ctx.ellipse(-5, 0, 6, 3.4, flap, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.ellipse(5, 0, 6, 3.4, -flap, 0, 6.29); ctx.fill();
    ctx.restore();
  }

  // Particles (dust, sparks, confetti, fireworks).
  for (const pt of state.particles) {
    ctx.globalAlpha = Math.max(0, Math.min(1, pt.life / pt.maxLife));
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Quest beacon: a column of light on the current target.
  if (state.questTarget && state.quest < 6) {
    const q = state.questTarget;
    const grad = ctx.createLinearGradient(q.x, q.y - 320, q.x, q.y);
    grad.addColorStop(0, 'rgba(255,209,102,0)');
    grad.addColorStop(1, 'rgba(255,209,102,0.5)');
    ctx.fillStyle = grad;
    ctx.fillRect(q.x - 16, q.y - 320, 32, 320);
    ctx.strokeStyle = 'rgba(255,209,102,0.9)'; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(q.x, q.y + 6, 34 + Math.sin(time * 3) * 6, 13 + Math.sin(time * 3) * 2, 0, 0, 6.29);
    ctx.stroke();
  }
  ctx.restore();

  drawAmbientLife(ctx, view, state);

  // Day/night tint + vignette.
  const dusk = Math.max(0, Math.sin((state.dayT - 0.62) * 6.283)) ;
  const night = Math.max(0, Math.sin((state.dayT - 0.78) * 6.283));
  if (dusk > 0.02) { ctx.fillStyle = `rgba(255,130,60,${(dusk * 0.16).toFixed(3)})`; ctx.fillRect(0, 0, view.w, view.h); }
  if (night > 0.02) { ctx.fillStyle = `rgba(18,24,64,${(night * 0.34).toFixed(3)})`; ctx.fillRect(0, 0, view.w, view.h); }
  const vg = ctx.createRadialGradient(view.w / 2, view.h / 2, view.h * 0.55, view.w / 2, view.h / 2, view.h * 1.05);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(10,18,24,0.28)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, view.w, view.h);
}

export function drawQuestMark(ctx, x, y, time) {
  const bob = Math.sin(time * 3.4) * 5;
  ctx.fillStyle = '#ffd166';
  ctx.strokeStyle = '#8a5f1f'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y + bob, 15, 0, 6.29); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#5a3d10';
  ctx.font = 'bold 20px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('!', x, y + bob + 1);
}

function drawSwordSwing(ctx, p, time) {
  const t = 1 - p.swingT / 0.28;
  const a0 = p.aim - 1.2 + t * 2.4;
  ctx.save(); ctx.translate(p.x, p.y - 34);
  ctx.strokeStyle = 'rgba(220,245,255,0.85)'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(0, 0, 52, a0 - 0.7, a0); ctx.stroke();
  ctx.strokeStyle = '#e8f4f8'; ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(Math.cos(a0) * 14, Math.sin(a0) * 14);
  ctx.lineTo(Math.cos(a0) * 58, Math.sin(a0) * 58);
  ctx.stroke();
  ctx.restore();
}
