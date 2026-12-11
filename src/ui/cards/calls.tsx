import type { CallsCard } from '../../stats/types';
import { formatDuration } from '../../format';
import { Facts, HeroCount, n, Name, rich, t, type View } from './parts';

export function view(c: CallsCard): View {
  return {
    hero: (
      <HeroCount value={c.count}>
        {c.totalSec > 0 ? rich('calls.leadTotal', { duration: formatDuration(c.totalSec) }, c.count) : t('calls.lead', {}, c.count)}
      </HeroCount>
    ),
    body: (
      <Facts rows={[
        c.longest.sec > 0 && [t('calls.longest'), <><Name>{c.longest.name}</Name>{t('list.comma')}{formatDuration(c.longest.sec)}</>],
        c.missed > 0 && [t('calls.missed'), t('together.calls', { n: n(c.missed) }, c.missed)],
      ]} />
    ),
  };
}
