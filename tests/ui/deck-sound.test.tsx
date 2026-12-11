import { fireEvent, render, screen } from '@testing-library/preact';
import type { Card } from '../../src/stats/types';
import { Deck } from '../../src/ui/Deck';
import { play, startSuspense } from '../../src/ui/sound';

vi.mock('../../src/ui/sound', async importOriginal => ({ ...(await importOriginal<typeof import('../../src/ui/sound')>()), play: vi.fn(), vibrate: vi.fn(), startSuspense: vi.fn(() => stop) }));
const stop = vi.fn();
beforeEach(() => { vi.mocked(play).mockClear(); stop.mockClear(); vi.mocked(startSuspense).mockClear(); });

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

describe('guess sounds', () => {
  const people: Card = { kind: 'topPeople', allSent: 9, groups: [], people: ['هێڤی', 'Rêbaz', 'Dana'].map((name, i) => ({ threadId: String(i), name, sent: 3 - i, total: 3 - i })) };
  it('ticks with suspense while you choose, then a right sound', () => {
    render(<Deck cards={[people]} startIndex={0} seed={0} onDone={() => {}} onBack={() => {}} />);
    expect(startSuspense).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole('button', { name: 'هێڤی' }));
    expect(stop).toHaveBeenCalled();
    expect(play).toHaveBeenCalledWith('right');
  });
  it('a different sound when the guess is wrong', () => {
    render(<Deck cards={[people]} startIndex={0} seed={0} onDone={() => {}} onBack={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Rêbaz' }));
    expect(play).toHaveBeenCalledWith('wrong');
    expect(play).not.toHaveBeenCalledWith('right');
  });
});
