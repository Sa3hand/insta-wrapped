import type { ExportSource } from '../parse/source';

let cache = new WeakMap<ExportSource, Map<string, Promise<string>>>();
let live: string[] = [];
let generation = 0;

/** A blob: URL for one of the export's own media files, unpacked once and kept until revokeAll. */
export function mediaUrl(src: ExportSource, path: string): Promise<string> {
  let urls = cache.get(src);
  if (!urls) cache.set(src, (urls = new Map()));
  const known = urls.get(path);
  if (known) return known;
  const gen = generation;
  const url = src.readBlob(path).then(blob => {
    const u = URL.createObjectURL(blob);
    if (gen === generation) live.push(u);
    else URL.revokeObjectURL(u); // the export was closed while this file was unpacking
    return u;
  });
  urls.set(path, url);
  url.catch(() => urls.delete(path)); // a failed read can be tried again
  return url;
}

/** Frees every media URL, for "Load another export". */
export function revokeAll(): void {
  for (const u of live) URL.revokeObjectURL(u);
  live = [];
  generation++;
  cache = new WeakMap();
}
