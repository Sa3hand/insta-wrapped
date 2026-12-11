import { formatDuration } from '../../format';
import type { TalkCard } from '../../stats/types';
import { Facts, HeroText, n, Name, type View } from './parts';

export function view(c: TalkCard): View {
  const { reply, words } = c;
  return {
    hero: <HeroText text={formatDuration(reply.yourMedianSec)}>is how long you usually take to reply.</HeroText>,
    body: (
      <>
        <ul class="odds solo">
          <li class="odd">
            <span class="odd-icon" aria-hidden="true">✍️</span>
            <b class="odd-value">{n(words.total)}</b>
            <span class="odd-label">words typed · {words.compare}</span>
          </li>
        </ul>
        <Facts rows={[
          reply.fastest && ['Replies to you fastest', <><Name>{reply.fastest.name}</Name>, usually in {formatDuration(reply.fastest.medianSec)}</>],
          reply.slowest && ['Takes the longest', <><Name>{reply.slowest.name}</Name>, usually {formatDuration(reply.slowest.medianSec)}</>],
        ]} />
      </>
    ),
  };
}
