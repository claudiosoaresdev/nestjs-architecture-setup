import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  type S3Client,
  S3ServiceException,
} from '@aws-sdk/client-s3';

import { InvalidStorageKeyError } from '@/core/storage/storage-key.js';

import { S3StorageRepository } from './s3-storage-repository.js';

function notFound(name: string) {
  return new S3ServiceException({
    name,
    $fault: 'client',
    $metadata: { httpStatusCode: 404 },
  });
}

describe('S3StorageRepository', () => {
  const send = vi.fn();
  const storage = new S3StorageRepository({ send }, 'bucket');

  beforeEach(() => send.mockReset());

  it('puts the object with its content type', async () => {
    send.mockResolvedValue({});

    await storage.upload({
      key: 'a/file.png',
      body: Buffer.from('x'),
      contentType: 'image/png',
    });

    const command = send.mock.calls[0][0] as PutObjectCommand;
    expect(command).toBeInstanceOf(PutObjectCommand);
    expect(command.input).toMatchObject({
      Bucket: 'bucket',
      Key: 'a/file.png',
      ContentType: 'image/png',
    });
  });

  it('downloads the object body', async () => {
    send.mockResolvedValue({
      Body: { transformToByteArray: () => Promise.resolve(Buffer.from('hi')) },
    });

    expect((await storage.download('file.txt'))?.toString()).toBe('hi');
    expect(send.mock.calls[0][0]).toBeInstanceOf(GetObjectCommand);
  });

  it('returns null for a missing object', async () => {
    send.mockRejectedValueOnce(notFound('NoSuchKey'));

    expect(await storage.download('missing.txt')).toBeNull();
  });

  it('checks existence with HEAD', async () => {
    send.mockResolvedValueOnce({}).mockRejectedValueOnce(notFound('NotFound'));

    expect(await storage.exists('a.txt')).toBe(true);
    expect(await storage.exists('b.txt')).toBe(false);
    expect(send.mock.calls[0][0]).toBeInstanceOf(HeadObjectCommand);
  });

  it('rethrows unexpected errors', async () => {
    send.mockRejectedValueOnce(new Error('network down'));

    await expect(storage.exists('a.txt')).rejects.toThrow('network down');
  });

  it('deletes the object', async () => {
    send.mockResolvedValue({});

    await storage.delete('a.txt');

    expect(send.mock.calls[0][0]).toBeInstanceOf(DeleteObjectCommand);
  });

  it('validates keys before calling the bucket', async () => {
    await expect(storage.delete('../x')).rejects.toThrow(
      InvalidStorageKeyError,
    );
    expect(send).not.toHaveBeenCalled();
  });

  it('points R2 to the Cloudflare endpoint', async () => {
    const r2 = S3StorageRepository.forR2({
      accountId: 'acc123',
      bucket: 'b',
      accessKeyId: 'id',
      secretAccessKey: 'secret',
    });
    const client = (r2 as unknown as { client: S3Client }).client;
    const endpoint = await client.config.endpoint?.();

    expect(endpoint?.hostname).toBe('acc123.r2.cloudflarestorage.com');
    expect(await client.config.region()).toBe('auto');
  });
});
