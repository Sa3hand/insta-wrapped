import type { ExportData, Message, Post } from '../../src/model';

/** A moment in the tests' local time zone (Asia/Baghdad), month 1-based. */
export const local = (y: number, m: number, d: number, h = 12, min = 0, s = 0): number => new Date(y, m - 1, d, h, min, s).getTime();

export function makeData(partial: Partial<ExportData> = {}): ExportData {
  return {
    username: 'test.user', me: 'Me',
    likes: [], saves: [], comments: [], threads: [], storyInteractions: [], storiesViewed: [], videosWatched: [],
    notInterested: [], ownMedia: [], following: [], followers: [], collections: [],
    firstTs: Date.UTC(2019, 6, 9, 12), exportTs: Date.UTC(2026, 11, 10, 12), problems: [],
    ...partial,
  };
}

export const post = (ts: number, url: string, owner?: string, hashtags: string[] = []): Post =>
  ({ ts, url, isReel: url.includes('/reel/'), ...(owner ? { owner } : {}), hashtags });

export const msg = (ts: number, sender: string, extra: Partial<Message> = {}): Message =>
  ({ ts, sender, mine: sender === 'Me', reactions: [], ...extra });
