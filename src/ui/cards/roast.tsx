import type { RoastCard } from '../../stats/types';
import type { View } from './parts';

export function view(c: RoastCard): View {
  return {
    body: (
      <div class="roast">
        {c.lines.map((line, i) => <p key={i} class={`sticker roast-line ${i % 2 ? 'tilt-r' : 'tilt-l'}`}>{line}</p>)}
      </div>
    ),
  };
}
