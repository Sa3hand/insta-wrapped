import { t } from '../i18n';
import type { ExportData, Message, Thread } from '../model';
import { inPeriod, localDayKey, localYear, longestRun, type Period } from '../time';
import { rank, round1, tally } from './rank';
import { STOPWORDS } from './stopwords';
import type {
  CallsCard, EmojiCard, FriendshipCard, ReelBuddiesCard, ReplySpeedCard, TopPeopleCard, TopWordsCard, WordsCard, YearsCard,
} from './types';

const SIX_HOURS = 6 * 3600 * 1000;
const byName = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
const inP = (p: Period) => (m: Message) => inPeriod(m.ts, p);
const oneToOne = (d: ExportData) => d.threads.filter(t => !t.isGroup);
const sentIn = (t: Thread, p: Period) => t.messages.filter(m => m.mine && inPeriod(m.ts, p)).length;
const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];

/** Threads by a count, highest first, ties by name; threads with 0 left out. Same-named chats stay apart. */
function ranked(threads: Thread[], count: (t: Thread) => number, n: number) {
  return threads.map(t => ({ t, n: count(t) })).filter(x => x.n > 0)
    .sort((a, b) => b.n - a.n || byName(a.t.title, b.t.title) || byName(a.t.id, b.t.id)).slice(0, n);
}

export function topPeople(d: ExportData, p: Period): TopPeopleCard | null {
  const allSent = d.threads.reduce((sum, t) => sum + sentIn(t, p), 0);
  if (!allSent) return null;
  return {
    kind: 'topPeople',
    people: ranked(oneToOne(d), t => sentIn(t, p), 5)
      .map(({ t, n }) => ({ threadId: t.id, name: t.title, sent: n, total: t.messages.filter(inP(p)).length })),
    groups: ranked(d.threads.filter(t => t.isGroup), t => sentIn(t, p), 3).map(({ t, n }) => ({ name: t.title, sent: n })),
    allSent,
  };
}

export function reelBuddies(d: ExportData, p: Period): ReelBuddiesCard | null {
  const top = ranked(oneToOne(d), t => t.messages.filter(m => m.mine && inPeriod(m.ts, p) && m.shareLink?.includes('/reel/')).length, 5)
    .map(({ t, n }) => ({ name: t.title, count: n }));
  return top.length ? { kind: 'reelBuddies', top } : null;
}

/** Reply times in seconds within the period: mine (my message right after theirs) or theirs (the mirror), within 6 h. */
function replies(t: Thread, p: Period, mine: boolean): number[] {
  const out: number[] = [];
  for (let i = 1; i < t.messages.length; i++) {
    const prev = t.messages[i - 1], m = t.messages[i];
    if (m.mine === mine && prev.mine !== mine && m.ts - prev.ts <= SIX_HOURS && inPeriod(m.ts, p)) {
      out.push(Math.round((m.ts - prev.ts) / 1000));
    }
  }
  return out;
}

export function replySpeed(d: ExportData, p: Period): ReplySpeedCard | null {
  const mine = d.threads.flatMap(t => replies(t, p, true));
  if (!mine.length) return null;
  const card: ReplySpeedCard = { kind: 'replySpeed', yourMedianSec: median(mine) };
  const top = topPeople(d, p)?.people ?? [];
  const theirs = top.map(person => ({ name: person.name, r: replies(d.threads.find(t => t.id === person.threadId)!, p, false) }))
    .filter(x => x.r.length >= 20).map(x => ({ name: x.name, medianSec: median(x.r) }))
    .sort((a, b) => a.medianSec - b.medianSec || byName(a.name, b.name));
  if (theirs.length) card.fastest = theirs[0];
  if (theirs.length >= 2) card.slowest = theirs[theirs.length - 1];
  return card;
}

export function calls(d: ExportData, p: Period): CallsCard | null {
  const list = d.threads.flatMap(t => t.messages.filter(m => m.callSeconds !== undefined && inPeriod(m.ts, p)).map(m => ({ t, sec: m.callSeconds! })));
  if (!list.length) return null;
  const made = list.filter(c => c.sec > 0);
  const longest = made.reduce<{ name: string; sec: number }>((best, c) => (c.sec > best.sec ? { name: c.t.title, sec: c.sec } : best), { name: '', sec: 0 });
  return { kind: 'calls', count: made.length, missed: list.length - made.length, totalSec: made.reduce((s, c) => s + c.sec, 0), longest };
}

const graphemes = new Intl.Segmenter('und', { granularity: 'grapheme' });
const PICTO = /\p{Extended_Pictographic}/u;

export function emojiReactions(d: ExportData, p: Period): EmojiCard | null {
  const msgs = d.threads.flatMap(t => t.messages.filter(inP(p)));
  const emoji = msgs.filter(m => m.mine && m.text && !isSystemLine(m.text))
    .flatMap(m => Array.from(graphemes.segment(m.text!), s => s.segment).filter(g => PICTO.test(g)));
  const reactions = msgs.flatMap(m => m.reactions.filter(r => r.actor === d.me).map(r => r.emoji));
  if (!emoji.length && !reactions.length) return null;
  return {
    kind: 'emoji',
    topEmoji: rank(tally(emoji, e => e), 5), emojiTotal: emoji.length,
    topReactions: rank(tally(reactions, e => e), 5), reactionTotal: reactions.length,
  };
}

/** The longest run of consecutive local days with at least one message. */
const longestStreak = (msgs: Message[]): number => longestRun(msgs.map(m => m.ts));

export function friendship(d: ExportData, p: Period): FriendshipCard | null {
  const top = topPeople(d, p)?.people ?? [];
  if (!top.length) return null;
  const card: FriendshipCard = {
    kind: 'friendship',
    people: top.map(person => {
      const t = d.threads.find(x => x.id === person.threadId)!;
      return { name: person.name, firstMessage: localDayKey(t.messages[0].ts), longestStreak: longestStreak(t.messages.filter(inP(p))) };
    }),
  };
  if (p.kind === 'all') {
    const like = d.likes.filter(l => l.owner).reduce<typeof d.likes[number] | undefined>((a, l) => (!a || l.ts < a.ts ? l : a), undefined);
    if (like) card.firstLike = { day: localDayKey(like.ts), name: like.owner! };
    let first: { ts: number; name: string } | undefined;
    for (const t of d.threads) for (const m of t.messages) if (m.mine && (!first || m.ts < first.ts)) first = { ts: m.ts, name: t.title };
    if (first) card.firstSent = { day: localDayKey(first.ts), name: first.name };
  }
  return card;
}

const SYSTEM_LINES = [
  /^Liked a message$/, /^Reacted .+ to your message$/, / sent an attachment\.$/, / unsent a message\.?$/,
  / started a video chat$/, / started an audio call$/, /^(Video chat|Audio call) ended$/, / named the group /,
  / changed the group photo\.?$/, / added .+ to the group\.?$/, / left the group\.?$/,
];
export const isSystemLine = (text: string): boolean => SYSTEM_LINES.some(r => r.test(text));

const wordSegments = new Intl.Segmenter('und', { granularity: 'word' });
export function countWords(text: string): number {
  let n = 0;
  for (const s of wordSegments.segment(text)) if (s.isWordLike) n++;
  return n;
}

const oneDecimal = (n: number) => String(round1(n)).replace(/\.0$/, '');
export function compareWords(total: number): string {
  if (total >= 45_000) {
    const n = round1(total / 90_000);
    return t('words.novels', { n: oneDecimal(n) }, n);
  }
  const n = Math.max(1, Math.round(total / 300));
  return t('words.pages', { n: n.toLocaleString('en-US') }, n);
}

const EDITED = /\s*\(edited\)\s*$/; // Instagram's mark on a message you changed

/** Messages you typed yourself in the period: no shares, media, calls or Instagram's own lines. */
function* typed(d: ExportData, p: Period): Generator<string> {
  for (const t of d.threads) for (const m of t.messages) {
    if (!m.mine || !m.text || m.shareLink || m.hasMedia || m.callSeconds !== undefined || !inPeriod(m.ts, p) || isSystemLine(m.text)) continue;
    const text = m.text.replace(EDITED, '');
    if (text) yield text;
  }
}

/** Text is counted here and dropped: the card keeps numbers only. */
export function words(d: ExportData, p: Period): WordsCard | null {
  let total = 0, counted = 0;
  for (const text of typed(d, p)) {
    total += countWords(text);
    counted++;
  }
  if (!total) return null;
  return { kind: 'words', total, perMessage: round1(total / counted), compare: compareWords(total) };
}

export function yourYears(d: ExportData, p: Period): YearsCard | null {
  if (p.kind !== 'all') return null;
  const perYear = new Map<number, Map<Thread, number>>();
  for (const t of oneToOne(d)) for (const m of t.messages) {
    if (!m.mine) continue;
    const y = localYear(m.ts);
    const counts = perYear.get(y) ?? new Map<Thread, number>();
    counts.set(t, (counts.get(t) ?? 0) + 1);
    perYear.set(y, counts);
  }
  const years = [...perYear].sort(([a], [b]) => a - b).map(([year, counts]) => {
    const [t, sent] = [...counts].sort(([ta, a], [tb, b]) => b - a || byName(ta.title, tb.title))[0];
    return { year, name: t.title, sent };
  });
  return years.length >= 2 ? { kind: 'years', years } : null;
}

const MARKS = /[\u0640\u064B-\u065F\u0670]/g; // Arabic tatweel and vowel marks
const LINKS = /\S*(?:https?:\/\/|www\.)\S*|@[\w.]+/g;

/** One spelling per word: lower case, no vowel marks, and every laugh as "haha" or "هههه". */
export function wordKey(segment: string): string | null {
  const w = segment.toLocaleLowerCase('en-US').replace(MARKS, '');
  if (/^(?=.*h)(?=.*a)[ah]{4,}$/.test(w) || /^h{3,}$/.test(w)) return 'haha';
  if (/^ه{3,}$/.test(w)) return 'هههه';
  if ([...w].length < 2 || /^\p{N}+$/u.test(w) || STOPWORDS.has(w)) return null;
  return w;
}

/** Your five most-used words. Single words only: no message is kept or shown. */
export function topWords(d: ExportData, p: Period): TopWordsCard | null {
  const counts = new Map<string, number>();
  for (const text of typed(d, p)) {
    for (const s of wordSegments.segment(text.replace(LINKS, ' '))) {
      const key = s.isWordLike ? wordKey(s.segment) : null;
      if (key) counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }
  const top = [...counts].filter(([, c]) => c >= 3).sort(([a, x], [b, y]) => y - x || byName(a, b)).slice(0, 5)
    .map(([name, count]) => ({ name, count }));
  return top.length >= 3 ? { kind: 'topWords', top } : null;
}
