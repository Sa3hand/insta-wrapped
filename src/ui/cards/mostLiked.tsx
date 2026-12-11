import type { MostLikedCard } from '../../stats/types';
import { CountUp } from '../motion';
import { HeroName, n, rich, Rows, type View } from './parts';

export function view(c: MostLikedCard): View {
  const [top, ...rest] = c.top;
  return {
    hero: <HeroName name={top.name}>{rich('mostLiked.lead', { n: <CountUp value={top.count} />, total: n(c.total) }, top.count)}</HeroName>,
    body: <Rows items={rest} from={2} unit="unit.like" />,
  };
}
