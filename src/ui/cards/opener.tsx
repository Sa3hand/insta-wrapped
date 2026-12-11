import type { OpenerCard } from '../../stats/types';
import { CountUp } from '../motion';
import { n, s, type View } from './parts';

export function view(c: OpenerCard): View {
  const rest = c.total - c.likes - c.messages;
  return {
    hero: (
      <div class="opener">
        <p class="display hero big-yellow"><CountUp value={c.total} /></p>
        <p class="lead">taps: {n(c.likes)} {s(c.likes, 'like')}, {n(c.messages)} {s(c.messages, 'message')} sent, and {n(rest)} saves, comments and story reactions.</p>
        {c.perDay >= 1 && <p class="sticker no-tape chip tilt-l">📱 ~{n(Math.round(c.perDay))} a day</p>}
      </div>
    ),
  };
}
