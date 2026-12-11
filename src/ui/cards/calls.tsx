import type { CallsCard } from '../../stats/types';
import { formatDuration } from '../../format';
import { Facts, HeroCount, n, Name, s, type View } from './parts';

export function view(c: CallsCard): View {
  return {
    hero: (
      <HeroCount value={c.count}>
        {s(c.count, 'call')}{c.totalSec > 0 && <>, <mark>{formatDuration(c.totalSec)}</mark> in total</>}
      </HeroCount>
    ),
    body: (
      <Facts rows={[
        c.longest.sec > 0 && ['Longest call', <><Name>{c.longest.name}</Name>, {formatDuration(c.longest.sec)}</>],
        c.missed > 0 && ['Missed', `${n(c.missed)} ${s(c.missed, 'call')}`],
      ]} />
    ),
  };
}
