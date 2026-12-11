import { title } from '../../stats/deck';
import type { TopPeopleCard } from '../../stats/types';
import { CountUp } from '../motion';
import { HeroCount, HeroName, n, Name, rich, Rows, t, type View } from './parts';

export function view(c: TopPeopleCard): View {
  const [top, ...rest] = c.people;
  const groups = c.groups.length > 0 && (
    <p class="sticker no-tape chip tilt-l">
      {rich('topPeople.group', {
        list: c.groups.map((g, i) => <span key={i}>{i > 0 && t('list.comma')}{rich('topPeople.groupItem', { name: <Name>{g.name}</Name>, n: n(g.sent) })}</span>),
      }, c.groups.length)}
    </p>
  );
  if (!top) return { hero: <HeroCount value={c.allSent}>{t('topPeople.groupsOnly')}</HeroCount>, body: groups };
  return {
    hero: (
      <HeroName name={top.name}>
        {rich('topPeople.lead', { n: <CountUp value={top.sent} />, total: n(top.total) }, top.sent)}
      </HeroName>
    ),
    body: <><Rows items={rest.map(p => ({ name: p.name, count: p.sent }))} from={2} unit="unit.sent" />{groups}</>,
  };
}

/** The guess game shown before the card is revealed. */
export function Guess({ choices, onReveal }: { choices: string[]; onReveal?(choice: string | null): void }) {
  return (
    <>
      <h2 class="label">{title('topPeople')}</h2>
      <h3 class="display guess-q">{t('topPeople.guess')}</h3>
      <div class="choices">
        {choices.map((name, i) => (
          <button key={i} type="button" class={`btn choice ${i % 2 ? 'tilt-r' : 'tilt-l'}`} onClick={() => onReveal?.(name)}>
            <span dir="auto">{name}</span>
          </button>
        ))}
      </div>
      <button type="button" class="btn skip" onClick={() => onReveal?.(null)}>{t('topPeople.skip')}</button>
      <p class="sticker no-tape note tilt-r">{t('topPeople.pick')}</p>
    </>
  );
}
