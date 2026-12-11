import type { ExportData, StoryKind } from '../model';
import { inPeriod, localDayKey, localHour, type Period } from '../time';
import { rank, tally } from './rank';
import type { ClockCard, FollowsCard, OwnMediaCard, StoriesCard } from './types';

const within = <T extends { ts: number }>(list: T[], p: Period) => list.filter(x => inPeriod(x.ts, p));

export function clock(d: ExportData, p: Period): ClockCard | null {
  const hours = new Array<number>(24).fill(0);
  for (const l of within(d.likes, p)) hours[localHour(l.ts)]++;
  for (const t of d.threads) for (const m of t.messages) if (m.mine && inPeriod(m.ts, p)) hours[localHour(m.ts)]++;
  if (!hours.some(Boolean)) return null;
  // indexOf finds the earliest hour on a tie
  return { kind: 'clock', hours, peakHour: hours.indexOf(Math.max(...hours)), quietHour: hours.indexOf(Math.min(...hours)) };
}

const KINDS: StoryKind[] = ['poll', 'quiz', 'question', 'slider', 'like', 'sticker'];

export function storiesReacted(d: ExportData, p: Period): StoriesCard | null {
  const list = within(d.storyInteractions, p);
  if (!list.length) return null;
  const totals = Object.fromEntries(KINDS.map(k => [k, list.filter(s => s.kind === k).length])) as Record<StoryKind, number>;
  const card: StoriesCard = {
    kind: 'stories', totals, total: list.length,
    topAccounts: rank(tally(list.filter(s => s.kind === 'poll' || s.kind === 'like'), s => s.owner), 3),
  };
  if (inPeriod(d.exportTs, p) && d.storiesViewed.length) {
    const viewed = [...d.storiesViewed].sort((a, b) => a.ts - b.ts);
    card.watched = { top: rank(tally(viewed, v => v.owner), 3), from: localDayKey(viewed[0].ts), to: localDayKey(viewed[viewed.length - 1].ts) };
  }
  return card;
}

export function ownMedia(d: ExportData, p: Period): OwnMediaCard | null {
  const list = within(d.ownMedia, p);
  if (!list.length) return null;
  return { kind: 'ownMedia', stories: list.filter(m => m.kind === 'story'), posts: list.filter(m => m.kind === 'post') };
}

export function follows(d: ExportData, p: Period): FollowsCard | null {
  const followed = within(d.following, p).sort((a, b) => a.ts - b.ts);
  const newFollowers = within(d.followers, p).length;
  if (!followed.length && !newFollowers) return null;
  const card: FollowsCard = { kind: 'follows', followed: followed.length, newFollowers };
  if (followed.length) card.firstFollowed = { username: followed[0].username, day: localDayKey(followed[0].ts) };
  if (p.kind === 'all') {
    const followers = new Set(d.followers.map(f => f.username));
    card.notFollowingBack = [...new Set(d.following.map(f => f.username))].filter(u => !followers.has(u)).sort();
  }
  return card;
}
