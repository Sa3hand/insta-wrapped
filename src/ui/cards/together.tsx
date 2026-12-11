import { formatDay, formatDuration } from '../../format';
import type { TogetherCard } from '../../stats/types';
import { CountUp } from '../motion';
import { Facts, n, Name, rich, t, type View } from './parts';

/** Cells in the streak chain, one a day; a longer streak shows how many more. */
const CHAIN = 60;

export function view(c: TogetherCard): View {
  const { friendship: f, calls } = c;
  const best = f.people.reduce((a, p) => (p.longestStreak > a.longestStreak ? p : a), f.people[0]);
  return {
    hero: (
      <div class="streak">
        <p class="display hero"><span aria-hidden="true">🔥 </span><CountUp value={best.longestStreak} /></p>
        <p class="lead">{rich('together.lead', { name: <Name>{best.name}</Name> }, best.longestStreak)}</p>
      </div>
    ),
    body: (
      <>
        <div class="chain" aria-hidden="true">
          {Array.from({ length: Math.min(best.longestStreak, CHAIN) }, (_, i) => <i key={i} style={{ '--k': String(i) }} />)}
          {best.longestStreak > CHAIN && <b>+{n(best.longestStreak - CHAIN)}</b>}
        </div>
        <ul class="odds solo">
          <li class="odd">
            <span class="odd-icon" aria-hidden="true">📞</span>
            <b class="odd-value">{t('together.calls', { n: n(calls.count) }, calls.count)}</b>
            <span class="odd-label">{rich('together.callsLine', {
              duration: formatDuration(calls.totalSec), duration2: formatDuration(calls.longest.sec), name: <Name>{calls.longest.name}</Name>,
            })}</span>
          </li>
        </ul>
        <Facts rows={[
          f.firstSent && [t('together.firstSent'), rich('together.firstSentValue', { name: <Name>{f.firstSent.name}</Name>, date: formatDay(f.firstSent.day) })],
          !f.firstSent && [t('together.since'), rich('together.sinceValue', { name: <Name>{f.people[0].name}</Name>, date: formatDay(f.people[0].firstMessage) })],
          f.firstLike && [t('together.firstLike'), rich('together.sinceValue', { name: <Name>{f.firstLike.name}</Name>, date: formatDay(f.firstLike.day) })],
        ]} />
      </>
    ),
  };
}
