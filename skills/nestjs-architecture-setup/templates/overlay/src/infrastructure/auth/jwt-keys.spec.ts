import { generateJwtKeys } from '@test/auth/generate-jwt-keys.js';

import { decodeJwtKeyPair } from './jwt-keys.js';

describe('decodeJwtKeyPair', () => {
  const keys = generateJwtKeys();

  it('decodes a matching key pair', () => {
    const pair = decodeJwtKeyPair(keys.JWT_PRIVATE_KEY, keys.JWT_PUBLIC_KEY);

    expect(pair.privateKeyPem).toContain('BEGIN PRIVATE KEY');
    expect(pair.publicKeyPem).toContain('BEGIN PUBLIC KEY');
  });

  it('rejects an invalid private key', () => {
    expect(() => decodeJwtKeyPair('bm9wZQ==', keys.JWT_PUBLIC_KEY)).toThrow(
      'JWT_PRIVATE_KEY',
    );
  });

  it('rejects an invalid public key', () => {
    expect(() => decodeJwtKeyPair(keys.JWT_PRIVATE_KEY, 'bm9wZQ==')).toThrow(
      'JWT_PUBLIC_KEY is not',
    );
  });

  it('rejects keys from different pairs', () => {
    const other = generateJwtKeys();

    expect(() =>
      decodeJwtKeyPair(keys.JWT_PRIVATE_KEY, other.JWT_PUBLIC_KEY),
    ).toThrow('does not match');
  });
});
