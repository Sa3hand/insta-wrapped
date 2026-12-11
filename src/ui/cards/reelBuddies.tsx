import type { ReelBuddiesCard } from '../../stats/types';
import { CountUp } from '../motion';
import { HeroName, rich, Rows, type View } from './parts';

export function view(c: ReelBuddiesCard): View {
  const [top, ...rest] = c.top;
  return {
    hero: <HeroName name={top.name}>{rich('reelBuddies.lead', { n: <CountUp value={top.count} /> }, top.count)}</HeroName>,
    body: <Rows items={rest} from={2} unit="unit.reel" />,
  };
}
