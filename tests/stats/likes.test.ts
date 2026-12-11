import { rank } from '../../src/stats/rank';
import { comments, mostLiked, notInterested, reelPace, saves, topics } from '../../src/stats/likes';
import type { Period } from '../../src/time';
import { local, makeData, msg, post } from '../fixtures/data';

const y2024: Period = { kind: 'year', year: 2024 };
const ALL: Period = { kind: 'all' };

const d = makeData({
  likes: [
    post(local(2022, 6, 1), 'https://www.instagram.com/p/0/', 'z'),
    post(local(2024, 1, 10), 'https://www.instagram.com/p/1/', 'a', ['tailor']),
    post(local(2024, 2, 10), 'https://www.instagram.com/p/2/', 'b', ['tailor', 'suits']),
    post(local(2024, 3, 5, 9), 'https://www.instagram.com/reel/3/', 'b'),
    post(local(2024, 3, 5, 21), 'https://www.instagram.com/reel/4/', 'c'),
    post(local(2024, 4, 1), 'https://www.instagram.com/p/5/'),
  ],
  saves: [post(local(2024, 3, 5, 22), 'https://www.instagram.com/reel/6/', 'b')],
  collections: [{ name: 'Ideas', count: 1 }, { name: 'Suits', count: 6 }],
  comments: [{ ts: local(2024, 5, 1), owner: 'a' }, { ts: local(2024, 5, 2), owner: 'a' }, { ts: local(2024, 5, 3) }],
  threads: [{ id: 't1', title: 'هێڤی', participants: ['هێڤی', 'Me'], isGroup: false, messages: [
    msg(local(2024, 7, 1), 'Me', { shareLink: 'https://www.instagram.com/reel/7/' }),
    msg(local(2024, 7, 2), 'هێڤی', { shareLink: 'https://www.instagram.com/reel/8/' }), // theirs: not counted
  ] }],
  notInterested: [local(2024, 8, 1), local(2024, 8, 2)],
});

describe('rank', () => {
  it('sorts by count, then name, and keeps n', () => {
    expect(rank(new Map([['b', 1], ['a', 1], ['c', 3]]), 2)).toEqual([{ name: 'c', count: 3 }, { name: 'a', count: 1 }]);
  });
});

describe('mostLiked', () => {
  it('ranks owners, skipping likes with no owner', () => {
    expect(mostLiked(d, y2024)).toEqual({ kind: 'mostLiked', top: [{ name: 'b', count: 2 }, { name: 'a', count: 1 }, { name: 'c', count: 1 }], total: 5 });
  });
  it('is skipped for a year without likes', () => {
    expect(mostLiked(d, { kind: 'year', year: 2023 })).toBeNull();
  });
});

describe('reelPace', () => {
  it('counts reels liked, saved and sent exactly', () => {
    const pace = reelPace(d, y2024)!;
    expect([pace.reelsLiked, pace.reelsSaved, pace.reelsSent]).toEqual([2, 1, 1]);
    expect(pace.perDay).toBe(0); // 4 / 366 = 0.01 → 0.0
    expect(pace.busiestDay).toEqual({ day: '2024-03-05', count: 3 });
    expect(pace.busiestMonth).toEqual({ month: '2024-03', count: 3 });
    expect(pace.watchNote).toBeUndefined(); // 2024 does not include the export date
  });
  it('rounds the daily pace to one decimal', () => {
    const many = makeData({ likes: Array.from({ length: 550 }, (_, i) => post(local(2024, 1, 1) + i * 60_000, `https://www.instagram.com/reel/${i}/`)) });
    expect(reelPace(many, y2024)!.perDay).toBe(1.5); // 550 / 366 = 1.503 → 1.5
  });
  it('adds the recent-watching note in the export year', () => {
    const d26 = makeData({
      likes: [post(local(2026, 2, 1), 'https://www.instagram.com/reel/9/')],
      videosWatched: [
        { ts: local(2026, 11, 30), url: 'https://www.instagram.com/reel/a/' },
        { ts: local(2026, 12, 2), url: 'https://www.instagram.com/p/b/' },
        { ts: local(2026, 12, 5), url: 'https://www.instagram.com/reel/c/' },
        { ts: local(2026, 12, 10, 14), url: 'https://www.instagram.com/reel/d/' },
      ],
    });
    expect(reelPace(d26, { kind: 'year', year: 2026 })!.watchNote).toEqual({ days: 10, reels: 3, from: '2026-11-30', to: '2026-12-10' });
  });
  it('is skipped with no reels', () => {
    expect(reelPace(makeData({ likes: [post(local(2024, 1, 1), 'https://www.instagram.com/p/x/')] }), y2024)).toBeNull();
  });
});

describe('topics, saves, comments, not interested', () => {
  it('ranks hashtags', () => {
    expect(topics(d, y2024)!.top[0]).toEqual({ name: 'tailor', count: 2 });
    expect(topics(d, { kind: 'year', year: 2022 })).toBeNull();
  });
  it('lists collections in All time only', () => {
    expect(saves(d, ALL)!.collections).toEqual([{ name: 'Suits', count: 6 }, { name: 'Ideas', count: 1 }]);
    expect(saves(d, y2024)).toEqual({ kind: 'saves', total: 1, topAccounts: [{ name: 'b', count: 1 }] });
  });
  it('counts comments and their owners', () => {
    expect(comments(d, y2024)).toEqual({ kind: 'comments', total: 3, withOwner: 2, topAccounts: [{ name: 'a', count: 2 }] });
  });
  it('counts show-me-less taps', () => {
    expect(notInterested(d, y2024)).toEqual({ kind: 'notInterested', total: 2 });
    expect(notInterested(d, { kind: 'year', year: 2020 })).toBeNull();
  });
});
