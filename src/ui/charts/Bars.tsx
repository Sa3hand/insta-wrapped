interface Props {
  values: number[];
  /** Axis labels, spread evenly under the bars (one per bar, or fewer for long series). */
  labels: string[];
  highlight?: number;
  peakLabel?: string;
  /** One sentence for screen readers saying what the chart shows. */
  summary?: string;
  short?: boolean;
}

/** One series of bars from a shared baseline; the highlighted bar is labelled directly. */
export function Bars({ values, labels, highlight, peakLabel, summary, short }: Props) {
  const max = Math.max(0, ...values);
  return (
    <figure class={`chart${short ? ' short' : ''}`}>
      {summary && <figcaption class="sr">{summary}</figcaption>}
      <div class="bars" aria-hidden="true" style={`grid-template-columns: repeat(${values.length}, minmax(0, 1fr))`}>
        {values.map((v, i) => (
          <span key={i} class={[i === highlight && 'peak', v > 0 && 'some'].filter(Boolean).join(' ') || undefined}
                style={{ height: `${max ? (v / max) * 100 : 0}%`, '--k': String(i) }}>
            {i === highlight && peakLabel && <b>{peakLabel}</b>}
          </span>
        ))}
      </div>
      <div class="axis" aria-hidden="true" style={`grid-template-columns: repeat(${labels.length}, minmax(0, 1fr))`}>
        {labels.map(l => <span key={l}>{l}</span>)}
      </div>
    </figure>
  );
}
