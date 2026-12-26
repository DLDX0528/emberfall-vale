// Emberfall Vale — HUD: quest tracker, hearts, compass, minimap with the
// gold courier route, the full-screen map (M), dialogue and title cards.
// Everything is drawn big and readable: the vale should explain itself
// at a glance, even shrunk to a thumbnail.
import { WORLD, RIVER, LAKE, ROADS, LANDMARKS, HOUSES, QUESTS } from './world.js';

const INK = '#fff8e7';
const PANEL = 'rgba(24,32,38,0.78)';
const GOLD = '#ffd166';

function panel(ctx, x, y, w, h, r = 14) {
  ctx.fillStyle = PANEL;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.55)'; ctx.lineWidth = 2; ctx.stroke();
}

function heart(ctx, x, y, filled) {
  ctx.save(); ctx.translate(x, y); ctx.scale(1.15, 1.15);
  ctx.fillStyle = filled ? '#ef476f' : 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.moveTo(0, 8);
  ctx.bezierCurveTo(-13, -4, -7, -14, 0, -6);
  ctx.bezierCurveTo(7, -14, 13, -4, 0, 8);
  ctx.fill(); ctx.restore();
}

// Miniature vale used by both the minimap and the full map.
function drawValeMini(ctx, x, y, w, h, state, labels) {
  const sx = w / WORLD.w, sy = h / WORLD.h;
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.clip();
  ctx.fillStyle = '#79b657'; ctx.fillRect(x, y, w, h);
  const blob = (cx, cy, rx, ry, color) => {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.ellipse(x + cx * sx, y + cy * sy, rx * sx, ry * sy, 0, 0, 6.29); ctx.fill();
  };
  blob(1800, -60, 2100, 520, '#eef4f8'); // snowy north
  blob(330, 760, 560, 620, '#4e7d43'); // western forest
  blob(3000, 380, 760, 560, '#55795a'); // pine hills
  blob(3450, 1750, 620, 1050, '#e8c98a'); // eastern desert
  // Meadow clearings break the forest blobs into painted woodland, and
  // the farmed fields show as gold/green patches by village and mill.
  blob(240, 980, 300, 260, '#6da354'); blob(560, 520, 260, 220, '#639a4e');
  blob(2760, 620, 320, 240, '#6b9a5e');
  if (labels) {
    for (const [fx, fy, fw, fh, fc] of [[180, 1860, 330, 210, '#e3c169'], [560, 2050, 300, 190, '#a07a4e'],
      [1080, 1480, 320, 200, '#8fbf6a'], [1520, 1320, 280, 180, '#e3c169']]) {
      ctx.fillStyle = fc;
      ctx.fillRect(x + fx * sx, y + fy * sy, fw * sx, fh * sy);
      ctx.strokeStyle = 'rgba(122,90,55,0.7)'; ctx.lineWidth = 1.4;
      ctx.strokeRect(x + fx * sx, y + fy * sy, fw * sx, fh * sy);
    }
  }
  // River + lake.
  ctx.strokeStyle = '#57a8cc'; ctx.lineWidth = Math.max(3, 90 * sx); ctx.lineCap = 'round';
  ctx.beginPath();
  RIVER.forEach(([px, py], i) => i ? ctx.lineTo(x + px * sx, y + py * sy) : ctx.moveTo(x + px * sx, y + py * sy));
  ctx.stroke();
  ctx.fillStyle = '#57a8cc';
  ctx.beginPath(); ctx.ellipse(x + LAKE.x * sx, y + LAKE.y * sy, LAKE.rx * sx, LAKE.ry * sy, 0, 0, 6.29); ctx.fill();
  if (labels) {
    // Named waters, lettered like a hand-drawn atlas.
    ctx.fillStyle = 'rgba(255,248,231,0.95)';
    ctx.font = 'italic bold 19px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('Lake Lumen', x + LAKE.x * sx, y + LAKE.y * sy);
    ctx.save();
    ctx.translate(x + 2065 * sx, y + 1620 * sy); ctx.rotate(1.32);
    ctx.font = 'italic bold 15px Georgia, serif';
    ctx.fillText('Ember River', 0, 0);
    ctx.restore();
    ctx.fillStyle = 'rgba(90,70,50,0.8)';
    ctx.font = 'italic bold 15px Georgia, serif';
    ctx.fillText('the Shimmering Sands', x + 3230 * sx, y + 1120 * sy);
    ctx.fillText('Pinewood Hills', x + 2830 * sx, y + 700 * sy);
  }
  // Roads.
  ctx.strokeStyle = '#e8d0a0'; ctx.lineWidth = Math.max(2, 30 * sx);
  for (const road of ROADS) {
    ctx.beginPath();
    road.forEach(([px, py], i) => i ? ctx.lineTo(x + px * sx, y + py * sy) : ctx.moveTo(x + px * sx, y + py * sy));
    ctx.stroke();
  }
  // Painted texture: pine dots in the north-east, round trees in the west,
  // snow peaks along the top, dune arcs in the desert, village rooftops.
  const dotRng = (seed) => { let s = seed; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };
  const rng = dotRng(4242);
  for (let i = 0; i < (labels ? 260 : 70); i++) {
    const wx = rng() * WORLD.w, wy = rng() * WORLD.h;
    const inPine = wx > 2350 && wy < 900, inForest = wx < 820 && wy < 1250;
    if (!inPine && !inForest) continue;
    ctx.fillStyle = inPine ? 'rgba(38,84,52,0.85)' : 'rgba(46,110,54,0.8)';
    const dx = x + wx * sx, dy = y + wy * sy, r = labels ? 5 : 2.6;
    if (inPine) {
      ctx.beginPath(); ctx.moveTo(dx - r, dy + r); ctx.lineTo(dx, dy - r * 1.5); ctx.lineTo(dx + r, dy + r); ctx.closePath(); ctx.fill();
    } else { ctx.beginPath(); ctx.arc(dx, dy, r, 0, 6.29); ctx.fill(); }
  }
  if (labels) {
    ctx.fillStyle = '#e8f1f7'; ctx.strokeStyle = 'rgba(120,150,170,0.85)'; ctx.lineWidth = 1.6;
    for (let i = 0; i < 9; i++) {
      const px = x + (140 + i * 390) * sx, py = y + 96 * sy, s = 26 * sx + 6;
      ctx.beginPath(); ctx.moveTo(px - s, py + s * 0.7); ctx.lineTo(px, py - s); ctx.lineTo(px + s, py + s * 0.7); ctx.closePath();
      ctx.fill(); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(190,145,80,0.75)'; ctx.lineWidth = 2.4;
    for (let i = 0; i < 7; i++) {
      const dx = x + (3120 + (i % 3) * 170) * sx, dy = y + (700 + i * 260) * sy;
      ctx.beginPath(); ctx.arc(dx, dy, 42 * sx + 10, 3.4, 6.0); ctx.stroke();
    }
    // Wave ticks on Lake Lumen, then every house in the vale as a tiny
    // roofed cottage — villages, hamlet, shore and desert outpost alike.
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    for (const [wx, wy] of [[1320, 2180], [1560, 2320], [1800, 2190], [1440, 2380], [1700, 2360]]) {
      ctx.beginPath();
      ctx.arc(x + wx * sx, y + wy * sy, 9, 3.5, 5.9); ctx.stroke();
    }
    for (const [hx, hy, hs] of HOUSES) {
      const cx = x + hx * sx, cy = y + hy * sy;
      ctx.fillStyle = '#f3e5c8'; ctx.fillRect(cx - 5, cy - 1, 10, 7);
      ctx.fillStyle = ['#c2503c', '#3e6fb0', '#e08a3c'][hs];
      ctx.beginPath(); ctx.moveTo(cx - 7, cy - 1); ctx.lineTo(cx, cy - 9); ctx.lineTo(cx + 7, cy - 1); ctx.closePath(); ctx.fill();
    }
  }
  // The whole courier route, faint under the bright current leg: village,
  // windmill, bridge, lighthouse, shrine, and home to the clocktower.
  const routeIds = ['clocktower', 'windmill', 'bridge', 'lighthouse', 'shrine', 'clocktower'];
  ctx.strokeStyle = 'rgba(255,248,231,0.55)'; ctx.lineWidth = labels ? 3 : 1.8;
  ctx.setLineDash([4, 7]); ctx.beginPath();
  routeIds.forEach((id, i) => {
    const lm = LANDMARKS.find((l) => l.id === id);
    const rx = x + lm.x * sx, ry = y + lm.y * sy;
    i ? ctx.lineTo(rx, ry) : ctx.moveTo(rx, ry);
  });
  ctx.stroke(); ctx.setLineDash([]);
  // Gold route: player -> quest target, dashed and unmissable.
  if (state.questTarget && state.quest < 6) {
    ctx.strokeStyle = GOLD; ctx.lineWidth = labels ? 5 : 3.4; ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.moveTo(x + state.player.x * sx, y + state.player.y * sy);
    ctx.lineTo(x + state.questTarget.x * sx, y + state.questTarget.y * sy);
    ctx.stroke(); ctx.setLineDash([]);
    const qx = x + state.questTarget.x * sx, qy = y + state.questTarget.y * sy;
    ctx.fillStyle = GOLD; ctx.strokeStyle = '#8a5f1f'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(qx, qy, labels ? 15 : 10, 0, 6.29); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#5a3d10';
    ctx.font = `bold ${labels ? 19 : 13}px Georgia, serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('!', qx, qy + 1);
  }
  // Landmarks: gold once discovered on foot, pale while still a rumour.
  for (const lm of LANDMARKS) {
    const lx = x + lm.x * sx, ly = y + lm.y * sy;
    const found = (state.discovered || []).includes(lm.id);
    ctx.fillStyle = found ? '#ffd166' : 'rgba(255,248,231,0.75)';
    ctx.strokeStyle = '#5a4632'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(lx, ly, labels ? 6.5 : 4, 0, 6.29); ctx.fill(); ctx.stroke();
    if (found && labels) {
      ctx.strokeStyle = 'rgba(255,209,102,0.85)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(lx, ly, 11, 0, 6.29); ctx.stroke();
    }
    if (labels) {
      ctx.font = 'bold 16px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(20,28,34,0.85)';
      const tw = ctx.measureText(lm.name).width + 12;
      ctx.beginPath(); ctx.roundRect(lx - tw / 2, ly - 34, tw, 22, 6); ctx.fill();
      ctx.fillStyle = INK; ctx.textBaseline = 'middle';
      ctx.fillText(lm.name, lx, ly - 22);
    }
  }
  // Player arrow.
  const px = x + state.player.x * sx, py = y + state.player.y * sy;
  ctx.save(); ctx.translate(px, py); ctx.rotate(state.player.angle + 1.571);
  ctx.fillStyle = '#e4572e'; ctx.strokeStyle = '#fff8e7'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(8, 8); ctx.lineTo(0, 4); ctx.lineTo(-8, 8); ctx.closePath();
  ctx.fill(); ctx.stroke(); ctx.restore();
  // Compass rose, bottom-right of the map.
  const cx = x + w - (labels ? 52 : 30), cy = y + h - (labels ? 52 : 30), cr = labels ? 34 : 19;
  ctx.fillStyle = 'rgba(24,32,38,0.65)';
  ctx.beginPath(); ctx.arc(cx, cy, cr, 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.8)'; ctx.lineWidth = 1.8; ctx.stroke();
  for (let i = 0; i < 4; i++) {
    const a = i * 1.571 - 1.571;
    ctx.fillStyle = i === 0 ? '#ffd166' : '#fff8e7';
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (cr - 5), cy + Math.sin(a) * (cr - 5));
    ctx.lineTo(cx + Math.cos(a + 2.5) * 7, cy + Math.sin(a + 2.5) * 7);
    ctx.lineTo(cx + Math.cos(a - 2.5) * 7, cy + Math.sin(a - 2.5) * 7);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#ffd166'; ctx.font = `bold ${labels ? 17 : 12}px Georgia, serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('N', cx, cy - cr - 11);
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,209,102,0.8)'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.stroke();
}

export function drawHud(ctx, view, state) {
  const p = state.player;
  // Quest tracker, top-left.
  const quest = QUESTS[state.quest];
  panel(ctx, 18, 16, 446, 118);
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = GOLD; ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText(`QUEST ${Math.min(state.quest + 1, 6)} / 6 — EMBERFALL VALE`, 36, 42);
  ctx.fillStyle = INK; ctx.font = 'bold 21px Georgia, serif';
  wrapText(ctx, quest.title, 36, 70, 410, 24, 2);
  if (state.questTarget && state.quest < 6) {
    const d = Math.round(Math.hypot(state.questTarget.x - p.x, state.questTarget.y - p.y) / 10);
    ctx.fillStyle = '#bfe3ff'; ctx.font = 'bold 16px Georgia, serif';
    ctx.fillText(`◆ ${d} m — follow the gold route`, 36, 124);
  }
  // Hearts, stamina, satchel, top-left under the quest.
  for (let i = 0; i < 5; i++) heart(ctx, 40 + i * 34, 164, i < p.hp);
  panel(ctx, 18, 182, 250, 90);
  ctx.fillStyle = INK; ctx.font = 'bold 17px Georgia, serif';
  ctx.fillText(`🔥 Ember seeds  ${state.seeds} / 3`, 34, 208);
  ctx.fillText(`🌸 Moonpetals  ${state.petals} / 12`, 34, 234);
  ctx.fillText(`📍 Landmarks  ${(state.discovered || []).length} / ${LANDMARKS.length}`, 34, 260);
  // Compass, top-centre.
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const heading = dirs[Math.round(((p.angle + 1.571) / 6.283 * 8 + 8) % 8)];
  panel(ctx, view.w / 2 - 92, 16, 184, 44);
  ctx.fillStyle = INK; ctx.font = 'bold 20px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText(`🧭 ${heading}   ${clockLabel(state.dayT)}`, view.w / 2, 46);
  // Minimap, top-right.
  drawValeMini(ctx, view.w - 268, 16, 250, 181, state, false);
  ctx.fillStyle = INK; ctx.font = 'bold 14px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('MAP — press M', view.w - 143, 216);
  // Controls strip, bottom-left.
  panel(ctx, 18, view.h - 58, 640, 42);
  ctx.fillStyle = INK; ctx.font = 'bold 16px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText(p.riding
    ? 'WASD drive · Shift boost · E hop off · F bell · M map'
    : 'WASD walk · Shift run · E talk/ride · Click/J sword · F bell · M map', 34, view.h - 31);
  // Mode badge, bottom-right.
  panel(ctx, view.w - 238, view.h - 58, 220, 42);
  ctx.fillStyle = GOLD; ctx.font = 'bold 17px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText(p.riding ? '🛺 RIDING THE TRIKE' : '🥾 ON FOOT', view.w - 128, view.h - 31);

  // Off-screen quest arrow: the gold route continues past the screen edge.
  if (!state.mapOpen) drawEdgeArrow(ctx, view, state);
  if (state.toast && state.toastT > 0 && !state.mapOpen) {
    // Bottom-centre pill, clear of the quest tracker, minimap and landmarks.
    ctx.globalAlpha = Math.min(1, state.toastT);
    ctx.font = 'bold 21px Georgia, serif';
    const tw = Math.min(880, ctx.measureText(state.toast).width + 80);
    panel(ctx, view.w / 2 - tw / 2, view.h - 122, tw, 50, 25);
    ctx.fillStyle = INK; ctx.textAlign = 'center';
    ctx.fillText(state.toast, view.w / 2, view.h - 90);
    ctx.globalAlpha = 1;
  }
  if (state.dialogue) drawDialogue(ctx, view, state.dialogue);
  if (state.mapOpen) drawFullMap(ctx, view, state);
  if (state.titleT > 0) drawTitle(ctx, view, state);
}

// When the quest target is off-screen, a gold arrow rides the screen edge
// pointing the way, with the distance — open-world navigation at a glance.
function drawEdgeArrow(ctx, view, state) {
  const q = state.questTarget;
  if (!q || state.quest >= 6) return;
  const sx = q.x - state.camX, sy = q.y - state.camY;
  if (sx > 40 && sx < view.w - 40 && sy > 40 && sy < view.h - 40) return;
  const cx = view.w / 2, cy = view.h / 2;
  const ang = Math.atan2(sy - cy, sx - cx);
  const ex = Math.max(64, Math.min(view.w - 64, cx + Math.cos(ang) * (view.w / 2 - 70)));
  const ey = Math.max(150, Math.min(view.h - 150, cy + Math.sin(ang) * (view.h / 2 - 90)));
  const d = Math.round(Math.hypot(q.x - state.player.x, q.y - state.player.y) / 10);
  ctx.save(); ctx.translate(ex, ey);
  ctx.fillStyle = 'rgba(24,32,38,0.82)';
  ctx.beginPath(); ctx.arc(0, 0, 27, 0, 6.29); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.rotate(ang);
  ctx.fillStyle = GOLD;
  ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(-5, -10); ctx.lineTo(-1, 0); ctx.lineTo(-5, 10); ctx.closePath(); ctx.fill();
  ctx.rotate(-ang);
  ctx.fillStyle = INK; ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(`${d} m`, 0, 42);
  ctx.restore();
}

function clockLabel(dayT) {
  const hours = Math.floor(dayT * 24) % 24;
  const mins = Math.floor((dayT * 24 % 1) * 60);
  const icon = hours >= 6 && hours < 18 ? '☀' : '☾';
  return `${icon} ${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

function wrapText(ctx, text, x, y, maxW, lineH, maxLines) {
  const words = text.split(' ');
  let line = '', lines = 0;
  for (const word of words) {
    if (ctx.measureText(line + word).width > maxW && line) {
      ctx.fillText(line.trim(), x, y + lines * lineH);
      line = ''; lines++;
      if (lines >= maxLines) return;
    }
    line += word + ' ';
  }
  if (line && lines < maxLines) ctx.fillText(line.trim(), x, y + lines * lineH);
}

function drawDialogue(ctx, view, d) {
  const w = 780, h = 128, x = view.w / 2 - w / 2, y = view.h - h - 76;
  panel(ctx, x, y, w, h, 16);
  ctx.fillStyle = GOLD; ctx.font = 'bold 20px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText(d.name, x + 26, y + 38);
  ctx.fillStyle = INK; ctx.font = '21px Georgia, serif';
  wrapText(ctx, d.line, x + 26, y + 72, w - 52, 27, 2);
  ctx.fillStyle = '#bfe3ff'; ctx.font = 'bold 15px Georgia, serif'; ctx.textAlign = 'right';
  ctx.fillText('E ▸', x + w - 22, y + h - 16);
}

function drawFullMap(ctx, view, state) {
  ctx.fillStyle = 'rgba(10,16,22,0.92)'; ctx.fillRect(0, 0, view.w, view.h);
  const w = 1040, h = 596, x = view.w / 2 - w / 2, y = 64;
  panel(ctx, x - 18, y - 52, w + 36, h + 104, 18);
  ctx.fillStyle = GOLD; ctx.font = 'bold 30px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('🗺  EMBERFALL VALE — the whole world, one route', view.w / 2, y - 14);
  drawValeMini(ctx, x, y, w, h, state, true);
  ctx.fillStyle = INK; ctx.font = 'bold 18px Georgia, serif';
  ctx.fillText(`Gold dashes = your courier route · ! = quest · ▲ = you · 📍 ${(state.discovered || []).length} / ${LANDMARKS.length} landmarks found · M or Esc to close`, view.w / 2, y + h + 38);
}

function drawTitle(ctx, view, state) {
  const a = Math.min(1, state.titleT / 1.2, (4.6 - state.titleT) / 0.8 + 1);
  ctx.globalAlpha = Math.max(0, Math.min(1, a));
  ctx.textAlign = 'center';
  ctx.font = 'bold 84px Georgia, serif';
  ctx.fillStyle = 'rgba(20,28,34,0.55)';
  ctx.fillText('EMBERFALL VALE', view.w / 2 + 4, 300);
  ctx.fillStyle = '#fff3d6';
  ctx.fillText('EMBERFALL VALE', view.w / 2, 296);
  ctx.font = 'bold 27px Georgia, serif'; ctx.fillStyle = GOLD;
  ctx.fillText('Cross the vale on foot or by trike. Light every ember before the festival.', view.w / 2, 344);
  ctx.globalAlpha = 1;
}
