import type { ExportData } from '../model';
import { inPeriod, localDayKey, localMonthKey, periodDays, type Period } from '../time';
import { busiest, rank, round1, tally } from './rank';
import type { CommentsCard, MostLikedCard, NotInterestedCard, ReelPaceCard, SavesCard, TopicsCard } from './types';

const within = <T extends { ts: number }>(list: T[], p: Period) => list.filter(x => inPeriod(x.ts, p));

/** Days between two local day keys. */
const dayGap = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);

export function mostLiked(d: ExportData, p: Period): MostLikedCard | null {
  const likes = within(d.likes, p);
  const top = rank(tally(likes, l => l.owner), 5);
  return top.length ? { kind: 'mostLiked', top, total: likes.length } : null;
}

export function reelPace(d: ExportData, p: Period): ReelPaceCard | null {
  const liked = within(d.likes, p).filter(l => l.isReel).map(l => l.ts);
  const saved = within(d.saves, p).filter(s => s.isReel).map(s => s.ts);
  const sent = d.threads.flatMap(t => t.messages)
    .filter(m => m.mine && m.shareLink?.includes('/reel/') && inPeriod(m.ts, p)).map(m => m.ts);
  const all = [...liked, ...saved, ...sent];
  if (!all.length) return null;
  const day = busiest(tally(all, localDayKey));
  const month = busiest(tally(all, localMonthKey));
  const card: ReelPaceCard = {
    kind: 'reelPace', reelsLiked: liked.length, reelsSaved: saved.length, reelsSent: sent.length,
    perDay: round1(all.length / periodDays(p, d.firstTs, d.exportTs)),
    busiestDay: { day: day.key, count: day.count }, busiestMonth: { month: month.key, count: month.count },
  };
  if (inPeriod(d.exportTs, p) && d.videosWatched.length) {
    const watched = [...d.videosWatched].sort((a, b) => a.ts - b.ts);
    const from = localDayKey(watched[0].ts), to = localDayKey(watched[watched.length - 1].ts);
    card.watchNote = { days: Math.max(1, dayGap(from, to)), reels: watched.filter(v => v.url.includes('/reel/')).length, from, to };
  }
  return card;
}

export function topics(d: ExportData, p: Period): TopicsCard | null {
  const top = rank(tally(within(d.likes, p).flatMap(l => l.hashtags), h => h), 10);
  return top.length ? { kind: 'topics', top } : null;
}

export function saves(d: ExportData, p: Period): SavesCard | null {
  const list = within(d.saves, p);
  if (!list.length) return null;
  const card: SavesCard = { kind: 'saves', total: list.length, topAccounts: rank(tally(list, s => s.owner), 5) };
  if (p.kind === 'all' && d.collections.length) {
    // sorted directly, so two collections with the same name both stay
    card.collections = [...d.collections].sort((a, b) => b.count - a.count || (a.name < b.name ? -1 : 1))
      .map(c => ({ name: c.name, count: c.count }));
  }
  return card;
}

export function comments(d: ExportData, p: Period): CommentsCard | null {
  const list = within(d.comments, p);
  if (!list.length) return null;
  return {
    kind: 'comments', total: list.length, withOwner: list.filter(c => c.owner).length,
    topAccounts: rank(tally(list, c => c.owner), 5),
  };
}

export function notInterested(d: ExportData, p: Period): NotInterestedCard | null {
  const total = d.notInterested.filter(ts => inPeriod(ts, p)).length;
  return total ? { kind: 'notInterested', total } : null;
}
