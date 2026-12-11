import type { Message, Post } from '../../src/model';
import { FACT_TEMPLATES, funFact, hourLabel } from '../../src/stats/facts';
import { instaType, roast, ROAST_FALLBACK, ROAST_TEMPLATES, TYPES } from '../../src/stats/persona';
import type { Period } from '../../src/time';
import { local, makeData, msg, post } from '../fixtures/data';

const y: Period = { kind: 'year', year: 2021 };
const iso = (s: string) => `⁨${s}⁩`;
const many = <T>(n: number, f: (i: number) => T) => Array.from({ length: n }, (_, i) => f(i));
const at = (i: number) => local(2021, 1, 1) + i * 60_000;
const likes = (n: number, owner?: string): Post[] => many(n, i => post(at(i), `https://www.instagram.com/p/${i}/`, owner));
const reels = (n: number): Message[] => many(n, i => msg(at(i), 'Me', { shareLink: `https://www.instagram.com/reel/${i}/` }));

describe('instaType', () => {
  it('picks the first type whose rule holds', () => {
    const d = makeData({ likes: likes(200), threads: [{ id: 't', title: 'هێڤی', participants: ['هێڤی', 'Me'], isGroup: false, messages: reels(120) }] });
    expect(instaType(d, y)).toMatchObject({ kind: 'type', name: 'The Reel Courier', line: "You don't keep a good reel to yourself." });
  });
  it('checks the thresholds', () => {
    expect(instaType(makeData({ saves: likes(60), likes: likes(100) }), y).name).toBe('The Collector');
    expect(instaType(makeData({ saves: likes(60), likes: likes(130) }), y).name).toBe('The Quiet Scroller');
    expect(instaType(makeData({ comments: many(100, i => ({ ts: at(i) })) }), y).name).toBe('The Commentator');
    expect(instaType(makeData({ likes: likes(1000) }), y).name).toBe('The Double-Tapper');
  });
  it('places you on each axis from your real counts, with a letter for each side you lean to', () => {
    const d = makeData({ likes: likes(300), saves: likes(30), comments: many(20, i => ({ ts: at(i) })),
      threads: [{ id: 't', title: 'x', participants: ['x', 'Me'], isGroup: false, messages: reels(100) }] });
    const t = instaType(d, y);
    expect(t.axes).toEqual([
      { left: 'Double-tapper', right: 'Talker', pct: 75 },
      { left: 'Keeper', right: 'Sharer', pct: 23 },
      { left: 'Quiet', right: 'Out loud', pct: 94 },
    ]);
    expect(t.code).toBe('DSQ');
  });
  it('leaves out an axis with nothing on either side', () => {
    expect(instaType(makeData({ likes: likes(10) }), y).axes!.map(a => a.left)).toEqual(['Double-tapper', 'Quiet']);
    expect(instaType(makeData({}), y).axes).toEqual([]);
  });
  it('falls back to the quiet scroller', () => {
    expect(instaType(makeData({}), y).name).toBe('The Quiet Scroller');
  });
});

describe('opener fact', () => {
  it('says how often that is', () => {
    expect(funFact({ kind: 'opener', total: 365 * 24, perDay: 24, likes: 0, messages: 0 }, 365)).toBe("That's one every hour, all year.");
    expect(funFact({ kind: 'opener', total: 47882, perDay: 131, likes: 0, messages: 0 }, 365)).toBe("That's one every 11 minutes, all year.");
    expect(funFact({ kind: 'opener', total: 767, perDay: 2, likes: 0, messages: 0 }, 365)).toBe("That's one every 11 hours, all year.");
    expect(funFact({ kind: 'opener', total: 3, perDay: 0, likes: 0, messages: 0 }, 365)).toBeNull();
  });
});

describe('roast', () => {
  const dBig = makeData({
    likes: likes(60, 'a'),
    saves: likes(150),
    threads: [{ id: 't', title: 'هێڤی', participants: ['هێڤی', 'Me'], isGroup: false,
      messages: [...reels(120), ...many(900, i => msg(at(200 + i), 'هێڤی', { text: 'x' }))] }],
  });
  it('fills the first three templates that hold, with names kept in place', () => {
    expect(roast(dBig, y).lines).toEqual([
      `You sent ${iso('هێڤی')} 120 reels. That's not friendship, that's a delivery service.`,
      `1,020 messages with ${iso('هێڤی')}. At this point just move in together.`,
      `60 likes for ${iso('a')}. They should be paying you.`,
    ]);
  });
  it('uses the fallback when nothing holds', () => {
    expect(roast(makeData({}), y)).toEqual({ kind: 'roast', lines: [ROAST_FALLBACK] });
  });
});

describe('funFact', () => {
  it('shares of messages', () => {
    expect(funFact({ kind: 'topPeople', people: [{ threadId: 't', name: 'هێڤی', sent: 30, total: 50 }], groups: [], allSent: 40 }, 365))
      .toBe(`75% of everything you sent went to ${iso('هێڤی')}.`);
    expect(funFact({ kind: 'topPeople', people: [{ threadId: 't', name: 'هێڤی', sent: 10, total: 50 }], groups: [], allSent: 19 }, 365)).toBeNull();
  });
  it('the busiest four hours, never early ones', () => {
    const h = new Array(24).fill(0); h[9] = 4; h[20] = 10; h[21] = 6; // windows from 6, 7 and 8 pm tie at 16
    expect(funFact({ kind: 'clock', hours: h, peakHour: 20, quietHour: 0 }, 365)).toBe('80% of your likes and messages land between 6 pm and 10 pm.');
    const early = new Array(24).fill(0); early[3] = 10;
    expect(funFact({ kind: 'clock', hours: early, peakHour: 3, quietHour: 0 }, 365)).toBeNull();
    const late = new Array(24).fill(0); late[23] = 5; late[0] = 5;   // the window wraps past midnight
    expect(funFact({ kind: 'clock', hours: late, peakHour: 0, quietHour: 1 }, 365)).toBe('100% of your likes and messages land between 9 pm and 1 am.'); // 9 pm is the earliest of the tied starts
  });
  it('reel pace', () => {
    const pace = { kind: 'reelPace' as const, reelsLiked: 700, reelsSaved: 30, reelsSent: 0, busiestDay: { day: '', count: 0 }, busiestMonth: { month: '', count: 0 } };
    expect(funFact({ ...pace, perDay: 2 }, 365)).toBe("That's 2 reels a day, every day.");
    expect(funFact({ ...pace, reelsLiked: 70, perDay: 0.3 }, 365)).toBe("That's one reel every 4 days."); // 365 / 100 = 3.65
  });
  it('calls, likes and saves', () => {
    expect(funFact({ kind: 'calls', count: 4, missed: 0, totalSec: 11520, longest: { name: 'x', sec: 9000 } }, 365)).toBe("That's 3.2 hours on calls.");
    expect(funFact({ kind: 'calls', count: 4, missed: 0, totalSec: 3600, longest: { name: 'x', sec: 3600 } }, 365)).toBe("That's 1 hour on calls.");
    expect(funFact({ kind: 'mostLiked', top: [{ name: 'a', count: 73 }], total: 80 }, 365)).toBe(`You liked something from ${iso('a')} every 5 days.`);
    expect(funFact({ kind: 'mostLiked', top: [{ name: 'a', count: 400 }], total: 400 }, 365)).toBe(`You liked something from ${iso('a')} almost every day.`);
    expect(funFact({ kind: 'saves', total: 104, topAccounts: [] }, 364)).toBe("That's 2 saves a week.");
    expect(funFact({ kind: 'notInterested', total: 5 }, 365)).toBeNull();
  });
  it('reads hours plainly', () => {
    expect([0, 6, 12, 18, 23].map(hourLabel)).toEqual(['12 am', '6 am', '12 pm', '6 pm', '11 pm']);
  });
});

describe('wording', () => {
  it('never mentions prayer, sleep, religion, night or early hours', () => {
    const all = [...TYPES.flatMap(t => [t.name, t.line]), ...ROAST_TEMPLATES.map(t => t.text), ROAST_FALLBACK, ...FACT_TEMPLATES];
    expect(all.length).toBeGreaterThan(15);
    for (const s of all) expect(s).not.toMatch(/prayer|fajr|sleep|relig|night|morning|3\s?am/i);
  });
});
