import { signal } from '@preact/signals';
import { CLIPS, type Clip } from './clips';

/**
 * Sound effects, made by the page itself with Web Audio: no files, nothing fetched, no music (no
 * melodies or instruments). On from the start (audio begins with the first tap); nothing is remembered between visits.
 */
export type Sound = 'tap' | 'whoosh' | 'tick' | 'thump' | 'pop' | 'shutter' | 'heartbeat' | 'bubble' | 'typing' | 'buzz' | 'paper' | 'right' | 'wrong'
  | 'zap' | 'ring' | 'reel' | 'giggle' | 'crackle' | 'clap' | 'gasp' | 'sigh' | 'laughcry' | 'crowd';

export const soundOn = signal(true);

let ctx: AudioContext | null = null;
let noiseBuf: AudioBuffer | null = null;

// Browsers only start audio from a tap: the first one anywhere on the page unlocks it.
if (typeof window !== 'undefined') {
  const unlock = () => {
    if (soundOn.value) audio();
    window.removeEventListener('pointerdown', unlock, true);
    window.removeEventListener('keydown', unlock, true);
  };
  window.addEventListener('pointerdown', unlock, true);
  window.addEventListener('keydown', unlock, true);
}

/** Turning it on must happen in a tap: browsers only start audio from one. */
export function setSound(on: boolean): void {
  soundOn.value = on;
  if (on) audio();
}

function audio(): AudioContext | null {
  if (!ctx) {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    ctx = new Ctx();
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended') void ctx.resume();
  decodeClips(ctx);
  return ctx;
}

/** The real recordings, decoded once from inside the page when audio starts. */
const decoded = new Map<Clip, AudioBuffer>();
let decoding = false;
function decodeClips(c: AudioContext) {
  if (decoding || typeof c.decodeAudioData !== 'function') return;
  decoding = true;
  for (const [name, b64] of Object.entries(CLIPS) as [Clip, string][]) {
    const bytes = Uint8Array.from(atob(b64), ch => ch.charCodeAt(0));
    void c.decodeAudioData(bytes.buffer).then(buf => decoded.set(name, buf), () => { /* a clip that won't decode stays silent */ });
  }
}

function clip(c: AudioContext, t: number, name: Clip, gain = 1) {
  const buf = decoded.get(name);
  if (!buf) return;
  const src = c.createBufferSource();
  src.buffer = buf;
  src.playbackRate.value = 0.97 + Math.random() * 0.06; // a touch of variety, never chipmunk
  const g = c.createGain();
  g.gain.value = 0.9 * gain * vol;
  src.connect(g).connect(c.destination);
  src.start(t);
}

/** This play's pitch and volume: a little different every time, and quieter for a sound that keeps repeating. */
let rate = 1, vol = 1;

const recent = new Map<Sound, { n: number; last: number }>();

/**
 * How loud a sound plays now: full, then a little quieter each time it repeats (to 40%), and full
 * again after a 20 s break. Each sound tires on its own.
 */
export function loudness(sound: Sound, now: number): number {
  const r = recent.get(sound);
  const n = r && now - r.last < 20_000 ? r.n + 1 : 0;
  recent.set(sound, { n, last: now });
  return Math.max(0.4, 1 - n * 0.08);
}

function noise(c: AudioContext, t: number, dur: number, type: BiquadFilterType, f: number, q: number, peak: number, f2?: number) {
  const s = c.createBufferSource();
  s.buffer = noiseBuf;
  s.loop = true;
  const fl = c.createBiquadFilter();
  fl.type = type;
  fl.frequency.setValueAtTime(f * rate, t);
  if (f2) fl.frequency.exponentialRampToValueAtTime(f2 * rate, t + dur);
  fl.Q.value = q;
  peak *= vol;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + Math.min(0.01, dur / 4));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(fl).connect(g).connect(c.destination);
  s.start(t, Math.random());
  s.stop(t + dur + 0.05);
}

/** A short pitched knock (a thump or blip), not a note: it falls or rises in under a quarter second. */
function knock(c: AudioContext, t: number, dur: number, f: number, f2: number, peak: number) {
  const o = c.createOscillator();
  o.frequency.setValueAtTime(f * rate, t);
  o.frequency.exponentialRampToValueAtTime(f2 * rate, t + dur);
  peak *= vol;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + dur + 0.05);
}

function buzz(c: AudioContext, t: number) {
  for (const at of [0, 0.55]) {
    const o = c.createOscillator();
    o.type = 'sawtooth';
    o.frequency.value = 150;
    const fl = c.createBiquadFilter();
    fl.type = 'lowpass';
    fl.frequency.value = 380;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t + at);
    g.gain.linearRampToValueAtTime(0.18, t + at + 0.02);
    g.gain.setValueAtTime(0.18, t + at + 0.38);
    g.gain.linearRampToValueAtTime(0.0001, t + at + 0.4);
    o.connect(fl).connect(g).connect(c.destination);
    o.start(t + at);
    o.stop(t + at + 0.42);
  }
}

let lastTick = 0, lastThump = 0;

export function play(sound: Sound): void {
  if (!soundOn.value) return;
  const c = audio();
  if (!c) return;
  const t = c.currentTime + 0.01;
  rate = 0.94 + Math.random() * 0.12; // never quite the same twice
  vol = (0.9 + Math.random() * 0.1) * loudness(sound, performance.now());
  switch (sound) {
    case 'tap': noise(c, t, 0.03, 'highpass', 3000, 1, 0.25); break;
    case 'whoosh': noise(c, t, 0.42, 'bandpass', 300, 1, 0.4, 2800); break;
    case 'tick': {
      const now = performance.now();
      if (now - lastTick < 55) return; // a count-up asks every frame; keep it a ticking, not a buzz
      lastTick = now;
      noise(c, t, 0.008, 'highpass', 5000, 1, 0.12);
      break;
    }
    case 'thump': {
      const now = performance.now();
      if (now - lastThump < 150) return; // several numbers landing together make one thump
      lastThump = now;
      knock(c, t, 0.25, 120, 45, 0.6);
      break;
    }
    case 'pop': knock(c, t, 0.09, 650, 180, 0.3); break;
    case 'shutter': noise(c, t, 0.03, 'bandpass', 2500, 1.5, 0.5); noise(c, t + 0.07, 0.04, 'bandpass', 1800, 1.5, 0.4); break;
    case 'heartbeat': knock(c, t, 0.14, 90, 50, 0.7); knock(c, t + 0.18, 0.16, 80, 45, 0.55); break;
    case 'bubble': knock(c, t, 0.07, 300, 950, 0.3); knock(c, t + 0.12, 0.07, 350, 1100, 0.22); break;
    case 'typing': {
      let x = 0;
      for (let i = 0; i < 8; i++) { x += 0.07 + Math.random() * 0.09; noise(c, t + x, 0.018, 'bandpass', 1800 + Math.random() * 1200, 2, 0.25); }
      break;
    }
    case 'buzz': buzz(c, t); break;
    case 'right': knock(c, t, 0.08, 500, 1300, 0.35); knock(c, t + 0.09, 0.12, 700, 1800, 0.3); break; // bright, rising
    case 'wrong': knock(c, t, 0.32, 260, 70, 0.6); noise(c, t, 0.12, 'lowpass', 500, 1, 0.15); break; // low, falling "bonk"
    case 'zap': noise(c, t, 0.12, 'bandpass', 1500, 4, 0.35, 9000); knock(c, t, 0.1, 400, 2400, 0.2); break; // a quick flash
    case 'ring': // an old phone bell: two bursts of fast clatter
      for (const at of [0, 0.45]) for (let i = 0; i < 9; i++) noise(c, t + at + i * 0.035, 0.025, 'bandpass', 3200, 6, 0.22);
      break;
    case 'reel': for (let i = 0; i < 5; i++) noise(c, t + i * 0.045, 0.02, 'highpass', 2500, 1, 0.2); break; // film flicking past
    case 'giggle': clip(c, t, 'laugh'); break; // a real laugh (😂 🤣 💀)
    case 'laughcry': clip(c, t, 'laughcry'); break; // laughing so hard it hurts (😭)
    case 'crowd': clip(c, t, 'crowd', 0.8); break; // a roast lands
    case 'crackle': for (let i = 0; i < 14; i++) noise(c, t + Math.random() * 0.6, 0.015, 'bandpass', 2000 + Math.random() * 3000, 2, 0.12 + Math.random() * 0.15); break;
    case 'clap': [0, 0.2, 0.4].forEach(at => noise(c, t + at, 0.07, 'bandpass', 1300, 1.2, 0.45)); break;
    case 'gasp': clip(c, t, 'gasp'); break;
    case 'sigh': clip(c, t, 'sniffle'); break;
    case 'paper':
      for (let i = 0; i < 6; i++) noise(c, t + i * 0.07 + Math.random() * 0.03, 0.09, 'bandpass', 2500 + Math.random() * 2000, 0.8, 0.1);
      break;
  }
}

/** The clock card's graph as sound: 24 quick ticks across the day, each as loud as that hour's bar. */
export function playClock(hours: number[]): void {
  if (!soundOn.value) return;
  const c = audio();
  if (!c) return;
  const max = Math.max(1, ...hours);
  const t = c.currentTime + 0.25; // as the bars start to grow
  rate = 1; vol = 1;
  hours.forEach((v, h) => { if (v > 0) noise(c, t + h * 0.06, 0.02, 'bandpass', 1600 + h * 40, 3, 0.04 + 0.32 * (v / max)); });
}

/**
 * Suspense while the guess waits: a soft tick-tock that slowly speeds up. Returns the function that
 * stops it. Does nothing while sound is off (and stays silent if it's turned on mid-way).
 */
export function startSuspense(): () => void {
  let gap = 700, live = true, tock = false;
  const step = () => {
    if (!live) return;
    if (soundOn.value) {
      const c = audio();
      if (c) noise(c, c.currentTime + 0.01, 0.03, 'bandpass', tock ? 1400 : 2100, 3, 0.22);
    }
    tock = !tock;
    gap = Math.max(320, gap * 0.95);
    timer = setTimeout(step, gap);
  };
  let timer = setTimeout(step, 400);
  return () => { live = false; clearTimeout(timer); };
}

/** A short buzz on phones that can (Android); it follows the same on/off as sound. */
export function vibrate(pattern: number | number[]): void {
  if (soundOn.value && typeof navigator.vibrate === 'function') navigator.vibrate(pattern);
}
