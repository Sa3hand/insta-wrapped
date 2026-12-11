import { fireEvent, render, screen } from '@testing-library/preact';
import type { Card } from '../../src/stats/types';
import { Deck } from '../../src/ui/Deck';
import { play } from '../../src/ui/sound';

vi.mock('../../src/ui/sound', async importOriginal => ({ ...(await importOriginal<typeof import('../../src/ui/sound')>()), play: vi.fn(), vibrate: vi.fn() }));

const liked: Card = { kind: 'mostLiked', top: [{ name: 'a', count: 3 }], total: 3 };
const words: Card = { kind: 'words', total: 300, perMessage: 3, compare: 'a page' };

describe('deck sounds', () => {
  it("plays each card's own sound when it opens and a tap when moving", () => {
    render(<Deck cards={[liked, words]} startIndex={0} onDone={() => {}} onBack={() => {}} />);
    expect(play).toHaveBeenCalledWith('heartbeat');
    fireEvent.click(screen.getByRole('button', { name: /^Next/ }));
    expect(play).toHaveBeenCalledWith('tap');
    expect(play).toHaveBeenCalledWith('typing');
  });
});
