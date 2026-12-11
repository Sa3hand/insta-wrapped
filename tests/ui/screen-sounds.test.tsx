import { render } from '@testing-library/preact';
import type { Card } from '../../src/stats/types';
import { LoadingScreen } from '../../src/ui/LoadingScreen';
import { play } from '../../src/ui/sound';
import { Summary } from '../../src/ui/Summary';

vi.mock('../../src/ui/sound', async importOriginal => ({ ...(await importOriginal<typeof import('../../src/ui/sound')>()), play: vi.fn() }));
beforeEach(() => vi.mocked(play).mockClear());

describe('screen sounds', () => {
  it('pops as each loading step finishes', () => {
    const { rerender } = render(<LoadingScreen step={1} done={0} total={0} zip mouse />);
    expect(play).not.toHaveBeenCalled();
    rerender(<LoadingScreen step={2} done={0} total={9} zip mouse />);
    rerender(<LoadingScreen step={3} done={5} total={9} zip mouse />);
    expect(vi.mocked(play).mock.calls).toEqual([['pop'], ['pop']]);
  });

  it('rustles as the final page flips in', () => {
    const card: Card = { kind: 'saves', total: 3, topAccounts: [] };
    render(<Summary cards={[card]} username="u" period={{ kind: 'all' }} years={[2021]} problems={[]} onOpen={() => {}} onPeriod={() => {}} onLoadAnother={() => {}} />);
    expect(play).toHaveBeenCalledWith('paper');
  });
});
