import { generateKeyPairSync } from 'node:crypto';

/** Par RS256 efêmero, já no formato do ambiente (PEM em base64). */
export function generateJwtKeys(): {
  JWT_PRIVATE_KEY: string;
  JWT_PUBLIC_KEY: string;
} {
  const { privateKey, publicKey } = generateKeyPairSync('rsa', {
    modulusLength: 2048,
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
    publicKeyEncoding: { type: 'spki', format: 'pem' },
  });

  return {
    JWT_PRIVATE_KEY: Buffer.from(privateKey).toString('base64'),
    JWT_PUBLIC_KEY: Buffer.from(publicKey).toString('base64'),
  };
}
