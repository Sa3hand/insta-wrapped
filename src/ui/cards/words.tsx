import type { WordsCard } from '../../stats/types';
import { HeroCount, s, type View } from './parts';

export function view(c: WordsCard): View {
  return {
    hero: <HeroCount value={c.total}>{s(c.total, 'word')} you typed, about {c.perMessage} per message</HeroCount>,
    body: (
      <>
        <p class="sticker big-chip tilt-r">That's <mark>{c.compare}</mark>.</p>
        <p class="meta">Counted on this device. Your messages are never shown or saved.</p>
      </>
    ),
  };
}
