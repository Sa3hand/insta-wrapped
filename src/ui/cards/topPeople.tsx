import { TITLES } from '../../stats/deck';
import type { TopPeopleCard } from '../../stats/types';
import { CountUp } from '../motion';
import { HeroCount, HeroName, n, Name, Rows, s, type View } from './parts';

export function view(c: TopPeopleCard): View {
  const [top, ...rest] = c.people;
  const groups = c.groups.length > 0 && (
    <p class="sticker no-tape chip tilt-l">
      {c.groups.length === 1 ? 'Top group chat' : 'Top group chats'}:{' '}
      {c.groups.map((g, i) => <span key={i}>{i > 0 && ', '}<Name>{g.name}</Name> {n(g.sent)} sent</span>)}
    </p>
  );
  if (!top) return { hero: <HeroCount value={c.allSent}>messages you sent, all in group chats</HeroCount>, body: groups };
  return {
    hero: (
      <HeroName name={top.name}>
        <mark><CountUp value={top.sent} /> {s(top.sent, 'message')} from you</mark>, {n(top.total)} both ways
      </HeroName>
    ),
    body: <><Rows items={rest.map(p => ({ name: p.name, count: p.sent }))} from={2} unit={['sent', 'sent']} />{groups}</>,
  };
}

/** The guess game shown before the card is revealed. */
export function Guess({ choices, onReveal }: { choices: string[]; onReveal?(choice: string | null): void }) {
  return (
    <>
      <h2 class="label">{TITLES.topPeople}</h2>
      <h3 class="display guess-q">Who do you think is your #1?</h3>
      <div class="choices">
        {choices.map((name, i) => (
          <button key={i} type="button" class={`btn choice ${i % 2 ? 'tilt-r' : 'tilt-l'}`} onClick={() => onReveal?.(name)}>
            <span dir="auto">{name}</span>
          </button>
        ))}
      </div>
      <button type="button" class="btn skip" onClick={() => onReveal?.(null)}>Just show me</button>
      <p class="sticker no-tape note tilt-r">Pick one. Any answer shows your top 5.</p>
    </>
  );
}
