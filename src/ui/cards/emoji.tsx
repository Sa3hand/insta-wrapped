import type { EmojiCard } from '../../stats/types';
import { CountUp } from '../motion';
import { n, NameList, Rows, s, type View } from './parts';

export function view(c: EmojiCard): View {
  const top = c.topEmoji[0] ?? c.topReactions[0];
  const what = c.topEmoji.length ? 'your top emoji' : 'your go-to reaction';
  return {
    hero: (
      <div>
        <p class="display hero emoji">{top.name}</p>
        <p class="lead">{what}, <mark>used <CountUp value={top.count} /> {s(top.count, 'time')}</mark></p>
      </div>
    ),
    body: (
      <>
        <Rows items={c.topEmoji.slice(1)} from={2} unit={['time', 'times']} />
        {c.topEmoji.length > 0 && c.topReactions.length > 0 && (
          <p class="sticker no-tape chip tilt-l">Reactions you gave: <NameList items={c.topReactions.slice(0, 3)} /></p>
        )}
        <p class="meta">{n(c.emojiTotal)} emoji typed, {n(c.reactionTotal)} {s(c.reactionTotal, 'reaction')} given.</p>
      </>
    ),
  };
}
