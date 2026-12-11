import { round1 } from './rank';
import type { CallsCard, Card, ClockCard, MostLikedCard, ReelPaceCard, SavesCard, TopPeopleCard, OpenerCard } from './types';

/** Keeps a name's own direction inside an English sentence, so numbers next to Kurdish names stay in place. */
export const iso = (name: string): string => `⁨${name}⁩`;

const plain = (n: number) => String(round1(n)).replace(/\.0$/, '');
const s = (n: number | string) => (Number(n) === 1 ? '' : 's');

/** "12 am", "6 am", "12 pm", "6 pm". */
export const hourLabel = (h: number): string => `${h % 12 === 0 ? 12 : h % 12} ${h < 12 ? 'am' : 'pm'}`;

/** Every fact's wording, so tests can check it. Filled in by funFact. */
export const FACT_TEMPLATES = [
  '{pct}% of everything you sent went to {name}.',
  '{pct}% of your likes and messages land between {from} and {to}.',
  "That's {n} reels a day, every day.",
  "That's one reel every {n} days.",
  "That's {h} hours on calls.",
  'You liked something from {name} almost every day.',
  'You liked something from {name} every {n} days.',
  "That's {n} saves a week.",
  "That's one every hour, all year.",
  "That's one every {n} minutes, all year.",
  "That's one every {n} hours, all year.",
];

type FactCard = OpenerCard | TopPeopleCard | ClockCard | ReelPaceCard | CallsCard | MostLikedCard | SavesCard;

/** One short line worked out from a card's own numbers, or null. No AI, fixed wording. */
export function funFact(card: Card | { kind: string; [key: string]: unknown }, periodDays: number): string | null {
  const c = card as FactCard;
  switch (c.kind) {
    case 'opener': {
      if (c.total < periodDays) return null; // under one a day says little
      const min = Math.round((periodDays * 1440) / c.total);
      if (min === 60) return "That's one every hour, all year.";
      if (min > 90) return `That's one every ${Math.round(min / 60)} hours, all year.`;
      return `That's one every ${min} minutes, all year.`;
    }
    case 'topPeople': {
      const top = c.people[0];
      if (!top || c.allSent < 20) return null;
      return `${Math.round((top.sent / c.allSent) * 100)}% of everything you sent went to ${iso(top.name)}.`;
    }
    case 'clock': {
      const total = c.hours.reduce((a, b) => a + b, 0);
      let start = 0, best = -1;
      for (let h = 0; h < 24; h++) {
        const sum = [0, 1, 2, 3].reduce((acc, k) => acc + c.hours[(h + k) % 24], 0);
        if (sum > best) { best = sum; start = h; }
      }
      if (!total || start < 6) return null; // early hours are never singled out
      return `${Math.round((best / total) * 100)}% of your likes and messages land between ${hourLabel(start)} and ${hourLabel((start + 4) % 24)}.`;
    }
    case 'reelPace': {
      if (c.perDay >= 1) return `That's ${plain(c.perDay)} reel${s(plain(c.perDay))} a day, every day.`;
      const all = c.reelsLiked + c.reelsSaved + c.reelsSent;
      const n = Math.round(periodDays / all);
      return n <= 1 ? "That's about one reel a day." : `That's one reel every ${n} days.`;
    }
    case 'calls': {
      if (c.totalSec < 3600) return null;
      const h = plain(c.totalSec / 3600);
      return `That's ${h} hour${s(h)} on calls.`;
    }
    case 'mostLiked': {
      const top = c.top[0];
      if (!top || top.count < 5) return null;
      const n = Math.max(1, Math.round(periodDays / top.count));
      return n === 1
        ? `You liked something from ${iso(top.name)} almost every day.`
        : `You liked something from ${iso(top.name)} every ${n} days.`;
    }
    case 'saves': {
      if (c.total < 10) return null;
      const n = plain(c.total / (periodDays / 7));
      return `That's ${n} save${s(n)} a week.`;
    }
    default:
      return null;
  }
}
