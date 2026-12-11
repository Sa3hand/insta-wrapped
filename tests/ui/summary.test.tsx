import { fireEvent, render, screen } from '@testing-library/preact';
import type { Card } from '../../src/stats/types';
import { download, renderPng, saveCardAsPng } from '../../src/ui/saveImage';
import { Summary } from '../../src/ui/Summary';

vi.mock('../../src/ui/saveImage', async importOriginal => ({
  ...(await importOriginal<typeof import('../../src/ui/saveImage')>()),
  renderPng: vi.fn(async () => new Blob(['png'], { type: 'image/png' })),
  download: vi.fn(),
  saveCardAsPng: vi.fn(async () => {}),
}));

const mostLiked: Card = { kind: 'mostLiked', top: [{ name: 'هێڤی', count: 73 }, { name: 'Rêbaz', count: 40 }], total: 200 };
const roast: Card = { kind: 'roast', lines: ['A quiet one.'] };
const type: Card = { kind: 'type', name: 'The Collector', line: 'You keep everything.' };
const cards = [mostLiked, roast];
const nothing = () => {};
const share = vi.fn(async (_d: ShareData) => {});
/** mouse: a computer. share: the browser can share files. */
function device({ mouse, canShare }: { mouse: boolean; canShare: boolean }) {
  window.matchMedia = ((q: string) => ({ matches: q === '(pointer: fine)' && mouse, media: q, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
  Object.defineProperty(navigator, 'share', { value: share, configurable: true });
  Object.defineProperty(navigator, 'canShare', { value: () => canShare, configurable: true });
}
const zips = () => vi.mocked(download).mock.calls.map(c => c[1]);
beforeEach(() => {
  vi.mocked(renderPng).mockReset().mockImplementation(async () => new Blob(['png'], { type: 'image/png' }));
  vi.mocked(download).mockClear(); vi.mocked(saveCardAsPng).mockClear(); share.mockReset();
  device({ mouse: true, canShare: false });
});
const show = () => render(<Summary cards={cards} username="made.up" period={{ kind: 'all' }} years={[2020]} problems={[]} onOpen={nothing} onPeriod={nothing} onLoadAnother={nothing} />);

describe('Summary', () => {
  it('shows your handle, the period, your type and a tile per card, and opens a card from its tile', () => {
    const open = vi.fn();
    render(<Summary cards={[mostLiked, type, roast]} username="made.up" period={{ kind: 'year', year: 2021 }} years={[2020, 2021]} problems={[]} onOpen={open} onPeriod={nothing} onLoadAnother={nothing} />);
    expect(screen.getByRole('heading', { level: 1, name: '2021 Wrapped' })).toBeInTheDocument();
    expect(screen.getByText('@made.up')).toBeInTheDocument();
    expect(screen.getByText('Your Instagram type')).toBeInTheDocument();
    expect(screen.getByText('The Collector')).toBeInTheDocument();
    expect(screen.getByText('You keep everything.')).toBeInTheDocument();
    expect(screen.getByText('Made with Insta Wrapped')).toBeInTheDocument();
    const t = screen.getByRole('button', { name: /^Most-liked account/ });
    expect(t).toHaveTextContent('73 likes');
    fireEvent.click(t);
    expect(open).toHaveBeenCalledWith(0);
    expect(screen.queryByText('Roast')).toBeNull(); // the roast and the type get no tile
  });

  it('names All time, opens the whole deck again, switches year and loads another export', () => {
    const open = vi.fn(), setP = vi.fn(), again = vi.fn();
    render(<Summary cards={cards} username="made.up" period={{ kind: 'all' }} years={[2020, 2021]} problems={['saved_posts.json']} onOpen={open} onPeriod={setP} onLoadAnother={again} />);
    expect(screen.getByRole('heading', { level: 1, name: 'All time Wrapped' })).toBeInTheDocument();
    expect(screen.getByText("Some files couldn't be read: saved_posts.json")).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'See all cards again' }));
    expect(open).toHaveBeenCalledWith(0);
    fireEvent.click(screen.getByRole('button', { name: '2020' }));
    expect(setP).toHaveBeenCalledWith({ kind: 'year', year: 2020 });
    fireEvent.click(screen.getByRole('button', { name: 'Load another export' }));
    expect(again).toHaveBeenCalledOnce();
  });

  it('saves the page as one image', async () => {
    render(<Summary cards={[mostLiked, type, roast]} username="made.up" period={{ kind: 'year', year: 2021 }} years={[2021]} problems={[]} onOpen={nothing} onPeriod={nothing} onLoadAnother={nothing} />);
    fireEvent.click(screen.getByRole('button', { name: 'Save this image' }));
    expect(await screen.findByText('Image saved')).toBeInTheDocument();
    const [node, name] = vi.mocked(saveCardAsPng).mock.calls[0];
    expect(name).toBe('insta-wrapped-2021-summary.png');
    expect(node).toHaveTextContent('@made.up');
    expect(node).toHaveTextContent('The Collector');
    expect(node).toHaveTextContent('Most-liked account');
    expect(document.querySelector('.offscreen')).toBeNull();
  });

  it('keeps the bright tile colours on the final page', () => {
    const clock: Card = { kind: 'clock', hours: Array(24).fill(1), peakHour: 20, quietHour: 4 };
    render(<Summary cards={[clock]} username="u" period={{ kind: 'all' }} years={[2021]} problems={[]} onOpen={nothing} onPeriod={nothing} onLoadAnother={nothing} />);
    expect(screen.getByRole('button', { name: /^Your Instagram clock/ })).toHaveClass('bg-red');
  });

  it('shows the year-on-year change on a tile', () => {
    render(<Summary cards={[{ ...mostLiked, delta: '23% more than 2020' }]} username="u" period={{ kind: 'year', year: 2021 }} years={[2021]} problems={[]} onOpen={nothing} onPeriod={nothing} onLoadAnother={nothing} />);
    expect(screen.getByRole('button', { name: /^Most-liked account/ })).toHaveTextContent('23% more than 2020');
  });

  it('offers to copy the site link only when opened from the site', async () => {
    const write = vi.fn(async () => {});
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: write }, configurable: true });
    const { unmount } = render(<Summary cards={cards} username="u" period={{ kind: 'all' }} years={[2021]} problems={[]} onOpen={nothing} onPeriod={nothing} onLoadAnother={nothing} />);
    expect(screen.queryByRole('button', { name: 'Copy link' })).toBeNull(); // the tests run on localhost
    unmount();
    vi.stubGlobal('location', { protocol: 'https:', hostname: 'friend.github.io', pathname: '/insta-wrapped/' });
    render(<Summary cards={cards} username="u" period={{ kind: 'all' }} years={[2021]} problems={[]} onOpen={nothing} onPeriod={nothing} onLoadAnother={nothing} />);
    fireEvent.click(screen.getByRole('button', { name: 'Copy link' }));
    expect(await screen.findByText('Link copied')).toBeInTheDocument();
    expect(write).toHaveBeenCalledWith('https://friend.github.io/insta-wrapped');
    vi.unstubAllGlobals();
  });

  it('says so when a period has no cards', () => {
    render(<Summary cards={[]} username="made.up" period={{ kind: 'year', year: 2020 }} years={[2020, 2021]} problems={[]} onOpen={nothing} onPeriod={nothing} onLoadAnother={nothing} />);
    expect(screen.getByText("There's nothing to show for 2020. Pick another year.")).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Save this image' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Save all cards' })).toBeNull();
  });

  it('lays the cards out for saving, shows progress and says where they went', async () => {
    const nodes: HTMLElement[] = [];
    let next: () => void = () => {};
    vi.mocked(renderPng).mockImplementation(node => { nodes.push(node); return new Promise(r => { next = () => r(new Blob(['png'])); }); });
    const { container } = show();
    fireEvent.click(screen.getByRole('button', { name: 'Save all cards' }));
    await vi.waitFor(() => expect(nodes).toHaveLength(1));
    expect(container.querySelector('.offscreen')!.contains(nodes[0])).toBe(true);
    expect(nodes[0].querySelector('.save-only')).toHaveTextContent('Made with Insta Wrapped');
    next();
    expect(await screen.findByRole('button', { name: 'Saving 1 of 2…' })).toBeDisabled();
    await vi.waitFor(() => expect(nodes).toHaveLength(2));
    next();
    expect(await screen.findByText('Saved insta-wrapped-all.zip')).toBeInTheDocument();
    expect(zips()).toEqual(['insta-wrapped-all.zip']);
    expect(await screen.findByRole('button', { name: 'Save all cards' })).toBeEnabled();
    expect(container.querySelector('.offscreen')).toBeNull();
  });

  it('saves one ZIP on a computer, even where the browser could share', async () => {
    device({ mouse: true, canShare: true });
    show();
    fireEvent.click(screen.getByRole('button', { name: 'Save all cards' }));
    expect(await screen.findByText('Saved insta-wrapped-all.zip')).toBeInTheDocument();
    expect(share).not.toHaveBeenCalled();
  });

  it('on a phone, gets the images ready, then opens the share sheet from a fresh tap', async () => {
    device({ mouse: false, canShare: true });
    show();
    fireEvent.click(screen.getByRole('button', { name: 'Save all cards' }));
    const go = await screen.findByRole('button', { name: 'Share 2 images' });
    expect(share).not.toHaveBeenCalled(); // not until the tap: browsers refuse a share sheet long after one
    fireEvent.click(go);
    expect(await screen.findByText('Shared')).toBeInTheDocument();
    expect(share.mock.calls[0][0].files).toHaveLength(2);
    expect(zips()).toEqual([]);
    expect(screen.getByRole('button', { name: 'Save all cards' })).toBeInTheDocument();
  });

  it('keeps both choices when the share sheet is closed, and the ZIP still works', async () => {
    device({ mouse: false, canShare: true });
    share.mockRejectedValueOnce(new DOMException('closed', 'AbortError'));
    show();
    fireEvent.click(screen.getByRole('button', { name: 'Save all cards' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Share 2 images' }));
    await vi.waitFor(() => expect(share).toHaveBeenCalledOnce());
    expect(screen.queryByText('Shared')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Download as ZIP' }));
    expect(await screen.findByText('Saved insta-wrapped-all.zip')).toBeInTheDocument();
    expect(zips()).toEqual(['insta-wrapped-all.zip']);
  });

  it('saves the ZIP when the browser refuses the share sheet', async () => {
    device({ mouse: false, canShare: true });
    share.mockRejectedValueOnce(new DOMException('no', 'NotAllowedError'));
    show();
    fireEvent.click(screen.getByRole('button', { name: 'Save all cards' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Share 2 images' }));
    expect(await screen.findByText('Saved insta-wrapped-all.zip')).toBeInTheDocument();
  });

  it("says when the cards couldn't be saved", async () => {
    vi.mocked(renderPng).mockRejectedValueOnce(new Error('no'));
    show();
    fireEvent.click(screen.getByRole('button', { name: 'Save all cards' }));
    expect(await screen.findByText("The cards couldn't be saved. Try again.")).toBeInTheDocument();
  });
});
