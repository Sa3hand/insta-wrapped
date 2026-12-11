import type { Card, CardKind } from '../stats/types';

/** What drifts behind each card. Calm, no hours, nothing that mocks. */
const MOTIFS: Record<CardKind | 'ready', string[]> = {
  opener: ['❤️', '♥', '💗', '💖', '💕', '♥', '💘', '❤️'], talk: ['💬', '⚡', '✍️'], together: ['🔥', '📞', '🤝'], odds: ['🧾', '✨', '🧾'], mostLiked: ['♥', '❤️', '♥', '💗'], topPeople: ['💬', '✉️', '💬'], reelBuddies: ['🎞️', '▶', '🔁'], replySpeed: ['⚡', '💬', '⚡'],
  calls: ['📞', '〰', '📞'], emoji: ['✨'], words: ['✍️', 'Aa', '…'], topWords: ['💬', 'Aa', '🗯️'], friendship: ['🔥', '🤝', '✨'], years: ['✨', '⭐', '📅'],
  reelPace: ['▶', '🎞️', '▶'], clock: ['⏱️', '●', '◌'], topics: ['#', '#', '🏷️'], saves: ['🔖', '📌', '🔖'], comments: ['💬', '🗨️', '💬'],
  notInterested: ['🙈', '✋', '🙈'], stories: ['◯', '⭕', '✨'], ownMedia: ['📸', '🖼️', '✨'], follows: ['➕', '👋', '➕'],
  type: ['✨', '⭐', '💫'], roast: ['🔥', '🌶️', '🔥'], ready: ['✨', '♥', '▶', '⭐'],
};

const COUNT = 14;

/** The motif for a card: its kind's symbols, plus the person's own top emoji on the emoji card. */
export function motifFor(card: Card): string[] {
  if (card.kind === 'emoji') {
    const top = card.topEmoji[0]?.name ?? card.topReactions[0]?.name;
    return top ? [top, top, '✨'] : MOTIFS.emoji;
  }
  return MOTIFS[card.kind];
}

/** A fixed-seed spread, so the layer looks the same each time and tests stay stable. */
function spread(seed: string) {
  let h = [...seed].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  return () => ((h = (h * 1103515245 + 12345) >>> 0) / 2 ** 32);
}

/** Symbols drifting up behind a screen. Decorative: hidden from screen readers, gone under reduced motion. */
export function Ambient({ motif, symbols, count = COUNT }: { motif: string; symbols?: string[]; count?: number }) {
  const list = symbols ?? MOTIFS[motif as keyof typeof MOTIFS] ?? MOTIFS.ready;
  const rnd = spread(motif + list.join(''));
  return (
    <div class="ambient" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => {
        const dur = 9 + rnd() * 7;
        return (
          <span key={i} style={{
            '--x': `${Math.round(rnd() * 92)}%`, '--s': `${Math.round(18 + rnd() * 22)}px`, '--dur': `${dur.toFixed(1)}s`,
            '--delay': `${(-rnd() * dur).toFixed(1)}s`, '--r': `${Math.round(rnd() * 70 - 35)}deg`,
          }}>{list[i % list.length]}</span>
        );
      })}
    </div>
  );
}

/** Your own top hashtags, tiled faintly behind the topics card. They come from your likes, never from messages. */
export function Wallpaper({ words }: { words: string[] }) {
  const line = Array.from({ length: 6 }, () => words).flat().join('   ');
  return (
    <div class="wallpaper" aria-hidden="true">
      {Array.from({ length: 16 }, (_, i) => <p key={i} dir="auto" style={{ '--o': `${(i % 3) * -48}px` }}>{line}</p>)}
    </div>
  );
}
