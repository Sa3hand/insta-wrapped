import type { StoryKind } from '../model';

/** Where each part of an export lives, relative to its root. Exact paths: the Threads app reuses some file names. */
const A = 'your_instagram_activity';

export const ACTIVITY = `${A}/`;

export const FILES = {
  likes: `${A}/likes/liked_posts.json`,
  saves: `${A}/saved/saved_posts.json`,
  collections: `${A}/saved/saved_collections.json`,
  reelsComments: `${A}/comments/reels_comments.json`,
  storiesViewed: `${A}/story_interactions/stories_viewed.json`,
  videosWatched: 'ads_information/ads_and_topics/videos_watched.json',
  notInterested: "ads_information/ads_and_topics/posts_you're_not_interested_in.json",
  ownStories: `${A}/media/stories.json`,
  following: 'connections/followers_and_following/following.json',
  personal: 'personal_information/personal_information/personal_information.json',
  signup: 'security_and_login_information/login_and_profile_creation/signup_details.json',
} as const;

export const STORY_FILES: [StoryKind, string][] = [
  ['poll', `${A}/story_interactions/polls.json`],
  ['quiz', `${A}/story_interactions/quizzes.json`],
  ['question', `${A}/story_interactions/questions.json`],
  ['slider', `${A}/story_interactions/emoji_sliders.json`],
  ['like', `${A}/story_interactions/story_likes.json`],
  ['sticker', `${A}/story_interactions/story_reaction_sticker_reactions.json`],
];

export const POST_COMMENTS = /^your_instagram_activity\/comments\/post_comments_\d+\.json$/;
export const OWN_POSTS = /^your_instagram_activity\/media\/posts(_\d+)?\.json$/;
export const FOLLOWERS = /^connections\/followers_and_following\/followers_\d+\.json$/;
/** Only the inbox: message requests and broadcast channels are never read. */
export const INBOX = /^your_instagram_activity\/messages\/inbox\/([^/]+)\/message_\d+\.json$/;
