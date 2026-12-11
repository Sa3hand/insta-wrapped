import { act, fireEvent, render, screen } from '@testing-library/preact';
import { ExportError, loadExport } from '../../src/parse/loadExport';
import { memorySource } from '../../src/parse/source';
import { App, SafeApp } from '../../src/ui/App';
import { buildDeck } from '../../src/stats/deck';
import { mediaUrl, revokeAll } from '../../src/ui/media';
import { local, makeData, msg, post } from '../fixtures/data';

vi.mock('../../src/parse/loadExport', async importOriginal => ({
  ...(await importOriginal<typeof import('../../src/parse/loadExport')>()),
  loadExport: vi.fn(),
}));
vi.mock('../../src/parse/zipSource', async importOriginal => ({
  ...(await importOriginal<typeof import('../../src/parse/zipSource')>()),
  zipSource: vi.fn(async () => memorySource({})),
}));

const load = vi.mocked(loadExport);
const NOT_INSTAGRAM = "This doesn't look like an Instagram export. Drop the .zip file Instagram sent you.";

function pointer(fine: boolean) {
  window.matchMedia = ((query: string) => ({
    matches: query === '(pointer: fine)' ? fine : false, media: query, onchange: null,
    addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false,
  })) as typeof window.matchMedia;
}
const dropFile = (file: File) =>
  fireEvent.drop(screen.getByText('Drop your Instagram export ZIP here'), { dataTransfer: { files: [file] } });

beforeEach(() => { load.mockReset(); pointer(true); });

describe('start screen on a device with a mouse', () => {
  it('shows the headline, the drop zone, both choose buttons and the sample card', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: 'Every year you spent on Instagram.' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Choose ZIP' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Choose extracted folder' })).toBeInTheDocument();
    expect(screen.getByText('A sample card with made-up names')).toBeInTheDocument();
    expect(screen.getByText(/Nothing leaves your computer\./)).toBeInTheDocument();
  });

  it('turns away a file that is not a ZIP', async () => {
    render(<App />);
    dropFile(new File(['x'], 'photo.jpg'));
    expect(await screen.findByText(NOT_INSTAGRAM)).toBeInTheDocument();
    expect(load).not.toHaveBeenCalled();
  });

  it('shows the message for an HTML export', async () => {
    load.mockRejectedValueOnce(new ExportError('html'));
    render(<App />);
    dropFile(new File(['x'], 'export.zip'));
    expect(await screen.findByText('This export is HTML. Request a new one and choose JSON.')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('This export is HTML.');
  });

  it('ticks off each stage as it really happens', async () => {
    let report: (done: number, total: number, stage: 'activity' | 'messages') => void = () => {};
    load.mockImplementationOnce((_src, onProgress) => { report = onProgress!; return new Promise(() => {}); });
    render(<App />);
    dropFile(new File(['x'], 'export.zip'));
    expect(await screen.findByRole('heading', { name: 'Making your Wrapped' })).toBeInTheDocument();
    const state = () => screen.getAllByRole('listitem').map(li => `${li.children[1].textContent}:${li.dataset.state}`);
    await vi.waitFor(() => expect(state()[1]).toBe('Unzipping…:done'));
    act(() => report(3, 10, 'activity'));
    expect(state()).toEqual(['Opening your file…:done', 'Unzipping…:done', 'Reading your likes, saves and comments…:now',
      'Reading your messages…:todo', 'Crunching the numbers…:todo']);
    act(() => report(8, 10, 'messages'));
    expect(state()[2]).toBe('Reading your likes, saves and comments…:done');
    expect(state()[3]).toBe('Reading your messages…:now');
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '8');
  });

  it('reads an extracted folder', async () => {
    load.mockReturnValueOnce(new Promise(() => {}));
    const { container } = render(<App />);
    const input = container.querySelector('input[webkitdirectory]')!;
    fireEvent.change(input, { target: { files: [new File(['[]'], 'export/your_instagram_activity/likes/liked_posts.json')] } });
    await vi.waitFor(() => expect(load).toHaveBeenCalledOnce()); // the source opens first
    expect(load.mock.calls[0][0].paths).toEqual(['your_instagram_activity/likes/liked_posts.json']);
  });
});

describe('period picker', () => {
  const data = makeData({ likes: [post(local(2020, 1, 1), 'u'), post(local(2021, 1, 1), 'u')] });

  it('lists the years with data plus All time, latest first chosen', async () => {
    load.mockResolvedValueOnce(data);
    render(<App />);
    dropFile(new File(['x'], 'export.zip'));
    expect(await screen.findByRole('button', { name: '2021', pressed: true })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '2020', pressed: false })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'All time', pressed: false })).toBeInTheDocument();
    expect(screen.getByText('@test.user')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'All time' }));
    expect(screen.getByRole('button', { name: 'All time', pressed: true })).toBeInTheDocument();
    expect(screen.queryByText(/Some files couldn't be read/)).toBeNull();
  });

  it("names the files that couldn't be read", async () => {
    load.mockResolvedValueOnce({ ...data, problems: ['liked_posts.json', 'inbox/x/message_1.json'] });
    render(<App />);
    dropFile(new File(['x'], 'export.zip'));
    expect(await screen.findByText("Some files couldn't be read: liked_posts.json, inbox/x/message_1.json")).toBeInTheDocument();
  });

  it('goes back to the start for another export', async () => {
    load.mockResolvedValueOnce(data);
    render(<App />);
    dropFile(new File(['x'], 'export.zip'));
    fireEvent.click(await screen.findByText('Load another export'));
    expect(screen.getByRole('heading', { name: 'Every year you spent on Instagram.' })).toBeInTheDocument();
  });
});

describe('ready screen', () => {
  it('says it is ready, how many cards and how long, lets you pick a year, then plays', async () => {
    load.mockResolvedValueOnce(makeData({ username: 'made.up', likes: [post(local(2021, 1, 1), 'u', 'acct.one'), post(local(2022, 1, 1), 'u', 'acct.one')] }));
    render(<App />);
    dropFile(new File(['x'], 'export.zip'));
    expect(await screen.findByRole('heading', { name: 'Your Wrapped is ready.' })).toBeInTheDocument();
    expect(screen.getByText('@made.up')).toBeInTheDocument();
    expect(screen.getByText('Your 2022 on Instagram')).toBeInTheDocument();
    const lead = screen.getByText(/^A quiet year: \d+ cards?\. Quiet years count too\.$/).textContent!; // two likes: a quiet year
    const n = Number(lead.match(/\d+/)![0]);
    expect(n).toBeGreaterThan(0);
    expect(screen.getByText(/^about \d+ min$/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'All time' }));
    expect(screen.getByText('Your All time on Instagram')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Play my Wrapped' }));
    expect(screen.getByText(`1 of ${buildDeck(makeData({ username: 'made.up', likes: [post(local(2021, 1, 1), 'u', 'acct.one'), post(local(2022, 1, 1), 'u', 'acct.one')] }), { kind: 'all' }).length}`)).toBeInTheDocument();
  });
});

describe('ready screen details', () => {
  it('explains the offline badge, and is kind about a quiet year', async () => {
    load.mockResolvedValueOnce(makeData({ username: 'made.up', likes: [post(local(2021, 1, 1), 'u', 'acct.one')] }));
    render(<App />);
    dropFile(new File(['x'], 'export.zip'));
    const badge = await screen.findByRole('button', { name: 'Offline' });
    expect(badge).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(badge);
    expect(screen.getByText('This page is blocked from the internet. Your export never leaves this device.')).toBeInTheDocument();
    expect(screen.getByText(/^A quiet year: \d+ cards?\. Quiet years count too\.$/)).toBeInTheDocument();
  });
});

describe('summary', () => {
  const data = makeData({ likes: [post(local(2021, 1, 1), 'u', 'acct.one'), post(local(2021, 2, 1), 'u', 'acct.one')] });

  it('follows the last card, opens a card again and switches period', async () => {
    load.mockResolvedValueOnce(data);
    render(<App />);
    dropFile(new File(['x'], 'export.zip'));
    fireEvent.click(await screen.findByRole('button', { name: 'Play my Wrapped' }));
    const cards = Number(screen.getByText(/^1 of \d+$/).textContent!.split(' of ')[1]);
    for (let i = 0; i < cards; i++) fireEvent.click(screen.getByRole('button', { name: /^Next/ }));
    expect(screen.getByRole('heading', { name: '2021 Wrapped' })).toBeInTheDocument();
    fireEvent.click(screen.getByText('Most-liked account'));
    expect(screen.getByRole('heading', { name: 'Most-liked account' })).toBeInTheDocument();
    expect(screen.getByText(`2 of ${cards}`)).toBeInTheDocument(); // the opener comes first
    for (let i = 1; i < cards; i++) fireEvent.click(screen.getByRole('button', { name: /^Next/ }));
    fireEvent.click(screen.getByRole('button', { name: 'All time' }));
    expect(screen.getByRole('heading', { name: 'All time Wrapped' })).toBeInTheDocument();
  });
});

describe('deck memory in the app', () => {
  const chat = (id: string, name: string, n: number) => ({
    id, title: name, participants: [name, 'Me'], isGroup: false,
    messages: Array.from({ length: n }, (_, i) => msg(local(2021, 3, 1 + i), 'Me')),
  });
  const data = makeData({ threads: [chat('a', 'Person A', 9), chat('b', 'Person B', 6), chat('c', 'Person C', 3)] });

  it('keeps the guess revealed when a card is opened again from the summary', async () => {
    load.mockResolvedValueOnce(data);
    render(<App />);
    dropFile(new File(['x'], 'export.zip'));
    fireEvent.click(await screen.findByRole('button', { name: 'Play my Wrapped' }));
    fireEvent.click(screen.getByRole('button', { name: /^Next/ })); // past the opener
    fireEvent.click(screen.getByRole('button', { name: 'Just show me' }));
    for (let i = 0; i < 30 && !screen.queryByRole('heading', { name: '2021 Wrapped' }); i++) fireEvent.click(screen.getByRole('button', { name: /^Next/ }));
    fireEvent.click(screen.getByText('Your #1 person'));
    expect(screen.getByRole('heading', { name: 'Top 5 people you message' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Who do you think is your #1?' })).toBeNull();
  });
});

describe('when something goes wrong while showing a screen', () => {
  it('offers to start over instead of leaving an empty page', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    load.mockResolvedValueOnce(makeData({ problems: null as unknown as string[] })); // data no loader makes
    render(<SafeApp />);
    dropFile(new File(['x'], 'export.zip'));
    expect(await screen.findByRole('heading', { name: 'Something went wrong' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Start over' })).toBeInTheDocument();
    vi.mocked(console.error).mockRestore();
  });
});

describe('start screen on a phone', () => {
  it('has one button and no drop zone', () => {
    pointer(false);
    render(<App />);
    expect(screen.queryByText('Choose extracted folder')).toBeNull();
    expect(screen.queryByText('Drop your Instagram export ZIP here')).toBeNull();
    expect(screen.queryByText('A sample card with made-up names')).toBeNull();
    expect(screen.getByText('Choose your export ZIP')).toBeInTheDocument();
    expect(screen.getByText(/Nothing leaves your phone\./)).toBeInTheDocument();
    expect(screen.getByText('First, get your export from Instagram')).toBeInTheDocument();
  });
});

describe('media urls', () => {
  it('makes one blob url per file and revokes them all', async () => {
    let n = 0;
    URL.createObjectURL = vi.fn(() => `blob:${++n}`);
    URL.revokeObjectURL = vi.fn();
    const src = memorySource({ 'media/a.jpg': new Blob(['a']), 'media/b.jpg': new Blob(['b']) });
    const read = vi.spyOn(src, 'readBlob');
    expect(await mediaUrl(src, 'media/a.jpg')).toBe('blob:1');
    expect(await mediaUrl(src, 'media/a.jpg')).toBe('blob:1');
    expect(await mediaUrl(src, 'media/b.jpg')).toBe('blob:2');
    expect(read).toHaveBeenCalledTimes(2);
    revokeAll();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:1');
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:2');
    expect(await mediaUrl(src, 'media/a.jpg')).toBe('blob:3');
  });
});
