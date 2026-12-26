// Emberfall Vale — all sound is synthesized live with WebAudio: a gentle
// pentatonic music-box loop, birdsong chirps, and little foley pops.
// No audio files, no network.
let ctx = null;
let master = null;
let musicTimer = 0;

export function initAudio() {
  if (ctx) return;
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
  } catch { ctx = null; }
}

function tone(freq, dur, type = 'sine', vol = 0.16, slide = 0) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain); gain.connect(master);
  osc.start(t); osc.stop(t + dur + 0.02);
}

const SCALE = [262, 294, 330, 392, 440, 523, 587, 659];
let step = 0;

// Called every frame; plays a sparse music-box note every few seconds.
export function updateMusic(dt, riding) {
  if (!ctx) return;
  musicTimer -= dt;
  if (musicTimer <= 0) {
    musicTimer = riding ? 0.42 : 0.62;
    const melody = [0, 2, 4, 7, 4, 5, 4, 2, 0, 2, 4, 4, 2, 1, 2, 0];
    tone(SCALE[melody[step % melody.length]], 0.9, 'triangle', 0.07);
    if (step % 4 === 0) tone(SCALE[melody[step % melody.length]] / 2, 1.6, 'sine', 0.06);
    if (step % 9 === 5) tone(1560 + Math.random() * 700, 0.16, 'sine', 0.025, 500); // birdsong
    step++;
  }
}

export function sfx(name) {
  if (!ctx) return;
  if (name === 'pickup') { tone(880, 0.18, 'sine', 0.14); tone(1318, 0.3, 'sine', 0.12); }
  else if (name === 'talk') tone(520, 0.12, 'triangle', 0.1, 120);
  else if (name === 'quest') [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.5, 'triangle', 0.13), i * 110));
  else if (name === 'swing') tone(900, 0.16, 'sawtooth', 0.045, -620);
  else if (name === 'hit') tone(180, 0.2, 'square', 0.1, -90);
  else if (name === 'hurt') tone(240, 0.3, 'square', 0.12, -140);
  else if (name === 'mount') { tone(330, 0.16, 'triangle', 0.12); tone(494, 0.24, 'triangle', 0.12); }
  else if (name === 'splash') tone(300, 0.28, 'sine', 0.08, -180);
  else if (name === 'bell') { tone(1568, 0.7, 'sine', 0.14); tone(2093, 0.5, 'sine', 0.08); tone(2637, 0.35, 'triangle', 0.05); }
  else if (name === 'firework') { tone(120, 0.5, 'sine', 0.16, -60); tone(1500 + Math.random() * 800, 0.4, 'triangle', 0.06, -900); }
}
