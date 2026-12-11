import { availableYears, buildDeck, headline, mainCount, yearDelta } from '../../src/stats/deck';
import { local, makeData, msg, post } from '../fixtures/data';

const iso = (s: string) => `⁨${s}⁩`;
const like = (y: number, i: number) => post(local(y, 3, 1 + i, 20), `https://www.instagram.com/p/${y}${i}/`, 'a');

describe('buildDeck', () => {
  it('keeps the fixed order and drops empty cards', () => {
    const d = makeData({ likes: [like(2020, 0), like(2020, 1)] });
    expect(buildDeck(d, { kind: 'year', year: 2020 }).map(c => c.kind)).toEqual(['mostLiked', 'clock', 'type', 'roast']);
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
      'mostLiked', 'topPeople', 'reelBuddies', 'replySpeed', 'calls', 'emoji', 'words', 'friendship', 'years', 'reelPace', 'clock',
      'topics', 'saves', 'comments', 'notInterested', 'stories', 'ownMedia', 'follows', 'type', 'roast',
    ]);
    expect(buildDeck(d, { kind: 'year', year: 2021 }).map(c => c.kind)).not.toContain('years');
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

describe('headline', () => {
  it('gives each card a label and one value', () => {
    expect(headline({ kind: 'mostLiked', top: [{ name: 'a', count: 12345 }], total: 12345 }))
      .toEqual({ label: 'Most-liked account', value: `${iso('a')} · 12,345` });
    expect(headline({ kind: 'replySpeed', yourMedianSec: 240 })).toEqual({ label: 'Reply speed', value: '4 min' });
    expect(headline({ kind: 'clock', hours: [], peakHour: 20, quietHour: 4 })).toEqual({ label: 'Your Instagram clock', value: '8 pm' });
    expect(headline({ kind: 'type', name: 'The Collector', line: '' })).toEqual({ label: 'Your Instagram type', value: 'The Collector' });
    const pace = { kind: 'reelPace' as const, reelsLiked: 3, reelsSaved: 1, reelsSent: 0, busiestDay: { day: '', count: 0 }, busiestMonth: { month: '', count: 0 } };
    expect(headline({ ...pace, perDay: 1.5 })).toEqual({ label: 'Reel pace', value: '1.5 a day' });
    expect(headline({ ...pace, perDay: 0 })).toEqual({ label: 'Reel pace', value: '4 reels' }); // never "0 a day"
    expect(headline({ ...pace, reelsLiked: 1, reelsSaved: 0, perDay: 0 })).toEqual({ label: 'Reel pace', value: '1 reel' });
    expect(headline({ kind: 'notInterested', total: 4321 })).toEqual({ label: '"Show me less"', value: '4,321' });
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
