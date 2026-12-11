import { formatDay, formatDuration } from '../../format';
import type { TogetherCard } from '../../stats/types';
import { CountUp } from '../motion';
import { Facts, n, Name, s, type View } from './parts';

/** Cells in the streak chain, one a day; a longer streak shows how many more. */
const CHAIN = 60;

export function view(c: TogetherCard): View {
  const { friendship: f, calls } = c;
  const best = f.people.reduce((a, p) => (p.longestStreak > a.longestStreak ? p : a), f.people[0]);
  return {
    hero: (
      <div class="streak">
        <p class="display hero"><span aria-hidden="true">🔥 </span><CountUp value={best.longestStreak} /></p>
        <p class="lead">{s(best.longestStreak, 'day')} in a row with <Name>{best.name}</Name></p>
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
            <b class="odd-value">{n(calls.count)} {s(calls.count, 'call')}</b>
            <span class="odd-label">{formatDuration(calls.totalSec)} in all · longest {formatDuration(calls.longest.sec)} with <Name>{calls.longest.name}</Name></span>
          </li>
        </ul>
        <Facts rows={[
          f.firstSent && ['First message you sent', <>to <Name>{f.firstSent.name}</Name>, {formatDay(f.firstSent.day)}</>],
          !f.firstSent && ['Talking since', <><Name>{f.people[0].name}</Name>, {formatDay(f.people[0].firstMessage)}</>],
          f.firstLike && ['Earliest like Instagram still has', <><Name>{f.firstLike.name}</Name>, {formatDay(f.firstLike.day)}</>],
        ]} />
      </>
    ),
  };
}
