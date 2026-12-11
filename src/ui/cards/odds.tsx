import type { OddsCard } from '../../stats/types';
import { n, t, type View } from './parts';

export function view(c: OddsCard): View {
  return {
    hero: <p class="display odds-title">{t('odds.title')}</p>,
    body: (
      <ul class="odds">
        {c.tiles.map(x => (
          <li key={x.label} class="odd">
            <span class="odd-icon" aria-hidden="true">{x.icon}</span>
            <b class="odd-value">{n(x.value)}</b>
            <span class="odd-label">{x.label}</span>
          </li>
        ))}
      </ul>
    ),
  };
}
