import { createPrivateKey, createPublicKey } from 'node:crypto';

export interface JwtKeyPair {
  privateKeyPem: string;
  publicKeyPem: string;
}

/**
 * Decodifica o par RS256 do ambiente (PEM em base64, uma linha só — gerado por
 * `npm run jwt:keys`) e prova que as duas metades são chaves de verdade E do
 * MESMO par. Falha derruba o boot com o motivo, nunca com o valor.
 */
export function decodeJwtKeyPair(
  privateKeyBase64: string,
  publicKeyBase64: string,
): JwtKeyPair {
  const privateKeyPem = Buffer.from(privateKeyBase64, 'base64').toString(
    'utf8',
  );
  const publicKeyPem = Buffer.from(publicKeyBase64, 'base64').toString('utf8');

  let derivedPublic: string;
  let declaredPublic: string;

  try {
    derivedPublic = createPublicKey(createPrivateKey(privateKeyPem))
      .export({ type: 'spki', format: 'pem' })
      .toString();
  } catch {
    throw new Error('JWT_PRIVATE_KEY is not a base64-encoded PEM private key');
  }

  try {
    declaredPublic = createPublicKey(publicKeyPem)
      .export({ type: 'spki', format: 'pem' })
      .toString();
  } catch {
    throw new Error('JWT_PUBLIC_KEY is not a base64-encoded PEM public key');
  }

  if (derivedPublic !== declaredPublic) {
    throw new Error('JWT_PUBLIC_KEY does not match JWT_PRIVATE_KEY');
  }

  return { privateKeyPem, publicKeyPem };
}
