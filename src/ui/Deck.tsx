import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { ExportSource } from '../parse/source';
import { TITLES } from '../stats/deck';
import type { Card } from '../stats/types';
import { periodLabel, type Period } from '../time';
import { Ambient, motifFor } from './Ambient';
import { CardView, COLOR } from './cards';
import { Recover } from './Recover';
import { hasMouse } from './device';
import { guessChoices } from './guess';
import { ChevronLeft, ChevronRight, Download } from './icons';
import { Burst, reducedMotion } from './motion';
import { saveCardAsPng } from './saveImage';
import { cardFileName } from './share';
import { Shots } from './Shots';
import { Toast, useToast } from './Toast';

/** What a period's deck remembers between openings: revealed guesses, and whether the confetti is spent. */
export interface DeckMemory { results: Map<number, string>; burstSeen: boolean }

export interface DeckProps {
  cards: Card[];
  startIndex: number;
  /** The year, or 0 for All time: fixes the guess game's order. */
  seed?: number;
  period?: Period;
  source?: ExportSource;
  onDone(): void;
  onBack(): void;
  onIndex?(index: number): void;
  /** Kept by the app per period, so a revealed card stays revealed and the confetti fires once. */
  memory?: DeckMemory;
}

/** Taps on these never move the deck. */
const CONTROLS = 'button, a, input, select, textarea, video, label';

export function Deck({ cards, startIndex, seed = 0, period, source, onDone, onBack, onIndex, memory }: DeckProps) {
  const last = cards.length - 1;
  const [index, setIndex] = useState(() => Math.min(Math.max(startIndex, 0), last));
  const [dir, setDir] = useState<'next' | 'prev' | null>(null);
  const own = useRef<DeckMemory>({ results: new Map(), burstSeen: false });
  const mem = memory ?? own.current;
  const [results, setResults] = useState<ReadonlyMap<number, string>>(() => new Map(mem.results));
  const firstBurst = (i: number) => {
    if (mem.burstSeen || cards[i]?.kind !== 'type' || reducedMotion()) return null;
    mem.burstSeen = true;
    return i;
  };
  const [burst, setBurst] = useState<number | null>(() => firstBurst(index));
  const screen = useRef<HTMLDivElement>(null);
  const mouse = useMemo(hasMouse, []);
  const [shot, setShot] = useState<number | null>(null); // the card being saved as an image
  const [toast, showToast] = useToast();

  const go = (to: number) => {
    if (to > last) { onDone(); return; }
    if (to < 0 || to === index) return;
    setDir(to > index ? 'next' : 'prev');
    setIndex(to);
    setBurst(firstBurst(to));
    onIndex?.(to);
  };
  const next = () => go(index + 1);
  const prev = () => go(index - 1);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      const onControl = e.target instanceof Element && e.target.closest(CONTROLS);
      if (e.key === 'ArrowRight') { e.preventDefault(); next(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); prev(); }
      else if (e.key === ' ' && !onControl) { e.preventDefault(); next(); } // a focused button handles its own space
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const card = cards[index];
  const choices = card.kind === 'topPeople' ? guessChoices(card.people.map(p => p.name), seed) : null;
  const revealed = !choices || results.has(index);

  // Stickers land one after another; the highlighter sweeps once they have.
  useLayoutEffect(() => {
    const el = screen.current;
    if (!el) return;
    const stickers = el.querySelectorAll<HTMLElement>('.sticker');
    stickers.forEach((st, i) => st.style.setProperty('--i', String(i)));
    el.style.setProperty('--after', `${320 + stickers.length * 80}ms`);
  }, [index, revealed]);

  const reveal = (choice: string | null) => {
    if (card.kind !== 'topPeople') return;
    const top = card.people[0].name;
    const line = choice === null ? '' : choice === top ? 'You knew it.' : `It's ${top}.`;
    mem.results.set(index, line);
    setResults(new Map(results).set(index, line));
  };

  const tap = (e: MouseEvent) => {
    if (e.target instanceof Element && e.target.closest(CONTROLS)) return;
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    if (e.clientX - r.left > r.width / 3) next(); else prev();
  };

  const color = COLOR[card.kind];
  const label = period ? periodLabel(period) : seed ? String(seed) : 'All time';
  const saveShot = ([node]: HTMLElement[]) => {
    const i = shot!;
    saveCardAsPng(node, cardFileName(period ?? { kind: 'all' }, i, cards[i].kind))
      .then(() => showToast('Image saved'), () => showToast("The image couldn't be saved. Try again."))
      .finally(() => setShot(null));
  };
  return (
    <div class={`deck bg-${color}`}>
      <article class={`card bg-${color}`} onClick={tap}>
        <Ambient key={index} motif={card.kind} symbols={motifFor(card)} />
        <div class="progress" aria-hidden="true">
          {cards.map((_, i) => <i key={i} class={i <= index ? 'done' : undefined} />)}
        </div>
        <div key={`${index}-${revealed}`} ref={screen} class={`screen${dir ? ` in-${dir}` : ''}`}>
          <div class="topline"><span class="tag">{label}</span><span class="num">{index + 1} of {cards.length}</span></div>
          <Recover key={index} fallback={<p class="lead">This card couldn't be shown.</p>}>
            <CardView card={card} source={source} revealed={revealed} choices={choices} result={results.get(index)} onReveal={reveal} />
          </Recover>
        </div>
        {burst === index && <Burst onEnd={() => setBurst(null)} />}
      </article>
      <nav class="navbar" aria-label="Cards">
        <button type="button" class="btn" onClick={() => (index === 0 ? onBack() : prev())}><ChevronLeft />Back</button>
        <button type="button" class="btn icon-only" aria-label="Save as image" title="Save as image" disabled={shot !== null} onClick={() => setShot(index)}>
          <Download />
        </button>
        <button type="button" class="btn primary" onClick={next}>Next<ChevronRight /></button>
      </nav>
      {mouse && <p class="keys meta">Use <kbd>←</kbd> <kbd>→</kbd> or <kbd>Space</kbd> to move</p>}
      <p class="sr" aria-live="polite">{TITLES[card.kind]}, {index + 1} of {cards.length}</p>
      <Toast text={toast} />
      {shot !== null && <Shots cards={[cards[shot]]} label={label} source={source} onReady={saveShot} />}
    </div>
  );
}
