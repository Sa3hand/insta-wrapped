import type { OpenerCard } from '../../stats/types';
import { CountUp } from '../motion';
import { joinList, n, t, type View } from './parts';

export function view(c: OpenerCard): View {
  const rest = c.total - c.likes - c.messages;
  const parts = [
    c.likes > 0 && t('opener.likes', { n: n(c.likes) }, c.likes),
    c.messages > 0 && t('opener.messages', { n: n(c.messages) }, c.messages),
    rest > 0 && t('opener.rest', { n: n(rest) }, rest),
  ].filter((x): x is string => Boolean(x));
  return {
    hero: (
      <div class="opener">
        <p class="display hero big-yellow"><CountUp value={c.total} /></p>
        <p class="lead">{t('opener.taps', { list: joinList(parts) })}</p>
        {(c.perDay >= 1 || c.streak >= 3) && (
          <div class="opener-chips">
            {c.perDay >= 1 && <p class="sticker no-tape chip tilt-l">📱 {t('opener.perDay', { n: n(Math.round(c.perDay)) })}</p>}
            {c.streak >= 3 && <p class="sticker no-tape chip tilt-r">🔥 {t('opener.streak', { n: n(c.streak) })}</p>}
          </div>
        )}
      </div>
    ),
  };
}
