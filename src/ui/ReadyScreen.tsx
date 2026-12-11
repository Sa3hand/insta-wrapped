import { useEffect, useState } from 'preact/hooks';
import { pickTiles, tile } from '../stats/deck';
import type { Card } from '../stats/types';
import { periodLabel, type Period } from '../time';
import { Ambient } from './Ambient';
import { tileColor } from './cards';
import { play } from './sound';
import { SoundToggle } from './SoundToggle';
import { Problems, YearChoices } from './Years';

interface Props {
  username: string;
  cards: Card[];
  years: number[];
  period: Period;
  problems: string[];
  onPeriod(p: Period): void;
  onPlay(): void;
  onLoadAnother(): void;
}

/** About 8 seconds a card, rounded up to whole minutes. */
const minutes = (cards: number) => Math.max(1, Math.ceil((cards * 8) / 60));

/** "Your Wrapped is ready": a peek at three cards (values blurred), the year, and Play. */
export function ReadyScreen({ username, cards, years, period, problems, onPeriod, onPlay, onLoadAnother }: Props) {
  useEffect(() => play('thump'), []); // ready
  const label = periodLabel(period);
  const peek = pickTiles(cards, 3);
  const [why, setWhy] = useState(false);
  const quiet = cards.length > 0 && cards.length < 6; // the opener, type and roast come with any year
  return (
    <main class="page bg-night ready">
      <Ambient motif="ready" />
      {username && <span class="initial" aria-hidden="true">{[...username][0].toUpperCase()}</span>}
      <div class="ready-top">{username && <span class="handle" dir="ltr">@{username}</span>}<SoundToggle /></div>
      <p class="kicker">Your {label} on Instagram</p>
      {peek.length > 0 && (
        <div class="fan" aria-hidden="true">
          {peek.map(({ card }, i) => {
            const t = tile(card)!;
            return (
              <div key={card.kind} class={`fan-card bg-${tileColor(card.kind)} fan-${i}`}>
                <span class="fan-bars"><i /><i /><i /></span>
                <span class="fan-label">{t.label}</span>
                <span class="fan-value">{t.value}</span>
              </div>
            );
          })}
        </div>
      )}
      <h1 class="display ready-title">Your Wrapped is ready.</h1>
      {cards.length > 0 ? (
        <>
          <p class="lead">{quiet
            ? `A quiet year: ${cards.length} ${cards.length === 1 ? 'card' : 'cards'}. Quiet years count too.`
            : `${cards.length} cards about your ${label} on Instagram.`}</p>
          <p class="chip-row">
            <span class="soft-chip">about {minutes(cards.length)} min</span>
            <button type="button" class="soft-chip lock" aria-label="Offline" aria-expanded={why} onClick={() => setWhy(!why)}>🔒 Offline</button>
          </p>
          {why && <p class="sub">This page is blocked from the internet. Your export never leaves this device.</p>}
        </>
      ) : (
        <p class="lead">There's nothing to show for {label}. Pick another year.</p>
      )}
      <YearChoices years={years} period={period} onPeriod={onPeriod} />
      <Problems files={problems} />
      <div class="pick">
        {cards.length > 0 && (
          <button type="button" class="btn primary wide play" onClick={() => { play('whoosh'); onPlay(); }}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor" /></svg>Play my Wrapped
          </button>
        )}
        <button type="button" class="btn wide quiet" onClick={onLoadAnother}>Load another export</button>
      </div>
    </main>
  );
}
