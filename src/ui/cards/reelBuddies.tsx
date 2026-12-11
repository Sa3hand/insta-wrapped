import type { ReelBuddiesCard } from '../../stats/types';
import { CountUp } from '../motion';
import { HeroName, Rows, s, type View } from './parts';

export function view(c: ReelBuddiesCard): View {
  const [top, ...rest] = c.top;
  return {
    hero: <HeroName name={top.name}><mark><CountUp value={top.count} /> {s(top.count, 'reel')}</mark> you sent them</HeroName>,
    body: <Rows items={rest} from={2} unit={['reel', 'reels']} />,
  };
}
