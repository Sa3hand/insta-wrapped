import { COLOR } from './cards';
import { useRef, useState } from 'preact/hooks';
import { title } from '../stats/deck';
import { lang, rich, t, type Lang } from '../i18n';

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
      <p class="label">{t('start.steps')}</p>
      <ol>
        <li>{rich('start.step1')}</li>
        <li>{rich('start.step2')}</li>
        <li>{rich('start.step3')}</li>
        <li>{rich('start.step4')}</li>
      </ol>
    </section>
  );
}

const LANGS: [Lang, string][] = [['en', 'English'], ['ckb', 'کوردی']];

/** English or Kurdish, chosen before the export: the whole site, and the images it saves, follow it. */
function LanguageSwitch() {
  return (
    <div class="lang-switch" role="group" aria-label={t('start.language')}>
      {LANGS.map(([code, name]) => (
        <button key={code} type="button" class="btn small" lang={code} aria-pressed={lang.value === code} onClick={() => { lang.value = code; }}>
          {name}
        </button>
      ))}
    </div>
  );
}

function Intro() {
  return (
    <>
      <div class="intro-top"><span class="tag" dir="ltr">Insta Wrapped</span><LanguageSwitch /></div>
      <h1 class="display">{t('start.title')}</h1>
      <p class="lead">{t('start.lead')}</p>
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
          <div class="topline"><span class="tag">2025</span><span class="num">{t('deck.count', { i: 2, n: 19 })}</span></div>
          <p class="label">{title('topPeople')}</p>
          <div>
            <p class="display hero" dir="auto">هێڤی</p>
            <p class="lead num">{rich('topPeople.lead', { n: '1,284', total: '3,102' }, 1284)}</p>
          </div>
          <ol class="sticker rows tilt-l">
            {rows.map(([rank, name, sent]) => (
              <li key={rank}><span class="rank">{rank}</span><span class="name" dir="auto">{name}</span><span class="count"><b>{sent}</b><span>{t('unit.sent')}</span></span></li>
            ))}
          </ol>
        </div>
      </div>
      <p class="sample-caption">{t('start.sample')}</p>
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
          <button type="button" class="btn primary wide" onClick={() => zipInput.current?.click()}>{t('start.choose')}</button>
          <p class="sub">{rich('start.freePhone')}</p>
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
          <strong>{t('start.drop')}</strong>
          <div class="btns">
            <button type="button" class="btn primary" onClick={() => zipInput.current?.click()}>{t('start.chooseZip')}</button>
            <button type="button" class="btn" onClick={() => dirInput.current?.click()}>{t('start.chooseFolder')}</button>
          </div>
          <p class="sub">{rich('start.freeComputer')}</p>
        </div>
        <Steps />
        {zipPicker}
        <input ref={dirInput} type="file" hidden tabIndex={-1} {...{ webkitdirectory: true }} onChange={e => picked(e, true)} />
      </div>
      <SampleCard />
    </main>
  );
}
