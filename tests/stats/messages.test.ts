import type { Message, Thread } from '../../src/model';
import {
  calls, compareWords, countWords, emojiReactions, friendship, isSystemLine, reelBuddies, replySpeed, topPeople, topWords, words, yourYears,
} from '../../src/stats/messages';
import type { Period } from '../../src/time';
import { local, makeData, msg, post } from '../fixtures/data';

const y: Period = { kind: 'year', year: 2021 };
const ALL: Period = { kind: 'all' };
const thread = (id: string, title: string, participants: string[], messages: Message[]): Thread =>
  ({ id, title, participants, isGroup: participants.length > 2, messages });
const reel = (n: number) => ({ shareLink: `https://www.instagram.com/reel/${n}/` });

const d = makeData({
  likes: [post(local(2019, 7, 1), 'https://www.instagram.com/p/x/'), post(local(2019, 7, 9), 'https://www.instagram.com/p/y/', 'a')],
  threads: [
    thread('t1', 'هێڤی', ['هێڤی', 'Me'], [
      msg(local(2021, 5, 1, 10, 0, 0), 'هێڤی', { text: 'سڵاو' }),
      msg(local(2021, 5, 1, 10, 0, 30), 'Me', reel(1)),                       // my reply: 30 s
      msg(local(2021, 5, 1, 10, 1, 0), 'هێڤی', { text: 'ok', reactions: [{ emoji: '❤️', actor: 'Me' }, { emoji: '😂', actor: 'هێڤی' }] }),
      msg(local(2021, 5, 1, 10, 1, 10), 'Me', reel(2)),                       // my reply: 10 s
      msg(local(2021, 5, 2, 12), 'هێڤی', { callSeconds: 3600 }),
      msg(local(2021, 5, 3, 12), 'Me', { text: '😂😂 ok 😂' }),                 // a day later: not a reply
      msg(local(2021, 5, 3, 12, 5), 'هێڤی', { text: '👍' }),
    ]),
    thread('t2', 'Rêbaz', ['Rêbaz', 'Me'], [
      msg(local(2021, 7, 1), 'Rêbaz', { callSeconds: 100 }),
      msg(local(2021, 7, 2), 'Rêbaz', { callSeconds: 0 }),
    ]),
    thread('g1', 'Family', ['هێڤی', 'Rêbaz', 'Me'], [
      msg(local(2021, 6, 1, 10, 0, 0), 'Rêbaz', { text: 'hi all' }),
      msg(local(2021, 6, 1, 10, 0, 40), 'Me', { text: '👍🏽' }),              // my reply: 40 s
    ]),
  ],
});

describe('topPeople', () => {
  it('ranks 1:1 chats by what I sent, with group chats apart', () => {
    const c = topPeople(d, y)!;
    expect(c.people).toEqual([{ threadId: 't1', name: 'هێڤی', sent: 3, total: 7 }]);
    expect(c.groups).toEqual([{ name: 'Family', sent: 1 }]);
    expect(c.allSent).toBe(4);
  });
  it('is skipped when I sent nothing', () => {
    expect(topPeople(d, { kind: 'year', year: 2020 })).toBeNull();
  });
  it('keeps two chats with the same name apart and breaks ties by name', () => {
    const two = makeData({ threads: [
      thread('x1', 'Dana', ['Dana', 'Me'], [msg(1, 'Me')]),
      thread('x2', 'Dana', ['Dana', 'Me'], [msg(2, 'Me')]),
      thread('x3', 'Aram', ['Aram', 'Me'], [msg(3, 'Me')]),
    ] });
    expect(topPeople(two, ALL)!.people.map(p => p.threadId)).toEqual(['x3', 'x1', 'x2']);
  });
});

describe('reelBuddies', () => {
  it('ranks 1:1 chats by reels I sent', () => {
    expect(reelBuddies(d, y)).toEqual({ kind: 'reelBuddies', top: [{ name: 'هێڤی', count: 2 }] });
  });
});

describe('replySpeed', () => {
  it('takes the median of my replies within 6 hours', () => {
    expect(replySpeed(d, y)!.yourMedianSec).toBe(30); // [30, 10, 40] → sorted [10, 30, 40], index 1
  });
  it('names the fastest and slowest of my top people, with 20+ replies', () => {
    const pairs = (who: string, gapSec: number, n: number) => Array.from({ length: n }, (_, i) => [
      msg(local(2021, 1, 1 + i, 9), 'Me', { text: 'q' }),
      msg(local(2021, 1, 1 + i, 9) + gapSec * 1000, who, { text: 'a' }),
      msg(local(2021, 1, 1 + i, 9) + gapSec * 1000 + 20_000, 'Me', { text: 'thanks' }),
    ]).flat();
    const dr = makeData({ threads: [
      thread('a', 'Fast', ['Fast', 'Me'], pairs('Fast', 60, 20)),
      thread('b', 'Slow', ['Slow', 'Me'], pairs('Slow', 300, 20)),
      thread('c', 'Few', ['Few', 'Me'], pairs('Few', 5, 19)),
    ] });
    const c = replySpeed(dr, y)!;
    expect(c.fastest).toEqual({ name: 'Fast', medianSec: 60 });
    expect(c.slowest).toEqual({ name: 'Slow', medianSec: 300 });
  });
  it('has no fastest or slowest when nobody has 20 replies', () => {
    expect(replySpeed(d, y)!.fastest).toBeUndefined();
  });
});

describe('calls', () => {
  it('counts calls, missed calls and the longest', () => {
    expect(calls(d, y)).toEqual({ kind: 'calls', count: 2, missed: 1, totalSec: 3700, longest: { name: 'هێڤی', sec: 3600 } });
    expect(calls(d, { kind: 'year', year: 2020 })).toBeNull();
  });
});

describe('emojiReactions', () => {
  it('counts my emoji as whole graphemes and the reactions I gave', () => {
    const c = emojiReactions(d, y)!;
    expect(c.topEmoji).toEqual([{ name: '😂', count: 3 }, { name: '👍🏽', count: 1 }]);
    expect(c.emojiTotal).toBe(4);
    expect(c.topReactions).toEqual([{ name: '❤️', count: 1 }]);
    expect(c.reactionTotal).toBe(1);
  });
});

describe('friendship', () => {
  it('gives the first message ever and the longest daily streak', () => {
    expect(friendship(d, y)!.people[0]).toEqual({ name: 'هێڤی', firstMessage: '2021-05-01', longestStreak: 3 });
    expect(friendship(d, y)!.firstLike).toBeUndefined();
  });
  it('adds the earliest like and first sent message in All time', () => {
    expect(friendship(d, ALL)!.firstLike).toEqual({ day: '2019-07-09', name: 'a' });
    expect(friendship(d, ALL)!.firstSent).toEqual({ day: '2021-05-01', name: 'هێڤی' });
  });
});

describe('words', () => {
  it('counts words with the segmenter', () => {
    expect(countWords('سڵاو چۆنی؟ ok, see you')).toBe(5);
  });
  it('spots Instagram system lines', () => {
    expect(['Liked a message', 'هێڤی sent an attachment.', 'Reacted 😂 to your message', 'Dana left the group.',
      'Rêbaz named the group Family', 'Audio call ended'].every(isSystemLine)).toBe(true);
    expect(isSystemLine('see you at 5')).toBe(false);
  });
  it('compares with novels or pages', () => {
    expect([312000, 90000, 45000, 3000, 9, 44_999].map(compareWords))
      .toEqual(['about 3.5 novels', 'about 1 novel', 'about 0.5 novels', 'about 10 pages', 'about 1 page', 'about 150 pages']);
  });
  it('counts only my own typed text', () => {
    const dw = makeData({ threads: [thread('w', 'هێڤی', ['هێڤی', 'Me'], [
      msg(local(2021, 3, 1), 'Me', { text: 'سڵاو چۆنی؟' }),
      msg(local(2021, 3, 2), 'Me', { text: 'ok see you' }),
      msg(local(2021, 3, 3), 'Me', { text: 'Liked a message' }),
      msg(local(2021, 3, 4), 'Me', { text: 'lol', ...reel(9) }),
      msg(local(2021, 3, 5), 'Me', { text: 'look', hasMedia: true }),
      msg(local(2021, 3, 6), 'هێڤی', { text: 'their words do not count' }),
    ])] });
    expect(words(dw, y)).toEqual({ kind: 'words', total: 5, perMessage: 2.5, compare: 'about 1 page' });
    expect(words(dw, { kind: 'year', year: 2022 })).toBeNull();
  });
});

describe('yourYears', () => {
  const dy = makeData({ threads: [
    thread('h', 'هێڤی', ['هێڤی', 'Me'], [msg(local(2021, 1, 1), 'Me'), msg(local(2021, 1, 2), 'Me'), msg(local(2021, 1, 3), 'Me')]),
    thread('r', 'Rêbaz', ['Rêbaz', 'Me'], [msg(local(2021, 2, 1), 'Me'), msg(local(2022, 2, 1), 'Me'), msg(local(2022, 2, 2), 'Me')]),
    thread('g', 'Family', ['هێڤی', 'Rêbaz', 'Me'], [msg(local(2023, 1, 1), 'Me')]), // groups don't count
  ] });
  it("lists each year's #1 person, oldest first", () => {
    expect(yourYears(dy, ALL)).toEqual({ kind: 'years', years: [{ year: 2021, name: 'هێڤی', sent: 3 }, { year: 2022, name: 'Rêbaz', sent: 2 }] });
  });
  it('is All time only, with at least 2 years', () => {
    expect(yourYears(dy, y)).toBeNull();
    expect(yourYears(makeData({ threads: [thread('h', 'هێڤی', ['هێڤی', 'Me'], [msg(local(2021, 1, 1), 'Me')])] }), ALL)).toBeNull();
  });
});

describe('topWords', () => {
  const said = (texts: string[], extra: Partial<Message> = {}) => texts.map((text, i) => msg(local(2021, 3, 1, 10, i), 'Me', { text, ...extra }));
  const chat = (msgs: Message[]) => makeData({ threads: [thread('w1', 'Dana', ['Dana', 'Me'], msgs)] });

  it('ranks the words I sent most, top 5, with counts', () => {
    const c = topWords(chat(said([
      'wallah wallah shi', 'shi shi bro', 'wallah bro shi', 'bro', 'yalla yalla yalla', 'nice nice nice', 'sure sure sure',
    ])), y)!;
    expect(c).toEqual({ kind: 'topWords', top: [
      { name: 'shi', count: 4 }, { name: 'bro', count: 3 }, { name: 'nice', count: 3 }, { name: 'sure', count: 3 }, { name: 'wallah', count: 3 },
    ] });
  });
  it('leaves out filler words, numbers, single letters, and words that only differ in case', () => {
    const c = topWords(chat(said(['The the THE and you I a 22 22 22 x x x', 'Bro bro BRO', 'ok ok ok', 'و و و في في في', 'من من من', 'لە لە لە بۆ بۆ بۆ', 'xo xo xo'])), y)!;
    expect(c.top.map(t => t.name)).toEqual(['bro', 'ok', 'xo']);
  });
  it('counts every way of laughing as one word', () => {
    const c = topWords(chat(said(['hahaha', 'hahah', 'HAHAHAHA', 'ههههه', 'هههه', 'ههه', 'ok ok ok'])), y)!;
    expect(c.top).toEqual([{ name: 'haha', count: 3 }, { name: 'ok', count: 3 }, { name: 'هههه', count: 3 }]);
  });
  it("only reads my own typed messages: not theirs, shares, calls or 'Liked a message'", () => {
    const theirs = ['bro bro bro', 'bro bro bro'].map((text, i) => msg(local(2021, 3, 2, 10, i), 'Dana', { text }));
    const c = topWords(chat([
      ...theirs, ...said(['ok ok ok', 'yo yo yo', 'hey hey hey']),
      ...said(['Liked a message', 'Liked a message', 'Liked a message']),
      msg(local(2021, 3, 3), 'Me', { text: 'reel reel reel', shareLink: 'https://www.instagram.com/reel/1/' }),
    ]), y)!;
    expect(c.top.map(t => t.name)).toEqual(['hey', 'ok', 'yo']);
  });
  it("doesn't count Instagram's (edited) mark, in top words or in words typed", () => {
    const d2 = chat(said(['ok (edited)', 'ok yo (edited)', 'ok yo hi', 'yo hi (edited)', 'hi']));
    expect(topWords(d2, y)!.top.map(t => t.name)).toEqual(['hi', 'ok', 'yo']);
    expect(words(d2, y)!.total).toBe(9);
  });
  it('leaves out Kurdish filler typed in Latin letters', () => {
    const c = topWords(chat(said(['ba la har awa aw bas niya mn agar bw ta haya enja esa yan', 'ba la har awa aw bas niya mn agar bw ta haya enja esa yan',
      'ba la har awa aw bas niya mn agar bw ta haya enja esa yan kaka', 'kaka kaka wallah wallah wallah bro bro bro'])), y)!;
    expect(c.top.map(t => t.name)).toEqual(['bro', 'kaka', 'wallah']);
  });
  it('is skipped when fewer than three words were used three times', () => {
    expect(topWords(chat(said(['ok ok ok', 'bro bro bro', 'hey hey'])), y)).toBeNull();
    expect(topWords(chat(said(['ok ok ok', 'bro bro bro', 'hey hey hey'])), { kind: 'year', year: 2020 })).toBeNull();
  });
});
