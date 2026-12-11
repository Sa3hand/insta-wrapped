import { useSignal } from '@preact/signals';
import { useEffect, useMemo, useRef } from 'preact/hooks';
import type { ExportData } from '../model';
import { ExportError, loadExport } from '../parse/loadExport';
import { folderSource } from '../parse/folderSource';
import type { ExportSource } from '../parse/source';
import { NotAZipError, zipSource } from '../parse/zipSource';
import { availableYears, buildDeck } from '../stats/deck';
import type { Card } from '../stats/types';
import { periodLabel, type Period } from '../time';
import { Deck, type DeckMemory } from './Deck';
import { Recover } from './Recover';
import { reducedMotion } from './motion';
import { hasMouse } from './device';
import { LoadingScreen, type LoadStep } from './LoadingScreen';
import { revokeAll } from './media';
import { ReadyScreen } from './ReadyScreen';
import { StartScreen } from './StartScreen';
import { Summary } from './Summary';

export type AppState =
  | { screen: 'start' }
  | { screen: 'loading'; step: LoadStep; done: number; total: number; zip: boolean }
  | { screen: 'error'; message: string }
  | { screen: 'ready'; data: ExportData; source: ExportSource; period: Period; view: 'picker' | 'deck' | 'summary'; index: number };

const NOT_INSTAGRAM = new ExportError('not-instagram').message;
const UNREADABLE = "This file couldn't be read. Download your export from Instagram again and try once more.";
const OLD_BROWSER = 'This browser is too old to open the export. Update it and try again.';

export function messageFor(e: unknown): string {
  if (e instanceof ExportError) return e.message;
  if (e instanceof NotAZipError) {
    return typeof (globalThis as { DecompressionStream?: unknown }).DecompressionStream === 'undefined' ? OLD_BROWSER : NOT_INSTAGRAM;
  }
  return UNREADABLE;
}

export function App() {
  const state = useSignal<AppState>({ screen: 'start' });
  const mouse = useMemo(hasMouse, []);
  // a file dropped anywhere but the drop zone mustn't replace the page (and lose a loaded export)
  useEffect(() => {
    const stop = (e: DragEvent) => e.preventDefault();
    window.addEventListener('dragover', stop);
    window.addEventListener('drop', stop);
    return () => { window.removeEventListener('dragover', stop); window.removeEventListener('drop', stop); };
  }, []);
  const decks = useRef(new Map<string, Card[]>()); // one deck per period, built when first opened
  const memories = useRef(new Map<string, DeckMemory>()); // revealed guesses and spent confetti, per period

  async function open(source: () => Promise<ExportSource> | ExportSource, zip: boolean) {
    const step = (st: LoadStep, done = 0, total = 0) => { state.value = { screen: 'loading', step: st, done, total, zip }; };
    step(1); // the file is open: now unzipping, or listing the folder
    decks.current.clear();
    memories.current.clear();
    try {
      const src = await source();
      step(2);
      const data = await loadExport(src, (done, total, stage) => step(stage === 'activity' ? 2 : 3, done, total));
      step(4);
      await new Promise(r => setTimeout(r, 0)); // let "Crunching the numbers" show before the work
      const years = availableYears(data);
      const period: Period = years.length ? { kind: 'year', year: years[years.length - 1] } : { kind: 'all' };
      decks.current.set(periodLabel(period), buildDeck(data, period));
      state.value = { screen: 'ready', data, source: src, period, view: 'picker', index: 0 };
    } catch (e) {
      state.value = { screen: 'error', message: messageFor(e) };
    }
  }

  const s = state.value;
  if (s.screen === 'loading') return <LoadingScreen step={s.step} done={s.done} total={s.total} zip={s.zip} mouse={mouse} />;
  if (s.screen === 'start' || s.screen === 'error') {
    return (
      <StartScreen
        mouse={mouse}
        error={s.screen === 'error' ? s.message : undefined}
        onZip={file => open(() => zipSource(file), true)}
        onFolder={files => open(() => folderSource(files), false)}
        onNotZip={() => { state.value = { screen: 'error', message: NOT_INSTAGRAM }; }}
      />
    );
  }

  const set = (patch: Partial<typeof s>) => { state.value = { ...s, ...patch }; };
  const loadAnother = () => { revokeAll(); decks.current.clear(); memories.current.clear(); state.value = { screen: 'start' }; };

  if (s.view === 'deck' || s.view === 'summary') {
    const key = periodLabel(s.period);
    let cards = decks.current.get(key);
    if (!cards) decks.current.set(key, (cards = buildDeck(s.data, s.period)));
    if (s.view === 'deck' && cards.length) {
      let memory = memories.current.get(key);
      if (!memory) memories.current.set(key, (memory = { results: new Map(), burstSeen: false }));
      return (
        <Deck
          key={key}
          cards={cards}
          startIndex={s.index}
          seed={s.period.kind === 'year' ? s.period.year : 0}
          period={s.period}
          source={s.source}
          memory={memory}
          onIndex={index => { state.value = { ...s, index }; }}
          onDone={() => set({ view: 'summary' })}
          onBack={() => set({ view: 'picker' })}
        />
      );
    }
    return ( // a period with no cards lands here too, and says so
      <Summary
        key={key}
        cards={cards}
        username={s.data.username}
        period={s.period}
        years={availableYears(s.data)}
        problems={s.data.problems}
        source={s.source}
        onOpen={index => {
          // the tapped tile grows into its card where the browser can do it
          const start = (document as { startViewTransition?: (f: () => Promise<void>) => unknown }).startViewTransition;
          if (!start || reducedMotion() || document.hidden) { set({ view: 'deck', index }); return; }
          // open the card once, whether the transition runs or never gets going (a hidden or busy page)
          let opened = false;
          const openIt = () => { if (!opened) { opened = true; set({ view: 'deck', index }); } };
          const fallback = setTimeout(openIt, 400);
          start.call(document, () => { clearTimeout(fallback); openIt(); return new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r()))); });
        }}
        onPeriod={period => set({ period, index: 0 })}
        onLoadAnother={loadAnother}
      />
    );
  }

  const key = periodLabel(s.period);
  let cards = decks.current.get(key);
  if (!cards) decks.current.set(key, (cards = buildDeck(s.data, s.period)));
  return (
    <ReadyScreen
      username={s.data.username}
      cards={cards}
      years={availableYears(s.data)}
      period={s.period}
      problems={s.data.problems}
      onPeriod={period => set({ period })}
      onPlay={() => set({ view: 'deck', index: 0 })}
      onLoadAnother={loadAnother}
    />
  );
}

/** The app, with a way out if a screen fails to render: nothing is kept, so starting over loses nothing. */
export function SafeApp() {
  return (
    <Recover fallback={
      <main class="page bg-night">
        <h1 class="display">Something went wrong</h1>
        <p class="lead">Part of this export couldn't be shown. Start over and choose your export again.</p>
        <div class="pick"><button type="button" class="btn primary wide" onClick={() => location.reload()}>Start over</button></div>
      </main>
    }>
      <App />
    </Recover>
  );
}
