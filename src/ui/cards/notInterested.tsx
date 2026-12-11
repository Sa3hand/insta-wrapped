import type { NotInterestedCard } from '../../stats/types';
import { HeroCount, t, type View } from './parts';

export function view(c: NotInterestedCard): View {
  return { hero: <HeroCount value={c.total}>{t('notInterested.lead', {}, c.total)}</HeroCount> };
}
