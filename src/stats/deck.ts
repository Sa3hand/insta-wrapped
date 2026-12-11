import { t as tx } from '../i18n';
import type { ExportData } from '../model';
import { localYear, periodDays, type Period } from '../time';
import { formatDuration, formatNumber } from '../format';
import { funFact, hourLabel, iso } from './facts';
import { comments, mostLiked, notInterested, reelPace, saves, topics } from './likes';
import { calls, emojiReactions, friendship, reelBuddies, replySpeed, topPeople, topWords, words, yourYears } from './messages';
import { clock, follows, ownMedia, storiesReacted } from './other';
import { opener } from './opener';
import { instaType, roastFallback, roastNotes } from './persona';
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

/** A card's title in the site's language. */
export const title = (kind: CardKind): string => tx(`title.${kind}`);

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
  if (ratio >= 2) return tx('delta.times', { x: String(round1(ratio)).replace(/\.0$/, ''), year: prevYear });
  const pct = Math.round(((curr - prev) / prev) * 100);
  if (Math.abs(pct) < 5) return tx('delta.same', { year: prevYear });
  return pct > 0 ? tx('delta.more', { pct, year: prevYear }) : tx('delta.fewer', { pct: -pct, year: prevYear });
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
  if (!roasted) { const type = cards.find(c => c.kind === 'type'); if (type) type.roast = roastFallback(); }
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
    const add = (icon: string, value: number, id: 'odds.comments' | 'odds.stories' | 'odds.showLess' | 'odds.follows') => tiles.push({ icon, value, label: tx(id, {}, value) });
    const order = ['comments', 'stories', 'notInterested', 'follows'];
    for (const c of [...small].sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind))) {
      if (c.kind === 'comments') add('💬', c.total, 'odds.comments');
      if (c.kind === 'stories') add('🗳️', c.total, 'odds.stories');
      if (c.kind === 'notInterested') add('🙈', c.total, 'odds.showLess');
      if (c.kind === 'follows') add('➕', c.followed, 'odds.follows');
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

/** A tile on the final page: what it is, one big value and a short line. */
export interface Tile { label: string; value: string; sub: string }

/** The final page's tile for a card. Names are isolated so they can't flip the line they sit in. Not for the type or the roast. */
export function tile(c: Card): Tile | null {
  const t = (label: string, value: string, sub: string): Tile => ({ label, value, sub });
  const streak = (days: number, name: string) => t(tx('tile.streak'), tx('tile.streakValue', { n: n(days) }, days), tx('tile.streakWith', { name: iso(name) }));
  switch (c.kind) {
    case 'mostLiked': return t(title('mostLiked'), `@${iso(c.top[0].name)}`, tx('opener.likes', { n: n(c.top[0].count) }, c.top[0].count));
    case 'topPeople': return c.people[0]
      ? t(tx('tile.topPerson'), iso(c.people[0].name), tx('tile.topPersonSub', { n: n(c.people[0].sent) }, c.people[0].sent))
      : t(tx('tile.messages'), n(c.allSent), tx('tile.messagesSub', {}, c.allSent));
    case 'reelPace': {
      const all = c.reelsLiked + c.reelsSaved + c.reelsSent; // under 0.05 a day rounds to 0: the count says more
      return c.perDay > 0
        ? t(title('reelPace'), String(c.perDay), tx('tile.reelPerDay', { n: n(all) }, c.perDay))
        : t(title('reelPace'), n(all), tx('tile.reelsAll', {}, all));
    }
    case 'clock': return t(title('clock'), hourLabel(c.peakHour), tx('tile.busiestHour'));
    case 'saves': return t(title('saves'), n(c.total), tx('tile.kept', {}, c.total));
    case 'follows': return t(title('follows'), n(c.followed), tx('tile.followed', {}, c.followed));
    case 'comments': return t(title('comments'), n(c.total), tx('tile.commented', {}, c.total));
    case 'calls': return t(title('calls'), n(c.count), tx('tile.callsSub', { duration: formatDuration(c.totalSec) }));
    case 'words': return t(title('words'), n(c.total), tx('tile.wordsSub'));
    case 'topWords': return t(tx('tile.word'), iso(c.top[0].name), tx('tile.wordSub', { n: n(c.top[0].count) }, c.top[0].count));
    case 'emoji': {
      const [top, id] = c.topEmoji[0] ? [c.topEmoji[0], 'tile.emojiUsed' as const] : [c.topReactions[0], 'tile.emojiReacted' as const];
      return t(tx('tile.emoji'), top.name, tx(id, { n: n(top.count) }, top.count));
    }
    case 'topics': return t(tx('tile.topic'), `#${iso(c.top[0].name)}`, tx('tile.topicSub'));
    case 'stories': return t(title('stories'), n(c.total), tx('tile.storiesSub', {}, c.total));
    case 'ownMedia': {
      const all = c.stories.length + c.posts.length;
      return t(title('ownMedia'), n(all), tx('tile.sharedSub', {}, all));
    }
    case 'notInterested': return t(title('notInterested'), n(c.total), tx('tile.askedSub', {}, c.total));
    case 'replySpeed': return t(title('replySpeed'), formatDuration(c.yourMedianSec), tx('tile.replySub'));
    case 'reelBuddies': return t(tx('tile.reelBuddy'), iso(c.top[0].name), tx('tile.reelBuddySub', { n: n(c.top[0].count) }, c.top[0].count));
    case 'friendship': return streak(c.people[0].longestStreak, c.people[0].name);
    case 'years': return t(title('years'), `${c.years[0].year}–${c.years[c.years.length - 1].year}`, tx('tile.yearsSub'));
    case 'type': case 'roast': case 'opener': case 'odds': return null;
    case 'talk': return t(title('replySpeed'), formatDuration(c.reply.yourMedianSec), tx('tile.replySub'));
    case 'together': {
      const p = c.friendship.people.reduce((a, x) => (x.longestStreak > a.longestStreak ? x : a), c.friendship.people[0]);
      return streak(p.longestStreak, p.name);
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
