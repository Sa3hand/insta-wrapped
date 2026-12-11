import type { OpenerCard } from '../../stats/types';
import { CountUp } from '../motion';
import { n, s, type View } from './parts';

export function view(c: OpenerCard): View {
  const rest = c.total - c.likes - c.messages;
  return {
    hero: (
      <div class="opener">
        <p class="display hero big-yellow"><CountUp value={c.total} /></p>
        <p class="lead">taps: {[
          c.likes > 0 && `${n(c.likes)} ${s(c.likes, 'like')}`,
          c.messages > 0 && `${n(c.messages)} ${s(c.messages, 'message')} sent`,
          rest > 0 && `${n(rest)} saves, comments and story reactions`,
        ].filter(Boolean).join(', ').replace(/, ([^,]*)$/, ' and $1')}.</p>
        {(c.perDay >= 1 || c.streak >= 3) && (
          <div class="opener-chips">
            {c.perDay >= 1 && <p class="sticker no-tape chip tilt-l">📱 ~{n(Math.round(c.perDay))} a day</p>}
            {c.streak >= 3 && <p class="sticker no-tape chip tilt-r">🔥 {n(c.streak)} days in a row</p>}
          </div>
        )}
      </div>
    ),
  };
}
