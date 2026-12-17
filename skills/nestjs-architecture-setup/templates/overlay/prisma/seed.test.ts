import { PrismaPg } from '@prisma/adapter-pg';

import { PrismaClient } from '../src/generated/prisma/client.js';
import { BcryptHasher } from '../src/infrastructure/cryptography/bcrypt-hasher.js';
import { TEST_USER } from './seed.test.data.js';

// Seed de TESTE — roda UMA vez, no banco-template dos e2e
// (`test/e2e/global-setup.ts`). Cada arquivo de e2e recebe um clone com estes
// dados. Fica fora do `prisma.config.ts` de propósito: nenhum comando de
// conveniência o dispara contra o banco de desenvolvimento.
//
// Mínimo e determinístico: ids e e-mails literais (ver `seed.test.data.ts`).

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl?.includes('_test')) {
  throw new Error('seed.test refuses to run outside a *_test database');
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: databaseUrl }),
});

try {
  await prisma.user.create({
    data: {
      id: TEST_USER.id,
      name: TEST_USER.name,
      email: TEST_USER.email,
      passwordHash: await new BcryptHasher(4).hash(TEST_USER.password),
    },
  });
} finally {
  await prisma.$disconnect();
}
