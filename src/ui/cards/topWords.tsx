import type { TopWordsCard } from '../../stats/types';
import { CountUp } from '../motion';
import { HeroName, rich, Rows, type View } from './parts';

/** Single words only, counted on this device: no message is shown or kept. */
export function view(c: TopWordsCard): View {
  const [top, ...rest] = c.top;
  return {
    hero: <HeroName name={top.name}>{rich('topWords.lead', { n: <CountUp value={top.count} /> }, top.count)}</HeroName>,
    body: <Rows items={rest} from={2} unit="unit.time" />,
  };
}
