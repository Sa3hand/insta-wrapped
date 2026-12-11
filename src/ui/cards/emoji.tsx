import type { EmojiCard } from '../../stats/types';
import { CountUp } from '../motion';
import { n, NameList, rich, Rows, t, type View } from './parts';

export function view(c: EmojiCard): View {
  const top = c.topEmoji[0] ?? c.topReactions[0];
  return {
    hero: (
      <div>
        <p class="display hero emoji">{top.name}</p>
        <p class="lead">{rich(c.topEmoji.length ? 'emoji.topEmoji' : 'emoji.topReaction', { n: <CountUp value={top.count} /> }, top.count)}</p>
      </div>
    ),
    body: (
      <>
        <Rows items={c.topEmoji.slice(1)} from={2} unit="unit.time" />
        {c.topEmoji.length > 0 && c.topReactions.length > 0 && (
          <p class="sticker no-tape chip tilt-l">{rich('emoji.reactions', { list: <NameList items={c.topReactions.slice(0, 5)} /> })}</p>
        )}
        <p class="meta">{t('emoji.totals', { n: n(c.emojiTotal), m: n(c.reactionTotal) }, c.reactionTotal)}</p>
      </>
    ),
  };
}
