import { toPng } from 'html-to-image';

/** Saved cards are laid out 375 px wide: this makes them 1080 px, story width. */
export const PIXEL_RATIO = 1080 / 375;

let fonts: string | null = null;
/** Every @font-face rule on the page. The fonts are already data: URLs, so nothing is fetched. */
function fontCss(): string {
  if (fonts !== null) return fonts;
  const rules: string[] = [];
  for (const sheet of Array.from(document.styleSheets)) {
    let list: CSSRuleList;
    try { list = sheet.cssRules; } catch { continue; }
    for (const r of Array.from(list)) if (r instanceof CSSFontFaceRule) rules.push(r.cssText);
  }
  return (fonts = rules.join('\n'));
}

/** Waits for the fonts and for each media tile's picture, up to a limit. */
export async function settle(node: HTMLElement, timeoutMs = 4000): Promise<void> {
  await (document as Document & { fonts?: FontFaceSet }).fonts?.ready;
  const end = Date.now() + timeoutMs;
  const ready = () => Array.from(node.querySelectorAll('.collage .tile')).every(t => {
    const m = t.querySelector('img, video');
    if (m instanceof HTMLImageElement) return m.complete && m.naturalWidth > 0;
    return m instanceof HTMLVideoElement && m.readyState >= 2;
  });
  while (!ready() && Date.now() < end) await new Promise(r => setTimeout(r, 50));
}

/**
 * The page may not fetch (connect-src 'none'), so blob: pictures are drawn onto a canvas first,
 * cropped like object-fit: cover, and swapped in as data: URLs. The node is a throwaway copy.
 */
function inlineMedia(node: HTMLElement, ratio: number): void {
  for (const m of Array.from(node.querySelectorAll<HTMLImageElement | HTMLVideoElement>('img, video'))) {
    const isImg = m instanceof HTMLImageElement;
    const nw = isImg ? m.naturalWidth : (m as HTMLVideoElement).videoWidth;
    const nh = isImg ? m.naturalHeight : (m as HTMLVideoElement).videoHeight;
    const w = m.clientWidth, h = m.clientHeight;
    if (!nw || !nh || !w || !h) continue;
    try { // one picture the browser won't draw is left as it is; it mustn't fail the whole image
    const c = document.createElement('canvas');
    c.width = Math.round(w * ratio); c.height = Math.round(h * ratio);
    const ctx = c.getContext('2d');
    if (!ctx) continue;
    const s = Math.max(c.width / nw, c.height / nh);
    const sw = c.width / s, sh = c.height / s;
    ctx.drawImage(m, (nw - sw) / 2, (nh - sh) / 2, sw, sh, 0, 0, c.width, c.height);
    const img = document.createElement('img');
    img.alt = isImg ? m.alt : m.getAttribute('aria-label') ?? '';
    img.src = c.toDataURL('image/jpeg', 0.9);
    m.replaceWith(img);
    } catch { /* keep the original */ }
  }
}

function dataUrlToBlob(url: string): Blob {
  const b64 = url.slice(url.indexOf(',') + 1);
  return new Blob([Uint8Array.from(atob(b64), ch => ch.charCodeAt(0))], { type: 'image/png' });
}

/** The node as a PNG, 1080 px wide whatever width it was laid out at. It wears the class "saving" while captured, which shows its footer. */
export async function renderPng(node: HTMLElement): Promise<Blob> {
  const ratio = node.offsetWidth ? 1080 / node.offsetWidth : PIXEL_RATIO;
  node.classList.add('saving');
  try {
    inlineMedia(node, ratio);
    return dataUrlToBlob(await toPng(node, { pixelRatio: ratio, fontEmbedCSS: fontCss() }));
  } finally {
    node.classList.remove('saving');
  }
}

/** Downloads a blob under a file name, through a short-lived blob: link. */
export function download(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export async function saveCardAsPng(node: HTMLElement, fileName: string): Promise<void> {
  download(await renderPng(node), fileName);
}
