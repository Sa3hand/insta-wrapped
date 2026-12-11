import type { ExportSource } from '../../parse/source';
import { t } from '../../i18n';
import { title } from '../../stats/deck';
import type { Card, CardKind } from '../../stats/types';
import { view as calls } from './calls';
import { view as clock } from './clock';
import { view as comments } from './comments';
import { view as emoji } from './emoji';
import { view as follows } from './follows';
import { view as friendship } from './friendship';
import { view as mostLiked } from './mostLiked';
import { view as odds } from './odds';
import { view as talk } from './talk';
import { view as together } from './together';
import { view as opener } from './opener';
import { view as notInterested } from './notInterested';
import { view as ownMedia } from './ownMedia';
import type { Ctx, View } from './parts';
import { view as reelBuddies } from './reelBuddies';
import { view as reelPace } from './reelPace';
import { view as replySpeed } from './replySpeed';
import { view as roast } from './roast';
import { view as saves } from './saves';
import { view as stories } from './stories';
import { view as topics } from './topics';
import { Guess, view as topPeople } from './topPeople';
import { view as type } from './type';
import { view as topWords } from './topWords';
import { view as words } from './words';
import { view as years } from './years';

const VIEWS: { [K in CardKind]: (c: Extract<Card, { kind: K }>, ctx: Ctx) => View } = {
  opener, odds, talk, together, mostLiked, topPeople, reelBuddies, replySpeed, calls, emoji, words, topWords, friendship, years, reelPace, clock,
  topics, saves, comments, notInterested, stories, ownMedia, follows, type, roast,
};

/**
 * Each kind keeps its colour in every period (docs/look.md). The six the final page shows first
 * (mostLiked, topPeople, reelPace, clock, saves, follows) each have a different one.
 */
/** Card backgrounds: deep tones that are easy to look at for a whole deck (also the phone's browser bar). */
export const HEX = { light: '#FBF1DA', blush: '#FFC9AE', air: '#5EC2F0', night: '#120F1F', red: '#C42A51', yellow: '#0E7A5F', sky: '#1A6FB5', violet: '#6D33D6', peach: '#B8430F', cream: '#2E2A4A' } as const;

/** Detail cards keep the earlier left-aligned layout with white stickers; statement cards are centred. */
export const CLASSIC = new Set<CardKind>(['replySpeed', 'calls', 'words', 'friendship', 'years', 'reelPace', 'stories', 'ownMedia', 'follows', 'notInterested']);

export const COLOR: Record<CardKind, keyof typeof HEX> = {
  opener: 'red', odds: 'light', talk: 'light', together: 'peach', mostLiked: 'violet', comments: 'red', calls: 'red', roast: 'red',
  topPeople: 'yellow', words: 'yellow', years: 'yellow',
  reelPace: 'night', reelBuddies: 'blush', stories: 'air', topWords: 'sky',
  clock: 'light', replySpeed: 'violet', type: 'violet', notInterested: 'violet',
  saves: 'peach', emoji: 'peach', topics: 'peach', friendship: 'peach',
  follows: 'cream', ownMedia: 'cream',
};

export interface CardViewProps {
  card: Card;
  source?: ExportSource;
  /** False only while the top-5 guess game is waiting for an answer. */
  revealed?: boolean;
  choices?: string[] | null;
  /** The guess result ("You knew it.", "It's …."), shown in place of the fun fact. */
  result?: string;
  onReveal?(choice: string | null): void;
}

/** A card's title, hero, stickers and note: everything under the top line. */
export function CardView({ card, source, revealed = true, choices, result, onReveal }: CardViewProps) {
  if (card.kind === 'topPeople' && !revealed && choices) return <Guess choices={choices} onReveal={onReveal} />;
  const v = (VIEWS[card.kind] as (c: Card, ctx: Ctx) => View)(card, { source });
  const roast = !result && card.roast;
  const note = result || card.roast || card.fact;
  return (
    <>
      <h2 class="label">{title(card.kind)}</h2>
      {v.hero}
      {card.delta && <p class="sticker no-tape chip tilt-l num">{card.delta}</p>}
      {v.body}
      {note && <p class={`sticker no-tape note tilt-r${roast ? ' roasted' : ''}`}><span class="says">{t(roast ? 'deck.roast' : 'deck.sideNote')}</span><span>{note}</span></p>}
    </>
  );
}

/** The final page's tiles and the ready-screen fan keep six bright colours, one per usual tile. */
const TILE: Partial<Record<CardKind, 'red' | 'yellow' | 'sky' | 'violet' | 'peach' | 'cream'>> = {
  mostLiked: 'violet', topPeople: 'yellow', reelPace: 'sky', clock: 'red', saves: 'peach', follows: 'cream',
  reelBuddies: 'sky', stories: 'sky',
};
const BRIGHT = new Set(['red', 'yellow', 'sky', 'violet', 'peach', 'cream']);
export function tileColor(kind: CardKind): string {
  return TILE[kind] ?? (BRIGHT.has(COLOR[kind]) ? COLOR[kind] : 'cream');
}
