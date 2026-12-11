import type { YearsCard } from '../../stats/types';
import { HeroText, n, t, type View } from './parts';

export function view(c: YearsCard): View {
  const first = c.years[0].year, last = c.years[c.years.length - 1].year;
  return {
    hero: <HeroText text={`${first}–${last}`}>{t('years.lead')}</HeroText>,
    body: (
      <ol class="sticker rows years compact tilt-r">
        {c.years.map(y => (
          <li key={y.year}>
            <span class="rank">{y.year}</span>
            <span class="name" dir="auto">{y.name}</span>
            <span class="count"><b>{n(y.sent)}</b><span>{t('unit.sent', {}, y.sent)}</span></span>
          </li>
        ))}
      </ol>
    ),
  };
}
