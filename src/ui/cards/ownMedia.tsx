import { useContext, useEffect, useState } from 'preact/hooks';
import type { OwnMedia } from '../../model';
import type { ExportSource } from '../../parse/source';
import type { OwnMediaCard } from '../../stats/types';
import { localDayKey } from '../../time';
import { formatDay } from '../../format';
import { mediaUrl } from '../media';
import { reducedMotion, Still } from '../motion';
import { HeroCount, n, s, type Ctx, type View } from './parts';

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
  const alt = `Your ${item.kind} from ${formatDay(localDayKey(item.ts))}`;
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
        {[
          c.stories.length > 0 && `${n(c.stories.length)} ${s(c.stories.length, 'story', 'stories')}`,
          c.posts.length > 0 && `${n(c.posts.length)} ${s(c.posts.length, 'post')}`,
        ].filter(Boolean).join(' and ')} you shared
      </HeroCount>
    ),
    body: tiles.length && source
      ? <ul class="collage">{tiles.map((m, i) => <Tile key={m.path} item={m} source={source} tilt={i % 2 ? 'tilt-r' : 'tilt-l'} />)}</ul>
      : <p class="meta">This export has no photo or video files, so only the counts show.</p>,
  };
}
