// Emberfall Vale — HUD: quest tracker, hearts, compass, minimap with the
// gold courier route, the full-screen map (M), dialogue and title cards.
// Everything is drawn big and readable: the vale should explain itself
// at a glance, even shrunk to a thumbnail.
import { WORLD, RIVER, LAKE, ROADS, LANDMARKS, QUESTS } from './world.js';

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
  // River + lake.
  ctx.strokeStyle = '#57a8cc'; ctx.lineWidth = Math.max(3, 90 * sx); ctx.lineCap = 'round';
  ctx.beginPath();
  RIVER.forEach(([px, py], i) => i ? ctx.lineTo(x + px * sx, y + py * sy) : ctx.moveTo(x + px * sx, y + py * sy));
  ctx.stroke();
  ctx.fillStyle = '#57a8cc';
  ctx.beginPath(); ctx.ellipse(x + LAKE.x * sx, y + LAKE.y * sy, LAKE.rx * sx, LAKE.ry * sy, 0, 0, 6.29); ctx.fill();
  // Roads.
  ctx.strokeStyle = '#e8d0a0'; ctx.lineWidth = Math.max(2, 30 * sx);
  for (const road of ROADS) {
    ctx.beginPath();
    road.forEach(([px, py], i) => i ? ctx.lineTo(x + px * sx, y + py * sy) : ctx.moveTo(x + px * sx, y + py * sy));
    ctx.stroke();
  }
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
  // Landmarks.
  for (const lm of LANDMARKS) {
    const lx = x + lm.x * sx, ly = y + lm.y * sy;
    ctx.fillStyle = '#fff8e7'; ctx.strokeStyle = '#5a4632'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(lx, ly, labels ? 6 : 4, 0, 6.29); ctx.fill(); ctx.stroke();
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
  panel(ctx, 18, 182, 250, 64);
  ctx.fillStyle = INK; ctx.font = 'bold 17px Georgia, serif';
  ctx.fillText(`🔥 Ember seeds  ${state.seeds} / 3`, 34, 208);
  ctx.fillText(`🌸 Moonpetals  ${state.petals} / 12`, 34, 234);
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
    ? 'W A S D drive · Shift boost · E hop off · M map'
    : 'W A S D walk · Shift run · E talk / ride trike · Click / J sword · M map', 34, view.h - 31);
  // Mode badge, bottom-right.
  panel(ctx, view.w - 238, view.h - 58, 220, 42);
  ctx.fillStyle = GOLD; ctx.font = 'bold 17px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText(p.riding ? '🛺 RIDING THE TRIKE' : '🥾 ON FOOT', view.w - 128, view.h - 31);

  if (state.toast && state.toastT > 0) {
    ctx.globalAlpha = Math.min(1, state.toastT);
    ctx.font = 'bold 23px Georgia, serif';
    const tw = Math.min(900, ctx.measureText(state.toast).width + 90);
    panel(ctx, view.w / 2 - tw / 2, 84, tw, 56, 28);
    ctx.fillStyle = INK; ctx.textAlign = 'center';
    ctx.fillText(state.toast, view.w / 2, 121);
    ctx.globalAlpha = 1;
  }
  if (state.dialogue) drawDialogue(ctx, view, state.dialogue);
  if (state.mapOpen) drawFullMap(ctx, view, state);
  if (state.titleT > 0) drawTitle(ctx, view, state);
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
  ctx.fillStyle = 'rgba(10,16,22,0.72)'; ctx.fillRect(0, 0, view.w, view.h);
  const w = 1040, h = 596, x = view.w / 2 - w / 2, y = 64;
  panel(ctx, x - 18, y - 52, w + 36, h + 104, 18);
  ctx.fillStyle = GOLD; ctx.font = 'bold 30px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('🗺  EMBERFALL VALE — the whole world, one route', view.w / 2, y - 14);
  drawValeMini(ctx, x, y, w, h, state, true);
  ctx.fillStyle = INK; ctx.font = 'bold 18px Georgia, serif';
  ctx.fillText('Gold dashes = your courier route · ! = quest · ▲ = you · M or Esc to close', view.w / 2, y + h + 38);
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
