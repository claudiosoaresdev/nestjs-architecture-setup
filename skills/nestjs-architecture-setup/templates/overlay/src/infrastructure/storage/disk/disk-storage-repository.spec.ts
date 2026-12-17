import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { InvalidStorageKeyError } from '@/core/storage/storage-key.js';

import { DiskStorageRepository } from './disk-storage-repository.js';

describe('DiskStorageRepository', () => {
  let root: string;
  let storage: DiskStorageRepository;

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), 'storage-'));
    storage = new DiskStorageRepository(root);
  });

  afterEach(async () => {
    await rm(root, { recursive: true, force: true });
  });

  it('uploads, checks and downloads a file in nested folders', async () => {
    const body = Buffer.from('hello');

    await expect(
      storage.upload({ key: 'a/b/file.txt', body, contentType: 'text/plain' }),
    ).resolves.toEqual({ key: 'a/b/file.txt' });

    expect(await storage.exists('a/b/file.txt')).toBe(true);
    expect((await storage.download('a/b/file.txt'))?.toString()).toBe('hello');
  });

  it('returns null / false for missing files', async () => {
    expect(await storage.download('missing.txt')).toBeNull();
    expect(await storage.exists('missing.txt')).toBe(false);
  });

  it('deletes idempotently', async () => {
    await storage.upload({
      key: 'x.txt',
      body: Buffer.from('x'),
      contentType: 'text/plain',
    });

    await storage.delete('x.txt');
    await storage.delete('x.txt');

    expect(await storage.exists('x.txt')).toBe(false);
  });

  it('refuses keys that escape the root', async () => {
    await expect(storage.download('../secret')).rejects.toThrow(
      InvalidStorageKeyError,
    );
    await expect(
      storage.upload({
        key: '/etc/passwd',
        body: Buffer.from(''),
        contentType: 'text/plain',
      }),
    ).rejects.toThrow(InvalidStorageKeyError);
  });
});
