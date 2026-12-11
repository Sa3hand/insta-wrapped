import { loudness, play, setSound, soundOn, vibrate } from '../../src/ui/sound';

class FakeCtx {
  static made = 0;
  sampleRate = 8000; currentTime = 0; state = 'running'; destination = {};
  constructor() { FakeCtx.made++; }
  resume() { return Promise.resolve(); }
  static decoded = 0;
  decodeAudioData(b: ArrayBuffer) { FakeCtx.decoded++; return Promise.resolve({ duration: b.byteLength > 0 ? 1 : 0 }); }
  createBuffer(_c: number, n: number) { return { getChannelData: () => new Float32Array(n) }; }
  private node() { return { connect: (x: unknown) => x, start() {}, stop() {}, frequency: param(), gain: param(), Q: param(), type: '', buffer: null, loop: false }; }
  createBufferSource() { return this.node(); }
  createOscillator() { return this.node(); }
  createBiquadFilter() { return this.node(); }
  createGain() { return this.node(); }
}
const param = () => ({ value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {}, linearRampToValueAtTime() {} });

beforeEach(() => { FakeCtx.made = 0; (window as unknown as { AudioContext: unknown }).AudioContext = FakeCtx; setSound(false); });

describe('sound', () => {
  it('starts on, and the first tap anywhere unlocks the audio', async () => {
    vi.resetModules();
    const fresh = await import('../../src/ui/sound');
    expect(fresh.soundOn.value).toBe(true);
    expect(FakeCtx.made).toBe(0); // browsers allow audio only after a tap
    window.dispatchEvent(new Event('pointerdown'));
    expect(FakeCtx.made).toBe(1);
  });

  it('makes no audio context while turned off', () => {
    play('tap');
    expect(FakeCtx.made).toBe(0);
  });

  it('plays every chosen sound once turned on, from one shared context', () => {
    setSound(true);
    for (const s of ['tap', 'whoosh', 'tick', 'thump', 'pop', 'shutter', 'heartbeat', 'bubble', 'typing', 'buzz', 'paper', 'giggle', 'laughcry', 'crowd', 'gasp', 'sigh'] as const) play(s);
    expect(FakeCtx.made).toBe(1);
  });

  it('vibrates only when on and the device can', () => {
    const v = vi.fn();
    Object.defineProperty(navigator, 'vibrate', { value: v, configurable: true });
    vibrate([30, 60, 30]);
    expect(v).not.toHaveBeenCalled();
    setSound(true);
    vibrate([30, 60, 30]);
    expect(v).toHaveBeenCalledWith([30, 60, 30]);
  });
});

describe('repeats', () => {
  it('a sound played again and again gets quieter, never below 40%, and recovers after a break', () => {
    const now = 1_000_000;
    const levels = Array.from({ length: 12 }, (_, i) => loudness('tap', now + i * 1000));
    expect(levels[0]).toBe(1);
    expect(levels[3]).toBeLessThan(levels[1]);
    expect(Math.min(...levels)).toBeCloseTo(0.4);
    expect(loudness('tap', now + 11_000 + 20_001)).toBe(1);
    expect(loudness('pop', now)).toBe(1); // each sound tires on its own
  });
});

describe('recorded clips', () => {
  it('decodes the five real recordings once, from inside the page, when audio starts', async () => {
    FakeCtx.decoded = 0;
    vi.resetModules();
    const fresh = await import('../../src/ui/sound');
    fresh.setSound(true);
    await new Promise(r => setTimeout(r, 0));
    expect(FakeCtx.decoded).toBe(5);
    fresh.setSound(true);
    await new Promise(r => setTimeout(r, 0));
    expect(FakeCtx.decoded).toBe(5); // not again
  });
});
