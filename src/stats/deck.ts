import type { ExportData } from '../model';
import { localYear, periodDays, type Period } from '../time';
import { formatDuration, formatNumber } from '../format';
import { funFact, hourLabel, iso } from './facts';
import { comments, mostLiked, notInterested, reelPace, saves, topics } from './likes';
import { calls, emojiReactions, friendship, reelBuddies, replySpeed, topPeople, topWords, words, yourYears } from './messages';
import { clock, follows, ownMedia, storiesReacted } from './other';
import { opener } from './opener';
import { instaType, ROAST_FALLBACK, roastNotes } from './persona';
import { round1 } from './rank';
import type { Card, CardKind, TalkCard, TogetherCard } from './types';

type Maker = (d: ExportData, p: Period) => Card | null;

/** The deck's fixed order. */
const MAKERS: [CardKind, Maker][] = [
  ['opener', opener], ['mostLiked', mostLiked], ['topPeople', topPeople], ['reelBuddies', reelBuddies], ['replySpeed', replySpeed],
  ['calls', calls], ['emoji', emojiReactions], ['words', words], ['topWords', topWords], ['friendship', friendship], ['years', yourYears],
  ['reelPace', reelPace], ['clock', clock], ['topics', topics], ['saves', saves], ['comments', comments],
  ['notInterested', notInterested], ['stories', storiesReacted], ['ownMedia', ownMedia], ['follows', follows],
  ['type', instaType],
];

export const TITLES: Record<CardKind, string> = {
  opener: 'In your year you…', odds: 'Odds & ends', talk: 'How you talk', together: 'Your longest streak', mostLiked: 'Most-liked account', topPeople: 'Top 5 people you message', reelBuddies: 'Reel buddies',
  replySpeed: 'Reply speed', calls: 'Calls', emoji: 'Emoji & reactions', words: 'Words you typed', topWords: "Words you couldn't stop saying",
  friendship: 'Firsts & streaks', years: 'Your years', reelPace: 'Reel pace', clock: 'Your Instagram clock',
  topics: 'Your topics', saves: 'Saves', comments: 'Comments', notInterested: '"Show me less"', stories: 'Stories',
  ownMedia: 'Your posts & stories', follows: 'Follows', type: 'Your Instagram type', roast: 'Roast',
};

/** The one number a card is about, used for the year-on-year note. */
export function mainCount(c: Card): number | null {
  switch (c.kind) {
    case 'opener': return c.total;
    case 'talk': return c.words.total;
    case 'together': return c.calls.count;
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
  // The roast is spread over the deck: each line sits on the card it's about; a quiet year's line on your type
  let roasted = false;
  for (const { about, line } of roastNotes(d, p)) {
    const card = cards.find(c => c.kind === about);
    if (card && !card.roast) { card.roast = line; roasted = true; }
  }
  if (!roasted) { const type = cards.find(c => c.kind === 'type'); if (type) type.roast = ROAST_FALLBACK; }
  // Reply speed + words typed, and calls + firsts & streaks, become one card each when both of a pair are there
  const pair = (a: CardKind, b: CardKind, make: (x: Card, y: Card) => Card) => {
    const x = cards.find(c => c.kind === a), y = cards.find(c => c.kind === b);
    if (!x || !y) return;
    const merged = make(x, y);
    merged.delta = x.delta ?? y.delta;
    merged.fact = x.fact ?? y.fact;
    merged.roast = x.roast ?? y.roast;
    const at = Math.min(cards.indexOf(x), cards.indexOf(y));
    cards.splice(cards.indexOf(x), 1);
    cards.splice(cards.indexOf(y), 1);
    cards.splice(at, 0, merged);
  };
  const bare = <C extends Card>(c: C): C => { const { delta: _d, fact: _f, ...rest } = c; return rest as C; };
  pair('replySpeed', 'words', (x, y) => ({ kind: 'talk', reply: bare(x) as TalkCard['reply'], words: bare(y) as TalkCard['words'] }));
  pair('calls', 'friendship', (x, y) => ({ kind: 'together', calls: bare(x) as TogetherCard['calls'], friendship: bare(y) as TogetherCard['friendship'] }));
  // Comments, story reactions, "show me less" and follows share one card of tiles when there are two or more
  const small = cards.filter(c => c.kind === 'comments' || c.kind === 'stories' || c.kind === 'notInterested' || c.kind === 'follows');
  if (small.length >= 2) {
    const tiles: { icon: string; value: number; label: string }[] = [];
    const add = (icon: string, value: number, one: string, many: string) => tiles.push({ icon, value, label: value === 1 ? one : many });
    const order = ['comments', 'stories', 'notInterested', 'follows'];
    for (const c of [...small].sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind))) {
      if (c.kind === 'comments') add('💬', c.total, 'comment written', 'comments written');
      if (c.kind === 'stories') add('🗳️', c.total, 'story reaction', 'story reactions');
      if (c.kind === 'notInterested') add('🙈', c.total, 'time you said "show me less"', 'times you said "show me less"');
      if (c.kind === 'follows') add('➕', c.followed, 'account you followed', 'accounts you followed');
    }
    const at = cards.indexOf(small[0]);
    const rest = cards.filter(c => !(small as Card[]).includes(c));
    const odds: Card = { kind: 'odds', tiles };
    const r = small.find(c => c.roast)?.roast;
    if (r) odds.roast = r;
    rest.splice(at, 0, odds);
    return rest;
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
const plural = (count: number, one: string, many = `${one}s`) => (count === 1 ? one : many);

/** A tile on the final page: what it is, one big value and a short line. */
export interface Tile { label: string; value: string; sub: string }

/** The final page's tile for a card. Names are isolated so they can't flip the line they sit in. Not for the type or the roast. */
export function tile(c: Card): Tile | null {
  const t = (label: string, value: string, sub: string): Tile => ({ label, value, sub });
  switch (c.kind) {
    case 'mostLiked': return t(TITLES.mostLiked, `@${iso(c.top[0].name)}`, `${n(c.top[0].count)} ${plural(c.top[0].count, 'like')}`);
    case 'topPeople': return c.people[0]
      ? t('Your #1 person', iso(c.people[0].name), `${n(c.people[0].sent)} ${plural(c.people[0].sent, 'message')} from you`)
      : t('Messages', n(c.allSent), `${plural(c.allSent, 'message')} you sent`);
    case 'reelPace': {
      const all = c.reelsLiked + c.reelsSaved + c.reelsSent; // under 0.05 a day rounds to 0: the count says more
      return c.perDay > 0
        ? t(TITLES.reelPace, String(c.perDay), `${plural(c.perDay, 'reel')} a day, ${n(all)} in all`)
        : t(TITLES.reelPace, n(all), `${plural(all, 'reel')} in all`);
    }
    case 'clock': return t(TITLES.clock, hourLabel(c.peakHour), 'your busiest hour');
    case 'saves': return t(TITLES.saves, n(c.total), `${plural(c.total, 'post')} you kept`);
    case 'follows': return t(TITLES.follows, n(c.followed), `${plural(c.followed, 'account')} you followed`);
    case 'comments': return t(TITLES.comments, n(c.total), `${plural(c.total, 'comment')} you left`);
    case 'calls': return t(TITLES.calls, n(c.count), `${formatDuration(c.totalSec)} in all`);
    case 'words': return t(TITLES.words, n(c.total), 'in your messages');
    case 'topWords': return t('Your word', iso(c.top[0].name), `${n(c.top[0].count)} ${plural(c.top[0].count, 'time')}`);
    case 'emoji': {
      const [top, verb] = c.topEmoji[0] ? [c.topEmoji[0], 'used'] : [c.topReactions[0], 'reacted with'];
      return t('Your emoji', top.name, `${verb} ${n(top.count)} ${plural(top.count, 'time')}`);
    }
    case 'topics': return t('Your top topic', `#${iso(c.top[0].name)}`, 'your top hashtag');
    case 'stories': return t(TITLES.stories, n(c.total), `${plural(c.total, 'story', 'stories')} you reacted to`);
    case 'ownMedia': {
      const all = c.stories.length + c.posts.length;
      return t(TITLES.ownMedia, n(all), `${plural(all, 'thing')} you shared`);
    }
    case 'notInterested': return t(TITLES.notInterested, n(c.total), `${plural(c.total, 'time')} you asked`);
    case 'replySpeed': return t(TITLES.replySpeed, formatDuration(c.yourMedianSec), 'your usual reply time');
    case 'reelBuddies': return t('Reel buddy', iso(c.top[0].name), `${n(c.top[0].count)} ${plural(c.top[0].count, 'reel')} traded`);
    case 'friendship': {
      const p = c.people[0];
      return t('Longest streak', `${n(p.longestStreak)} ${plural(p.longestStreak, 'day')}`, `with ${iso(p.name)}`);
    }
    case 'years': return t(TITLES.years, `${c.years[0].year}–${c.years[c.years.length - 1].year}`, 'on Instagram');
    case 'type': case 'roast': case 'opener': case 'odds': return null;
    case 'talk': return t(TITLES.replySpeed, formatDuration(c.reply.yourMedianSec), 'your usual reply time');
    case 'together': {
      const p = c.friendship.people.reduce((a, x) => (x.longestStreak > a.longestStreak ? x : a), c.friendship.people[0]);
      return t('Longest streak', `${n(p.longestStreak)} ${plural(p.longestStreak, 'day')}`, `with ${iso(p.name)}`);
    }
  }
}

/** Which cards the final page shows first; the next one fills in for a card a period doesn't have. */
export const TILE_ORDER: CardKind[] = [
  'mostLiked', 'topPeople', 'reelPace', 'clock', 'saves', 'follows', 'comments', 'talk', 'together', 'calls', 'words', 'emoji', 'topics',
  'stories', 'ownMedia', 'notInterested', 'replySpeed', 'reelBuddies', 'friendship', 'years',
];

/** Up to six tiles in TILE_ORDER, each with its card's place in the deck. */
export function pickTiles(cards: Card[], max = 6): { index: number; card: Card }[] {
  return TILE_ORDER.map(kind => cards.findIndex(c => c.kind === kind)).filter(i => i >= 0).slice(0, max).map(index => ({ index, card: cards[index] }));
}
