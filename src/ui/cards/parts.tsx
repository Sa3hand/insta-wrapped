import type { ComponentChildren } from 'preact';
import type { ExportSource } from '../../parse/source';
import type { Ranked } from '../../stats/rank';
import { formatNumber } from '../../format';
import { t, type Id } from '../../i18n';
import { CountUp } from '../motion';

export { rich, t } from '../../i18n';

export interface Ctx { source?: ExportSource }
/** What a card shows under its title: the hero (name or number with one line) and the stickers below it. */
export interface View { hero?: ComponentChildren; body?: ComponentChildren }

export const n = formatNumber;
/** A word that goes after a count: its id in the text tables, which holds the one and many forms. */
export type Unit = Id;

/** "a, b and c" in the site's language. */
export function joinList(items: string[]): string {
  if (items.length < 2) return items.join('');
  return items.slice(0, -1).join(t('list.comma')) + t('list.and') + items[items.length - 1];
}

export function HeroName({ name, children }: { name: string; children?: ComponentChildren }) {
  return (
    <div>
      <p class="display hero" dir="auto">{name}</p>
      {children && <p class="lead">{children}</p>}
    </div>
  );
}

export function HeroCount({ value, children }: { value: number; children?: ComponentChildren }) {
  return (
    <div>
      <p class="display hero"><CountUp value={value} /></p>
      {children && <p class="lead">{children}</p>}
    </div>
  );
}

export function HeroText({ text, children }: { text: string; children?: ComponentChildren }) {
  return (
    <div>
      <p class="display hero">{text}</p>
      {children && <p class="lead">{children}</p>}
    </div>
  );
}

/** A ranked list on one sticker with hairline rows. */
export function Rows({ items, from = 1, unit, compact }: { items: Ranked; from?: number; unit: Unit; compact?: boolean }) {
  if (!items.length) return null;
  return (
    <ol class={`sticker rows tilt-r${compact ? ' compact' : ''}`} start={from}>
      {items.map((it, i) => (
        <li key={i}>
          <span class="rank" aria-hidden="true">{from + i}</span>
          <span class="name" dir="auto">{it.name}</span>
          <span class="count"><b>{n(it.count)}</b><span>{t(unit, {}, it.count)}</span></span>
        </li>
      ))}
    </ol>
  );
}

type Fact = [label: ComponentChildren, value: ComponentChildren];

/** Label-and-value rows on one sticker. Falsy rows are left out. */
export function Facts({ rows }: { rows: (Fact | false | null | undefined)[] }) {
  const shown = rows.filter((r): r is Fact => Boolean(r));
  if (!shown.length) return null;
  return (
    <dl class="sticker facts tilt-l">
      {shown.map(([label, value], i) => <div key={i}><dt>{label}</dt><dd>{value}</dd></div>)}
    </dl>
  );
}

export const Name = ({ children }: { children: string }) => <b dir="auto">{children}</b>;

/** "a 3, b 2 and c 1": names keep their own direction. */
export function NameList({ items, unit }: { items: Ranked; unit?: Unit }) {
  return (
    <>
      {items.map((it, i) => (
        <span key={i}>
          {i > 0 && (i === items.length - 1 ? t('list.and') : t('list.comma'))}
          <Name>{it.name}</Name> {n(it.count)}{unit ? ` ${t(unit, {}, it.count)}` : ''}
        </span>
      ))}
    </>
  );
}
