import { loadExport } from '../../src/parse/loadExport';
import { parseThreads } from '../../src/parse/messages';
import { memorySource } from '../../src/parse/source';
import { mojibake, postRec, threadFile, type MsgRec } from '../fixtures/records';

const IN = 'your_instagram_activity/messages/inbox';
const j = (v: unknown) => JSON.stringify(v);
const file = (title: string, participants: string[], messages: MsgRec[]) => j(threadFile({ title, participants, messages }));

function inbox() {
  return memorySource({
    [`${IN}/a_1/message_1.json`]: file('هێڤی', ['هێڤی', 'Me'], [
      { sender: 'Me', ms: 3000, content: 'see you', reactions: [['😂', 'Me']] },
      { sender: 'هێڤی', ms: 1000, content: 'سڵاو' },
    ]),
    [`${IN}/a_1/message_2.json`]: file('هێڤی', ['هێڤی', 'Me'], [{ sender: 'هێڤی', ms: 2000, photo: true }]),
    [`${IN}/b_2/message_1.json`]: file('Rêbaz', ['Rêbaz', 'Me'], [
      { sender: 'Rêbaz', ms: 4000, call: 0 },
      { sender: 'Me', ms: 5000, link: 'https://www.instagram.com/reel/R/' },
    ]),
    [`${IN}/c_3/message_1.json`]: file('Family', ['هێڤی', 'Rêbaz', 'Me'], [{ sender: 'Me', ms: 6000, content: 'hi all', audio: true }]),
    'your_instagram_activity/messages/message_requests/req_9/message_1.json': file('Stranger', ['Stranger', 'Me'], [{ sender: 'Stranger', ms: 1, content: 'hey' }]),
    'your_instagram_activity/messages/broadcast/chan_8/message_1.json': file('Channel', ['Channel', 'Me'], [{ sender: 'Channel', ms: 1, content: 'news' }]),
  });
}

describe('who is me', () => {
  it('uses your username to break a tie when your profile has no name', async () => {
    const src = memorySource({ [`${IN}/z_1/message_1.json`]: file('Friend', ['Friend', 'made.up'], [{ sender: 'made.up', ms: 1, content: 'hi' }]) });
    expect((await parseThreads(src, undefined, undefined, 'made.up')).me).toBe('made.up');
  });
});

describe('parseThreads', () => {
  it('merges message files of one thread in time order', async () => {
    const { threads } = await parseThreads(inbox());
    expect(threads.find(t => t.id === 'a_1')!.messages.map(m => m.ts)).toEqual([1000, 2000, 3000]);
  });

  it('finds me as the person in the most threads', async () => {
    const { threads, me } = await parseThreads(inbox());
    expect(me).toBe('Me');
    expect(threads.filter(t => t.isGroup).map(t => t.id)).toEqual(['c_3']);
    expect(threads.find(t => t.id === 'a_1')!.messages.map(m => m.mine)).toEqual([false, false, true]);
  });

  it('breaks a tie with the personal-info name', async () => {
    const src = memorySource({ [`${IN}/x_1/message_1.json`]: file('X', ['X', 'Y'], [{ sender: 'X', ms: 1, content: 'a' }]) });
    expect((await parseThreads(src, 'Y')).me).toBe('Y');
    expect((await parseThreads(src)).me).toBe('X'); // else the alphabetically first
  });

  it('ignores message requests and broadcast channels', async () => {
    const { threads } = await parseThreads(inbox());
    expect(threads.map(t => t.id)).toEqual(['a_1', 'b_2', 'c_3']);
  });

  it('repairs text and reads reactions, shares, calls and media', async () => {
    const { threads } = await parseThreads(inbox());
    const [a, b, c] = threads;
    expect(a.title).toBe('هێڤی');
    expect(a.participants).toEqual(['هێڤی', 'Me']);
    expect(a.messages[0].text).toBe('سڵاو');
    expect(a.messages[2].reactions).toEqual([{ emoji: '😂', actor: 'Me' }]);
    expect(a.messages[1].hasMedia).toBe(true);
    expect(a.messages[0].hasMedia).toBeUndefined();
    expect(b.messages[0].callSeconds).toBe(0);
    expect(b.messages[1].shareLink).toBe('https://www.instagram.com/reel/R/');
    expect(c.messages[0].hasMedia).toBe(true); // a voice note
  });

  it('returns nothing, and the personal name, without an inbox', async () => {
    expect(await parseThreads(memorySource({}), 'Y')).toEqual({ threads: [], me: 'Y' });
    expect(await parseThreads(memorySource({}))).toEqual({ threads: [], me: '' });
  });
});

describe('loadExport with messages', () => {
  const base = () => ({
    'your_instagram_activity/likes/liked_posts.json': j([postRec({ ts: 1_600_000_000, url: 'https://www.instagram.com/p/A/', owner: 'a' })]),
    'personal_information/personal_information/personal_information.json': j({ profile_user: [{ string_map_data: {
      Username: { value: mojibake('test.user') }, Name: { value: '' } } }] }),
  });

  it('fills threads and me, and counts message files in the progress', async () => {
    const progress: [number, number][] = [];
    const d = await loadExport(memorySource({ ...base(), [`${IN}/a_1/message_1.json`]: file('هێڤی', ['هێڤی', 'Me'], [{ sender: 'Me', ms: 1_700_000_000_000, content: 'hi' }]) }),
      (done, total) => progress.push([done, total]));
    expect(d.me).toBe('Me');
    expect(d.threads).toHaveLength(1);
    expect(d.exportTs).toBe(1_700_000_000_000); // messages count towards the export date
    expect(progress.at(-1)).toEqual([3, 3]);
  });

  it('works without a messages folder, with me from the username', async () => {
    const d = await loadExport(memorySource(base()));
    expect(d.threads).toEqual([]);
    expect(d.me).toBe('test.user');
    expect(d.likes.length).toBeGreaterThan(0);
  });

  it('notes a broken message file and keeps the rest', async () => {
    const d = await loadExport(memorySource({ ...base(), [`${IN}/a_1/message_1.json`]: '{oops' }));
    expect(d.problems).toEqual(['inbox/a_1/message_1.json']);
    expect(d.threads).toEqual([]);
  });
});
