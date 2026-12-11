import type { NotInterestedCard } from '../../stats/types';
import { HeroCount, s, type View } from './parts';

export function view(c: NotInterestedCard): View {
  return { hero: <HeroCount value={c.total}>{s(c.total, 'time')} you told Instagram to show you less of something</HeroCount> };
}
