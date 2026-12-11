import type { CommentsCard } from '../../stats/types';
import { HeroCount, Rows, t, type View } from './parts';

export function view(c: CommentsCard): View {
  const pct = Math.round((c.withOwner / c.total) * 100);
  return {
    hero: <HeroCount value={c.total}>{t('comments.lead', {}, c.total)}</HeroCount>,
    body: c.topAccounts.length > 0 && (
      <>
        <Rows items={c.topAccounts} unit="unit.comment" />
        <p class="meta">
          {c.withOwner >= c.total ? t('comments.all') : pct < 1 ? t('comments.few') : t('comments.pct', { pct })}
        </p>
      </>
    ),
  };
}
