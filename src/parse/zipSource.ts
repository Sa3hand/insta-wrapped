import { BlobReader, BlobWriter, configure, TextWriter, ZipReader, type FileEntry } from '@zip.js/zip.js';
import { mimeFor, missing, relativePaths, type ExportSource } from './source';

export class NotAZipError extends Error {
  constructor(cause?: unknown) {
    super('Not a ZIP file', { cause });
    this.name = 'NotAZipError';
  }
}

configure({ useWebWorkers: false });

/**
 * Reads only the ZIP's directory up front. Each file is unpacked when asked for, so a large export
 * with media never sits in memory whole.
 */
export async function zipSource(file: Blob): Promise<ExportSource> {
  let entries: FileEntry[];
  try {
    const reader = new ZipReader(new BlobReader(file));
    entries = (await reader.getEntries()).filter((e): e is FileEntry => !e.directory);
  } catch (e) {
    throw new NotAZipError(e);
  }
  const byName = new Map(entries.map(e => [e.filename, e]));
  const map = relativePaths(entries.map(e => e.filename));
  const entry = (path: string) => {
    const name = map.get(path);
    const e = name === undefined ? undefined : byName.get(name);
    if (!e) throw missing(path);
    return e;
  };
  return {
    paths: [...map.keys()],
    readText: path => entry(path).getData(new TextWriter()),
    readBlob: path => entry(path).getData(new BlobWriter(mimeFor(path))),
  };
}
