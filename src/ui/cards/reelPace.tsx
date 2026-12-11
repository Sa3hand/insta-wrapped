import type { ReelPaceCard } from '../../stats/types';
import { Bars } from '../charts/Bars';
import { formatDay, formatMonth } from '../../format';
import { CountUp } from '../motion';
import { Facts, n, rich, t, type View } from './parts';

export function view(c: ReelPaceCard): View {
  const values = [c.reelsLiked, c.reelsSaved, c.reelsSent];
  const peak = values.indexOf(Math.max(...values));
  const all = c.reelsLiked + c.reelsSaved + c.reelsSent;
  const counts = { a: n(c.reelsLiked), b: n(c.reelsSaved), c: n(c.reelsSent) };
  const reels = (k: number) => t('reelPace.reels', { n: n(k) }, k);
  return {
    hero: (
      <div>
        {c.perDay > 0
          ? <p class="display hero">{rich('reelPace.perDay', { n: <CountUp value={c.perDay} /> })}</p>
          : <p class="display hero">{rich('reelPace.reels', { n: <CountUp value={all} /> }, all)}</p>}
        <p class="lead">{rich('reelPace.total', { n: n(all), ...counts }, all)}</p>
      </div>
    ),
    body: (
      <>
        <Bars short values={values} labels={[t('reelPace.liked'), t('reelPace.saved'), t('reelPace.sent')]} highlight={peak} peakLabel={n(values[peak])}
              summary={t('reelPace.chart', counts)} />
        <Facts rows={[
          c.busiestDay.count > 0 && [t('reelPace.busiestDay'), `${formatDay(c.busiestDay.day)}${t('list.comma')}${reels(c.busiestDay.count)}`],
          c.busiestMonth.count > 0 && [t('reelPace.busiestMonth'), `${formatMonth(c.busiestMonth.month)}${t('list.comma')}${reels(c.busiestMonth.count)}`],
        ]} />
        {c.watchNote && (
          <p class="sticker no-tape chip tilt-r watch">
            {t('reelPace.watch', { days: t('reelPace.watchDays', { n: n(c.watchNote.days) }, c.watchNote.days), n: n(c.watchNote.reels) }, c.watchNote.reels)}
            <span class="meta-line">{formatDay(c.watchNote.from)} – {formatDay(c.watchNote.to)}</span>
          </p>
        )}
      </>
    ),
  };
}
