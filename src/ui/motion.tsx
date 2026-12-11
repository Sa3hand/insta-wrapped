import { createContext } from 'preact';
import { useContext, useEffect, useState } from 'preact/hooks';
import { play } from './sound';

export const reducedMotion = (): boolean =>
  typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** True inside a card laid out for a saved image: everything shows its final state at once. */
export const Still = createContext(false);

const DURATION = 700;
const easeOut = (t: number) => 1 - (1 - t) ** 3; // close to cubic-bezier(.2,.8,.2,1)

/** A number that counts up from 0 when it appears. Screen readers get the final value. */
export function CountUp({ value }: { value: number }) {
  const decimals = Number.isInteger(value) ? 0 : 1;
  const fmt = (v: number) => v.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  const still = useContext(Still);
  const [shown, setShown] = useState(() => (still || reducedMotion() ? value : 0));
  useEffect(() => {
    if (still || reducedMotion()) { setShown(value); return; }
    let frame = 0;
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / DURATION);
      setShown(t >= 1 ? value : value * easeOut(t));
      if (t < 1) { play('tick'); frame = requestAnimationFrame(step); } else play('thump');
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value, still]);
  const text = fmt(shown);
  // each digit sits on its own strip of 0–9 that rolls to it; the real digits stay as the text
  return (
    <span class="num roll" dir="ltr" role="img" aria-label={fmt(value)}>
      {[...text].map((ch, i) => (/\d/.test(ch)
        ? <span key={text.length - i} class="dg" style={{ '--digit': ch }}><span class="dg-real">{ch}</span></span>
        : ch))}
    </span>
  );
}

const PIECES = 12;
const COLORS = ['var(--red)', 'var(--sky)', 'var(--yellow)', 'var(--white)'];

/** Paper confetti from the middle of the card, once. Removed when the last piece lands. */
export function Burst({ onEnd }: { onEnd(): void }) {
  return (
    <div class="burst" aria-hidden="true">
      {Array.from({ length: PIECES }, (_, i) => {
        const angle = (i / PIECES) * Math.PI * 2 + (i % 2) * 0.3;
        const dist = 72 + ((i * 37) % 56);
        const style = `--x:${Math.round(Math.cos(angle) * dist)}px;--y:${Math.round(Math.sin(angle) * dist - 24)}px;`
          + `--r:${(i * 67) % 360}deg;--c:${COLORS[i % COLORS.length]}`;
        return <i key={i} style={style} onAnimationEnd={i === PIECES - 1 ? onEnd : undefined} />;
      })}
    </div>
  );
}
