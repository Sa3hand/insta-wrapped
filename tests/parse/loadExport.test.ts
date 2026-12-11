import { ExportError, loadExport } from '../../src/parse/loadExport';
import { memorySource } from '../../src/parse/source';
import { commentRec, mojibake, postRec, slRec } from '../fixtures/records';

const A = 'your_instagram_activity';
const j = (v: unknown) => JSON.stringify(v);

function exportFiles(): Record<string, string | Blob> {
  return {
    [`${A}/likes/liked_posts.json`]: j([
      postRec({ ts: 1_600_000_000, url: 'https://www.instagram.com/p/A/', owner: 'tailor.shop', hashtags: ['#Tailor'] }),
      postRec({ ts: 1_600_000_100, url: 'https://www.instagram.com/reel/B/', owner: 'x' }),
      postRec({ ts: 1_600_000_200, url: 'https://www.instagram.com/p/C/', owner: 'هێڤی' }),
    ]),
    [`${A}/saved/saved_posts.json`]: j([postRec({ ts: 1_600_000_300, url: 'https://www.instagram.com/reel/D/', owner: 'x' })]),
    [`${A}/saved/saved_collections.json`]: j([{
      timestamp: 1_600_000_400, media: [],
      label_values: [{ label: 'Name', value: mojibake('Suits') }, { label: 'Type', value: 'Collection' },
        { title: 'Media', dict: [{ dict: [], title: '' }, { dict: [], title: '' }] }],
    }]),
    [`${A}/comments/post_comments_1.json`]: j([commentRec({ ts: 1_600_000_500, owner: 'a' })]),
    [`${A}/comments/reels_comments.json`]: j({ comments_reels_comments: [commentRec({ ts: 1_600_000_600 })] }),
    [`${A}/story_interactions/polls.json`]: j([postRec({ ts: 1_600_000_700, owner: 'a', extra: [{ label: 'Question', value: 'q' }] })]),
    [`${A}/story_interactions/quizzes.json`]: j([{ timestamp: 1_600_000_800, media: [], label_values: [{ label: 'Question', value: 'q' }] }]),
    [`${A}/story_interactions/stories_viewed.json`]: j([postRec({ ts: 1_600_000_900, url: 'https://www.instagram.com/stories/a/1/', owner: 'a' })]),
    [`ads_information/ads_and_topics/videos_watched.json`]: j([postRec({ ts: 1_600_001_000, url: 'https://www.instagram.com/reel/E/', owner: 'b' })]),
    [`ads_information/ads_and_topics/posts_you're_not_interested_in.json`]: j([{ timestamp: 1_600_001_100, media: [], label_values: [{ label: 'Source', value: 'Feed' }] }]),
    [`${A}/media/stories.json`]: j({ ig_stories: [{ uri: 'media/stories/202009/s1.jpg', creation_timestamp: 1_600_001_200, title: '' }] }),
    [`${A}/media/posts.json`]: j([{ timestamp: 1_600_001_300, media: [], label_values: [
      { label: 'Media', media: [{ uri: 'media/posts/202009/p1.mp4', creation_timestamp: 1_600_001_300, title: '' }] }] }]),
    'media/stories/202009/s1.jpg': new Blob(['jpg']),
    'connections/followers_and_following/followers_1.json': j([slRec({ value: 'f1', href: 'https://www.instagram.com/f1', ts: 1_600_001_400 })]),
    'connections/followers_and_following/followers_2.json': j([slRec({ value: 'f2', href: 'https://www.instagram.com/f2', ts: 1_600_001_500 })]),
    'connections/followers_and_following/following.json': j({ relationships_following: [slRec({ title: 'g1', ts: 1_600_001_600 })] }),
    // the Threads app's files share names with Instagram's: never read them
    [`${A}/threads/following.json`]: j({ text_post_app_text_post_app_following: [slRec({ title: 'threads.only', ts: 1_700_000_000 })] }),
    'personal_information/personal_information/personal_information.json': j({ profile_user: [{ title: '', string_map_data: {
      Username: { href: '', value: mojibake('test.user'), timestamp: 0 }, Name: { href: '', value: '', timestamp: 0 } } }] }),
    'security_and_login_information/login_and_profile_creation/signup_details.json': j({ account_history_registration_info: [{
      title: '', string_map_data: { Time: { href: '', value: '', timestamp: 1_560_000_000 } } }] }),
  };
}
const READ = 17; // JSON files above that the loader reads (not the Threads file, not the jpg)

describe('loadExport', () => {
  it('parses likes with owner, reel flag and hashtags', async () => {
    const d = await loadExport(memorySource(exportFiles()));
    expect(d.likes).toHaveLength(3);
    expect(d.likes[0]).toEqual({ ts: 1_600_000_000_000, url: 'https://www.instagram.com/p/A/', isReel: false, owner: 'tailor.shop', hashtags: ['tailor'] });
    expect(d.likes[1].isReel).toBe(true);
    expect(d.likes[2].owner).toBe('هێڤی');
    expect(d.saves.map(s => [s.isReel, s.owner])).toEqual([[true, 'x']]);
  });

  it('parses comments, follows, collections, stories and own media', async () => {
    const d = await loadExport(memorySource(exportFiles()));
    expect(d.comments.map(c => c.owner)).toEqual(['a', undefined]);
    expect(d.followers.map(f => f.username).sort()).toEqual(['f1', 'f2']);
    expect(d.following.map(f => f.username)).toEqual(['g1']);
    expect(d.collections).toEqual([{ name: 'Suits', count: 2 }]);
    expect(d.storyInteractions.map(s => [s.kind, s.owner])).toEqual([['poll', 'a'], ['quiz', undefined]]);
    expect(d.storiesViewed).toEqual([{ ts: 1_600_000_900_000, url: 'https://www.instagram.com/stories/a/1/', owner: 'a' }]);
    expect(d.videosWatched.map(v => v.owner)).toEqual(['b']);
    expect(d.notInterested).toEqual([1_600_001_100_000]);
    expect(d.ownMedia.map(m => [m.kind, m.media, m.available])).toEqual([['story', 'image', true], ['post', 'video', false]]);
    expect(d.ownMedia[0].path).toBe('media/stories/202009/s1.jpg');
  });

  it('reads the account and the time span', async () => {
    const d = await loadExport(memorySource(exportFiles()));
    expect(d.username).toBe('test.user');
    expect(d.firstTs).toBe(1_560_000_000_000);
    expect(d.exportTs).toBe(1_600_001_600_000); // the latest timestamp seen
    expect(d.threads).toEqual([]);
    expect(d.problems).toEqual([]);
  });

  it('falls back to the earliest timestamp without signup details', async () => {
    const f = exportFiles();
    delete f['security_and_login_information/login_and_profile_creation/signup_details.json'];
    expect((await loadExport(memorySource(f))).firstTs).toBe(1_600_000_000_000);
  });

  it('says which stage it is on: your activity files first, then your messages', async () => {
    const f = exportFiles();
    f[`${A}/messages/inbox/a_1/message_1.json`] = j({ participants: [{ name: 'x' }, { name: 'Me' }], messages: [] });
    const calls: [number, number, string][] = [];
    await loadExport(memorySource(f), (done, total, stage) => calls.push([done, total, stage]));
    const stages = calls.map(c => c[2]);
    expect(stages[0]).toBe('activity');
    expect(stages.at(-1)).toBe('messages');
    expect(stages.indexOf('messages')).toBe(stages.lastIndexOf('activity') + 1); // no going back
    expect(calls.at(-1)![0]).toBe(calls.at(-1)![1]);
  });

  it('skips a broken file, notes it, and keeps the rest', async () => {
    const f = exportFiles();
    f[`${A}/saved/saved_posts.json`] = '{oops';
    const d = await loadExport(memorySource(f));
    expect(d.saves).toEqual([]);
    expect(d.problems.join()).toContain('saved_posts.json');
    expect(d.likes).toHaveLength(3);
  });

  it('notes a file it read but could make nothing of, so its missing cards are explained', async () => {
    const f = exportFiles();
    f[`${A}/likes/liked_posts.json`] = j({ likes: { items: [postRec({ ts: 1_600_000_000, url: 'https://www.instagram.com/p/A/', owner: 'a' })] } });
    f[`${A}/saved/saved_posts.json`] = j([{ unknown: 1 }, { unknown: 2 }]);
    f[`${A}/comments/reels_comments.json`] = j({ comments_reels_comments: [] }); // empty, and that's fine
    const d = await loadExport(memorySource(f));
    expect(d.problems).toEqual(['liked_posts.json', 'saved_posts.json']);
    expect(d.comments).toHaveLength(1);
  });

  it('reads a file that holds a single entry as one object instead of a list', async () => {
    const f = exportFiles();
    f[`${A}/story_interactions/emoji_sliders.json`] = j({ timestamp: 1_600_002_000, media: [], label_values: [{ label: 'Question', value: 'q' }] });
    f[`${A}/likes/liked_posts.json`] = j(postRec({ ts: 1_600_000_000, url: 'https://www.instagram.com/p/A/', owner: 'a' }));
    const d = await loadExport(memorySource(f));
    expect(d.problems).toEqual([]);
    expect(d.storyInteractions.filter(x => x.kind === 'slider')).toHaveLength(1);
    expect(d.likes.map(l => l.owner)).toEqual(['a']);
  });

  it('skips a file of the wrong shape without crashing', async () => {
    const f = exportFiles();
    f[`${A}/likes/liked_posts.json`] = j({ something: 'else' });
    f['connections/followers_and_following/following.json'] = j([null, 7, { title: 'g2', string_list_data: [{ timestamp: 1_600_001_600 }] }]);
    const d = await loadExport(memorySource(f));
    expect(d.likes).toEqual([]);
    expect(d.following.map(x => x.username)).toEqual(['g2']);
  });

  it('reads the older likes shape (title + string_list_data)', async () => {
    const f = exportFiles();
    f[`${A}/likes/liked_posts.json`] = j({ likes_media_likes: [slRec({ title: 'old.friend', value: '👍', href: 'https://www.instagram.com/p/Z/', ts: 1_500_000_000 })] });
    const d = await loadExport(memorySource(f));
    expect(d.likes).toEqual([{ ts: 1_500_000_000_000, url: 'https://www.instagram.com/p/Z/', isReel: false, owner: 'old.friend', hashtags: [] }]);
  });

  it('reports progress up to the total', async () => {
    const progress: [number, number][] = [];
    await loadExport(memorySource(exportFiles()), (done, total) => progress.push([done, total]));
    expect(progress[0]).toEqual([0, READ]);
    expect(progress.at(-1)).toEqual([READ, READ]);
  });

  it('rejects an HTML export', async () => {
    const e = loadExport(memorySource({ [`${A}/likes/liked_posts.html`]: '<html>' }));
    await expect(e).rejects.toBeInstanceOf(ExportError);
    await expect(loadExport(memorySource({ [`${A}/likes/liked_posts.html`]: '<html>' }))).rejects.toMatchObject({ kind: 'html' });
  });

  it('rejects something that is not an Instagram export', async () => {
    await expect(loadExport(memorySource({ 'foo.json': '[]' }))).rejects.toMatchObject({ kind: 'not-instagram' });
  });
});
