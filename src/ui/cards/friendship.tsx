import type { FriendshipCard } from '../../stats/types';
import { formatDay } from '../../format';
import { HeroName, n, Name, s, type View } from './parts';

export function view(c: FriendshipCard): View {
  const [top, ...rest] = c.people;
  return {
    hero: <HeroName name={top.name}>You two have been talking since <mark>{formatDay(top.firstMessage)}</mark>.</HeroName>,
    body: (
      <>
        <p class="sticker no-tape chip tilt-l">Longest streak: {n(top.longestStreak)} {s(top.longestStreak, 'day')}</p>
        {rest.length > 0 && (
          <ol class="sticker rows tilt-r" start={2}>
            {rest.map((p, i) => (
              <li key={i}>
                <span class="rank" aria-hidden="true">{i + 2}</span>
                <span class="name"><span dir="auto">{p.name}</span><span class="meta-line">since {formatDay(p.firstMessage)}</span></span>
                <span class="count"><b>{n(p.longestStreak)}</b><span>{s(p.longestStreak, 'day')} in a row</span></span>
              </li>
            ))}
          </ol>
        )}
        {c.firstLike && (
          <p class="sticker no-tape chip tilt-r">Earliest like Instagram still has: <Name>{c.firstLike.name}</Name>, {formatDay(c.firstLike.day)}</p>
        )}
        {c.firstSent && (
          <p class="sticker no-tape chip tilt-l">First message you sent: to <Name>{c.firstSent.name}</Name>, {formatDay(c.firstSent.day)}</p>
        )}
      </>
    ),
  };
}
