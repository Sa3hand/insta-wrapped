import type { StoryKind } from '../../model';
import type { StoriesCard } from '../../stats/types';
import { formatDay } from '../../format';
import { HeroCount, n, NameList, rich, Rows, t, type Unit, type View } from './parts';

const KINDS: [StoryKind, Unit][] = [
  ['poll', 'stories.poll'], ['quiz', 'stories.quiz'], ['question', 'stories.question'],
  ['slider', 'stories.slider'], ['like', 'stories.like'], ['sticker', 'stories.sticker'],
];

export function view(c: StoriesCard): View {
  const shown = KINDS.filter(([k]) => c.totals[k] > 0);
  return {
    hero: <HeroCount value={c.total}>{t('stories.lead', {}, c.total)}</HeroCount>,
    body: (
      <>
        <ul class="tally">
          {shown.map(([k, unit], i) => (
            <li key={k} class={`sticker no-tape ${i % 2 ? 'tilt-r' : 'tilt-l'}`}><b>{n(c.totals[k])}</b><span>{t(unit, {}, c.totals[k])}</span></li>
          ))}
        </ul>
        {c.topAccounts.length > 0 && <p class="sticker no-tape chip tilt-l">{rich('stories.most', { list: <NameList items={c.topAccounts} /> })}</p>}
        {c.watched && (
          <>
            <p class="label">{t('stories.watched', { from: formatDay(c.watched.from), to: formatDay(c.watched.to) })}</p>
            <Rows items={c.watched.top} unit="unit.story" />
          </>
        )}
      </>
    ),
  };
}
