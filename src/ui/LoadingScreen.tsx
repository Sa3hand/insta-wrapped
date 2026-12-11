import { useEffect, useRef } from 'preact/hooks';
import { Ambient } from './Ambient';
import { play } from './sound';

/** 0 opening, 1 unzipping, 2 activity files, 3 messages, 4 crunching. */
export type LoadStep = 0 | 1 | 2 | 3 | 4;

interface Props { step: LoadStep; done: number; total: number; zip: boolean; mouse: boolean }

/** Each line is ticked off when that stage really finishes: nothing here is for show. */
export function LoadingScreen({ step, done, total, zip, mouse }: Props) {
  const was = useRef(step);
  useEffect(() => { // a soft pop as each step is ticked off
    if (step > was.current) play('pop');
    was.current = step;
  }, [step]);
  const lines = ['Opening your file…', zip ? 'Unzipping…' : 'Listing your files…', 'Reading your likes, saves and comments…',
    'Reading your messages…', 'Crunching the numbers…'];
  return (
    <main class="page bg-night loading" aria-busy="true">
      <Ambient motif="ready" />
      <span class="spinner" aria-hidden="true" />
      <h1 class="display">Making your Wrapped</h1>
      <ol class="steps-list">
        {lines.map((text, i) => {
          const state = i < step ? 'done' : i === step ? 'now' : 'todo';
          return (
            <li key={i} data-state={state}>
              <span class="dot" aria-hidden="true">{state === 'done' && <Check />}</span>
              <span>{text}</span>
              {state === 'done' && <span class="sr"> (done)</span>}
            </li>
          );
        })}
      </ol>
      <div
        class="meter" role="progressbar" aria-label="Files read"
        {...(total ? { 'aria-valuemin': 0, 'aria-valuemax': total, 'aria-valuenow': done } : {})}
      >
        <i style={{ transform: `scaleX(${total ? done / total : 0})` }} />
      </div>
      <p class="sub">Everything stays on this {mouse ? 'computer' : 'phone'}.</p>
    </main>
  );
}

const Check = () => (
  <svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" /></svg>
);
