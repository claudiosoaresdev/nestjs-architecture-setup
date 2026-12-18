import { Injectable } from '@nestjs/common';

import { UnitOfWork } from '@/core/transactions/unit-of-work.js';

import { PrismaService } from './prisma.service.js';

/**
 * Transação interativa do Prisma. Os repositórios leem `prisma.client`, que
 * dentro de `run` é o client da transação (AsyncLocalStorage).
 */
@Injectable()
export class PrismaUnitOfWork extends UnitOfWork {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  run<T>(work: () => Promise<T>): Promise<T> {
    return this.prisma.runInTransaction(work);
  }
}
