import { lang, t } from './i18n';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const formatNumber = (n: number): string => n.toLocaleString('en-US');

/** "25 s", "4 min", "3 h 12 min". */
export function formatDuration(sec: number): string {
  if (sec < 60) return t('time.sec', { n: Math.round(sec) });
  if (sec < 3600) return t('time.min', { n: Math.round(sec / 60) });
  const h = Math.floor(sec / 3600), min = Math.round((sec % 3600) / 60);
  return min ? t('time.hoursMin', { h: formatNumber(h), m: min }) : t('time.hours', { h: formatNumber(h) });
}

/** A local day key ("2020-03-14") as "14 Mar 2020", or in Kurdish numbers only: "14.3.2020". */
export function formatDay(day: string): string {
  const [y, m, d] = day.split('-').map(Number);
  return lang.value === 'ckb' ? `${d}.${m}.${y}` : `${d} ${MONTHS[m - 1]} ${y}`;
}

/** A local month key ("2021-05") as "May 2021", or in Kurdish "5.2021". */
export function formatMonth(month: string): string {
  const [y, m] = month.split('-').map(Number);
  return lang.value === 'ckb' ? `${m}.${y}` : `${MONTHS[m - 1]} ${y}`;
}
