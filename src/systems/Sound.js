import { Save } from './SaveManager.js';

// צלילים קצרים שנוצרים ב-Web Audio, בלי קבצים.
let ctx = null;
let master = null;
const VOLUME = 0.5;

function tone(freq, dur, { type = 'sine', to = freq, vol = 0.25, delay = 0 } = {}) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, to), t + dur);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(vol, t + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noise(dur, { from = 900, to = 200, vol = 0.25 } = {}) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const len = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(from, t);
  filter.frequency.exponentialRampToValueAtTime(to, t + dur);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter).connect(gain).connect(master);
  src.start(t);
}

const SCALE = [523, 587, 659, 784, 880, 1047, 1175, 1319];

export const Sound = {
  muted: Save.get('muted', false),

  // דפדפנים מרשים צליל רק אחרי נגיעה ראשונה
  unlock() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = this.muted ? 0 : VOLUME;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
  },

  toggle() {
    this.muted = !this.muted;
    Save.set('muted', this.muted);
    if (master) master.gain.value = this.muted ? 0 : VOLUME;
    return this.muted;
  },

  jump() {
    tone(300, 0.17, { type: 'triangle', to: 640, vol: 0.2 });
  },
  land(power) {
    noise(0.12, { from: 500, to: 120, vol: 0.12 + 0.12 * power });
  },
  coin(streak) {
    const f = SCALE[Math.min(streak, SCALE.length - 1)];
    tone(f, 0.09, { type: 'square', vol: 0.08 });
    tone(f * 1.5, 0.14, { type: 'sine', vol: 0.14, delay: 0.05 });
  },
  star() {
    [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.22, { type: 'triangle', vol: 0.2, delay: i * 0.07 }));
  },
  boost() {
    noise(0.5, { from: 300, to: 2400, vol: 0.22 });
    tone(220, 0.4, { type: 'sawtooth', to: 660, vol: 0.06 });
  },
  hit() {
    tone(420, 0.3, { type: 'triangle', to: 110, vol: 0.25 });
    noise(0.15, { from: 700, to: 200, vol: 0.15 });
  },
  flip() {
    noise(0.3, { from: 400, to: 1800, vol: 0.14 });
  },
  flipDone(count) {
    [784, 1047, 1319].slice(0, 1 + count).forEach((f, i) => tone(f, 0.14, { type: 'square', vol: 0.1, delay: i * 0.06 }));
  },
  fall() {
    tone(700, 0.55, { type: 'sine', to: 120, vol: 0.25 });
  },
  tap() {
    tone(520, 0.07, { type: 'triangle', vol: 0.14 });
  },
  page() {
    noise(0.16, { from: 1800, to: 500, vol: 0.1 });
  },
  camera() {
    noise(0.05, { from: 3000, to: 1500, vol: 0.3 });
    tone(1200, 0.06, { type: 'square', vol: 0.08, delay: 0.07 });
  },
  sticker() {
    [659, 784, 988, 1319, 1568].forEach((f, i) => tone(f, 0.25, { type: 'triangle', vol: 0.2, delay: i * 0.08 }));
  },
  bonus() {
    [659, 880, 1319].forEach((f, i) => tone(f, 0.16, { type: 'square', vol: 0.09, delay: i * 0.06 }));
  },
  finish() {
    [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.24, { type: 'triangle', vol: 0.22, delay: i * 0.13 }));
  },
};
