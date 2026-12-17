import { BASE_TEST_ENV } from '@test/env/make-env.js';

import { validateEnv } from './env.js';

describe('validateEnv', () => {
  it('applies safe development defaults', () => {
    const env = validateEnv({ ...BASE_TEST_ENV, NODE_ENV: 'development' });

    expect(env).toMatchObject({
      PORT: 3333,
      CACHE_PROVIDER: 'memory',
      HASH_PROVIDER: 'bcrypt',
      MAILER_PROVIDER: 'ethereal',
      STORAGE_PROVIDER: 'disk',
      JWT_EXPIRES_IN_SECONDS: 900,
      MAILER_SMTP_SECURE: false,
    });
  });

  it('coerces numbers and booleans', () => {
    const env = validateEnv({
      ...BASE_TEST_ENV,
      PORT: '4000',
      MAILER_SMTP_SECURE: 'true',
    });

    expect(env.PORT).toBe(4000);
    expect(env.MAILER_SMTP_SECURE).toBe(true);
  });

  it('names every missing key without echoing values', () => {
    expect(() => validateEnv({ DATABASE_URL: 'not-a-url' })).toThrow(
      /DATABASE_URL[\s\S]*JWT_PRIVATE_KEY[\s\S]*MAILER_FROM_EMAIL/,
    );
    expect(() => validateEnv({ DATABASE_URL: 'secret-value' })).not.toThrow(
      /secret-value/,
    );
  });

  it.each([
    [{ CACHE_PROVIDER: 'redis' }, 'REDIS_URL'],
    [{ MAILER_PROVIDER: 'smtp' }, 'MAILER_SMTP_HOST'],
    [{ MAILER_PROVIDER: 'resend' }, 'MAILER_RESEND_API_KEY'],
    [{ STORAGE_PROVIDER: 'r2' }, 'STORAGE_R2_BUCKET'],
    [{ STORAGE_PROVIDER: 's3' }, 'STORAGE_S3_REGION'],
  ])('requires provider keys for %o', (override, missingKey) => {
    expect(() => validateEnv({ ...BASE_TEST_ENV, ...override })).toThrow(
      missingKey,
    );
  });

  it('accepts a complete r2 configuration', () => {
    const env = validateEnv({
      ...BASE_TEST_ENV,
      STORAGE_PROVIDER: 'r2',
      STORAGE_R2_ACCOUNT_ID: 'acc',
      STORAGE_R2_BUCKET: 'bucket',
      STORAGE_R2_ACCESS_KEY_ID: 'id',
      STORAGE_R2_SECRET_ACCESS_KEY: 'secret',
    });

    expect(env.STORAGE_PROVIDER).toBe('r2');
  });

  it.each([
    [{ MAILER_PROVIDER: 'ethereal' }, 'MAILER_PROVIDER=ethereal'],
    [
      { MAILER_PROVIDER: 'resend', MAILER_RESEND_API_KEY: 're_x' },
      'STORAGE_PROVIDER=disk',
    ],
  ])(
    'refuses development-only providers in production (%o)',
    (override, msg) => {
      expect(() =>
        validateEnv({ ...BASE_TEST_ENV, NODE_ENV: 'production', ...override }),
      ).toThrow(msg);
    },
  );
});
