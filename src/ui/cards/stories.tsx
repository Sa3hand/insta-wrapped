import type { StoryKind } from '../../model';
import type { StoriesCard } from '../../stats/types';
import { formatDay } from '../../format';
import { HeroCount, n, NameList, Rows, s, type Unit, type View } from './parts';

const KINDS: [StoryKind, Unit][] = [
  ['poll', ['poll vote', 'poll votes']], ['quiz', ['quiz answer', 'quiz answers']],
  ['question', ['question reply', 'question replies']], ['slider', ['emoji slider', 'emoji sliders']],
  ['like', ['story like', 'story likes']], ['sticker', ['sticker reaction', 'sticker reactions']],
];

export function view(c: StoriesCard): View {
  const shown = KINDS.filter(([k]) => c.totals[k] > 0);
  return {
    hero: <HeroCount value={c.total}>{s(c.total, 'time')} you reacted to someone's story</HeroCount>,
    body: (
      <>
        <ul class="tally">
          {shown.map(([k, unit], i) => (
            <li key={k} class={`sticker no-tape ${i % 2 ? 'tilt-r' : 'tilt-l'}`}><b>{n(c.totals[k])}</b><span>{s(c.totals[k], ...unit)}</span></li>
          ))}
        </ul>
        {c.topAccounts.length > 0 && <p class="sticker no-tape chip tilt-l">Most reacted to: <NameList items={c.topAccounts} /></p>}
        {c.watched && (
          <>
            <p class="label">Whose stories you watched most ({formatDay(c.watched.from)} – {formatDay(c.watched.to)})</p>
            <Rows items={c.watched.top} unit={['story', 'stories']} />
          </>
        )}
      </>
    ),
  };
}
