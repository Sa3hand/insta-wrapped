import { BlobWriter, configure, Uint8ArrayReader, ZipWriter } from '@zip.js/zip.js';
import type { Period } from '../time';
import { isRtl, t } from '../i18n';
import { hasMouse } from './device';
import { download, renderPng } from './saveImage';

configure({ useWebWorkers: false });

/** The line under a saved image: the site's address when the page comes from it. */
type Loc = { protocol: string; hostname: string; pathname: string };

/** The site's address without https://, when the page comes from it; null when opened from a file or this computer. */
export function siteAddress(loc: Loc): string | null {
  if (loc.protocol !== 'https:' || loc.hostname === 'localhost' || loc.hostname === '127.0.0.1') return null;
  return loc.hostname + loc.pathname.replace(/index\.html$/, '').replace(/\/$/, '');
}

export function shareFooter(loc: Loc): string {
  const site = siteAddress(loc);
  // right to left, the address keeps its own order
  return site ? t('final.footer', { site: isRtl() ? `\u2066${site}\u2069` : site }) : t('final.madeWith');
}

const periodTag = (p: Period) => (p.kind === 'all' ? 'all' : String(p.year));

export function cardFileName(p: Period, index: number, kind: string): string {
  return `insta-wrapped-${periodTag(p)}-${String(index + 1).padStart(2, '0')}-${kind}.png`;
}

interface Nav {
  canShare?: (d: ShareData) => boolean;
  share?: (d: ShareData) => Promise<void>;
}

/** Every card as a PNG file, in deck order. */
export async function renderAll(
  items: { node: HTMLElement; kind: string }[],
  p: Period,
  onProgress?: (done: number, total: number) => void,
): Promise<File[]> {
  const files: File[] = [];
  onProgress?.(0, items.length);
  for (const [i, it] of items.entries()) {
    files.push(new File([await renderPng(it.node)], cardFileName(p, i, it.kind), { type: 'image/png' }));
    onProgress?.(i + 1, items.length);
  }
  return files;
}

/** The share sheet is for touch devices that can share files. A computer gets the ZIP, which is what people expect there. */
export function canShareFiles(files: File[], nav: Nav = navigator, mouse = hasMouse()): boolean {
  return !mouse && !!nav.share && !!nav.canShare?.({ files });
}

/**
 * Opens the share sheet. Call it straight from a tap: browsers allow a share sheet only shortly after one.
 * closed: the sheet was closed without sharing. refused: the browser wouldn't open it.
 */
export async function shareFiles(files: File[], nav: Nav = navigator): Promise<'shared' | 'closed' | 'refused'> {
  try {
    await nav.share!({ files });
    return 'shared';
  } catch (e) {
    return e instanceof DOMException && e.name === 'AbortError' ? 'closed' : 'refused';
  }
}

/** Downloads one ZIP of the images and gives its file name. */
export async function zipFiles(files: File[], p: Period): Promise<string> {
  const zip = new ZipWriter(new BlobWriter('application/zip'));
  for (const f of files) await zip.add(f.name, new Uint8ArrayReader(new Uint8Array(await f.arrayBuffer())), { level: 0 });
  const name = `insta-wrapped-${periodTag(p)}.zip`;
  download(await zip.close(), name);
  return name;
}
