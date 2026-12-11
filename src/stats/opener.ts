import type { ExportData } from '../model';
import { inPeriod, periodDays, type Period } from '../time';
import { round1 } from './rank';
import type { OpenerCard } from './types';

/** Everything you did in the period: likes, saves, comments, story reactions and messages you sent. */
export function opener(d: ExportData, p: Period): OpenerCard | null {
  const n = (list: { ts: number }[]) => list.filter(x => inPeriod(x.ts, p)).length;
  const likes = n(d.likes);
  let messages = 0;
  for (const t of d.threads) for (const m of t.messages) if (m.mine && inPeriod(m.ts, p)) messages++;
  const total = likes + messages + n(d.saves) + n(d.comments) + n(d.storyInteractions);
  if (!total) return null;
  return { kind: 'opener', total, perDay: round1(total / periodDays(p, d.firstTs, d.exportTs)), likes, messages };
}
