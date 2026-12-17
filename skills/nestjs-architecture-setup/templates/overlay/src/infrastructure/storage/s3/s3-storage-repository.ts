import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
  S3ServiceException,
} from '@aws-sdk/client-s3';

import { assertValidStorageKey } from '@/core/storage/storage-key.js';
import {
  type StoredObject,
  StorageRepository,
  type UploadParams,
} from '@/core/storage/storage-repository.js';

export interface S3Options {
  region: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
  /** Endpoint compatível com S3 (MinIO, R2...). */
  endpoint?: string;
}

export interface R2Options {
  accountId: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
}

/**
 * Armazenamento em bucket S3 — serve `s3` (AWS ou compatível) e `r2`
 * (Cloudflare R2 é S3-compatível: muda só endpoint e região). O client chega
 * pronto para o adapter ser testável sem rede.
 */
export class S3StorageRepository extends StorageRepository {
  constructor(
    private readonly client: Pick<S3Client, 'send'>,
    private readonly bucket: string,
  ) {
    super();
  }

  static forS3(options: S3Options): S3StorageRepository {
    return new S3StorageRepository(
      new S3Client({
        region: options.region,
        endpoint: options.endpoint,
        forcePathStyle: Boolean(options.endpoint),
        credentials: {
          accessKeyId: options.accessKeyId,
          secretAccessKey: options.secretAccessKey,
        },
      }),
      options.bucket,
    );
  }

  static forR2(options: R2Options): S3StorageRepository {
    return new S3StorageRepository(
      new S3Client({
        region: 'auto',
        endpoint: `https://${options.accountId}.r2.cloudflarestorage.com`,
        credentials: {
          accessKeyId: options.accessKeyId,
          secretAccessKey: options.secretAccessKey,
        },
      }),
      options.bucket,
    );
  }

  async upload({
    key,
    body,
    contentType,
  }: UploadParams): Promise<StoredObject> {
    assertValidStorageKey(key);

    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: body,
        ContentType: contentType,
      }),
    );

    return { key };
  }

  async download(key: string): Promise<Buffer | null> {
    assertValidStorageKey(key);

    try {
      const response = await this.client.send(
        new GetObjectCommand({ Bucket: this.bucket, Key: key }),
      );

      if (!response.Body) {
        return null;
      }

      return Buffer.from(await response.Body.transformToByteArray());
    } catch (error) {
      if (isNotFound(error)) {
        return null;
      }
      throw error;
    }
  }

  async delete(key: string): Promise<void> {
    assertValidStorageKey(key);

    await this.client.send(
      new DeleteObjectCommand({ Bucket: this.bucket, Key: key }),
    );
  }

  async exists(key: string): Promise<boolean> {
    assertValidStorageKey(key);

    try {
      await this.client.send(
        new HeadObjectCommand({ Bucket: this.bucket, Key: key }),
      );
      return true;
    } catch (error) {
      if (isNotFound(error)) {
        return false;
      }
      throw error;
    }
  }
}

function isNotFound(error: unknown): boolean {
  return (
    error instanceof S3ServiceException &&
    (error.name === 'NoSuchKey' ||
      error.name === 'NotFound' ||
      error.$metadata.httpStatusCode === 404)
  );
}
