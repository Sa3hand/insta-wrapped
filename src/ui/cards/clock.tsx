import { hourLabel } from '../../stats/facts';
import type { ClockCard } from '../../stats/types';
import { Bars } from '../charts/Bars';
import { HeroText, type View } from './parts';

export function view(c: ClockCard): View {
  const peak = hourLabel(c.peakHour), quiet = hourLabel(c.quietHour);
  return {
    hero: <HeroText text={peak}>is your busiest hour. The quietest is {quiet}.</HeroText>,
    body: (
      <Bars values={c.hours} labels={['12 am', '6 am', '12 pm', '6 pm']} highlight={c.peakHour} peakLabel={peak}
            summary={`Bar chart of likes and messages by hour. Busiest at ${peak}, quietest at ${quiet}.`} />
    ),
  };
}
