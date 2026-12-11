import { fireEvent, render, screen } from '@testing-library/preact';
import type { Card } from '../../src/stats/types';
import { Deck } from '../../src/ui/Deck';
import { play, playClock, startSuspense } from '../../src/ui/sound';

vi.mock('../../src/ui/sound', async importOriginal => ({ ...(await importOriginal<typeof import('../../src/ui/sound')>()), play: vi.fn(), vibrate: vi.fn(), startSuspense: vi.fn(() => stop), playClock: vi.fn() }));
const stop = vi.fn();
beforeEach(() => { vi.mocked(play).mockClear(); stop.mockClear(); vi.mocked(startSuspense).mockClear(); });

const liked: Card = { kind: 'mostLiked', top: [{ name: 'a', count: 3 }], total: 3 };
const words: Card = { kind: 'words', total: 300, perMessage: 3, compare: 'a page' };

describe('deck sounds', () => {
  it("plays the next card's own sound when moving, not the same tap every time", () => {
    render(<Deck cards={[liked, words]} startIndex={0} onDone={() => {}} onBack={() => {}} />);
    expect(play).toHaveBeenCalledWith('heartbeat');
    fireEvent.click(screen.getByRole('button', { name: /^Next/ }));
    expect(play).toHaveBeenCalledWith('typing');
    expect(play).not.toHaveBeenCalledWith('tap');
  });

  const opens = (card: Card) => { vi.mocked(play).mockClear(); const r = render(<Deck cards={[card]} startIndex={0} onDone={() => {}} onBack={() => {}} />); const calls = vi.mocked(play).mock.calls.map(c => c[0]); r.unmount(); return calls; };
  it('zaps for a fast replier, bubbles for a slow one', () => {
    expect(opens({ kind: 'replySpeed', yourMedianSec: 45 })).toEqual(['zap']);
    expect(opens({ kind: 'replySpeed', yourMedianSec: 3600 })).toEqual(['bubble']);
  });
  it('types for your most-said words', () => {
    expect(opens({ kind: 'topWords', top: [{ name: 'bro', count: 9 }, { name: 'yo', count: 5 }, { name: 'ok', count: 3 }] })).toEqual(['typing']);
  });
  it('rings for calls', () => {
    expect(opens({ kind: 'calls', count: 3, missed: 0, totalSec: 60, longest: { name: 'a', sec: 30 } })).toEqual(['ring']);
  });
  it('sounds like your top emoji', () => {
    const e = (name: string): Card => ({ kind: 'emoji', topEmoji: [{ name, count: 3 }], emojiTotal: 3, topReactions: [], reactionTotal: 0 });
    expect(opens(e('😂'))).toEqual(['giggle']);
    expect(opens(e('❤️'))).toEqual(['heartbeat']);
    expect(opens(e('🔥'))).toEqual(['crackle']);
    expect(opens(e('👏'))).toEqual(['clap']);
    expect(opens(e('😮'))).toEqual(['gasp']);
    expect(opens(e('😭'))).toEqual(['laughcry']); // laughing so hard you cry (the most-used emoji of 2025)
    expect(opens(e('💀'))).toEqual(['giggle']); // "I'm dead"
    expect(opens(e('🤣'))).toEqual(['giggle']);
    expect(opens(e('🥺'))).toEqual(['sigh']);
    expect(opens(e('👍'))).toEqual(['right']);
    expect(opens(e('🙄'))).toEqual(['wrong']);
    expect(opens(e('🎉'))).toEqual(['clap']);
    expect(opens(e('👀'))).toEqual(['gasp']);
    expect(opens(e('☠️'))).toEqual(['giggle']); // not mistaken for a heart by its variation selector
    expect(opens(e('🦄'))).toEqual(['pop']);
  });
  it('plays the clock graph as a sweep of ticks, one per hour as loud as its bar', () => {
    const hours = Array.from({ length: 24 }, (_, h) => h);
    opens({ kind: 'clock', hours, peakHour: 23, quietHour: 0 });
    expect(playClock).toHaveBeenCalledWith(hours);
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
