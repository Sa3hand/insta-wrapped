import { useEffect, useState } from 'preact/hooks';
import type { ExportSource } from '../parse/source';
import { headline } from '../stats/deck';
import type { Card } from '../stats/types';
import { periodLabel, type Period } from '../time';
import { COLOR } from './cards';
import { canShareFiles, renderAll, shareFiles, zipFiles } from './share';
import { Shots } from './Shots';
import { Toast, useToast } from './Toast';
import { Problems, YearChoices } from './Years';

interface Props {
  cards: Card[];
  period: Period;
  years: number[];
  problems: string[];
  /** For the photos and videos in saved images. */
  source?: ExportSource;
  onOpen(index: number): void;
  onPeriod(p: Period): void;
  onLoadAnother(): void;
}

export function Summary({ cards, period, years, problems, source, onOpen, onPeriod, onLoadAnother }: Props) {
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  /** On a phone: the images, made and waiting for the tap that opens the share sheet. */
  const [ready, setReady] = useState<File[] | null>(null);
  const [toast, showToast] = useToast();
  const label = periodLabel(period);
  useEffect(() => setReady(null), [label]);

  const failed = () => showToast("The cards couldn't be saved. Try again.");
  const zip = (files: File[]) => zipFiles(files, period).then(name => { setReady(null); showToast(`Saved ${name}`); });

  const save = (nodes: HTMLElement[]) => {
    renderAll(nodes.map((node, i) => ({ node, kind: cards[i].kind })), period, (done, total) => setProgress({ done, total }))
      .then(files => (canShareFiles(files) ? setReady(files) : zip(files)))
      .catch(failed)
      .finally(() => setProgress(null));
  };

  const share = (files: File[]) => {
    shareFiles(files)
      .then(how => {
        if (how === 'shared') { setReady(null); showToast('Shared'); }
        else if (how === 'refused') return zip(files);
        // closed: nothing was saved, so both choices stay
      })
      .catch(failed);
  };

  return (
    <main class="page bg-paper summary">
      <h1 class="display">{period.kind === 'all' ? 'All time' : `Your ${period.year}`}</h1>
      <p class="lead">{cards.length ? 'Every card in one place. Tap one to open it again.' : `There's nothing to show for ${label}. Pick another year.`}</p>
      {cards.length > 0 && (
        <ul class="tiles">
          {cards.map((c, i) => {
            const h = headline(c);
            return (
              <li key={i}>
                <button type="button" class={`tile-btn bg-${COLOR[c.kind]} ${i % 2 ? 'tilt-r' : 'tilt-l'}`} onClick={() => onOpen(i)}>
                  <span class="tile-label">{h.label}</span>
                  <span class="tile-value" dir="ltr">{h.value}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <h2 class="label">Switch year</h2>
      <YearChoices years={years} period={period} onPeriod={onPeriod} disabled={progress !== null} />
      <Problems files={problems} />
      <div class="pick">
        {ready ? (
          <>
            <button type="button" class="btn primary wide" onClick={() => share(ready)}>Share {ready.length} images</button>
            <button type="button" class="btn wide" onClick={() => zip(ready).catch(failed)}>Download as ZIP</button>
          </>
        ) : cards.length > 0 && (
          <button type="button" class="btn primary wide" disabled={progress !== null} onClick={() => setProgress({ done: 0, total: cards.length })}>
            {progress ? `Saving ${progress.done} of ${progress.total}…` : 'Save all cards'}
          </button>
        )}
        <button type="button" class="btn wide" onClick={onLoadAnother}>Load another export</button>
      </div>
      <Toast text={toast} />
      {progress && <Shots cards={cards} label={label} source={source} onReady={save} />}
    </main>
  );
}
