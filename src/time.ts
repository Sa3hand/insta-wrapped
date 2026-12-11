import { t } from './i18n';

/** Every timestamp in the model is in milliseconds; every date is in the device's local time zone. */
export type Period = { kind: 'year'; year: number } | { kind: 'all' };

const pad = (n: number) => String(n).padStart(2, '0');

export const localYear = (ms: number): number => new Date(ms).getFullYear();
export const localHour = (ms: number): number => new Date(ms).getHours();

export function localDayKey(ms: number): string {
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function localMonthKey(ms: number): string {
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}

export const inPeriod = (ms: number, p: Period): boolean => p.kind === 'all' || localYear(ms) === p.year;

export const periodLabel = (p: Period): string => (p.kind === 'all' ? t('period.all') : String(p.year));

/** The same in every language, for keys and file names. */
export const periodKey = (p: Period): string => (p.kind === 'all' ? 'all' : String(p.year));

/** A local calendar day as a whole number, so day differences ignore daylight saving. */
function dayNumber(ms: number): number {
  const d = new Date(ms);
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000;
}

/** Local calendar days in the period, counted inclusively and clamped to [firstMs, exportMs]. At least 1. */
export function periodDays(p: Period, firstMs: number, exportMs: number): number {
  let from = dayNumber(firstMs);
  let to = dayNumber(exportMs);
  if (p.kind === 'year') {
    from = Math.max(from, Date.UTC(p.year, 0, 1) / 86_400_000);
    to = Math.min(to, Date.UTC(p.year, 11, 31) / 86_400_000);
  }
  return Math.max(1, to - from + 1);
}

/** The longest run of consecutive local days with at least one of the moments. */
export function longestRun(ms: number[]): number {
  const days = [...new Set(ms.map(t => Date.parse(localDayKey(t)) / 86_400_000))].sort((a, b) => a - b);
  let best = 0, run = 0;
  days.forEach((day, i) => { run = i > 0 && day - days[i - 1] === 1 ? run + 1 : 1; best = Math.max(best, run); });
  return best;
}
