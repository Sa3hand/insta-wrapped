import { useContext, useEffect, useState } from 'preact/hooks';
import type { OwnMedia } from '../../model';
import type { ExportSource } from '../../parse/source';
import type { OwnMediaCard } from '../../stats/types';
import { localDayKey } from '../../time';
import { formatDay } from '../../format';
import { mediaUrl } from '../media';
import { reducedMotion, Still } from '../motion';
import { HeroCount, joinList, n, t, type Ctx, type View } from './parts';

const TILES = 6;

/** Up to k items spread evenly over the list, oldest first. */
function spread<T>(list: T[], k: number): T[] {
  if (list.length <= k) return list;
  return Array.from({ length: k }, (_, i) => list[Math.round((i * (list.length - 1)) / (k - 1))]);
}

function Tile({ item, source, tilt }: { item: OwnMedia; source: ExportSource; tilt: string }) {
  const [url, setUrl] = useState<string>();
  const still = useContext(Still); // laid out for a saved image: load now, hold the first frame
  useEffect(() => {
    let live = true;
    mediaUrl(source, item.path).then(u => { if (live) setUrl(u); }, () => {});
    return () => { live = false; };
  }, [source, item.path]);
  const alt = t(item.kind === 'story' ? 'ownMedia.altStory' : 'ownMedia.altPost', { date: formatDay(localDayKey(item.ts)) });
  return (
    <li class={`tile ${tilt}`}>
      {url && (item.media === 'video'
        ? <video src={url} muted loop playsInline preload={still ? 'auto' : undefined} autoPlay={!still && !reducedMotion()} aria-label={alt} />
        : <img src={url} alt={alt} loading={still ? 'eager' : 'lazy'} decoding="async" />)}
    </li>
  );
}

export function view(c: OwnMediaCard, ctx: Ctx): View {
  const all = [...c.stories, ...c.posts].sort((a, b) => a.ts - b.ts);
  const source = ctx.source;
  const tiles = source ? spread(all.filter(m => m.available), TILES) : [];
  return {
    hero: (
      <HeroCount value={all.length}>
        {t('ownMedia.lead', { list: joinList([
          c.stories.length > 0 && t('ownMedia.stories', { n: n(c.stories.length) }, c.stories.length),
          c.posts.length > 0 && t('ownMedia.posts', { n: n(c.posts.length) }, c.posts.length),
        ].filter((x): x is string => Boolean(x))) })}
      </HeroCount>
    ),
    body: tiles.length && source
      ? <ul class="collage">{tiles.map((m, i) => <Tile key={m.path} item={m} source={source} tilt={i % 2 ? 'tilt-r' : 'tilt-l'} />)}</ul>
      : <p class="meta">{t('ownMedia.none')}</p>,
  };
}
