import type { OddsCard } from '../../stats/types';
import { n, type View } from './parts';

export function view(c: OddsCard): View {
  return {
    hero: <p class="display odds-title">The receipts you forgot about</p>,
    body: (
      <ul class="odds">
        {c.tiles.map(t => (
          <li key={t.label} class="odd">
            <span class="odd-icon" aria-hidden="true">{t.icon}</span>
            <b class="odd-value">{n(t.value)}</b>
            <span class="odd-label">{t.label}</span>
          </li>
        ))}
      </ul>
    ),
  };
}
