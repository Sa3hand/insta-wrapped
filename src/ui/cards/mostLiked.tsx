import type { MostLikedCard } from '../../stats/types';
import { CountUp } from '../motion';
import { HeroName, n, Rows, s, type View } from './parts';

export function view(c: MostLikedCard): View {
  const [top, ...rest] = c.top;
  return {
    hero: <HeroName name={top.name}><mark><CountUp value={top.count} /> {s(top.count, 'like')}</mark> out of {n(c.total)} you gave</HeroName>,
    body: <Rows items={rest} from={2} unit={['like', 'likes']} />,
  };
}
