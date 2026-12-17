// Gera um par RS256 no formato do ambiente (PEM em base64, uma linha).
//
//   npm run jwt:keys              # imprime as duas linhas
//   npm run jwt:keys -- --write   # grava/atualiza no .env (sem imprimir)
//
// Use um par por ambiente. Em produção, cadastre as duas variáveis como
// secret no provedor (Render: Environment > Secret).
import { generateKeyPairSync } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const { privateKey, publicKey } = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  publicKeyEncoding: { type: 'spki', format: 'pem' },
});

const values = {
  JWT_PRIVATE_KEY: Buffer.from(privateKey).toString('base64'),
  JWT_PUBLIC_KEY: Buffer.from(publicKey).toString('base64'),
};

if (!process.argv.includes('--write')) {
  for (const [key, value] of Object.entries(values)) {
    console.log(`${key}=${value}`);
  }
  process.exit(0);
}

const file = '.env';

if (!existsSync(file)) {
  console.error('.env não existe: rode `cp .env.example .env` antes.');
  process.exit(1);
}

let content = readFileSync(file, 'utf8');

for (const [key, value] of Object.entries(values)) {
  const line = `${key}=${value}`;
  const pattern = new RegExp(`^${key}=.*$`, 'm');

  content = pattern.test(content)
    ? content.replace(pattern, line)
    : `${content.trimEnd()}\n${line}\n`;
}

writeFileSync(file, content);
console.log('JWT_PRIVATE_KEY e JWT_PUBLIC_KEY gravadas no .env');
