import { availableYears, buildDeck, mainCount, pickTiles, tile, yearDelta } from '../../src/stats/deck';
import { local, makeData, msg, post } from '../fixtures/data';
import type { Card } from '../../src/stats/types';

const iso = (s: string) => `⁨${s}⁩`;
const like = (y: number, i: number) => post(local(y, 3, 1 + i, 20), `https://www.instagram.com/p/${y}${i}/`, 'a');

describe('buildDeck', () => {
  it('keeps the fixed order and drops empty cards', () => {
    const d = makeData({ likes: [like(2020, 0), like(2020, 1)] });
    expect(buildDeck(d, { kind: 'year', year: 2020 }).map(c => c.kind)).toEqual(['opener', 'mostLiked', 'clock', 'type']);
  });
  it('puts every card kind in its place', () => {
    const d = makeData({
      likes: [post(local(2021, 1, 1), 'https://www.instagram.com/reel/1/', 'a', ['tailor'])],
      saves: [post(local(2021, 1, 2), 'https://www.instagram.com/p/2/', 'b')],
      comments: [{ ts: local(2021, 1, 3), owner: 'c' }],
      notInterested: [local(2021, 1, 4)],
      storyInteractions: [{ ts: local(2021, 1, 5), kind: 'poll', owner: 'a' }],
      ownMedia: [{ ts: local(2021, 1, 6), kind: 'story', path: 's.jpg', media: 'image', available: true }],
      following: [{ ts: local(2021, 1, 7), username: 'f' }],
      threads: [
        { id: 't', title: 'هێڤی', participants: ['هێڤی', 'Me'], isGroup: false, messages: [
          msg(local(2020, 5, 1), 'Me', { text: 'old' }),
          msg(local(2021, 1, 1, 10), 'هێڤی', { text: 'hi' }),
          msg(local(2021, 1, 1, 10, 1), 'Me', { text: 'hey 😂', reactions: [{ emoji: '❤️', actor: 'Me' }] }),
          msg(local(2021, 1, 2), 'Me', { shareLink: 'https://www.instagram.com/reel/9/' }),
          msg(local(2021, 1, 3), 'هێڤی', { callSeconds: 60 }),
        ] },
      ],
    });
    expect(buildDeck(d, { kind: 'all' }).map(c => c.kind)).toEqual([
      'opener', 'mostLiked', 'topPeople', 'reelBuddies', 'talk', 'together', 'emoji', 'years', 'reelPace', 'clock',
      'topics', 'saves', 'odds', 'ownMedia', 'type',
    ]);
    // comments, story reactions, "show me less" and follows share one card of tiles
    expect(buildDeck(d, { kind: 'all' }).find(c => c.kind === 'odds')).toEqual({ kind: 'odds', tiles: [
      { icon: '💬', value: 1, label: 'comment written' },
      { icon: '🗳️', value: 1, label: 'story reaction' },
      { icon: '🙈', value: 1, label: 'time you said "show me less"' },
      { icon: '➕', value: 1, label: 'account you followed' },
    ] });
    expect(buildDeck(d, { kind: 'year', year: 2021 }).map(c => c.kind)).not.toContain('years');
  });
  it('opens with everything you did: likes, saves, comments, story reactions and messages you sent', () => {
    const d = makeData({
      likes: [post(local(2021, 1, 1), 'u'), post(local(2021, 1, 2), 'u'), post(local(2020, 1, 2), 'u')],
      saves: [post(local(2021, 1, 3), 'u')], comments: [{ ts: local(2021, 1, 4) }],
      storyInteractions: [{ ts: local(2021, 1, 5), kind: 'poll' }],
      threads: [{ id: 't', title: 'x', participants: ['x', 'Me'], isGroup: false, messages: [msg(local(2021, 1, 6), 'Me'), msg(local(2021, 1, 6), 'x')] }],
    });
    const card = buildDeck(d, { kind: 'year', year: 2021 })[0];
    expect(card).toMatchObject({ kind: 'opener', total: 6, likes: 2, messages: 1, streak: 6 });
    expect(card.kind === 'opener' && card.perDay).toBe(0); // 6 in a year rounds to 0.0
    expect(buildDeck(makeData({}), { kind: 'all' }).map(c => c.kind)).not.toContain('opener');
  });
  it('counts the most days in a row with something you did, any kind, inside the period', () => {
    const d = makeData({
      likes: [post(local(2021, 1, 1), 'u'), post(local(2021, 1, 2, 23, 59), 'u'), post(local(2021, 1, 9), 'u'), post(local(2020, 12, 31), 'u')],
      saves: [post(local(2021, 1, 3), 'u')], comments: [{ ts: local(2021, 1, 10) }],
      threads: [{ id: 't', title: 'x', participants: ['x', 'Me'], isGroup: false, messages: [
        msg(local(2021, 1, 4), 'Me'), msg(local(2021, 1, 11), 'x'), msg(local(2021, 1, 11), 'x')] }],
    });
    // Jan 1-4 in a row (like, like, save, message); Dec 31 is last year; Jan 11 was only them talking
    expect(buildDeck(d, { kind: 'year', year: 2021 })[0]).toMatchObject({ kind: 'opener', streak: 4 });
    expect(buildDeck(d, { kind: 'all' })[0]).toMatchObject({ kind: 'opener', streak: 5 });
  });
  it('pairs reply speed with words typed, and calls with firsts and streaks, only when both of a pair are there', () => {
    const t = (sec: number) => ({ id: 't', title: 'x', participants: ['x', 'Me'], isGroup: false, messages: [
      msg(local(2021, 1, 1, 10), 'x', { text: 'hi' }), msg(local(2021, 1, 1, 10) + sec * 1000, 'Me', { text: 'hey there' })] });
    const kinds = buildDeck(makeData({ threads: [t(60)] }), { kind: 'year', year: 2021 }).map(c => c.kind);
    expect(kinds).toContain('talk');
    expect(kinds).not.toContain('replySpeed');
    expect(kinds).not.toContain('words');
  });
  it('puts each roast line on the card it is about, and the quiet-year line on your type', () => {
    const many = makeData({ likes: Array.from({ length: 60 }, (_, i) => post(local(2021, 1, 1) + i * 60_000, 'u', 'acct.one')) });
    const deck = buildDeck(many, { kind: 'year', year: 2021 });
    expect(deck.find(c => c.kind === 'mostLiked')!.roast).toBe(`60 likes for ${iso('acct.one')}. They should be paying you.`);
    expect(deck.find(c => c.kind === 'type')!.roast).toBeUndefined();
    const quiet = buildDeck(makeData({ likes: [post(local(2021, 1, 1), 'u', 'a')] }), { kind: 'year', year: 2021 });
    expect(quiet.find(c => c.kind === 'type')!.roast).toMatch(/^A quiet one/);
  });
  it('keeps "show me less" as its own card when there are no follows', () => {
    const d = makeData({ notInterested: [local(2021, 1, 4)] });
    expect(buildDeck(d, { kind: 'all' }).map(c => c.kind)).toContain('notInterested');
  });
  it('adds a year-on-year note in year views only', () => {
    const d2 = makeData({ likes: [like(2020, 0), like(2020, 1), like(2021, 0), like(2021, 1), like(2021, 2)] });
    expect(buildDeck(d2, { kind: 'year', year: 2021 })[0].delta).toBe('50% more than 2020');
    expect(buildDeck(d2, { kind: 'year', year: 2020 })[0].delta).toBeUndefined();
    expect(buildDeck(d2, { kind: 'all' })[0].delta).toBeUndefined();
    expect(buildDeck(d2, { kind: 'year', year: 2021 }).find(c => c.kind === 'type')!.delta).toBeUndefined();
  });
  it('adds fun facts', () => {
    const d = makeData({ likes: [like(2020, 0), like(2020, 1)] });
    expect(buildDeck(d, { kind: 'year', year: 2020 }).find(c => c.kind === 'clock')!.fact)
      .toBe('100% of your likes and messages land between 5 pm and 9 pm.');
  });
});

describe('availableYears', () => {
  it('lists only years with records', () => {
    const d = makeData({
      likes: [like(2020, 0)],
      following: [{ ts: local(2022, 1, 1), username: 'f' }],
      videosWatched: [{ ts: local(2026, 12, 1), url: 'u' }], // not a record of yours
    });
    expect(availableYears(d)).toEqual([2020, 2022]);
  });
});

describe('summary tiles', () => {
  const pace = { kind: 'reelPace' as const, reelsLiked: 3, reelsSaved: 1, reelsSent: 0, busiestDay: { day: '', count: 0 }, busiestMonth: { month: '', count: 0 } };

  it('gives each card a label, one big value and a short line', () => {
    expect(tile({ kind: 'mostLiked', top: [{ name: 'a', count: 12345 }], total: 12345 }))
      .toEqual({ label: 'Most-liked account', value: `@${iso('a')}`, sub: '12,345 likes' });
    expect(tile({ kind: 'topPeople', people: [{ threadId: 't', name: 'هێڤی', sent: 1284, total: 3000 }], groups: [], allSent: 2000 }))
      .toEqual({ label: 'Your #1 person', value: iso('هێڤی'), sub: '1,284 messages from you' });
    expect(tile({ ...pace, perDay: 2.4 })).toEqual({ label: 'Reel pace', value: '2.4', sub: 'reels a day, 4 in all' });
    expect(tile({ kind: 'clock', hours: [], peakHour: 20, quietHour: 4 })).toEqual({ label: 'Your Instagram clock', value: '8 pm', sub: 'your busiest hour' });
    expect(tile({ kind: 'saves', total: 1, topAccounts: [] })).toEqual({ label: 'Saves', value: '1', sub: 'post you kept' });
    expect(tile({ kind: 'follows', followed: 14, newFollowers: 3 })).toEqual({ label: 'Follows', value: '14', sub: 'accounts you followed' });
    expect(tile({ kind: 'notInterested', total: 4321 })).toEqual({ label: '"Show me less"', value: '4,321', sub: 'times you asked' });
    expect(tile({ kind: 'type', name: 'The Collector', line: '' })).toBeNull(); // the type is the page's headline
    expect(tile({ kind: 'roast', lines: ['x'] })).toBeNull();
  });

  it('shows the reel count, never "0 a day"', () => {
    expect(tile({ ...pace, perDay: 0 })).toEqual({ label: 'Reel pace', value: '4', sub: 'reels in all' });
    expect(tile({ ...pace, reelsLiked: 1, reelsSaved: 0, perDay: 0 })).toEqual({ label: 'Reel pace', value: '1', sub: 'reel in all' });
    expect(tile({ ...pace, perDay: 1 })!.sub).toBe('reel a day, 4 in all');
  });

  it('picks six in a fixed order, the next one filling a missing one, never the type or the roast', () => {
    const d = (kind: string) => ({ kind }) as Card;
    const cards = [d('words'), d('type'), d('comments'), d('follows'), d('saves'), d('clock'), d('roast'), d('calls'), d('mostLiked'), d('years')];
    const kinds = pickTiles(cards).map(t => cards[t.index].kind);
    expect(kinds).toEqual(['mostLiked', 'clock', 'saves', 'follows', 'comments', 'calls']);
    expect(pickTiles([d('type'), d('roast')])).toEqual([]);
  });
});

describe('year-on-year', () => {
  it('words the change', () => {
    expect([yearDelta(123, 100, 2024), yearDelta(88, 100, 2024), yearDelta(104, 100, 2024), yearDelta(240, 100, 2024), yearDelta(200, 100, 2024)])
      .toEqual(['23% more than 2024', '12% fewer than 2024', 'about the same as 2024', '2.4× 2024', '2× 2024']);
  });
  it('uses one main count per card', () => {
    expect(mainCount({ kind: 'ownMedia', stories: [{} as never, {} as never], posts: [{} as never] })).toBe(3);
    expect(mainCount({ kind: 'clock', hours: [], peakHour: 0, quietHour: 0 })).toBeNull();
  });
});
