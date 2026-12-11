import type { ExportData } from '../model';
import { localYear, periodDays, type Period } from '../time';
import { formatDuration, formatNumber } from '../ui/format';
import { funFact, hourLabel, iso } from './facts';
import { comments, mostLiked, notInterested, reelPace, saves, topics } from './likes';
import { calls, emojiReactions, friendship, reelBuddies, replySpeed, topPeople, words, yourYears } from './messages';
import { clock, follows, ownMedia, storiesReacted } from './other';
import { instaType, roast } from './persona';
import { round1 } from './rank';
import type { Card, CardKind } from './types';

type Maker = (d: ExportData, p: Period) => Card | null;

/** The deck's fixed order. */
const MAKERS: [CardKind, Maker][] = [
  ['mostLiked', mostLiked], ['topPeople', topPeople], ['reelBuddies', reelBuddies], ['replySpeed', replySpeed],
  ['calls', calls], ['emoji', emojiReactions], ['words', words], ['friendship', friendship], ['years', yourYears],
  ['reelPace', reelPace], ['clock', clock], ['topics', topics], ['saves', saves], ['comments', comments],
  ['notInterested', notInterested], ['stories', storiesReacted], ['ownMedia', ownMedia], ['follows', follows],
  ['type', instaType], ['roast', roast],
];

export const TITLES: Record<CardKind, string> = {
  mostLiked: 'Most-liked account', topPeople: 'Top 5 people you message', reelBuddies: 'Reel buddies',
  replySpeed: 'Reply speed', calls: 'Calls', emoji: 'Emoji & reactions', words: 'Words you typed',
  friendship: 'Firsts & streaks', years: 'Your years', reelPace: 'Reel pace', clock: 'Your Instagram clock',
  topics: 'Your topics', saves: 'Saves', comments: 'Comments', notInterested: '"Show me less"', stories: 'Stories',
  ownMedia: 'Your posts & stories', follows: 'Follows', type: 'Your Instagram type', roast: 'Roast',
};

/** The one number a card is about, used for the year-on-year note. */
export function mainCount(c: Card): number | null {
  switch (c.kind) {
    case 'mostLiked': return c.total;
    case 'topPeople': return c.allSent;
    case 'calls': return c.count;
    case 'emoji': return c.emojiTotal;
    case 'words': return c.total;
    case 'reelPace': return c.reelsLiked;
    case 'saves': return c.total;
    case 'comments': return c.total;
    case 'notInterested': return c.total;
    case 'stories': return c.total;
    case 'ownMedia': return c.stories.length + c.posts.length;
    case 'follows': return c.followed;
    default: return null;
  }
}

export function yearDelta(curr: number, prev: number, prevYear: number): string {
  const ratio = curr / prev;
  if (ratio >= 2) return `${String(round1(ratio)).replace(/\.0$/, '')}× ${prevYear}`;
  const pct = Math.round(((curr - prev) / prev) * 100);
  if (Math.abs(pct) < 5) return `about the same as ${prevYear}`;
  return pct > 0 ? `${pct}% more than ${prevYear}` : `${-pct}% fewer than ${prevYear}`;
}

export function buildDeck(d: ExportData, p: Period): Card[] {
  const days = periodDays(p, d.firstTs, d.exportTs);
  const cards: Card[] = [];
  for (const [, make] of MAKERS) {
    const card = make(d, p);
    if (!card) continue;
    const curr = mainCount(card);
    if (p.kind === 'year' && curr !== null) {
      const before = make(d, { kind: 'year', year: p.year - 1 });
      const prev = before ? mainCount(before) : null;
      if (prev) card.delta = yearDelta(curr, prev, p.year - 1);
    }
    const fact = funFact(card, days);
    if (fact) card.fact = fact;
    cards.push(card);
  }
  return cards;
}

/** Years with at least one record of the account's own activity, ascending. */
export function availableYears(d: ExportData): number[] {
  const years = new Set<number>();
  const add = (ts: number) => years.add(localYear(ts));
  for (const list of [d.likes, d.saves, d.comments, d.storyInteractions, d.ownMedia, d.following, d.followers]) {
    for (const x of list as { ts: number }[]) add(x.ts);
  }
  d.notInterested.forEach(add);
  for (const t of d.threads) for (const m of t.messages) add(m.ts);
  return [...years].sort((a, b) => a - b);
}

const n = formatNumber;
const named = (name: string, count: number) => `${iso(name)} · ${n(count)}`;

/** The label and one value for the summary grid. Names are isolated so numbers next to them stay in place. */
export function headline(c: Card): { label: string; value: string } {
  const label = TITLES[c.kind];
  const value = ((): string => {
    switch (c.kind) {
      case 'mostLiked': return named(c.top[0].name, c.top[0].count);
      case 'topPeople': return c.people[0] ? named(c.people[0].name, c.people[0].sent) : `${n(c.allSent)} sent`;
      case 'reelBuddies': return named(c.top[0].name, c.top[0].count);
      case 'replySpeed': return formatDuration(c.yourMedianSec);
      case 'calls': return `${n(c.count)} call${c.count === 1 ? '' : 's'}`;
      case 'emoji': return c.topEmoji[0] ? `${c.topEmoji[0].name} · ${n(c.topEmoji[0].count)}` : `${c.topReactions[0].name} · ${n(c.topReactions[0].count)}`;
      case 'words': return n(c.total);
      case 'friendship': return `${iso(c.people[0].name)} · ${n(c.people[0].longestStreak)} days`;
      case 'years': return `${c.years.length} years`;
      case 'reelPace': {
        const all = c.reelsLiked + c.reelsSaved + c.reelsSent; // under 0.05 a day rounds to 0: the count says more
        return c.perDay > 0 ? `${c.perDay} a day` : `${n(all)} reel${all === 1 ? '' : 's'}`;
      }
      case 'clock': return hourLabel(c.peakHour);
      case 'topics': return `#${iso(c.top[0].name)}`;
      case 'saves': return n(c.total);
      case 'comments': return n(c.total);
      case 'notInterested': return n(c.total);
      case 'stories': return n(c.total);
      case 'ownMedia': return n(c.stories.length + c.posts.length);
      case 'follows': return n(c.followed);
      case 'type': return c.name;
      case 'roast': return `${c.lines.length} line${c.lines.length === 1 ? '' : 's'}`;
    }
  })();
  return { label, value };
}
