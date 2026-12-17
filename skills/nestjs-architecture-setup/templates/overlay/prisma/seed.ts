import 'dotenv/config';

import { PrismaPg } from '@prisma/adapter-pg';

import { PrismaClient } from '../src/generated/prisma/client.js';
import { BcryptHasher } from '../src/infrastructure/cryptography/bcrypt-hasher.js';
import { ScryptHasher } from '../src/infrastructure/cryptography/scrypt-hasher.js';

// Seed de DESENVOLVIMENTO — roda com `npm run db:seed` (e no `docker:up` e no
// `db:reset`). Cria só o que não dá para criar pela própria interface.
//
// IDEMPOTENTE pela chave natural (e-mail): rodar duas vezes não duplica, e o
// `update` devolve a senha ao valor conhecido.
//
// O hash usa o MESMO adapter da aplicação, escolhido por `HASH_PROVIDER` —
// senão o login do usuário semeado falharia ao trocar de algoritmo.
//
// A senha é literal e só existe no ambiente local.

const DEV_ADMIN = {
  name: 'Admin',
  email: 'admin@example.com',
  password: 'Admin123@',
};

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error('DATABASE_URL is required to run the seed');
}

if (process.env.NODE_ENV === 'production') {
  throw new Error('The development seed must never run in production');
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: databaseUrl }),
});

const hasher =
  process.env.HASH_PROVIDER === 'scrypt'
    ? new ScryptHasher()
    : new BcryptHasher(Number(process.env.HASH_BCRYPT_ROUNDS ?? 10));

async function main() {
  const passwordHash = await hasher.hash(DEV_ADMIN.password);

  await prisma.user.upsert({
    where: { email: DEV_ADMIN.email },
    create: { name: DEV_ADMIN.name, email: DEV_ADMIN.email, passwordHash },
    update: { name: DEV_ADMIN.name, passwordHash },
  });

  console.log(`Seed: ${DEV_ADMIN.email} / ${DEV_ADMIN.password}`);
}

try {
  await main();
} finally {
  await prisma.$disconnect();
}
