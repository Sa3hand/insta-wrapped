import type { FollowsCard } from '../../stats/types';
import { formatDay } from '../../format';
import { Facts, HeroCount, n, Name, s, type View } from './parts';

const SHOWN = 5;

export function view(c: FollowsCard): View {
  const allTime = c.notFollowingBack !== undefined;
  const back = c.notFollowingBack ?? [];
  return {
    hero: (
      <HeroCount value={c.followed}>
        {s(c.followed, 'account')} you followed{c.newFollowers > 0 && <>, <mark>{n(c.newFollowers)} new {s(c.newFollowers, 'follower')}</mark></>}
      </HeroCount>
    ),
    body: (
      <>
        <Facts rows={[
          c.firstFollowed && [allTime ? 'First account you followed' : 'First follow this year',
            <><Name>{`@${c.firstFollowed.username}`}</Name>, {formatDay(c.firstFollowed.day)}</>],
        ]} />
        {c.showLess ? <p class="sticker no-tape chip tilt-l">You also told Instagram "show me less" <b>{n(c.showLess)}</b> {s(c.showLess, 'time')}.</p> : null}
        {back.length > 0 && (
          <p class="sticker no-tape chip tilt-r">
            {n(back.length)} {s(back.length, 'account')} you follow {back.length === 1 ? "doesn't" : "don't"} follow you back:{' '}
            {back.slice(0, SHOWN).map((u, i) => <span key={u}>{i > 0 && ', '}<Name>{`@${u}`}</Name></span>)}
            {back.length > SHOWN && ` and ${n(back.length - SHOWN)} more`}
          </p>
        )}
      </>
    ),
  };
}
