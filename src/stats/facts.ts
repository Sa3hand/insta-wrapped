import { t } from '../i18n';
import { round1 } from './rank';
import type { CallsCard, Card, ClockCard, MostLikedCard, ReelPaceCard, SavesCard, TopPeopleCard, OpenerCard } from './types';

/** Keeps a name's own direction inside an English sentence, so numbers next to Kurdish names stay in place. */
export const iso = (name: string): string => `⁨${name}⁩`;

const plain = (n: number) => String(round1(n)).replace(/\.0$/, '');

/** "12 am", "6 am", "12 pm", "6 pm". */
export const hourLabel = (h: number): string => t(h < 12 ? 'time.am' : 'time.pm', { h: h % 12 === 0 ? 12 : h % 12 });

type FactCard = OpenerCard | TopPeopleCard | ClockCard | ReelPaceCard | CallsCard | MostLikedCard | SavesCard;

/** One short line worked out from a card's own numbers, or null. No AI, fixed wording. */
export function funFact(card: Card | { kind: string; [key: string]: unknown }, periodDays: number): string | null {
  const c = card as FactCard;
  switch (c.kind) {
    case 'opener': {
      if (c.total < periodDays) return null; // under one a day says little
      const min = Math.round((periodDays * 1440) / c.total);
      if (min === 60) return t('fact.opener1');
      if (min > 90) return t('fact.openerHours', { n: Math.round(min / 60) });
      return t('fact.openerMin', { n: min });
    }
    case 'topPeople': {
      const top = c.people[0];
      if (!top || c.allSent < 20) return null;
      return t('fact.topPeople', { pct: Math.round((top.sent / c.allSent) * 100), name: iso(top.name) });
    }
    case 'clock': {
      const total = c.hours.reduce((a, b) => a + b, 0);
      let start = 0, best = -1;
      for (let h = 0; h < 24; h++) {
        const sum = [0, 1, 2, 3].reduce((acc, k) => acc + c.hours[(h + k) % 24], 0);
        if (sum > best) { best = sum; start = h; }
      }
      if (!total || start < 6) return null; // early hours are never singled out
      return t('fact.clock', { pct: Math.round((best / total) * 100), from: hourLabel(start), to: hourLabel((start + 4) % 24) });
    }
    case 'reelPace': {
      if (c.perDay >= 1) return t('fact.reelsPerDay', { n: plain(c.perDay) }, Number(plain(c.perDay)));
      const all = c.reelsLiked + c.reelsSaved + c.reelsSent;
      const n = Math.round(periodDays / all);
      return n <= 1 ? t('fact.reelOneADay') : t('fact.reelEvery', { n });
    }
    case 'calls': {
      if (c.totalSec < 3600) return null;
      const h = plain(c.totalSec / 3600);
      return t('fact.calls', { n: h }, Number(h));
    }
    case 'mostLiked': {
      const top = c.top[0];
      if (!top || top.count < 5) return null;
      const n = Math.max(1, Math.round(periodDays / top.count));
      return n === 1 ? t('fact.likedDaily', { name: iso(top.name) }) : t('fact.likedEvery', { name: iso(top.name), n });
    }
    case 'saves': {
      if (c.total < 10) return null;
      const n = plain(c.total / (periodDays / 7));
      return t('fact.saves', { n }, Number(n));
    }
    default:
      return null;
  }
}
