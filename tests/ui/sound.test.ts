import { play, setSound, soundOn, vibrate } from '../../src/ui/sound';

class FakeCtx {
  static made = 0;
  sampleRate = 8000; currentTime = 0; state = 'running'; destination = {};
  constructor() { FakeCtx.made++; }
  resume() { return Promise.resolve(); }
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
  it('is off until turned on, and makes no audio context while off', () => {
    expect(soundOn.value).toBe(false);
    play('tap');
    expect(FakeCtx.made).toBe(0);
  });

  it('plays every chosen sound once turned on, from one shared context', () => {
    setSound(true);
    for (const s of ['tap', 'whoosh', 'tick', 'thump', 'pop', 'shutter', 'heartbeat', 'bubble', 'typing', 'buzz', 'paper'] as const) play(s);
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
