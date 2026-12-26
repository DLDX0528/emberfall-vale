// Emberfall Vale — game logic. You are the vale's courier: walk or ride
// your brass trike across one continuous valley, follow the gold route,
// talk to its people, gather ember seeds, light the lighthouse, clear
// the shrine and bring the ember home for the festival.
import { WORLD, LANDMARKS, NPCS, QUESTS, buildScatter, isWater, onBridge } from './world.js';
import { buildGround, drawWorld } from './render.js';
import { drawHud } from './hud.js';
import { initAudio, updateMusic, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const view = { w: 1280, h: 720 };

function fitCanvas() {
  const scale = Math.min(window.innerWidth / view.w, window.innerHeight / view.h);
  canvas.style.width = `${Math.floor(view.w * scale)}px`;
  canvas.style.height = `${Math.floor(view.h * scale)}px`;
  canvas.style.margin = `${Math.floor((window.innerHeight - view.h * scale) / 2)}px auto`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();
buildGround();

const scatter = buildScatter();
const npcs = NPCS.map((n) => ({ ...n, face: 1, walk: 0, homeX: n.x, homeY: n.y, wanderT: Math.random() * 4 }));

const state = {
  time: 0,
  dayT: 0.36, // morning
  camX: 0, camY: 0,
  scatter, npcs,
  player: {
    x: 640, y: 1560, angle: -1.2, face: 1, walk: 0, speed: 0,
    riding: false, hp: 5, swingT: 0, aim: 0, hurtT: 0,
  },
  trike: { x: 730, y: 1590, angle: -0.4 },
  cat: { x: 576, y: 1612, face: 1, walk: 0, moving: false, sitting: false }, // Ember, the courier cat
  quest: 0, seeds: 0, petals: 0, spritesCleared: 0,
  discovered: ['clocktower'], // landmark discovery: explore to fill the map
  questTarget: null, questTargetId: null,
  particles: [], toast: '', toastT: 0, dialogue: null, dialogueNpc: null,
  mapOpen: false, titleT: 4.6, festivalT: 0, bellT: 0, bellCd: 0,
};

const keys = {};
let mouse = { x: view.w / 2, y: view.h / 2, down: false };

function toast(text) { state.toast = text; state.toastT = 3.4; }

function burst(x, y, color, n = 16, speed = 130, life = 0.8, r = 3.4, grav = 160) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.283, v = speed * (0.35 + Math.random() * 0.85);
    state.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40,
      life: life * (0.6 + Math.random() * 0.7), maxLife: life, color, r: r * (0.6 + Math.random() * 0.8), grav,
    });
  }
}

function questTargetFor(q) {
  const def = QUESTS[q];
  if (!def || !def.target) {
    if (def && def.kind === 'seeds') {
      const next = scatter.seeds.find((s) => !s.taken);
      return next ? { x: next.x, y: next.y, id: null } : null;
    }
    if (def && def.kind === 'sprites') {
      const shrine = LANDMARKS.find((l) => l.id === 'shrine');
      return { x: shrine.x, y: shrine.y, id: 'shrine' };
    }
    return null;
  }
  const npc = npcs.find((n) => n.id === def.target);
  if (npc) return { x: npc.x, y: npc.y, id: npc.id };
  const lm = LANDMARKS.find((l) => l.id === def.target);
  return lm ? { x: lm.x, y: lm.y, id: lm.id } : null;
}

function refreshQuestTarget() {
  const t = questTargetFor(state.quest);
  state.questTarget = t;
  state.questTargetId = t ? t.id : null;
}

function advanceQuest(message) {
  state.quest = Math.min(state.quest + 1, QUESTS.length - 1);
  refreshQuestTarget();
  sfx('quest');
  if (message) toast(message);
  burst(state.player.x, state.player.y - 50, '#ffd166', 26, 170, 1.1, 3.6);
  if (state.quest === 6) startFestival();
}

function startFestival() {
  state.festivalT = 14;
  state.dayT = 0.86; // festival dusk
  toast('🎆 The Festival of Embers begins! Free roam — find all 12 moonpetals');
}

function talkTo(npc) {
  const def = QUESTS[state.quest];
  let line = npc.lines[Math.min(1, npc.lines.length - 1)];
  if (def.kind === 'talk' && def.target === npc.id) {
    line = npc.lines[0];
    state.dialogue = { name: npc.name, line };
    state.dialogueNpc = npc;
    if (npc.id === 'mira') advanceQuest('Quest updated: gather 3 ember seeds in the meadow');
    else if (npc.id === 'bram') advanceQuest('Quest updated: ride east and light the lighthouse');
    return;
  }
  state.dialogue = { name: npc.name, line };
  state.dialogueNpc = npc;
  sfx('talk');
}

function interact() {
  initAudio();
  if (state.dialogue) { state.dialogue = null; state.dialogueNpc = null; return; }
  const p = state.player;
  if (p.riding) {
    p.riding = false;
    state.trike = { x: p.x, y: p.y, angle: p.angle };
    p.x += Math.cos(p.angle + 1.571) * 46;
    p.y += Math.sin(p.angle + 1.571) * 46;
    sfx('mount');
    return;
  }
  const npc = npcs.find((n) => Math.hypot(n.x - p.x, n.y - p.y) < 78);
  if (npc) { talkTo(npc); return; }
  if (Math.hypot(state.trike.x - p.x, state.trike.y - p.y) < 86) {
    p.riding = true;
    p.x = state.trike.x; p.y = state.trike.y; p.angle = state.trike.angle;
    sfx('mount');
    toast('🛺 Riding the trike — Shift to boost, E to hop off');
  }
}

function swing() {
  const p = state.player;
  if (p.riding || p.swingT > 0) return;
  initAudio();
  p.swingT = 0.28;
  p.aim = Math.atan2(mouse.y + state.camY - (p.y - 34), mouse.x + state.camX - p.x);
  p.face = Math.cos(p.aim) >= 0 ? 1 : -1;
  sfx('swing');
  for (const s of scatter.sprites) {
    if (!s.alive) continue;
    if (Math.hypot(s.x - p.x, s.y - p.y) < 96) {
      s.hp--; s.hitT = 0.25;
      burst(s.x, s.y, '#7fb069', 12, 150, 0.6, 3.2);
      sfx('hit');
      if (s.hp <= 0) {
        s.alive = false;
        burst(s.x, s.y, '#ffd166', 30, 210, 1.0, 4);
        if (Math.hypot(s.homeX - 2680, s.homeY - 360) < 420) {
          state.spritesCleared++;
          if (QUESTS[state.quest].kind === 'sprites' && state.spritesCleared >= 3) {
            advanceQuest('Shrine cleared! Bring the ember home to the Clocktower');
          } else toast(`Thorn sprite cleared (${state.spritesCleared} / 3 at the shrine)`);
        } else toast('Thorn sprite cleared!');
        if (p.hp < 5) p.hp++;
      }
    }
  }
}

// The courier bell (F): a bright brass ring that waves villagers back,
// startles deer into a bound and knocks thorn sprites back a step.
function ringBell() {
  if (state.bellCd > 0) return;
  state.bellCd = 1.2; state.bellT = 1;
  initAudio(); sfx('bell');
  const p = state.player;
  burst(p.x, p.y - 56, '#ffd166', 18, 150, 0.9, 3.4, -60);
  let waved = null;
  for (const npc of npcs) {
    if (Math.hypot(npc.x - p.x, npc.y - p.y) < 260) {
      npc.face = p.x >= npc.x ? 1 : -1;
      if (!waved) waved = npc;
    }
  }
  for (const s of scatter.sprites) {
    if (!s.alive) continue;
    const d = Math.hypot(s.x - p.x, s.y - p.y);
    if (d > 0 && d < 210) { s.x += ((s.x - p.x) / d) * 54; s.y += ((s.y - p.y) / d) * 54; }
  }
  if (waved) toast(`🔔 ${waved.name.replace(/ the .*/, '')} waves back!`);
}

window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  keys[k] = true;
  initAudio();
  if (k === 'e') interact();
  if (k === 'j' || k === ' ') swing();
  if (k === 'm') state.mapOpen = !state.mapOpen;
  if (k === 'f') ringBell();
  if (k === 'escape') { state.mapOpen = false; state.dialogue = null; }
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
});
window.addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });
canvas.addEventListener('mousemove', (e) => {
  const r = canvas.getBoundingClientRect();
  mouse.x = (e.clientX - r.left) * (view.w / r.width);
  mouse.y = (e.clientY - r.top) * (view.h / r.height);
});
canvas.addEventListener('mousedown', () => { mouse.down = true; swing(); });
window.addEventListener('mouseup', () => { mouse.down = false; });

function movePlayer(dt) {
  const p = state.player;
  let dx = 0, dy = 0;
  if (keys['a'] || keys['arrowleft']) dx -= 1;
  if (keys['d'] || keys['arrowright']) dx += 1;
  if (keys['w'] || keys['arrowup']) dy -= 1;
  if (keys['s'] || keys['arrowdown']) dy += 1;
  const len = Math.hypot(dx, dy);
  const boost = keys['shift'];
  if (len > 0) {
    dx /= len; dy /= len;
    const targetAngle = Math.atan2(dy, dx);
    let diff = targetAngle - p.angle;
    while (diff > 3.1416) diff -= 6.283;
    while (diff < -3.1416) diff += 6.283;
    p.angle += diff * Math.min(1, dt * (p.riding ? 5.5 : 14));
    p.face = dx !== 0 ? Math.sign(dx) : p.face;
  }
  const inWater = isWater(p.x, p.y) && !onBridge(p.x, p.y);
  let maxSpeed = p.riding ? (boost ? 560 : 400) : (boost ? 300 : 205);
  if (inWater) maxSpeed *= p.riding ? 0.32 : 0.55;
  const targetSpeed = len > 0 ? maxSpeed : 0;
  p.speed += (targetSpeed - p.speed) * Math.min(1, dt * (p.riding ? 2.2 : 9));
  if (p.speed > 4) {
    const nx = p.x + Math.cos(p.angle) * p.speed * dt;
    const ny = p.y + Math.sin(p.angle) * p.speed * dt;
    // Deep water stops the trike; on foot you wade the shallows.
    const deep = isWater(nx, ny) && !onBridge(nx, ny);
    if (!(deep && p.riding && !inWater)) { p.x = nx; p.y = ny; }
    else if (Math.random() < dt * 2) { sfx('splash'); toast('The trike hates deep water — find the bridge or wade'); }
    p.walk += dt * p.speed * 0.045;
    if (p.riding && p.speed > 180 && Math.random() < dt * 22) {
      state.particles.push({
        x: p.x - Math.cos(p.angle) * 42, y: p.y - Math.sin(p.angle) * 42 + 10,
        vx: -Math.cos(p.angle) * 40, vy: -24, life: 0.55, maxLife: 0.55,
        color: inWater ? '#bfe9ff' : '#d9c49a', r: 5, grav: -30,
      });
    }
    if (inWater && Math.random() < dt * 10) {
      state.particles.push({
        x: p.x + (Math.random() - 0.5) * 30, y: p.y + 8,
        vx: 0, vy: -30, life: 0.45, maxLife: 0.45, color: '#bfe9ff', r: 3.4, grav: 90,
      });
    }
  }
  p.x = Math.max(36, Math.min(WORLD.w - 36, p.x));
  p.y = Math.max(36, Math.min(WORLD.h - 36, p.y));
  if (p.riding) { state.trike.x = p.x; state.trike.y = p.y; state.trike.angle = p.angle; }
  if (p.swingT > 0) p.swingT -= dt;
  if (p.hurtT > 0) p.hurtT -= dt;
}

function updateWorld(dt) {
  const p = state.player;
  // NPCs stroll around their posts and face the courier when close.
  for (const npc of npcs) {
    npc.wanderT -= dt;
    if (npc.wanderT <= 0) {
      npc.wanderT = 2.5 + Math.random() * 3.5;
      npc.tx = npc.homeX + (Math.random() - 0.5) * 130;
      npc.ty = npc.homeY + (Math.random() - 0.5) * 90;
    }
    const d = Math.hypot(p.x - npc.x, p.y - npc.y);
    if (d < 150) { npc.face = p.x >= npc.x ? 1 : -1; npc.walk = 0; }
    else if (npc.tx !== undefined) {
      const dd = Math.hypot(npc.tx - npc.x, npc.ty - npc.y);
      if (dd > 6) {
        npc.x += ((npc.tx - npc.x) / dd) * 42 * dt;
        npc.y += ((npc.ty - npc.y) / dd) * 42 * dt;
        npc.face = npc.tx >= npc.x ? 1 : -1;
        npc.walk += dt * 7;
      }
    }
  }
  // Thorn sprites drift, then chase when the courier comes close.
  for (const s of scatter.sprites) {
    if (!s.alive) continue;
    if (s.hitT > 0) s.hitT -= dt;
    const d = Math.hypot(p.x - s.x, p.y - s.y);
    if (d < 300 && d > 46) {
      s.x += ((p.x - s.x) / d) * 105 * dt;
      s.y += ((p.y - s.y) / d) * 105 * dt;
    } else {
      s.x += Math.cos(state.time * 0.7 + s.phase) * 22 * dt;
      s.y += Math.sin(state.time * 0.9 + s.phase) * 22 * dt;
    }
    if (d < 48 && p.hurtT <= 0 && !p.riding) {
      p.hp = Math.max(1, p.hp - 1);
      p.hurtT = 1.1;
      sfx('hurt');
      burst(p.x, p.y - 36, '#ef476f', 12, 140, 0.6, 3.4);
      toast('A thorn sprite pricks you! Click or press J to swing');
    }
  }
  // Pickups.
  for (const seed of scatter.seeds) {
    if (!seed.taken && Math.hypot(seed.x - p.x, seed.y - p.y) < 52) {
      seed.taken = true;
      state.seeds++;
      sfx('pickup');
      burst(seed.x, seed.y, '#ffb26b', 18, 150, 0.8, 3.6);
      if (QUESTS[state.quest].kind === 'seeds') {
        if (state.seeds >= 3) advanceQuest('Seeds gathered! Deliver them to Old Bram at the windmill');
        else { toast(`Ember seed ${state.seeds} / 3`); refreshQuestTarget(); }
      } else toast(`Ember seed ${state.seeds} / 3`);
    }
  }
  for (const petal of scatter.petals) {
    if (!petal.taken && Math.hypot(petal.x - p.x, petal.y - p.y) < 52) {
      petal.taken = true;
      state.petals++;
      sfx('pickup');
      burst(petal.x, petal.y, '#dbeafe', 16, 140, 0.8, 3.4);
      toast(state.petals >= 12 ? '🌸 All 12 moonpetals! Pip will be thrilled' : `Moonpetal ${state.petals} / 12`);
    }
  }
  // Reach-quests complete on arrival.
  const def = QUESTS[state.quest];
  if (def.kind === 'reach' && state.questTarget) {
    const d = Math.hypot(state.questTarget.x - p.x, state.questTarget.y - p.y);
    if (d < 150) {
      if (def.target === 'lighthouse') {
        burst(state.questTarget.x, state.questTarget.y - 140, '#ffe9a3', 44, 240, 1.4, 4);
        advanceQuest('The lighthouse blazes! Now climb north-east to the Ember Shrine');
      } else if (def.target === 'clocktower') {
        advanceQuest('The ember is home!');
      }
    }
  }
  // Landmark discovery: coming within sight of a place names it on your
  // map forever — exploration itself is a collectible, 8 places in all.
  for (const lm of LANDMARKS) {
    if (state.discovered.includes(lm.id)) continue;
    if (Math.hypot(lm.x - p.x, lm.y - p.y) < 300) {
      state.discovered.push(lm.id);
      toast(`📍 Discovered: ${lm.name} (${state.discovered.length} / ${LANDMARKS.length})`);
      burst(lm.x, lm.y - 90, '#ffd166', 34, 210, 1.2, 3.8);
      sfx('quest');
    }
  }
  // Ember trots at the courier's heel, and rides in the trike crate.
  {
    const cat = state.cat;
    const tx = p.riding ? p.x - Math.cos(p.angle) * 36 : p.x - Math.cos(p.angle) * 58 + 14;
    const ty = p.riding ? p.y - Math.sin(p.angle) * 36 - 20 : p.y - Math.sin(p.angle) * 58 + 20;
    const d = Math.hypot(tx - cat.x, ty - cat.y);
    if (d > 460) { cat.x = tx; cat.y = ty; } // left behind: she finds you
    cat.sitting = p.riding;
    cat.moving = d > (p.riding ? 4 : 16);
    if (cat.moving) {
      const speed = Math.min(d * 3.2, p.riding ? 640 : 430);
      cat.x += ((tx - cat.x) / d) * speed * dt;
      cat.y += ((ty - cat.y) / d) * speed * dt;
      cat.face = tx >= cat.x ? 1 : -1;
      cat.walk += dt * speed * 0.055;
    } else if (!p.riding) {
      cat.face = p.x >= cat.x ? 1 : -1; // sit and watch the courier
    }
  }
  // Butterflies wander the meadows.
  for (const b of scatter.butterflies) {
    b.x += Math.cos(state.time * 0.6 + b.phase) * 34 * dt;
    b.y += Math.sin(state.time * 0.8 + b.phase * 2) * 26 * dt;
  }
  // Festival fireworks over the clocktower.
  if (state.festivalT > 0) {
    state.festivalT -= dt;
    if (Math.random() < dt * 2.4) {
      const fx = 620 + (Math.random() - 0.5) * 700, fy = 1050 + Math.random() * 160;
      const colors = ['#ffd166', '#ef476f', '#2a9d8f', '#90e0ef', '#ff8fab'];
      burst(fx, fy, colors[Math.floor(Math.random() * colors.length)], 42, 230, 1.5, 3.8, 90);
      sfx('firework');
    }
  }
  // Particles.
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const pt = state.particles[i];
    pt.life -= dt;
    pt.x += pt.vx * dt; pt.y += pt.vy * dt;
    pt.vy += (pt.grav || 0) * dt;
    if (pt.life <= 0) state.particles.splice(i, 1);
  }
  if (state.toastT > 0) state.toastT -= dt;
  if (state.bellT > 0) state.bellT = Math.max(0, state.bellT - dt * 0.8);
  if (state.bellCd > 0) state.bellCd -= dt;
  if (state.titleT > 0) state.titleT -= dt;
  state.dayT = (state.dayT + dt / 420) % 1; // a full day in seven minutes
  refreshQuestTarget();
}

// Screenshot staging: ?shot=cover|map|vehicle|shrine poses the vale at its
// most complete — real game state, real render, no compositing.
function stageShot(name) {
  const p = state.player;
  state.titleT = 0;
  if (name === 'cover') {
    state.quest = 2; state.seeds = 3; state.petals = 4; state.dayT = 0.37;
    state.discovered = ['clocktower', 'windmill'];
    p.x = 606; p.y = 1554; p.angle = -0.5; p.face = 1; p.walk = 2.2; p.riding = false;
    state.trike = { x: 718, y: 1546, angle: -0.18 };
    state.cat = { x: 702, y: 1512, face: 1, walk: 1.4, moving: true, sitting: false };
    state.shotCamY = 990;
    toast('Quest updated: deliver the seeds to Old Bram at the windmill');
  } else if (name === 'map') {
    state.quest = 3; state.seeds = 3; state.petals = 6; state.dayT = 0.4;
    state.discovered = ['clocktower', 'windmill', 'bridge', 'observatory'];
    p.x = 1330; p.y = 1240; p.angle = 0.2; p.riding = true;
    state.trike = { x: p.x, y: p.y, angle: 0.2 };
    state.mapOpen = true;
  } else if (name === 'vehicle') {
    state.quest = 3; state.seeds = 3; state.petals = 7; state.dayT = 0.44;
    state.discovered = ['clocktower', 'windmill', 'bridge', 'observatory'];
    p.x = 2130; p.y = 1212; p.angle = 0.04; p.riding = true; p.speed = 430;
    state.trike = { x: p.x, y: p.y, angle: 0.04 };
    state.cat = { x: p.x - 38, y: p.y - 22, face: 1, walk: 0, moving: false, sitting: true };
    toast('Crossing Stone Bridge — the lighthouse is east');
    for (let i = 0; i < 22; i++) {
      state.particles.push({
        x: p.x - 50 - Math.random() * 130, y: p.y + 12 + (Math.random() - 0.5) * 22,
        vx: -70, vy: -18, life: 0.7, maxLife: 0.7, color: '#d9c49a', r: 4 + Math.random() * 4, grav: -20,
      });
    }
  } else if (name === 'shrine') {
    state.quest = 4; state.seeds = 3; state.petals = 9; state.dayT = 0.72; state.spritesCleared = 1;
    state.discovered = ['clocktower', 'windmill', 'bridge', 'lighthouse', 'shrine', 'observatory'];
    p.x = 2608; p.y = 512; p.angle = -0.7; p.face = 1; p.riding = false; p.swingT = 0.17; p.aim = -0.55;
    state.trike = { x: 2342, y: 442, angle: 0.12 };
    state.cat = { x: 2528, y: 556, face: 1, walk: 2.1, moving: false, sitting: false };
    state.shotCamY = 96;
    const shrineSprites = scatter.sprites.filter((s) => Math.hypot(s.homeX - 2680, s.homeY - 360) < 420);
    shrineSprites.forEach((s, i) => {
      s.x = 2680 + (i - 1) * 128; s.y = 478 + (i % 2) * 58; s.hp = i === 1 ? 2 : 3; s.scale = 1.32;
    });
    toast('Clear the thorn sprites at the Ember Shrine (1 / 3)');
    burst(2680, 330, '#ffb26b', 30, 180, 1.2, 3.8);
  }
  refreshQuestTarget();
  state.camX = Math.max(0, Math.min(WORLD.w - view.w, p.x - view.w / 2));
  state.camY = state.shotCamY !== undefined
    ? state.shotCamY
    : Math.max(0, Math.min(WORLD.h - view.h, p.y - view.h / 2));
  state.toastT = 3.4;
}

const shot = new URLSearchParams(location.search).get('shot');
if (shot) stageShot(shot);
refreshQuestTarget();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  state.time += dt;
  if (!state.mapOpen && !shot) {
    movePlayer(dt);
    updateWorld(dt);
    updateMusic(dt, state.player.riding);
  } else if (shot) {
    // Staged shots still breathe: water, sails, crystal, particles.
    state.time += 0;
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i];
      pt.life -= dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += (pt.grav || 0) * dt;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }
  }
  if (!shot) {
    const p = state.player;
    const tx = Math.max(0, Math.min(WORLD.w - view.w, p.x - view.w / 2));
    const ty = Math.max(0, Math.min(WORLD.h - view.h, p.y - view.h / 2));
    state.camX += (tx - state.camX) * Math.min(1, dt * 5);
    state.camY += (ty - state.camY) * Math.min(1, dt * 5);
  }
  try {
    drawWorld(ctx, view, state);
    drawHud(ctx, view, state);
  } catch (err) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(120,20,20,0.92)';
    ctx.fillRect(0, 0, view.w, 90);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 20px monospace'; ctx.textAlign = 'left';
    ctx.fillText(`Render error: ${err.message}`, 24, 52);
    console.error(err);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
