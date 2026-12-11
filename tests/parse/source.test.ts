// @vitest-environment node
import { BlobWriter, TextReader, Uint8ArrayReader, ZipWriter } from '@zip.js/zip.js';
import { memorySource, rootPrefix } from '../../src/parse/source';
import { NotAZipError, zipSource } from '../../src/parse/zipSource';
import { folderSource } from '../../src/parse/folderSource';

const LIKES = 'your_instagram_activity/likes/liked_posts.json';

async function makeZip(): Promise<Blob> {
  const w = new ZipWriter(new BlobWriter('application/zip'));
  await w.add(`wrap/${LIKES}`, new TextReader('[]'));
  // stored, not compressed, so the archive really is 5 MB and only its end is read to find the entries
  await w.add('wrap/media/big.bin', new Uint8ArrayReader(new Uint8Array(5 * 1024 * 1024)), { level: 0 });
  return w.close();
}

/** A file that refuses to be read in one go, like a 1 GB export on a phone should never be. */
class NoWholeRead extends Blob {
  override arrayBuffer(): Promise<ArrayBuffer> { throw new Error('read the whole file'); }
  override text(): Promise<string> { throw new Error('read the whole file'); }
  override bytes(): Promise<Uint8Array<ArrayBuffer>> { throw new Error('read the whole file'); }
}

describe('rootPrefix', () => {
  it('finds the folder above your_instagram_activity', () => {
    expect(rootPrefix(['instagram-x/your_instagram_activity/likes/liked_posts.json', 'instagram-x/media/a.jpg'])).toBe('instagram-x/');
    expect(rootPrefix([LIKES])).toBe('');
  });
  it('returns null when it is not an Instagram export', () => {
    expect(rootPrefix(['foo/bar.json'])).toBe(null);
  });
});

describe('zipSource', () => {
  it('lists and reads entries with the root stripped', async () => {
    const src = await zipSource(await makeZip());
    expect(src.paths).toContain(LIKES);
    expect(src.paths).toContain('media/big.bin');
    expect(await src.readText(LIKES)).toBe('[]');
    expect((await src.readBlob('media/big.bin')).size).toBe(5 * 1024 * 1024);
  });
  it('never reads the whole archive into memory', async () => {
    const src = await zipSource(new NoWholeRead([await makeZip()]));
    expect(await src.readText(LIKES)).toBe('[]');
  });
  it('rejects a file that is not a zip', async () => {
    await expect(zipSource(new Blob(['not a zip']))).rejects.toBeInstanceOf(NotAZipError);
  });
});

describe('folderSource', () => {
  it('uses the relative path below the export folder', async () => {
    const f = new File(['[]'], 'liked_posts.json');
    Object.defineProperty(f, 'webkitRelativePath', { value: `ALLinstagram-u/${LIKES}` });
    const src = folderSource([f]);
    expect(src.paths).toEqual([LIKES]);
    expect(await src.readText(LIKES)).toBe('[]');
  });
});

describe('memorySource', () => {
  it('serves strings and blobs', async () => {
    const src = memorySource({ [`x/${LIKES}`]: '[1]', 'x/media/a.jpg': new Blob(['img']) });
    expect(src.paths.sort()).toEqual(['media/a.jpg', LIKES]);
    expect(await src.readText(LIKES)).toBe('[1]');
    expect(await (await src.readBlob('media/a.jpg')).text()).toBe('img');
  });
  it('fails clearly for a missing path', async () => {
    await expect(memorySource({}).readText('nope.json')).rejects.toThrow('nope.json');
  });
});
