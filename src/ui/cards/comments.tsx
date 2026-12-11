import type { CommentsCard } from '../../stats/types';
import { HeroCount, Rows, s, type View } from './parts';

export function view(c: CommentsCard): View {
  const pct = Math.round((c.withOwner / c.total) * 100);
  return {
    hero: <HeroCount value={c.total}>{s(c.total, 'comment')} you left</HeroCount>,
    body: c.topAccounts.length > 0 && (
      <>
        <Rows items={c.topAccounts} unit={['comment', 'comments']} />
        <p class="meta">
          {c.withOwner >= c.total
            ? 'Counted from all your comments.'
            : pct < 1
              ? 'Counted from the few comments where Instagram recorded the account.'
              : `Counted from the ${pct}% of comments where Instagram recorded the account.`}
        </p>
      </>
    ),
  };
}
