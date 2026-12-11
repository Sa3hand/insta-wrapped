import { useEffect, useState } from 'preact/hooks';
import type { ExportSource } from '../parse/source';
import type { Card } from '../stats/types';
import { periodLabel, type Period } from '../time';
import { saveCardAsPng } from './saveImage';
import { canShareFiles, renderAll, shareFiles, siteAddress, zipFiles } from './share';
import { play } from './sound';
import { Offscreen, Shots } from './Shots';
import { Toast, useToast } from './Toast';
import { Wrapped } from './Wrapped';
import { Problems, YearChoices } from './Years';

interface Props {
  cards: Card[];
  username: string;
  period: Period;
  years: number[];
  problems: string[];
  /** For the photos and videos in saved images. */
  source?: ExportSource;
  onOpen(index: number): void;
  onPeriod(p: Period): void;
  onLoadAnother(): void;
}

/** The final page: one card to keep or share, then the ways to go on. */
export function Summary({ cards, username, period, years, problems, source, onOpen, onPeriod, onLoadAnother }: Props) {
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  /** On a phone: the images, made and waiting for the tap that opens the share sheet. */
  const [ready, setReady] = useState<File[] | null>(null);
  /** The page's own image is being made. */
  const [snap, setSnap] = useState(false);
  const [toast, showToast] = useToast();
  const label = periodLabel(period);
  const tag = period.kind === 'all' ? 'all' : String(period.year);
  useEffect(() => setReady(null), [label]);
  useEffect(() => { if (cards.length) play('paper'); }, [label]); // the page flips in

  const failed = () => showToast("The cards couldn't be saved. Try again.");
  const zip = (files: File[]) => zipFiles(files, period).then(name => { setReady(null); play('shutter'); showToast(`Saved ${name}`); });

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

  const saveSnap = ([node]: HTMLElement[]) => {
    saveCardAsPng(node, `insta-wrapped-${tag}-summary.png`)
      .then(() => { play('shutter'); showToast('Image saved'); }, () => showToast("The image couldn't be saved. Try again."))
      .finally(() => setSnap(false));
  };

  const busy = progress !== null || snap;
  const site = siteAddress(location);
  const copy = () => navigator.clipboard.writeText(`https://${site}`)
    .then(() => showToast('Link copied'), () => showToast("The link couldn't be copied."));
  return (
    <main class="page bg-night summary">
      {cards.length > 0 ? (
        <Wrapped cards={cards} username={username} period={period} onOpen={onOpen} />
      ) : (
        <>
          <h1 class="display">{period.kind === 'all' ? 'All time' : `Your ${period.year}`}</h1>
          <p class="lead">There's nothing to show for {label}. Pick another year.</p>
        </>
      )}
      {cards.length > 0 && (
        <div class="pick">
          <button type="button" class="btn primary wide" disabled={busy} onClick={() => setSnap(true)}>Save this image</button>
          <button type="button" class="btn wide" onClick={() => onOpen(0)}>See all cards again</button>
          {site && <button type="button" class="btn wide" onClick={copy}>Copy link</button>}
          {ready ? (
            <>
              <button type="button" class="btn wide" onClick={() => share(ready)}>Share {ready.length} images</button>
              <button type="button" class="btn wide" onClick={() => zip(ready).catch(failed)}>Download as ZIP</button>
            </>
          ) : (
            <button type="button" class="btn wide" disabled={busy} onClick={() => setProgress({ done: 0, total: cards.length })}>
              {progress ? `Saving ${progress.done} of ${progress.total}…` : 'Save all cards'}
            </button>
          )}
        </div>
      )}
      <h2 class="label">Switch year</h2>
      <YearChoices years={years} period={period} onPeriod={onPeriod} disabled={busy} />
      <Problems files={problems} />
      <button type="button" class="btn wide quiet" disabled={busy} onClick={onLoadAnother}>Load another export</button>
      <Toast text={toast} />
      {progress && <Shots cards={cards} label={label} source={source} onReady={save} />}
      {snap && <Offscreen onReady={saveSnap}><Wrapped cards={cards} username={username} period={period} shot /></Offscreen>}
    </main>
  );
}
