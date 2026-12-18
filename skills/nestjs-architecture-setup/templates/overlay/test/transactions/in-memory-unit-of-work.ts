import { UnitOfWork } from '@/core/transactions/unit-of-work.js';

/**
 * Executa direto: os repositórios em memória não têm o que desfazer. O
 * rollback real é coberto pelos e2e contra o Postgres.
 */
export class InMemoryUnitOfWork extends UnitOfWork {
  run<T>(work: () => Promise<T>): Promise<T> {
    return work();
  }
}
