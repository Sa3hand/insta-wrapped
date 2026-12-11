import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { ExportSource } from '../parse/source';
import { isRtl, rich, t } from '../i18n';
import { iso } from '../stats/facts';
import { title } from '../stats/deck';
import type { Card } from '../stats/types';
import { periodLabel, type Period } from '../time';
import { Ambient, motifFor, Wallpaper } from './Ambient';
import { CardView, CLASSIC, COLOR, HEX } from './cards';
import { Recover } from './Recover';
import { hasMouse } from './device';
import { guessChoices } from './guess';
import { ChevronLeft, ChevronRight, Download } from './icons';
import { Burst, reducedMotion } from './motion';
import { saveCardAsPng } from './saveImage';
import { cardFileName } from './share';
import { Shots } from './Shots';
import { play, playClock, startSuspense, vibrate, type Sound } from './sound';
import { SoundToggle } from './SoundToggle';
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

/** Each card is on screen this long before moving on by itself. */
const CARD_MS = 8000;

/**
 * Your top emoji's sound, by what people mean with it rather than the face it shows: 😭 and 💀 are
 * laughing for most people (😭 was the most-used emoji of 2025). Matched on the emoji's first
 * character, so a variation selector (☠️ vs ❤️) can't send it to the wrong group. Anything else pops.
 */
const EMOJI_SOUND: [string, Sound][] = [
  ['😭', 'laughcry'],
  ['😂🤣💀☠😹😆😅😁😄', 'giggle'],
  ['❤♥😍🥰😘💕💖💗💘💞💓😻🫶❣💜💙💚💛🧡🖤🤍', 'heartbeat'],
  ['🔥', 'crackle'],
  ['👏🙌🎉🥳🎊', 'clap'],
  ['😮😱😲🤯😳👀😯', 'gasp'],
  ['🥺😢😞💔😔😥😿', 'sigh'],
  ['👍👌✅💯🤝', 'right'],
  ['🙄🤦🤷😐😑😒', 'wrong'],
];
const soundOfEmoji = (emoji: string): Sound => {
  const first = [...emoji][0] ?? '';
  return EMOJI_SOUND.find(([set]) => [...set].includes(first))?.[1] ?? 'pop';
};

/** Each card's own sound as it opens, so moving on never sounds the same twice. The top-5 card has its suspense instead. */
function openSound(card: Card): Sound | null {
  switch (card.kind) {
    case 'opener': return 'whoosh';
    case 'mostLiked': return 'heartbeat';
    case 'replySpeed': return card.yourMedianSec <= 120 ? 'zap' : 'bubble'; // a fast replier gets the flash
    case 'talk': return card.reply.yourMedianSec <= 120 ? 'zap' : 'bubble';
    case 'together': return 'ring';
    case 'calls': return 'ring';
    case 'emoji': {
      return soundOfEmoji(card.topEmoji[0]?.name ?? card.topReactions[0]?.name ?? '');
    }
    case 'words': case 'topWords': return 'typing';
    case 'reelBuddies': case 'reelPace': return 'reel';
    case 'saves': case 'type': case 'years': case 'friendship': return 'paper';
    case 'ownMedia': return 'shutter';
    case 'comments': return 'bubble';
    case 'follows': return 'whoosh';
    case 'roast': return 'crackle';
    case 'topics': case 'stories': case 'notInterested': case 'odds': return 'pop';
    default: return null; // topPeople: suspense; clock: its own sweep
  }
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
  const auto = useMemo(() => !reducedMotion(), []); // under reduced motion nothing moves by itself
  const [paused, setPaused] = useState(false);
  const [holding, setHolding] = useState(false);
  const [hidden, setHidden] = useState(false);
  const gesture = useRef<{ x: number; y: number; t: number } | null>(null);
  const suppress = useRef(false); // the click that ends a swipe or a hold
  const [scrolling, setScrolling] = useState(false);
  const scrollTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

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
      // right to left, the next card is to the left
      const forward = isRtl() ? 'ArrowLeft' : 'ArrowRight', back = isRtl() ? 'ArrowRight' : 'ArrowLeft';
      if (e.key === forward) { e.preventDefault(); next(); }
      else if (e.key === back) { e.preventDefault(); prev(); }
      else if (e.key === ' ' && !onControl) { e.preventDefault(); next(); } // a focused button handles its own space
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  useEffect(() => {
    // pause when the tab is hidden, the phone locks or the window loses focus; pick up where it stopped
    const onVis = () => setHidden(document.hidden);
    const blur = () => setHidden(true), focus = () => setHidden(document.hidden);
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('blur', blur);
    window.addEventListener('focus', focus);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('blur', blur);
      window.removeEventListener('focus', focus);
    };
  }, []);

  const card = cards[index];
  // the phone's browser bar takes the card's colour
  useEffect(() => {
    let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (!meta) { meta = document.createElement('meta'); meta.name = 'theme-color'; document.head.append(meta); }
    meta.content = HEX[COLOR[card.kind]];
    return () => { meta!.content = '#120F1F'; };
  }, [card.kind]);
  useEffect(() => {
    const s = openSound(card);
    if (s) play(s);
    if (card.kind === 'clock') playClock(card.hours);
    if (card.kind === 'type') vibrate([30, 60, 30]);
  }, [index]);
  const choices = card.kind === 'topPeople' ? guessChoices(card.people.map(p => p.name), seed) : null;
  const revealed = !choices || results.has(index);
  useEffect(() => (revealed ? undefined : startSuspense()), [index, revealed]); // ticks while you choose

  // The card comes in piece by piece: title, hero, then each sticker; the "Wrapped says" bubble last.
  useLayoutEffect(() => {
    const el = screen.current;
    if (!el) return;
    const parts = [...el.children].filter(c => !c.classList.contains('topline')) as HTMLElement[];
    let d = 0;
    for (const p of parts) {
      if (p.classList.contains('note')) d += 300;
      p.style.setProperty('--d', `${d}ms`);
      d += 90;
    }
    el.style.setProperty('--after', `${d + 200}ms`);
    // a card taller than the screen scrolls, so it can't also close with a downward swipe
    el.classList.toggle('scrolls', el.scrollHeight > el.clientHeight + 1);
  }, [index, revealed]);

  const reveal = (choice: string | null) => {
    if (card.kind !== 'topPeople') return;
    const top = card.people[0].name;
    const line = choice === null ? '' : choice === top ? t('topPeople.right') : t('topPeople.wrong', { name: iso(top) });
    mem.results.set(index, line);
    setResults(new Map(results).set(index, line));
    if (choice === null) play('pop');
    else if (choice === top) { play('right'); vibrate(40); }
    else { play('wrong'); vibrate([40, 60, 40]); }
  };

  const onControl = (e: Event) => e.target instanceof Element && !!e.target.closest(CONTROLS);
  const down = (e: PointerEvent) => {
    suppress.current = false; // touch browsers send no click after a swipe or a long press
    if (onControl(e)) return;
    gesture.current = { x: e.clientX, y: e.clientY, t: performance.now() };
    try { (e.currentTarget as Element).setPointerCapture?.(e.pointerId); } catch { /* the pointer is already gone */ }
    setHolding(true);
  };
  // the card follows a sideways drag, then snaps on or back
  const move = (e: PointerEvent) => {
    const g = gesture.current, el = screen.current;
    if (!g || !el || reducedMotion()) return;
    const dx = e.clientX - g.x;
    if (Math.abs(dx) < 8) return;
    el.style.transition = 'none';
    el.style.transform = `translateX(${dx * 0.6}px) rotate(${dx * 0.02}deg)`;
  };
  const settle = () => {
    const el = screen.current;
    if (el && el.style.transform) { el.style.transition = 'transform 220ms cubic-bezier(.215,.61,.355,1)'; el.style.transform = ''; }
  };
  const up = (e: PointerEvent) => {
    setHolding(false);
    settle();
    const g = gesture.current;
    gesture.current = null;
    if (!g) return;
    const dx = e.clientX - g.x, dy = e.clientY - g.y, dt = performance.now() - g.t;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) { suppress.current = true; if ((dx < 0) !== isRtl()) next(); else prev(); }
    else if (dy > 100 && dy > Math.abs(dx) && !screen.current?.classList.contains('scrolls')) { suppress.current = true; onBack(); }
    else if (dt >= 400) suppress.current = true; // a hold only pauses
  };
  const tap = (e: MouseEvent) => {
    if (suppress.current) { suppress.current = false; return; }
    if (onControl(e)) return;
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    // the narrow third at the start edge goes back: the left in English, the right in Kurdish
    const fromStart = isRtl() ? r.right - e.clientX : e.clientX - r.left;
    if (fromStart > r.width / 3) next(); else prev();
  };

  const color = COLOR[card.kind];
  const label = period ? periodLabel(period) : seed ? String(seed) : t('period.all');
  const saveShot = ([node]: HTMLElement[]) => {
    const i = shot!;
    saveCardAsPng(node, cardFileName(period ?? { kind: 'all' }, i, cards[i].kind))
      .then(() => { play('shutter'); showToast(t('deck.saved')); }, () => showToast(t('deck.saveFailed')))
      .finally(() => setShot(null));
  };
  return (
    <div class={`deck bg-${color}`}>
      <article class={`card bg-${color}${CLASSIC.has(card.kind) ? ' classic' : ''}${paused || holding || hidden || scrolling ? ' paused' : ''}${holding ? ' holding' : ''}`} onClick={tap}
               onPointerDown={down} onPointerMove={move} onPointerUp={up}
               onPointerCancel={() => { setHolding(false); gesture.current = null; settle(); }}>
        {card.kind === 'topics'
          ? <Wallpaper key={index} words={card.top.slice(0, 5).map(t => `#${t.name}`)} />
          : card.kind === 'mostLiked'
          ? <Wallpaper key={index} words={card.top.slice(0, 3).map(t => `@${t.name}`)} />
          : card.kind === 'topWords'
          ? <Wallpaper key={index} words={card.top.map(t => t.name)} />
          : <Ambient key={index} motif={card.kind} symbols={motifFor(card)} count={card.kind === 'opener' ? 24 : undefined} />}
        <div class="progress" aria-hidden="true">
          {cards.map((_, i) => {
            const timed = i === index && auto && revealed && shot === null;
            return (
              <i key={i} class={i < index ? 'done' : i === index ? (timed ? 'now' : 'now done') : undefined}>
                {timed && <i key={index} style={{ animationDuration: `${CARD_MS}ms` }} onAnimationEnd={next} />}
              </i>
            );
          })}
        </div>
        <div key={`${index}-${revealed}`} ref={screen} class={`screen${dir ? ` in-${dir}` : ''}`}
             onAnimationEnd={e => { if (e.target instanceof Element && e.target.classList.contains('note')) play('pop'); }}
             onScroll={() => { // reading a long card keeps it from moving on
               setScrolling(true);
               clearTimeout(scrollTimer.current);
               scrollTimer.current = setTimeout(() => setScrolling(false), 2000);
             }}>
          <div class="topline">
            <span class="tag">{label}</span>
            <span class="topline-end">
              {auto && (
                <button type="button" class="btn icon-only small" aria-label={t(paused ? 'deck.play' : 'deck.pause')} aria-pressed={paused}
                        title={t(paused ? 'deck.play' : 'deck.pause')} onClick={() => setPaused(!paused)}>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    {paused ? <path d="M8 5.5v13l11-6.5z" fill="currentColor" /> : <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor" />}
                  </svg>
                </button>
              )}
              <SoundToggle />
              <span class="num">{t('deck.count', { i: index + 1, n: cards.length })}</span>
            </span>
          </div>
          <Recover key={index} fallback={<p class="lead">{t('err.card')}</p>}>
            <CardView card={card} source={source} revealed={revealed} choices={choices} result={results.get(index)} onReveal={reveal} />
          </Recover>
        </div>
        {burst === index && <Burst onEnd={() => setBurst(null)} />}
      </article>
      <nav class="navbar" aria-label={t('deck.nav')}>
        <button type="button" class="btn" onClick={() => (index === 0 ? onBack() : prev())}><ChevronLeft />{t('deck.back')}</button>
        <button type="button" class="btn icon-only" aria-label={t('deck.save')} title={t('deck.save')} disabled={shot !== null} onClick={() => setShot(index)}>
          <Download />
        </button>
        <button type="button" class="btn primary" onClick={next}>{t('deck.next')}<ChevronRight /></button>
      </nav>
      {mouse && <p class="keys meta">{rich('deck.keys', { keys: <><kbd>←</kbd> <kbd>→</kbd></>, space: <kbd>Space</kbd> })}</p>}
      <p class="sr" aria-live="polite">{title(card.kind)}{t('list.comma')}{t('deck.count', { i: index + 1, n: cards.length })}</p>
      <Toast text={toast} />
      {shot !== null && <Shots cards={[cards[shot]]} label={label} source={source} onReady={saveShot} />}
    </div>
  );
}
