import type { ReelPaceCard } from '../../stats/types';
import { Bars } from '../charts/Bars';
import { formatDay, formatMonth } from '../../format';
import { CountUp } from '../motion';
import { Facts, n, s, type View } from './parts';

export function view(c: ReelPaceCard): View {
  const values = [c.reelsLiked, c.reelsSaved, c.reelsSent];
  const peak = values.indexOf(Math.max(...values));
  const all = c.reelsLiked + c.reelsSaved + c.reelsSent;
  return {
    hero: (
      <div>
        {c.perDay > 0
          ? <p class="display hero"><CountUp value={c.perDay} /> a day</p>
          : <p class="display hero"><CountUp value={all} /> {s(all, 'reel')}</p>}
        <p class="lead"><mark>{n(all)} {s(all, 'reel')}</mark>: {n(c.reelsLiked)} liked, {n(c.reelsSaved)} saved, {n(c.reelsSent)} sent</p>
      </div>
    ),
    body: (
      <>
        <Bars short values={values} labels={['Liked', 'Saved', 'Sent']} highlight={peak} peakLabel={n(values[peak])}
              summary={`Bar chart of reels: ${n(c.reelsLiked)} liked, ${n(c.reelsSaved)} saved, ${n(c.reelsSent)} sent.`} />
        <Facts rows={[
          c.busiestDay.count > 0 && ['Busiest day', `${formatDay(c.busiestDay.day)}, ${n(c.busiestDay.count)} ${s(c.busiestDay.count, 'reel')}`],
          c.busiestMonth.count > 0 && ['Busiest month', `${formatMonth(c.busiestMonth.month)}, ${n(c.busiestMonth.count)} ${s(c.busiestMonth.count, 'reel')}`],
        ]} />
        {c.watchNote && (
          <p class="sticker no-tape chip tilt-r watch">
            Instagram only kept your last {c.watchNote.days === 1 ? 'day' : `${n(c.watchNote.days)} days`} of watching: {n(c.watchNote.reels)} {s(c.watchNote.reels, 'reel')}
            <span class="meta-line">{formatDay(c.watchNote.from)} – {formatDay(c.watchNote.to)}</span>
          </p>
        )}
      </>
    ),
  };
}
