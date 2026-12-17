import { Module } from '@nestjs/common';

import { PrismaService } from './prisma/prisma.service.js';

/**
 * Persistência. Aqui também moram os bindings port → adapter dos repositórios
 * de cada contexto, quando existirem:
 *
 *   { provide: UsersRepository, useClass: PrismaUsersRepository }
 *
 * Exporta as PORTS (e o `PrismaService` para query services de leitura).
 */
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class DatabaseModule {}
