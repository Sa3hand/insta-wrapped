import { hourLabel } from '../../stats/facts';
import type { ClockCard } from '../../stats/types';
import { Bars } from '../charts/Bars';
import { HeroText, t, type View } from './parts';

export function view(c: ClockCard): View {
  const peak = hourLabel(c.peakHour), quiet = hourLabel(c.quietHour);
  return {
    hero: <HeroText text={peak}>{t('clock.lead', { hour: quiet })}</HeroText>,
    body: (
      <Bars values={c.hours} labels={[0, 6, 12, 18].map(hourLabel)} highlight={c.peakHour} peakLabel={peak}
            summary={t('clock.chart', { peak, quiet })} />
    ),
  };
}
