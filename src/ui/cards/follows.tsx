import type { FollowsCard } from '../../stats/types';
import { formatDay } from '../../format';
import { Facts, HeroCount, n, Name, rich, t, type View } from './parts';

const SHOWN = 5;

export function view(c: FollowsCard): View {
  const allTime = c.notFollowingBack !== undefined;
  const back = c.notFollowingBack ?? [];
  return {
    hero: (
      <HeroCount value={c.followed}>
        {t('follows.lead', {}, c.followed)}
        {c.newFollowers > 0 && <>{t('list.comma')}{rich('follows.newFollowers', { n: n(c.newFollowers) }, c.newFollowers)}</>}
      </HeroCount>
    ),
    body: (
      <>
        <Facts rows={[
          c.firstFollowed && [t(allTime ? 'follows.firstAll' : 'follows.firstYear'),
            <><Name>{`@${c.firstFollowed.username}`}</Name>{t('list.comma')}{formatDay(c.firstFollowed.day)}</>],
        ]} />
        {c.showLess ? <p class="sticker no-tape chip tilt-l">{rich('follows.showLess', { n: n(c.showLess) }, c.showLess)}</p> : null}
        {back.length > 0 && (
          <p class="sticker no-tape chip tilt-r">
            {rich('follows.notBack', {
              n: n(back.length),
              list: <>
                {back.slice(0, SHOWN).map((u, i) => <span key={u}>{i > 0 && t('list.comma')}<Name>{`@${u}`}</Name></span>)}
                {back.length > SHOWN && t('follows.more', { n: n(back.length - SHOWN) })}
              </>,
            }, back.length)}
          </p>
        )}
      </>
    ),
  };
}
