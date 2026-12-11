/** Everything the app knows about one export, normalised. All timestamps are milliseconds. */
export interface Post { ts: number; url: string; isReel: boolean; owner?: string; hashtags: string[] } // likes & saves
export interface Comment { ts: number; owner?: string }
export type StoryKind = 'poll' | 'quiz' | 'question' | 'slider' | 'like' | 'sticker';
export interface StoryInteraction { ts: number; kind: StoryKind; owner?: string }
export interface Viewed { ts: number; url: string; owner?: string }
export interface OwnMedia { ts: number; kind: 'story' | 'post'; path: string; media: 'image' | 'video'; available: boolean }
export interface Follow { ts: number; username: string }
export interface Collection { name: string; count: number }
export interface Message {
  ts: number; sender: string; mine: boolean; text?: string; shareLink?: string;
  reactions: { emoji: string; actor: string }[]; callSeconds?: number; hasMedia?: boolean;
}
export interface Thread { id: string; title: string; participants: string[]; isGroup: boolean; messages: Message[] } // ascending ts
export interface ExportData {
  username: string; me: string;
  likes: Post[]; saves: Post[]; comments: Comment[]; threads: Thread[];
  storyInteractions: StoryInteraction[]; storiesViewed: Viewed[]; videosWatched: Viewed[];
  notInterested: number[]; ownMedia: OwnMedia[]; following: Follow[]; followers: Follow[];
  collections: Collection[]; firstTs: number; exportTs: number; problems: string[];
}
