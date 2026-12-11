import type { ReplySpeedCard } from '../../stats/types';
import { formatDuration } from '../../format';
import { Facts, HeroText, Name, rich, t, type View } from './parts';

/** Who replies fastest and who takes the longest, as label-and-value rows. Shared with the talk card. */
export function replyRows(c: ReplySpeedCard) {
  return (
    <Facts rows={[
      c.fastest && [t('reply.fastest'), rich('reply.fastestValue', { name: <Name>{c.fastest.name}</Name>, duration: formatDuration(c.fastest.medianSec) })],
      c.slowest && [t('reply.slowest'), rich('reply.slowestValue', { name: <Name>{c.slowest.name}</Name>, duration: formatDuration(c.slowest.medianSec) })],
    ]} />
  );
}

export function view(c: ReplySpeedCard): View {
  return {
    hero: <HeroText text={formatDuration(c.yourMedianSec)}>{t('reply.lead')}</HeroText>,
    body: replyRows(c),
  };
}
