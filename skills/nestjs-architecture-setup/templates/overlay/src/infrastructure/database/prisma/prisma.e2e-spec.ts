import { TEST_USER } from '../../../../prisma/seed.test.data.js';
import { makeEnvService } from '@test/env/make-env.js';

import { BcryptHasher } from '@/infrastructure/cryptography/bcrypt-hasher.js';

import { PrismaService } from './prisma.service.js';

describe('PrismaService (e2e)', () => {
  const prisma = new PrismaService(
    makeEnvService({
      DATABASE_URL: process.env.DATABASE_URL,
      NODE_ENV: 'test',
    }),
  );

  beforeAll(async () => {
    await prisma.onModuleInit();
  });

  afterAll(async () => {
    await prisma.onModuleDestroy();
  });

  it('runs on a database cloned for this file, never on the template', async () => {
    const [{ current_database: name }] = await prisma.$queryRaw<
      { current_database: string }[]
    >`SELECT current_database()`;

    expect(name).toMatch(/_test_w[0-9a-f]{12}$/);
  });

  it('starts with the test seed baseline', async () => {
    const user = await prisma.user.findUniqueOrThrow({
      where: { email: TEST_USER.email },
    });

    expect(user.id).toBe(TEST_USER.id);
    expect(
      await new BcryptHasher().compare(TEST_USER.password, user.passwordHash),
    ).toBe(true);
  });

  it('writes and enforces constraints from the migrations', async () => {
    await prisma.user.create({
      data: { name: 'Ana', email: 'ana@example.com', passwordHash: 'x' },
    });

    await expect(
      prisma.user.create({
        data: { name: 'Ana 2', email: 'ana@example.com', passwordHash: 'x' },
      }),
    ).rejects.toThrow();
  });
});
