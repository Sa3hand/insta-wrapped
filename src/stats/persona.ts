import type { ExportData } from '../model';
import { inPeriod, type Period } from '../time';
import { iso } from './facts';
import { comments, mostLiked, notInterested, saves } from './likes';
import { reelBuddies, topPeople } from './messages';

import type { CardKind, RoastCard, TypeAxis, TypeCard } from './types';

/** L likes, S saves, M my sent messages, R my reels sent, C comments, Q story interactions. */
type Signals = { L: number; S: number; M: number; R: number; C: number; Q: number };

function signals(d: ExportData, p: Period): Signals {
  const n = (list: { ts: number }[]) => list.filter(x => inPeriod(x.ts, p)).length;
  let M = 0, R = 0;
  for (const t of d.threads) for (const m of t.messages) {
    if (!m.mine || !inPeriod(m.ts, p)) continue;
    M++;
    if (m.shareLink?.includes('/reel/')) R++;
  }
  return { L: n(d.likes), S: n(d.saves), M, R, C: n(d.comments), Q: n(d.storyInteractions) };
}

/** Checked in order; the first rule that holds wins. Draft wording, reviewed by the owner. */
export const TYPES: { name: string; line: string; rule: (s: Signals) => boolean }[] = [
  { name: 'The Reel Courier', line: "You don't keep a good reel to yourself.", rule: s => s.R >= 100 && s.R >= 0.25 * s.L },
  { name: 'The Collector', line: 'Saved for later. Later never came.', rule: s => s.S >= 50 && s.S >= 0.5 * s.L },
  { name: 'The Chatterbox', line: 'Instagram is your messaging app with extra steps.', rule: s => s.M >= 500 && s.M >= 2 * s.L },
  { name: 'The Commentator', line: 'The comment section knows your name.', rule: s => s.C >= 100 },
  { name: 'The Poll Voter', line: 'Every poll, every quiz, every slider.', rule: s => s.Q >= 100 },
  { name: 'The Double-Tapper', line: 'Your thumb has a gym membership.', rule: s => s.L >= 1000 },
  { name: 'The Quiet Scroller', line: 'You watch more than you say.', rule: () => true },
];

/** Each axis weighs two of your real counts; one with nothing on either side is left out. */
const AXES: { left: string; right: string; of: (s: Signals) => [number, number] }[] = [
  { left: 'Double-tapper', right: 'Talker', of: s => [s.L, s.M] },
  { left: 'Keeper', right: 'Sharer', of: s => [s.S, s.R] },
  { left: 'Quiet', right: 'Out loud', of: s => [s.L + s.S, s.C + s.Q] },
];

export function instaType(d: ExportData, p: Period): TypeCard {
  const s = signals(d, p);
  const t = TYPES.find(x => x.rule(s))!;
  const axes: TypeAxis[] = [];
  for (const a of AXES) {
    const [l, r] = a.of(s);
    if (l + r > 0) axes.push({ left: a.left, right: a.right, pct: Math.round((l / (l + r)) * 100) });
  }
  // a letter for the side you lean to on each axis
  const code = axes.map(a => (a.pct >= 50 ? a.left : a.right)[0]).join('');
  return { kind: 'type', name: t.name, line: t.line, axes, code };
}

const f = (n: number) => n.toLocaleString('en-US');

type Fill = (d: ExportData, p: Period) => string | null;

/** In order; those that hold are filled with real numbers, and the first 3 are kept. */
export const ROAST_TEMPLATES: { text: string; about: CardKind; fill: Fill }[] = [
  { text: "You sent {name} {n} reels. That's not friendship, that's a delivery service.", about: 'reelBuddies', fill: (d, p) => {
    const top = reelBuddies(d, p)?.top[0];
    return top && top.count >= 50 ? `You sent ${iso(top.name)} ${f(top.count)} reels. That's not friendship, that's a delivery service.` : null;
  } },
  { text: '{n} messages with {name}. At this point just move in together.', about: 'topPeople', fill: (d, p) => {
    const top = topPeople(d, p)?.people[0];
    return top && top.total >= 1000 ? `${f(top.total)} messages with ${iso(top.name)}. At this point just move in together.` : null;
  } },
  { text: '{n} likes for {name}. They should be paying you.', about: 'mostLiked', fill: (d, p) => {
    const top = mostLiked(d, p)?.top[0];
    return top && top.count >= 50 ? `${f(top.count)} likes for ${iso(top.name)}. They should be paying you.` : null;
  } },
  { text: "{n} saves. You're not saving posts, you're building an archive you'll never open.", about: 'saves', fill: (d, p) => {
    const n = saves(d, p)?.total ?? 0;
    return n >= 100 ? `${f(n)} saves. You're not saving posts, you're building an archive you'll never open.` : null;
  } },
  { text: "You told Instagram 'not interested' {n} times. It still didn't listen.", about: 'notInterested', fill: (d, p) => {
    const n = notInterested(d, p)?.total ?? 0;
    return n >= 100 ? `You told Instagram 'not interested' ${f(n)} times. It still didn't listen.` : null;
  } },
  { text: "{n} comments. You're basically staff in some comment sections.", about: 'comments', fill: (d, p) => {
    const n = comments(d, p)?.total ?? 0;
    return n >= 100 ? `${f(n)} comments. You're basically staff in some comment sections.` : null;
  } },
];

export const ROAST_FALLBACK = "A quiet one. Instagram barely noticed you, and honestly that's a flex.";

export function roast(d: ExportData, p: Period): RoastCard {
  const lines: string[] = [];
  for (const t of ROAST_TEMPLATES) {
    if (lines.length === 3) break;
    const line = t.fill(d, p);
    if (line) lines.push(line);
  }
  return { kind: 'roast', lines: lines.length ? lines : [ROAST_FALLBACK] };
}

/** Every roast line that holds, with the card it's about, so each can sit on that card. */
export function roastNotes(d: ExportData, p: Period): { about: CardKind; line: string }[] {
  const out: { about: CardKind; line: string }[] = [];
  for (const t of ROAST_TEMPLATES) {
    const line = t.fill(d, p);
    if (line) out.push({ about: t.about, line });
  }
  return out;
}
