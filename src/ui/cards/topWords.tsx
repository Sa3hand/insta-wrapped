import type { TopWordsCard } from '../../stats/types';
import { CountUp } from '../motion';
import { HeroName, Rows, s, type View } from './parts';

/** Single words only, counted on this device: no message is shown or kept. */
export function view(c: TopWordsCard): View {
  const [top, ...rest] = c.top;
  return {
    hero: <HeroName name={top.name}><mark><CountUp value={top.count} /> {s(top.count, 'time')}</mark>. Your most-said word.</HeroName>,
    body: <Rows items={rest} from={2} unit={['time', 'times']} />,
  };
}
