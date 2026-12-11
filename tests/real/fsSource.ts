import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { mimeFor, missing, relativePaths, type ExportSource } from '../../src/parse/source';

/** An extracted export on disk, read with node:fs. Test-only: the page never touches the file system. */
export function fsSource(dir: string): ExportSource {
  const raw = readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter(e => e.isFile())
    .map(e => relative(dir, join(e.parentPath, e.name)).replaceAll('\\', '/'));
  const map = relativePaths(raw);
  const file = (path: string) => {
    const name = map.get(path);
    if (name === undefined) throw missing(path);
    return join(dir, name);
  };
  return {
    paths: [...map.keys()],
    readText: async path => readFileSync(file(path), 'utf8'),
    readBlob: async path => new Blob([readFileSync(file(path))], { type: mimeFor(path) }),
  };
}
