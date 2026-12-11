import { formatDuration } from '../../format';
import type { TalkCard } from '../../stats/types';
import { HeroText, n, t, type View } from './parts';
import { replyRows } from './replySpeed';

export function view(c: TalkCard): View {
  const { reply, words } = c;
  return {
    hero: <HeroText text={formatDuration(reply.yourMedianSec)}>{t('reply.lead')}</HeroText>,
    body: (
      <>
        <ul class="odds solo">
          <li class="odd">
            <span class="odd-icon" aria-hidden="true">✍️</span>
            <b class="odd-value">{n(words.total)}</b>
            <span class="odd-label">{t('talk.words', { compare: words.compare })}</span>
          </li>
        </ul>
        {replyRows(reply)}
      </>
    ),
  };
}
