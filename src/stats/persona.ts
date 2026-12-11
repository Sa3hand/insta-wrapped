import type { ExportData } from '../model';
import { inPeriod, type Period } from '../time';
import { bare, t } from '../i18n';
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

/** Checked in order; the first rule that holds wins. Each id names a type's name and line in the text tables. */
export const TYPES: { id: 'courier' | 'collector' | 'chatterbox' | 'commentator' | 'pollVoter' | 'doubleTapper' | 'quietScroller'; rule: (s: Signals) => boolean }[] = [
  { id: 'courier', rule: s => s.R >= 100 && s.R >= 0.25 * s.L },
  { id: 'collector', rule: s => s.S >= 50 && s.S >= 0.5 * s.L },
  { id: 'chatterbox', rule: s => s.M >= 500 && s.M >= 2 * s.L },
  { id: 'commentator', rule: s => s.C >= 100 },
  { id: 'pollVoter', rule: s => s.Q >= 100 },
  { id: 'doubleTapper', rule: s => s.L >= 1000 },
  { id: 'quietScroller', rule: () => true },
];

/** Each axis weighs two of your real counts; one with nothing on either side is left out. */
const AXES: { id: 'likesTalk' | 'keepShare' | 'quietLoud'; of: (s: Signals) => [number, number] }[] = [
  { id: 'likesTalk', of: s => [s.L, s.M] },
  { id: 'keepShare', of: s => [s.S, s.R] },
  { id: 'quietLoud', of: s => [s.L + s.S, s.C + s.Q] },
];

export function instaType(d: ExportData, p: Period): TypeCard {
  const s = signals(d, p);
  const type = TYPES.find(x => x.rule(s))!;
  const axes: TypeAxis[] = [];
  for (const a of AXES) {
    const [l, r] = a.of(s);
    if (l + r > 0) axes.push({ left: t(`axis.${a.id}.left`), right: t(`axis.${a.id}.right`), pct: Math.round((l / (l + r)) * 100) });
  }
  // a letter for the side you lean to on each axis
  const code = axes.map(a => [...bare(a.pct >= 50 ? a.left : a.right)][0]).join('');
  return { kind: 'type', name: t(`type.${type.id}.name`), line: t(`type.${type.id}.line`), axes, code };
}

const f = (n: number) => n.toLocaleString('en-US');

type Fill = (d: ExportData, p: Period) => string | null;

/** In order; those that hold are filled with real numbers, and the first 3 are kept. */
export const ROAST_TEMPLATES: { about: CardKind; fill: Fill }[] = [
  { about: 'reelBuddies', fill: (d, p) => {
    const top = reelBuddies(d, p)?.top[0];
    return top && top.count >= 50 ? t('roast.reels', { name: iso(top.name), n: f(top.count) }) : null;
  } },
  { about: 'topPeople', fill: (d, p) => {
    const top = topPeople(d, p)?.people[0];
    return top && top.total >= 1000 ? t('roast.messages', { n: f(top.total), name: iso(top.name) }) : null;
  } },
  { about: 'mostLiked', fill: (d, p) => {
    const top = mostLiked(d, p)?.top[0];
    return top && top.count >= 50 ? t('roast.likes', { n: f(top.count), name: iso(top.name) }) : null;
  } },
  { about: 'saves', fill: (d, p) => {
    const n = saves(d, p)?.total ?? 0;
    return n >= 100 ? t('roast.saves', { n: f(n) }) : null;
  } },
  { about: 'notInterested', fill: (d, p) => {
    const n = notInterested(d, p)?.total ?? 0;
    return n >= 100 ? t('roast.notInterested', { n: f(n) }) : null;
  } },
  { about: 'comments', fill: (d, p) => {
    const n = comments(d, p)?.total ?? 0;
    return n >= 100 ? t('roast.comments', { n: f(n) }) : null;
  } },
];

/** A quiet year's roast, on your type. */
export const roastFallback = (): string => t('roast.quiet');

export function roast(d: ExportData, p: Period): RoastCard {
  const lines: string[] = [];
  for (const t of ROAST_TEMPLATES) {
    if (lines.length === 3) break;
    const line = t.fill(d, p);
    if (line) lines.push(line);
  }
  return { kind: 'roast', lines: lines.length ? lines : [roastFallback()] };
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
