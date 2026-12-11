import { fireEvent, render, screen } from '@testing-library/preact';
import type { Card } from '../../src/stats/types';
import { App } from '../../src/ui/App';
import { Deck } from '../../src/ui/Deck';
import { messageFor } from '../../src/ui/App';
import { NotAZipError } from '../../src/parse/zipSource';

const deck = (card: Card) => render(<Deck cards={[card]} startIndex={0} onDone={() => {}} onBack={() => {}} />);

describe('leftovers', () => {
  it('shows all five top reactions', () => {
    const r = (name: string, count: number) => ({ name, count });
    deck({ kind: 'emoji', topEmoji: [r('😂', 9)], emojiTotal: 9, topReactions: [r('❤️', 5), r('🔥', 4), r('👍', 3), r('😮', 2), r('😢', 1)], reactionTotal: 15 });
    expect(screen.getByText(/^Reactions you gave:/)).toHaveTextContent('😢');
  });

  it('never says "the 0% of comments"', () => {
    deck({ kind: 'comments', total: 500, withOwner: 1, topAccounts: [{ name: 'a', count: 1 }] });
    expect(screen.getByText('Counted from the few comments where Instagram recorded the account.')).toBeInTheDocument();
  });

  it('tells someone on a browser without ZIP support to update it', () => {
    const had = 'DecompressionStream' in globalThis;
    const saved = (globalThis as Record<string, unknown>).DecompressionStream;
    delete (globalThis as Record<string, unknown>).DecompressionStream;
    expect(messageFor(new NotAZipError(new Error('x')))).toBe('This browser is too old to open the export. Update it and try again.');
    if (had) (globalThis as Record<string, unknown>).DecompressionStream = saved;
  });

  it("keeps the page when a file is dropped outside the drop zone", () => {
    render(<App />);
    const ev = new Event('drop', { bubbles: true, cancelable: true });
    window.dispatchEvent(ev);
    expect(ev.defaultPrevented).toBe(true);
  });
});
