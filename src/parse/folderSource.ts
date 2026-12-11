import { relativePaths, missing, type ExportSource } from './source';

/** Files from <input webkitdirectory>; each carries its path below the chosen folder. */
export function folderSource(files: File[]): ExportSource {
  const byPath = new Map(files.map(f => [f.webkitRelativePath || f.name, f]));
  const map = relativePaths([...byPath.keys()]);
  const file = (path: string) => {
    const key = map.get(path);
    const f = key === undefined ? undefined : byPath.get(key);
    if (!f) throw missing(path);
    return f;
  };
  return {
    paths: [...map.keys()],
    readText: async path => file(path).text(),
    readBlob: async path => file(path),
  };
}
