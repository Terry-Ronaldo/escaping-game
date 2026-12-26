let ctx = null, master = null, nbuf = null, vol = 0.8, chase = false, beat = 0, thunderT = 30;

export function setVolume(v) { vol = v; if (master) master.gain.value = v; }

export function initAudio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = vol;
    master.connect(ctx.destination);
    nbuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = nbuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const layer = (type, f, g, q) => {
      const s = ctx.createBufferSource(), flt = ctx.createBiquadFilter(), a = ctx.createGain();
      s.buffer = nbuf; s.loop = true;
      flt.type = type; flt.frequency.value = f; flt.Q.value = q;
      a.gain.value = g;
      s.connect(flt).connect(a).connect(master);
      s.start();
    };
    layer('bandpass', 2400, 0.09, 0.5);
    layer('lowpass', 380, 0.12, 0.7);
  }
  if (ctx.state === 'suspended') ctx.resume();
}

function tone(f, d, type = 'sine', g = 0.1, f2 = null, delay = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + delay, o = ctx.createOscillator(), a = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
  a.gain.setValueAtTime(0.0001, t);
  a.gain.exponentialRampToValueAtTime(g, t + 0.01);
  a.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(a).connect(master);
  o.start(t);
  o.stop(t + d + 0.05);
}

function noise(d, type, f, g, q = 1, delay = 0, f2 = null) {
  if (!ctx) return;
  const t = ctx.currentTime + delay, s = ctx.createBufferSource(), flt = ctx.createBiquadFilter(), a = ctx.createGain();
  s.buffer = nbuf;
  flt.type = type; flt.Q.value = q;
  flt.frequency.setValueAtTime(f, t);
  if (f2) flt.frequency.exponentialRampToValueAtTime(f2, t + d);
  a.gain.setValueAtTime(g, t);
  a.gain.exponentialRampToValueAtTime(0.0001, t + d);
  s.connect(flt).connect(a).connect(master);
  s.start(t, Math.random());
  s.stop(t + d + 0.05);
}

export const setChase = (on) => { chase = on; };

export function updateAudio(dt, playing) {
  if (!ctx || !playing) return;
  thunderT -= dt;
  if (thunderT <= 0) {
    thunderT = 28 + Math.random() * 40;
    noise(2.8, 'lowpass', 160, 0.7, 0.7);
    noise(1.2, 'lowpass', 420, 0.25, 0.7, 0.15);
  }
  if (chase) {
    beat -= dt;
    if (beat <= 0) {
      beat = 0.55;
      tone(60, 0.18, 'sine', 0.35, 40);
      tone(52, 0.2, 'sine', 0.25, 36, 0.16);
    }
  }
}

export const sfx = {
  step(sprint) { noise(0.07, 'lowpass', 420, sprint ? 0.2 : 0.1, 0.8); },
  enemyStep(dist) {
    const g = Math.max(0, 1 - dist / 22) * 0.55;
    if (g > 0.02) noise(0.14, 'lowpass', 230, g, 0.8);
  },
  door() { noise(0.35, 'bandpass', 320, 0.18, 2, 0, 160); tone(120, 0.35, 'sawtooth', 0.03, 190); },
  click() { tone(900, 0.04, 'square', 0.03); },
  pick() { tone(660, 0.12, 'sine', 0.12); tone(990, 0.18, 'sine', 0.1, null, 0.08); },
  ok() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.25, 'sine', 0.12, null, i * 0.09)); },
  bad() { tone(190, 0.22, 'square', 0.08, 120); },
  shot() { noise(0.12, 'highpass', 1800, 0.18, 1, 0, 600); tone(520, 0.12, 'sine', 0.08, 180); },
  hit() { noise(0.18, 'lowpass', 500, 0.35, 1); tone(300, 0.25, 'triangle', 0.12, 90); },
  pop() { for (let i = 0; i < 3; i++) tone(400 + i * 120, 0.15, 'sine', 0.08, 900 + i * 150, i * 0.06); },
  sting() { tone(220, 0.7, 'sawtooth', 0.09, 210); tone(233, 0.7, 'sawtooth', 0.08, 246); },
  caught() { tone(80, 1.2, 'sawtooth', 0.15, 40); noise(0.8, 'lowpass', 300, 0.3, 1); },
  power() { tone(150, 0.5, 'sawtooth', 0.08, 600); tone(600, 0.4, 'sine', 0.1, null, 0.4); },
  win() { [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, 0.5, 'sine', 0.12, null, i * 0.16)); }
};
