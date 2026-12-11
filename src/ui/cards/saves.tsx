import type { SavesCard } from '../../stats/types';
import { HeroCount, NameList, Rows, s, type View } from './parts';

export function view(c: SavesCard): View {
  const collections = c.collections?.slice(0, 3) ?? [];
  return {
    hero: <HeroCount value={c.total}>{s(c.total, 'post')} you saved</HeroCount>,
    body: (
      <>
        <Rows items={c.topAccounts} unit={['save', 'saves']} />
        {collections.length > 0 && (
          <p class="sticker no-tape chip tilt-l">
            Biggest {s(collections.length, 'collection')}: <NameList items={collections} unit={['post', 'posts']} />
          </p>
        )}
      </>
    ),
  };
}
