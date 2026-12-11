/** A read-only view of an Instagram export, whether it came as a ZIP, a folder or (in tests) memory. */
export interface ExportSource {
  /** Relative to the export root, with forward slashes. */
  paths: string[];
  readText(path: string): Promise<string>;
  readBlob(path: string): Promise<Blob>;
}

const MARKER = 'your_instagram_activity/';

/** The folder the export sits in ('' or 'name/'), or null when no path looks like an Instagram export. */
export function rootPrefix(allPaths: string[]): string | null {
  for (const p of allPaths) {
    const i = p.indexOf(MARKER);
    if (i === 0 || (i > 0 && p[i - 1] === '/')) return p.slice(0, i);
  }
  return null;
}

/** Forward slashes, and the export root removed when there is one. */
export function relativePaths(raw: string[]): Map<string, string> {
  const norm = raw.map(p => p.replace(/\\/g, '/'));
  const root = rootPrefix(norm) ?? '';
  const out = new Map<string, string>();
  norm.forEach((p, i) => {
    if (p.startsWith(root)) out.set(p.slice(root.length), raw[i]);
  });
  return out;
}

const MIME: Record<string, string> = {
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', heic: 'image/heic',
  mp4: 'video/mp4', mov: 'video/quicktime', m4a: 'audio/mp4', json: 'application/json',
};

/** A content type from the file name, so blob: URLs of videos play. */
export function mimeFor(path: string): string {
  return MIME[path.slice(path.lastIndexOf('.') + 1).toLowerCase()] ?? 'application/octet-stream';
}

export function missing(path: string): Error {
  return new Error(`Not in this export: ${path}`);
}

export function memorySource(files: Record<string, string | Blob>): ExportSource {
  const map = relativePaths(Object.keys(files));
  const get = (path: string) => {
    const key = map.get(path);
    if (key === undefined) throw missing(path);
    return files[key];
  };
  return {
    paths: [...map.keys()],
    readText: async path => {
      const v = get(path);
      return typeof v === 'string' ? v : v.text();
    },
    readBlob: async path => {
      const v = get(path);
      return typeof v === 'string' ? new Blob([v], { type: mimeFor(path) }) : v;
    },
  };
}
