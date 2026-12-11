import type { TopicsCard } from '../../stats/types';
import { CountUp } from '../motion';
import { n, s, type View } from './parts';

export function view(c: TopicsCard): View {
  const [top, ...rest] = c.top;
  return {
    hero: (
      <div>
        <p class="display hero" dir="auto">#{top.name}</p>
        <p class="lead"><mark><CountUp value={top.count} /> liked {s(top.count, 'post')}</mark> with this tag</p>
      </div>
    ),
    body: rest.length > 0 && (
      <ul class="tags">
        {rest.map((t, i) => (
          <li key={i} class={`sticker no-tape tag-chip ${i % 2 ? 'tilt-r' : 'tilt-l'}`}><span dir="auto">#{t.name}</span> <b>{n(t.count)}</b></li>
        ))}
      </ul>
    ),
  };
}
