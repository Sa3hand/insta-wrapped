import type { SavesCard } from '../../stats/types';
import { HeroCount, NameList, rich, Rows, t, type View } from './parts';

export function view(c: SavesCard): View {
  const collections = c.collections?.slice(0, 3) ?? [];
  return {
    hero: <HeroCount value={c.total}>{t('saves.lead', {}, c.total)}</HeroCount>,
    body: (
      <>
        <Rows items={c.topAccounts} unit="unit.save" />
        {collections.length > 0 && (
          <p class="sticker no-tape chip tilt-l">
            {rich('saves.collections', { list: <NameList items={collections} unit="unit.post" /> }, collections.length)}
          </p>
        )}
      </>
    ),
  };
}
