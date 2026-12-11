import { t } from '../i18n';
import { periodKey, periodLabel, type Period } from '../time';

const SHOWN = 5;
const same = (a: Period, b: Period) => a.kind === b.kind && (a.kind === 'all' || a.year === (b as typeof a).year);

/** "a, b, c" or, for a long list, the first five and how many more. */
export function fileList(files: string[]): string {
  const shown = files.slice(0, SHOWN).join(', ');
  return files.length > SHOWN ? t('err.filesMore', { files: shown, n: files.length - SHOWN }) : shown;
}

/** Each year with data, then All time, as toggle buttons. */
export function YearChoices({ years, period, onPeriod, disabled }: { years: number[]; period: Period; onPeriod(p: Period): void; disabled?: boolean }) {
  const choices: Period[] = [...years.map(year => ({ kind: 'year', year }) as Period), { kind: 'all' }];
  return (
    <div class="year-choices" role="group" aria-label={t('period.year')}>
      {choices.map(p => (
        <button
          key={periodKey(p)} type="button" class={`btn num${p.kind === 'all' ? ' all' : ''}`}
          aria-pressed={same(p, period)} disabled={disabled} onClick={() => onPeriod(p)}
        >
          {periodLabel(p)}
        </button>
      ))}
    </div>
  );
}

/** The files that couldn't be read, on a chip. */
export function Problems({ files }: { files: string[] }) {
  if (!files.length) return null;
  return <p class="sticker no-tape chip problems tilt-l">{t('err.files', { files: fileList(files) })}</p>;
}
