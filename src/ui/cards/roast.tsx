import type { RoastCard } from '../../stats/types';
import type { View } from './parts';

export function view(c: RoastCard): View {
  return {
    body: (
      <div class="roast">
        {c.lines.map((line, i) => (
          <p key={i} class={`sticker roast-line ${i % 2 ? 'tilt-r' : 'tilt-l'}`}>
            {/* names come wrapped in isolates (⁨…⁩): give each its own chip */}
            {line.split(/\u2068([^\u2069]*)\u2069([.,!?]?)/).reduce<(string | preact.JSX.Element)[]>((out, part, k, all) => {
              // parts: text, name, punctuation after it, text, …: the name and its punctuation never split apart
              if (k % 3 === 0) out.push(part);
              else if (k % 3 === 1) out.push(<span key={k} class="nb"><b class="who" dir="auto">{part}</b>{all[k + 1]}</span>);
              return out;
            }, [])}
          </p>
        ))}
      </div>
    ),
  };
}
