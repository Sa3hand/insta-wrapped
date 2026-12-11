import { pickTiles, tile } from '../stats/deck';
import type { Card } from '../stats/types';
import type { Period } from '../time';
import { tileColor } from './cards';
import { isRtl, t } from '../i18n';
import { periodLabel } from '../time';
import { siteAddress } from './share';

interface Props {
  cards: Card[];
  username: string;
  period: Period;
  onOpen?(index: number): void;
  /** Laid out for a saved image: story height, tiles not focusable. */
  shot?: boolean;
}

/** The final page's card: who, which period, your type and six tiles. The same card is saved as one image. */
export function Wrapped({ cards, username, period, onOpen, shot }: Props) {
  const type = cards.find(c => c.kind === 'type');
  const site = siteAddress(location);
  return (
    <article class={`wrapped bg-night${shot ? ' shot' : ''}`}>
      <header class="wrapped-top">
        {username && <span class="handle" dir="ltr">@{username}</span>}
        <h1 class="pill">{t('final.pill', { period: periodLabel(period) })}</h1>
      </header>
      {type?.kind === 'type' && (
        <div class="wrapped-type">
          <p class="kicker">{t('final.type')}</p>
          <p class="display type-name">{type.name}</p>
          <p class="type-line">{type.line}</p>
        </div>
      )}
      <ul class="wrapped-tiles">
        {pickTiles(cards).map(({ index, card }) => {
          const x = tile(card)!;
          const len = [...x.value.replace(/[\u2066-\u2069]/g, '')].length; // names need a smaller size than numbers
          const size = len > 12 ? ' xlong' : len > 6 ? ' long' : '';
          return (
            <li key={index}>
              <button type="button" class={`wtile bg-${tileColor(card.kind)}`} tabIndex={shot ? -1 : undefined} onClick={e => { (e.currentTarget as HTMLElement).style.viewTransitionName = 'card'; onOpen?.(index); }}>
                <span class="wtile-label">{x.label}</span>
                <span class={`wtile-value display${size}`} dir={isRtl() ? 'auto' : 'ltr'}>{x.value}</span>
                <span class="wtile-sub">{x.sub}</span>
                {card.delta && <span class="wtile-delta">{card.delta}</span>}
              </button>
            </li>
          );
        })}
      </ul>
      <footer class="wrapped-cta">
        <span class="cta-text">{site ? <><span>{t('final.makeYours')}</span><b dir="ltr">{site}</b></> : <b>{t('final.madeWith')}</b>}</span>
        <svg class="flip" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" /></svg>
      </footer>
    </article>
  );
}
