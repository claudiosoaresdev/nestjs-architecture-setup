import { Module } from '@nestjs/common';

import { UnitOfWork } from '@/core/transactions/unit-of-work.js';

import { PrismaService } from './prisma/prisma.service.js';
import { PrismaUnitOfWork } from './prisma/prisma-unit-of-work.js';

/**
 * Persistência. Aqui também moram os bindings port → adapter dos repositórios
 * de cada contexto, quando existirem:
 *
 *   { provide: UsersRepository, useClass: PrismaUsersRepository }
 *
 * Os repositórios Prisma leem `prisma.client` (nunca `prisma.<modelo>`): é
 * assim que entram na transação do `UnitOfWork` sem saber dela.
 *
 * Exporta as PORTS (e o `PrismaService` para query services de leitura).
 */
@Module({
  providers: [
    PrismaService,
    // Transação: os repositórios Prisma entram nela via `prisma.client`
    { provide: UnitOfWork, useClass: PrismaUnitOfWork },
  ],
  exports: [PrismaService, UnitOfWork],
})
export class DatabaseModule {}
