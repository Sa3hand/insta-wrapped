import type { ReplySpeedCard } from '../../stats/types';
import { formatDuration } from '../../format';
import { Facts, HeroText, Name, type View } from './parts';

export function view(c: ReplySpeedCard): View {
  return {
    hero: <HeroText text={formatDuration(c.yourMedianSec)}>is how long you usually take to reply.</HeroText>,
    body: (
      <Facts rows={[
        c.fastest && ['Replies to you fastest', <><Name>{c.fastest.name}</Name>, usually in {formatDuration(c.fastest.medianSec)}</>],
        c.slowest && ['Takes the longest', <><Name>{c.slowest.name}</Name>, usually {formatDuration(c.slowest.medianSec)}</>],
      ]} />
    ),
  };
}
