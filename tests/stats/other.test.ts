import { clock, follows, ownMedia, storiesReacted } from '../../src/stats/other';
import type { Period } from '../../src/time';
import { local, makeData, msg, post } from '../fixtures/data';

const y: Period = { kind: 'year', year: 2019 };
const ALL: Period = { kind: 'all' };

const d = makeData({
  likes: [post(local(2019, 8, 1, 20, 10), 'https://www.instagram.com/p/1/'), post(local(2019, 8, 2, 9), 'https://www.instagram.com/p/2/')],
  threads: [{ id: 't', title: 'هێڤی', participants: ['هێڤی', 'Me'], isGroup: false, messages: [
    msg(local(2019, 8, 3, 20, 59), 'Me', { text: 'hi' }),
    msg(local(2019, 8, 3, 21), 'هێڤی', { text: 'theirs: not counted' }),
  ] }],
  storyInteractions: [
    { ts: local(2019, 9, 1), kind: 'poll', owner: 'a' }, { ts: local(2019, 9, 2), kind: 'poll', owner: 'a' },
    { ts: local(2019, 9, 3), kind: 'quiz', owner: 'q' }, { ts: local(2019, 9, 4), kind: 'like', owner: 'b' },
    { ts: local(2020, 1, 1), kind: 'slider', owner: 'a' },
  ],
  storiesViewed: [{ ts: local(2026, 11, 20), url: 'u1', owner: 'a' }, { ts: local(2026, 12, 9), url: 'u2', owner: 'a' }, { ts: local(2026, 12, 9), url: 'u3', owner: 'b' }],
  ownMedia: [
    { ts: local(2019, 10, 1), kind: 'story', path: 'media/stories/1.jpg', media: 'image', available: true },
    { ts: local(2019, 10, 2), kind: 'story', path: 'media/stories/2.mp4', media: 'video', available: true },
    { ts: local(2019, 10, 3), kind: 'post', path: 'media/posts/3.jpg', media: 'image', available: false },
    { ts: local(2021, 1, 1), kind: 'story', path: 'media/stories/4.jpg', media: 'image', available: true },
  ],
  following: [
    { ts: local(2019, 7, 9), username: 'first.one' }, { ts: local(2019, 8, 1), username: 'x' },
    { ts: local(2020, 1, 1), username: 'z' }, { ts: local(2020, 2, 1), username: 'friend' },
  ],
  followers: [{ ts: local(2019, 11, 1), username: 'friend' }, { ts: local(2019, 11, 2), username: 'first.one' }, { ts: local(2022, 1, 1), username: 'fan' }],
});

describe('clock', () => {
  it('counts likes and my messages by local hour', () => {
    const c = clock(d, y)!;
    expect(c.hours).toHaveLength(24);
    expect(c.hours[20]).toBe(2);
    expect(c.hours[9]).toBe(1);
    expect(c.peakHour).toBe(20);
    expect(c.quietHour).toBe(0);
  });
  it('gives ties to the earliest hour, and skips an empty year', () => {
    const tie = makeData({ likes: [post(local(2019, 1, 1, 15), 'u'), post(local(2019, 1, 1, 8), 'u')] });
    expect(clock(tie, y)!.peakHour).toBe(8);
    expect(clock(d, { kind: 'year', year: 2018 })).toBeNull();
  });
});

describe('storiesReacted', () => {
  it('totals each kind and ranks owners of polls and likes', () => {
    const c = storiesReacted(d, y)!;
    expect(c.totals).toEqual({ poll: 2, quiz: 1, question: 0, slider: 0, like: 1, sticker: 0 });
    expect(c.total).toBe(4);
    expect(c.topAccounts).toEqual([{ name: 'a', count: 2 }, { name: 'b', count: 1 }]); // quiz owner ignored
    expect(c.watched).toBeUndefined(); // 2019 does not include the export date
  });
  it('adds whose stories you watched, with the real date range, when the period has the export date', () => {
    const c = storiesReacted(makeData({ ...d, storyInteractions: [{ ts: local(2026, 3, 1), kind: 'poll', owner: 'a' }] }), { kind: 'year', year: 2026 })!;
    expect(c.watched).toEqual({ top: [{ name: 'a', count: 2 }, { name: 'b', count: 1 }], from: '2026-11-20', to: '2026-12-09' });
  });
});

describe('ownMedia', () => {
  it("lists the period's stories and posts", () => {
    const c = ownMedia(d, y)!;
    expect(c.stories).toHaveLength(2);
    expect(c.posts.map(p => p.path)).toEqual(['media/posts/3.jpg']);
    expect(ownMedia(d, { kind: 'year', year: 2020 })).toBeNull();
  });
});

describe('follows', () => {
  it('counts follows, the first one, and new followers', () => {
    expect(follows(d, y)).toEqual({ kind: 'follows', followed: 2, firstFollowed: { username: 'first.one', day: '2019-07-09' }, newFollowers: 2 });
  });
  it("lists who doesn't follow back in All time only", () => {
    const c = follows(d, ALL)!;
    expect(c.notFollowingBack).toEqual(['x', 'z']);
    expect(c.firstFollowed).toEqual({ username: 'first.one', day: '2019-07-09' });
    expect(follows(d, y)!.notFollowingBack).toBeUndefined();
  });
  it('is skipped in a year with no follows either way', () => {
    expect(follows(d, { kind: 'year', year: 2021 })).toBeNull();
  });
});
