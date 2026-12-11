import { COLOR } from './cards';
import { useRef, useState } from 'preact/hooks';
import { TITLES } from '../stats/deck';

interface Props {
  mouse: boolean;
  error?: string;
  onZip(file: File): void;
  onFolder(files: File[]): void;
  onNotZip(): void;
}

const isZip = (f: File) => /\.zip$/i.test(f.name) || /zip/i.test(f.type);

function Steps() {
  return (
    <section class="sticker steps tilt-r">
      <p class="label">First, get your export from Instagram</p>
      <ol>
        <li>In Instagram, open <b>Accounts Center</b>.</li>
        <li><b>Your information and permissions</b>, then <b>Download your information</b>.</li>
        <li>Choose <b>JSON</b> and <b>All time</b>.</li>
        <li>Instagram tells you when it's ready, which can take a few hours. Download the ZIP.</li>
      </ol>
    </section>
  );
}

function Intro() {
  return (
    <>
      <span class="tag">Insta Wrapped</span>
      <h1 class="display">Every year you spent on Instagram.</h1>
      <p class="lead">Your top people, reel buddies, Instagram clock and a roast. For each year and all time.</p>
    </>
  );
}

/** A made-up top-5 card, so people see what they'll get before asking Instagram for their file. */
function SampleCard() {
  const rows: [number, string, string][] = [[2, 'Rêbaz', '940'], [3, 'شادی', '611'], [4, 'aram.k', '402']];
  return (
    <div class="sample-wrap">
      <div class={`sample bg-${COLOR.topPeople}`} aria-hidden="true">
        <div class="progress">{Array.from({ length: 19 }, (_, i) => <i key={i} class={i < 2 ? 'done' : ''} />)}</div>
        <div class="screen">
          <div class="topline"><span class="tag">2025</span><span class="num">2 of 19</span></div>
          <p class="label">{TITLES.topPeople}</p>
          <div>
            <p class="display hero" dir="auto">هێڤی</p>
            <p class="lead num"><b>1,284</b> messages from you, 3,102 both ways</p>
          </div>
          <ol class="sticker rows tilt-l">
            {rows.map(([rank, name, sent]) => (
              <li key={rank}><span class="rank">{rank}</span><span class="name" dir="auto">{name}</span><span class="count"><b>{sent}</b><span>sent</span></span></li>
            ))}
          </ol>
        </div>
      </div>
      <p class="sample-caption">A sample card with made-up names</p>
    </div>
  );
}

export function StartScreen({ mouse, error, onZip, onFolder, onNotZip }: Props) {
  const zipInput = useRef<HTMLInputElement>(null);
  const dirInput = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);

  const take = (files: File[]) => {
    if (files.length === 1 && isZip(files[0])) onZip(files[0]);
    else if (files.length) onNotZip();
  };
  const picked = (e: Event, folder: boolean) => {
    const input = e.currentTarget as HTMLInputElement;
    const files = [...(input.files ?? [])];
    input.value = ''; // so the same file can be chosen again
    if (folder) { if (files.length) onFolder(files); } else take(files);
  };
  const alert = error && <p role="alert" class="sticker no-tape alert tilt-l">{error}</p>;
  const zipPicker = (
    <input ref={zipInput} type="file" accept=".zip,application/zip" hidden tabIndex={-1} onChange={e => picked(e, false)} />
  );

  if (!mouse) {
    return (
      <main class="page bg-night">
        <Intro />
        {alert}
        <Steps />
        <div class="pick">
          <button type="button" class="btn primary wide" onClick={() => zipInput.current?.click()}>Choose your export ZIP</button>
          <p class="sub">Free. No login. <mark>Nothing leaves your phone.</mark></p>
        </div>
        {zipPicker}
      </main>
    );
  }

  return (
    <main
      class="start-desk bg-night"
      onDragOver={e => { e.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={e => { e.preventDefault(); setOver(false); take([...(e.dataTransfer?.files ?? [])]); }}
    >
      <div class="copy">
        <Intro />
        {alert}
        <div class={`drop${over ? ' over' : ''}`}>
          <strong>Drop your Instagram export ZIP here</strong>
          <div class="btns">
            <button type="button" class="btn primary" onClick={() => zipInput.current?.click()}>Choose ZIP</button>
            <button type="button" class="btn" onClick={() => dirInput.current?.click()}>Choose extracted folder</button>
          </div>
          <p class="sub">Free. No login. <mark>Nothing leaves your computer.</mark></p>
        </div>
        <Steps />
        {zipPicker}
        <input ref={dirInput} type="file" hidden tabIndex={-1} {...{ webkitdirectory: true }} onChange={e => picked(e, true)} />
      </div>
      <SampleCard />
    </main>
  );
}
