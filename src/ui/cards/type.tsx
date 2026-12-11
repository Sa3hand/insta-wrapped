import type { TypeCard } from '../../stats/types';
import type { View } from './parts';

export function view(c: TypeCard): View {
  return {
    hero: (
      <div class="type-hero">
        <p class="display hero">{c.name}</p>
        <p class="lead"><mark>{c.line}</mark></p>
      </div>
    ),
  };
}
