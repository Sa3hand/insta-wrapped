import type { Period } from '../time';
import { Problems, YearChoices } from './Years';

interface Props {
  username: string;
  years: number[];
  period: Period;
  problems: string[];
  onPeriod(p: Period): void;
  onStart(): void;
  onLoadAnother(): void;
}

export function PeriodPicker({ username, years, period, problems, onPeriod, onStart, onLoadAnother }: Props) {
  return (
    <main class="page bg-night">
      {username && <span class="tag" dir="auto">@{username}</span>}
      <h1 class="display">Pick a year</h1>
      <p class="lead">Each year gets its own cards. All time puts everything together.</p>
      <YearChoices years={years} period={period} onPeriod={onPeriod} />
      <Problems files={problems} />
      <div class="pick">
        <button type="button" class="btn primary wide" onClick={onStart}>Start</button>
        <button type="button" class="btn wide" onClick={onLoadAnother}>Load another export</button>
      </div>
    </main>
  );
}
