import type { ExportData } from '../model';
import { inPeriod, longestRun, periodDays, type Period } from '../time';
import { round1 } from './rank';
import type { OpenerCard } from './types';

/** Everything you did in the period: likes, saves, comments, story reactions and messages you sent. */
export function opener(d: ExportData, p: Period): OpenerCard | null {
  const sent = d.threads.flatMap(t => t.messages.filter(m => m.mine));
  const moments = [d.likes, d.saves, d.comments, d.storyInteractions, sent].flatMap(list => list.map(x => x.ts)).filter(ts => inPeriod(ts, p));
  if (!moments.length) return null;
  const likes = d.likes.filter(x => inPeriod(x.ts, p)).length;
  const messages = sent.filter(m => inPeriod(m.ts, p)).length;
  const total = moments.length;
  return { kind: 'opener', total, perDay: round1(total / periodDays(p, d.firstTs, d.exportTs)), likes, messages, streak: longestRun(moments) };
}
