import type { ComponentChildren } from 'preact';
import type { ExportSource } from '../../parse/source';
import type { Ranked } from '../../stats/rank';
import { formatNumber } from '../../format';
import { CountUp } from '../motion';

export interface Ctx { source?: ExportSource }
/** What a card shows under its title: the hero (name or number with one line) and the stickers below it. */
export interface View { hero?: ComponentChildren; body?: ComponentChildren }

export const n = formatNumber;
export const s = (count: number, one: string, many = `${one}s`) => (count === 1 ? one : many);
export type Unit = [one: string, many: string];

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
          <span class="count"><b>{n(it.count)}</b><span>{s(it.count, ...unit)}</span></span>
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
          {i > 0 && (i === items.length - 1 ? ' and ' : ', ')}
          <Name>{it.name}</Name> {n(it.count)}{unit ? ` ${s(it.count, ...unit)}` : ''}
        </span>
      ))}
    </>
  );
}
