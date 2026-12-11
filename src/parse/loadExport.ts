import type { ExportData, OwnMedia, Post, StoryKind } from '../model';
import { ACTIVITY, FILES, FOLLOWERS, INBOX, OWN_POSTS, POST_COMMENTS, STORY_FILES } from './files';
import { parseThreads } from './messages';
import {
  followName, isObj, labelValue, mapTimestamp, mapValue, mediaUris, num, records, recordHashtags, recordOwner, recordTs, recordUrl,
  secToMs, titled, type Obj,
} from './shapes';
import type { ExportSource } from './source';

export class ExportError extends Error {
  constructor(public kind: 'html' | 'not-instagram') {
    super(kind === 'html'
      ? 'This export is HTML. Request a new one and choose JSON.'
      : "This doesn't look like an Instagram export. Drop the .zip file Instagram sent you.");
    this.name = 'ExportError';
  }
}

/** single: a one-record file (personal info, signup) that adds to no list, so it isn't checked for records. */
type Job = { path: string; apply: (json: unknown) => void; single?: true };

/** True when a file holds something: a non-empty list, or a wrapper with any non-empty value. */
function hasContent(json: unknown): boolean {
  if (Array.isArray(json)) return json.length > 0;
  if (!isObj(json)) return false;
  return Object.values(json).some(v => (Array.isArray(v) ? v.length > 0 : isObj(v) ? Object.keys(v).length > 0 : v !== null && v !== ''));
}

const fileName = (path: string) => path.slice(path.lastIndexOf('/') + 1);
const byTs = <T extends { ts: number }>(a: T, b: T) => a.ts - b.ts;
const isVideo = (path: string) => /\.(mp4|mov)$/i.test(path);

function postOf(rec: Obj): Post | null {
  const ts = recordTs(rec);
  if (ts === undefined) return null;
  const url = recordUrl(rec);
  const owner = recordOwner(rec);
  return { ts: secToMs(ts), url, isReel: url.includes('/reel/'), ...(owner ? { owner } : {}), hashtags: recordHashtags(rec) };
}

export async function loadExport(
  src: ExportSource,
  /** stage: your activity files first, then your message threads. */
  onProgress?: (done: number, total: number, stage: 'activity' | 'messages') => void,
): Promise<ExportData> {
  const present = new Set(src.paths);
  if (!src.paths.some(p => p.startsWith(ACTIVITY))) throw new ExportError('not-instagram');
  const activity = src.paths.filter(p => p.startsWith(ACTIVITY));
  if (activity.some(p => p.endsWith('.html')) && !activity.some(p => p.endsWith('.json'))) throw new ExportError('html');

  const d: ExportData = {
    username: '', me: '', likes: [], saves: [], comments: [], threads: [], storyInteractions: [], storiesViewed: [],
    videosWatched: [], notInterested: [], ownMedia: [], following: [], followers: [], collections: [],
    firstTs: 0, exportTs: 0, problems: [],
  };
  let signupMs: number | undefined;
  let personalName: string | undefined;

  const posts = (into: Post[]) => (json: unknown) => {
    for (const r of records(json)) { const p = postOf(r); if (p) into.push(p); }
  };
  const viewed = (into: ExportData['storiesViewed']) => (json: unknown) => {
    for (const r of records(json)) {
      const p = postOf(r);
      if (p) into.push({ ts: p.ts, url: p.url, ...(p.owner ? { owner: p.owner } : {}) });
    }
  };
  const comments = (json: unknown) => {
    for (const r of records(json)) {
      const ts = mapTimestamp(r, 'Time') ?? recordTs(r);
      const owner = mapValue(r, 'Media Owner');
      if (ts !== undefined) d.comments.push({ ts: secToMs(ts), ...(owner ? { owner } : {}) });
    }
  };
  const stories = (kind: StoryKind) => (json: unknown) => {
    for (const r of records(json)) {
      const ts = recordTs(r);
      const owner = recordOwner(r);
      if (ts !== undefined) d.storyInteractions.push({ ts: secToMs(ts), kind, ...(owner ? { owner } : {}) });
    }
  };
  const follows = (into: ExportData['following']) => (json: unknown) => {
    for (const r of records(json)) {
      const ts = recordTs(r);
      const username = followName(r);
      if (ts !== undefined && username) into.push({ ts: secToMs(ts), username });
    }
  };
  const media = (kind: OwnMedia['kind']) => (json: unknown) => {
    for (const r of records(json)) {
      // a story record is the media itself; a post record holds its media (one entry per post)
      const first = kind === 'story' ? { uri: typeof r.uri === 'string' ? r.uri : '', ts: num(r.creation_timestamp) } : mediaUris(r)[0];
      const ts = (kind === 'post' ? recordTs(r) : undefined) ?? first?.ts;
      if (!first?.uri || ts === undefined) continue;
      d.ownMedia.push({ ts: secToMs(ts), kind, path: first.uri, media: isVideo(first.uri) ? 'video' : 'image', available: present.has(first.uri) });
    }
  };

  const known: Job[] = [
    { path: FILES.likes, apply: posts(d.likes) },
    { path: FILES.saves, apply: posts(d.saves) },
    { path: FILES.collections, apply: json => {
      for (const r of records(json)) {
        const name = labelValue(r, 'Name');
        if (name) d.collections.push({ name, count: titled(r, 'Media').length });
      }
    } },
    ...src.paths.filter(p => POST_COMMENTS.test(p)).sort().map(path => ({ path, apply: comments })),
    { path: FILES.reelsComments, apply: comments },
    ...STORY_FILES.map(([kind, path]) => ({ path, apply: stories(kind) })),
    { path: FILES.storiesViewed, apply: viewed(d.storiesViewed) },
    { path: FILES.videosWatched, apply: viewed(d.videosWatched) },
    { path: FILES.notInterested, apply: json => {
      for (const r of records(json)) { const ts = recordTs(r); if (ts !== undefined) d.notInterested.push(secToMs(ts)); }
    } },
    { path: FILES.ownStories, apply: media('story') },
    ...src.paths.filter(p => OWN_POSTS.test(p)).sort().map(path => ({ path, apply: media('post') })),
    { path: FILES.following, apply: follows(d.following) },
    ...src.paths.filter(p => FOLLOWERS.test(p)).sort().map(path => ({ path, apply: follows(d.followers) })),
    { path: FILES.personal, single: true, apply: json => {
      const rec = records(json)[0] ?? {};
      d.username = mapValue(rec, 'Username') ?? '';
      personalName = mapValue(rec, 'Name') || undefined;
    } },
    { path: FILES.signup, single: true, apply: json => {
      const ts = mapTimestamp(records(json)[0] ?? {}, 'Time');
      if (ts) signupMs = secToMs(ts);
    } },
  ];
  const jobs = known.filter(j => present.has(j.path));

  const total = jobs.length + src.paths.filter(p => INBOX.test(p)).length;
  let done = 0;
  onProgress?.(0, total, 'activity');
  const size = () => d.likes.length + d.saves.length + d.comments.length + d.storyInteractions.length + d.storiesViewed.length
    + d.videosWatched.length + d.notInterested.length + d.ownMedia.length + d.following.length + d.followers.length + d.collections.length;
  for (const job of jobs) {
    try {
      const json: unknown = JSON.parse(await src.readText(job.path));
      const before = size();
      job.apply(json);
      // Instagram changes its shapes: a file with content that gave nothing is noted, not silently dropped.
      if (!job.single && size() === before && hasContent(json)) d.problems.push(fileName(job.path));
    } catch {
      d.problems.push(fileName(job.path));
    }
    onProgress?.(++done, total, 'activity');
  }

  const parsed = await parseThreads(src, personalName, (path, ok) => {
    if (!ok) d.problems.push(path.slice('your_instagram_activity/messages/'.length));
    onProgress?.(++done, total, 'messages');
  }, d.username || undefined);
  d.threads = parsed.threads;
  d.me = parsed.me || personalName || d.username;

  for (const list of [d.likes, d.saves, d.comments, d.storyInteractions, d.storiesViewed, d.videosWatched, d.ownMedia, d.following, d.followers]) {
    (list as { ts: number }[]).sort(byTs);
  }
  d.notInterested.sort((a, b) => a - b);

  let min = Infinity, max = -Infinity;
  const see = (t: number) => { if (t < min) min = t; if (t > max) max = t; };
  for (const list of [d.likes, d.saves, d.comments, d.storyInteractions, d.storiesViewed, d.videosWatched, d.ownMedia, d.following, d.followers]) {
    for (const x of list as { ts: number }[]) see(x.ts);
  }
  d.notInterested.forEach(see);
  for (const t of d.threads) for (const m of t.messages) see(m.ts);
  const now = Date.now();
  d.exportTs = max === -Infinity ? now : Math.min(max, now);
  d.firstTs = signupMs ?? (min === Infinity ? d.exportTs : min);
  return d;
}
