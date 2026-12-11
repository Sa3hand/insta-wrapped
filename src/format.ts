const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const formatNumber = (n: number): string => n.toLocaleString('en-US');

/** "25 s", "4 min", "3 h 12 min". */
export function formatDuration(sec: number): string {
  if (sec < 60) return `${Math.round(sec)} s`;
  if (sec < 3600) return `${Math.round(sec / 60)} min`;
  const h = Math.floor(sec / 3600), min = Math.round((sec % 3600) / 60);
  return min ? `${formatNumber(h)} h ${min} min` : `${formatNumber(h)} h`;
}

/** A local day key ("2020-03-14") as "14 Mar 2020". */
export function formatDay(day: string): string {
  const [y, m, d] = day.split('-').map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

/** A local month key ("2021-05") as "May 2021". */
export function formatMonth(month: string): string {
  const [y, m] = month.split('-').map(Number);
  return `${MONTHS[m - 1]} ${y}`;
}
