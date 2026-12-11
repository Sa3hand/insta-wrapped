import type { WordsCard } from '../../stats/types';
import { HeroCount, rich, t, type View } from './parts';

export function view(c: WordsCard): View {
  return {
    hero: <HeroCount value={c.total}>{t('words.lead', { x: c.perMessage }, c.total)}</HeroCount>,
    body: (
      <>
        <p class="sticker big-chip tilt-r">{rich('words.that', { compare: c.compare })}</p>
        <p class="meta">{t('words.private')}</p>
      </>
    ),
  };
}
