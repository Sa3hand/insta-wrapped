import type { FriendshipCard } from '../../stats/types';
import { formatDay } from '../../format';
import { HeroName, n, Name, rich, t, type View } from './parts';

export function view(c: FriendshipCard): View {
  const [top, ...rest] = c.people;
  return {
    hero: <HeroName name={top.name}>{rich('friendship.lead', { date: formatDay(top.firstMessage) })}</HeroName>,
    body: (
      <>
        <p class="sticker no-tape chip tilt-l">{t('friendship.streak', { n: n(top.longestStreak) }, top.longestStreak)}</p>
        {rest.length > 0 && (
          <ol class="sticker rows tilt-r" start={2}>
            {rest.map((p, i) => (
              <li key={i}>
                <span class="rank" aria-hidden="true">{i + 2}</span>
                <span class="name"><span dir="auto">{p.name}</span><span class="meta-line">{t('friendship.since', { date: formatDay(p.firstMessage) })}</span></span>
                <span class="count"><b>{n(p.longestStreak)}</b><span>{t('friendship.inARow', {}, p.longestStreak)}</span></span>
              </li>
            ))}
          </ol>
        )}
        {c.firstLike && (
          <p class="sticker no-tape chip tilt-r">{rich('friendship.firstLike', { name: <Name>{c.firstLike.name}</Name>, date: formatDay(c.firstLike.day) })}</p>
        )}
        {c.firstSent && (
          <p class="sticker no-tape chip tilt-l">{rich('friendship.firstSent', { name: <Name>{c.firstSent.name}</Name>, date: formatDay(c.firstSent.day) })}</p>
        )}
      </>
    ),
  };
}
