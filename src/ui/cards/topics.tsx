import type { TopicsCard } from '../../stats/types';
import { CountUp } from '../motion';
import { n, rich, type View } from './parts';

export function view(c: TopicsCard): View {
  const [top, ...rest] = c.top;
  return {
    hero: (
      <div>
        <p class="display hero" dir="auto">#{top.name}</p>
        <p class="lead">{rich('topics.lead', { n: <CountUp value={top.count} /> }, top.count)}</p>
      </div>
    ),
    body: rest.length > 0 && (
      <ul class="tags">
        {rest.map((x, i) => (
          <li key={i} class={`sticker no-tape tag-chip ${i % 2 ? 'tilt-r' : 'tilt-l'}`}><span dir="auto">#{x.name}</span> <b>{n(x.count)}</b></li>
        ))}
      </ul>
    ),
  };
}
