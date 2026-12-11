import { BlobReader, ZipReader } from '@zip.js/zip.js';
import { toPng } from 'html-to-image';
import type { Period } from '../../src/time';
import { saveCardAsPng } from '../../src/ui/saveImage';
import { canShareFiles, cardFileName, renderAll, shareFiles, shareFooter, zipFiles } from '../../src/ui/share';

vi.mock('html-to-image', () => ({ toPng: vi.fn(async () => 'data:image/png;base64,iVBORw0KGgo=') }));

const y25: Period = { kind: 'year', year: 2025 };
const n1 = document.createElement('div'), n2 = document.createElement('div');

/** Every download as its file name and contents. */
let saved: { name: string; blob: Blob }[] = [];
beforeEach(() => {
  saved = [];
  const blobs = new Map<string, Blob>();
  URL.createObjectURL = vi.fn((b: Blob) => { const u = `blob:${blobs.size}`; blobs.set(u, b); return u; });
  URL.revokeObjectURL = vi.fn();
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
    saved.push({ name: this.download, blob: blobs.get(this.href)! });
  });
});
afterEach(() => vi.restoreAllMocks());

describe('shareFooter', () => {
  it('names the site when the page comes from it', () => {
    expect(shareFooter({ protocol: 'https:', hostname: 'friend.github.io', pathname: '/insta-wrapped/' })).toBe('Make yours at friend.github.io/insta-wrapped');
    expect(shareFooter({ protocol: 'https:', hostname: 'friend.github.io', pathname: '/insta-wrapped/index.html' })).toBe('Make yours at friend.github.io/insta-wrapped');
    expect(shareFooter({ protocol: 'https:', hostname: 'friend.github.io', pathname: '/' })).toBe('Make yours at friend.github.io');
  });

  it('says only the name when opened from a file or this computer', () => {
    expect(shareFooter({ protocol: 'file:', hostname: '', pathname: '/C:/x/index.html' })).toBe('Made with Insta Wrapped');
    expect(shareFooter({ protocol: 'https:', hostname: 'localhost', pathname: '/' })).toBe('Made with Insta Wrapped');
    expect(shareFooter({ protocol: 'http:', hostname: '127.0.0.1', pathname: '/' })).toBe('Made with Insta Wrapped');
  });
});

describe('cardFileName', () => {
  it('numbers the cards in deck order', () => {
    expect(cardFileName({ kind: 'year', year: 2025 }, 1, 'topPeople')).toBe('insta-wrapped-2025-02-topPeople.png');
    expect(cardFileName({ kind: 'all' }, 11, 'roast')).toBe('insta-wrapped-all-12-roast.png');
  });
});

describe('saveCardAsPng', () => {
  it('shows the footer only while capturing, then downloads the PNG', async () => {
    let during = false;
    vi.mocked(toPng).mockImplementationOnce(async node => { during = node.classList.contains('saving'); return 'data:image/png;base64,iVBORw0KGgo='; });
    await saveCardAsPng(n1, 'insta-wrapped-2025-01-mostLiked.png');
    expect(during).toBe(true);
    expect(n1.classList.contains('saving')).toBe(false);
    expect(saved.map(s => s.name)).toEqual(['insta-wrapped-2025-01-mostLiked.png']);
    expect(saved[0].blob.type).toBe('image/png');
    expect(saved[0].blob.size).toBe(8);
  });

  it('makes the image 1080 px wide whatever width it was laid out at', async () => {
    const wide = document.createElement('div');
    Object.defineProperty(wide, 'offsetWidth', { value: 405 });
    await saveCardAsPng(wide, 'x.png');
    expect(vi.mocked(toPng).mock.lastCall![1]!.pixelRatio).toBeCloseTo(1080 / 405);
    await saveCardAsPng(n1, 'y.png'); // not laid out (no width): the card width, 375
    expect(vi.mocked(toPng).mock.lastCall![1]!.pixelRatio).toBeCloseTo(1080 / 375);
  });

  it('leaves the card as it was when the capture fails', async () => {
    vi.mocked(toPng).mockRejectedValueOnce(new Error('no'));
    await expect(saveCardAsPng(n1, 'x.png')).rejects.toThrow('no');
    expect(n1.classList.contains('saving')).toBe(false);
    expect(saved).toEqual([]);
  });
});

describe('saving every card', () => {
  const items = [{ node: n1, kind: 'mostLiked' }, { node: n2, kind: 'roast' }];

  it('makes one PNG per card in deck order and reports each as it is made', async () => {
    const progress = vi.fn();
    const files = await renderAll(items, y25, progress);
    expect(files.map(f => [f.name, f.type])).toEqual([['insta-wrapped-2025-01-mostLiked.png', 'image/png'], ['insta-wrapped-2025-02-roast.png', 'image/png']]);
    expect(progress.mock.calls).toEqual([[0, 2], [1, 2], [2, 2]]);
  });

  it('downloads one ZIP of the images', async () => {
    const files = await renderAll(items, { kind: 'all' });
    expect(await zipFiles(files, { kind: 'all' })).toBe('insta-wrapped-all.zip');
    expect(saved.map(s => s.name)).toEqual(['insta-wrapped-all.zip']);
    const entries = await new ZipReader(new BlobReader(saved[0].blob)).getEntries();
    expect(entries.map(e => e.filename)).toEqual(['insta-wrapped-all-01-mostLiked.png', 'insta-wrapped-all-02-roast.png']);
  });

  it('offers the share sheet only on a touch device that can share files', async () => {
    const files = await renderAll(items, y25);
    const share = async () => {};
    expect(canShareFiles(files, { canShare: () => true, share }, false)).toBe(true);
    expect(canShareFiles(files, { canShare: () => true, share }, true)).toBe(false); // a computer gets the ZIP
    expect(canShareFiles(files, { canShare: () => false, share }, false)).toBe(false);
    expect(canShareFiles(files, {}, false)).toBe(false);
  });

  it('tells a shared set from a closed sheet and a refused one', async () => {
    const files = await renderAll(items, y25);
    const share = vi.fn(async (_d: ShareData) => {});
    expect(await shareFiles(files, { share })).toBe('shared');
    expect(share.mock.calls[0][0].files!.map((f: File) => f.name)).toEqual(['insta-wrapped-2025-01-mostLiked.png', 'insta-wrapped-2025-02-roast.png']);
    expect(await shareFiles(files, { share: async () => { throw new DOMException('closed', 'AbortError'); } })).toBe('closed');
    expect(await shareFiles(files, { share: async () => { throw new DOMException('too late', 'NotAllowedError'); } })).toBe('refused');
    expect(saved).toEqual([]);
  });
});
