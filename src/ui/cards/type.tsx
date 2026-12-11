import type { TypeAxis, TypeCard } from '../../stats/types';
import { t, type View } from './parts';

/** The side you lean to, and by how much. */
const lean = (a: TypeAxis) => (a.pct >= 50 ? { pct: a.pct, side: a.left } : { pct: 100 - a.pct, side: a.right });

export function view(c: TypeCard): View {
  return {
    hero: (
      <div class="type-hero">
        {c.code && (
          <p class="code" aria-label={t('type.letters', { letters: [...c.code].join(' ') })}>
            {[...c.code].map((ch, i) => <span key={i} class="code-tile" aria-hidden="true" style={{ '--k': String(i) }}>{ch}</span>)}
          </p>
        )}
        <p class="display hero">{c.name}</p>
        <p class="lead"><mark>{c.line}</mark></p>
      </div>
    ),
    body: c.axes?.length ? (
      <div class="axes">
        {c.axes.map(a => {
          const l = lean(a);
          return (
            <div class="axis-row" key={a.left}>
              <div class="axis-ends" aria-hidden="true">
                <span>{a.pct >= 50 && <b>{a.pct}% </b>}{a.left}</span>
                <span>{a.pct < 50 && <b>{100 - a.pct}% </b>}{a.right}</span>
              </div>
              <div class="axis-track" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={l.pct} aria-label={t('type.lean', { pct: l.pct, side: l.side })}>
                <i style={{ insetInlineStart: `${100 - a.pct}%` }} />
              </div>
            </div>
          );
        })}
      </div>
    ) : undefined,
  };
}
