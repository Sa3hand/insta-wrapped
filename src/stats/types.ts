import type { OwnMedia, StoryKind } from '../model';
import type { Ranked } from './rank';

export interface MostLikedCard { kind: 'mostLiked'; top: Ranked; total: number }
export interface ReelPaceCard {
  kind: 'reelPace'; reelsLiked: number; reelsSaved: number; reelsSent: number;
  perDay: number; busiestDay: { day: string; count: number }; busiestMonth: { month: string; count: number };
  watchNote?: { days: number; reels: number; from: string; to: string };
}
export interface TopicsCard { kind: 'topics'; top: Ranked }
export interface TalkCard { kind: 'talk'; reply: ReplySpeedCard; words: WordsCard }
export interface TogetherCard { kind: 'together'; friendship: FriendshipCard; calls: CallsCard }
export interface OddsCard { kind: 'odds'; tiles: { icon: string; value: number; label: string }[] }
export interface OpenerCard {
  kind: 'opener'; total: number; perDay: number; likes: number; messages: number;
  /** The most days in a row with something you did: a like, save, comment, story reaction or message. */
  streak: number;
}
export interface SavesCard { kind: 'saves'; total: number; topAccounts: Ranked; collections?: Ranked }
export interface CommentsCard { kind: 'comments'; total: number; withOwner: number; topAccounts: Ranked }
export interface NotInterestedCard { kind: 'notInterested'; total: number }

export interface TopPeopleCard {
  kind: 'topPeople'; people: { threadId: string; name: string; sent: number; total: number }[];
  groups: { name: string; sent: number }[]; allSent: number;
}
export interface ReelBuddiesCard { kind: 'reelBuddies'; top: Ranked }
export interface ReplySpeedCard {
  kind: 'replySpeed'; yourMedianSec: number;
  fastest?: { name: string; medianSec: number }; slowest?: { name: string; medianSec: number };
}
export interface CallsCard { kind: 'calls'; count: number; missed: number; totalSec: number; longest: { name: string; sec: number } }
export interface EmojiCard { kind: 'emoji'; topEmoji: Ranked; emojiTotal: number; topReactions: Ranked; reactionTotal: number }
export interface FriendshipCard {
  kind: 'friendship'; people: { name: string; firstMessage: string; longestStreak: number }[];
  firstLike?: { day: string; name: string }; firstSent?: { day: string; name: string };
}
export interface TopWordsCard { kind: 'topWords'; top: Ranked }
export interface WordsCard { kind: 'words'; total: number; perMessage: number; compare: string }
export interface YearsCard { kind: 'years'; years: { year: number; name: string; sent: number }[] }

export interface ClockCard { kind: 'clock'; hours: number[]; peakHour: number; quietHour: number } // hours.length === 24
export interface StoriesCard {
  kind: 'stories'; totals: Record<StoryKind, number>; total: number; topAccounts: Ranked;
  watched?: { top: Ranked; from: string; to: string };
}
export interface OwnMediaCard { kind: 'ownMedia'; stories: OwnMedia[]; posts: OwnMedia[] }
export interface FollowsCard {
  kind: 'follows'; followed: number; firstFollowed?: { username: string; day: string };
  newFollowers: number; notFollowingBack?: string[];
  /** How often you told Instagram to show you less, when there's a follows card to carry it. */
  showLess?: number;
}

/** pct: how far toward `left`, 0–100, from real counts. */
export interface TypeAxis { left: string; right: string; pct: number }
export interface TypeCard { kind: 'type'; name: string; line: string; axes?: TypeAxis[]; code?: string }
export interface RoastCard { kind: 'roast'; lines: string[] }

export type Card = (
  | OpenerCard | OddsCard | TalkCard | TogetherCard | MostLikedCard | TopPeopleCard | ReelBuddiesCard | ReplySpeedCard | CallsCard | EmojiCard | WordsCard | TopWordsCard | FriendshipCard
  | YearsCard | ReelPaceCard | ClockCard | TopicsCard | SavesCard | CommentsCard | NotInterestedCard | StoriesCard
  | OwnMediaCard | FollowsCard | TypeCard | RoastCard
) & { delta?: string; fact?: string; /** a roast line about this card, shown in place of the fact */ roast?: string };

export type CardKind = Card['kind'];
