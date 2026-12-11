import type { ComponentChildren } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import type { ExportSource } from '../parse/source';
import type { Card } from '../stats/types';
import { t } from '../i18n';
import { CardView, CLASSIC, COLOR } from './cards';
import { Recover } from './Recover';
import { Still } from './motion';
import { settle } from './saveImage';
import { shareFooter } from './share';

/** One card as it looks in a saved image: revealed, at rest, with the footer. */
export function CardShot({ card, label, source }: { card: Card; label: string; source?: ExportSource }) {
  return (
    <article class={`card shot bg-${COLOR[card.kind]}${CLASSIC.has(card.kind) ? ' classic' : ''}`}>
      <div class="screen">
        <div class="topline"><span class="tag">{label}</span></div>
        <Recover fallback={<p class="lead">{t('err.card')}</p>}>
          <Still.Provider value={true}><CardView card={card} source={source} /></Still.Provider>
        </Recover>
      </div>
      <footer class="save-only">{label} · {shareFooter(location)}</footer>
    </article>
  );
}

interface ShotsProps {
  cards: Card[];
  label: string;
  source?: ExportSource;
  /** Called once the fonts and pictures are in, with one node per card in order. */
  onReady(nodes: HTMLElement[]): void;
}

/** Lays things out off-screen (laid out, never display: none) so they can be captured; onReady gets one node per child. */
export function Offscreen({ children, onReady }: { children: ComponentChildren; onReady(nodes: HTMLElement[]): void }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let live = true;
    const nodes = Array.from(box.current!.children) as HTMLElement[];
    Promise.all(nodes.map(n => settle(n))).then(() => { if (live) onReady(nodes); });
    return () => { live = false; };
  }, []);
  return <div class="offscreen" ref={box} aria-hidden="true" inert>{children}</div>;
}

/** Every card as it looks in a saved image, off-screen. */
export function Shots({ cards, label, source, onReady }: ShotsProps) {
  return <Offscreen onReady={onReady}>{cards.map((c, i) => <CardShot key={i} card={c} label={label} source={source} />)}</Offscreen>;
}
