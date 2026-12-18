import { AsyncLocalStorage } from 'node:async_hooks';

import {
  Injectable,
  type OnModuleDestroy,
  type OnModuleInit,
} from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';

import { type Prisma, PrismaClient } from '@/generated/prisma/client.js';
import type { UniqueEntityID } from '@/core/entities/unique-entity-id.js';
import { DomainEvents } from '@/core/events/domain-events.js';
import type { Env } from '@/infrastructure/env/env.js';
import { EnvService } from '@/infrastructure/env/env.service.js';

type PrismaLogConfig = NonNullable<
  ConstructorParameters<typeof PrismaClient>[0]
>['log'];

/**
 * Nível de log do client por ambiente. Nunca `query` em produção (ruído caro
 * e vaza parâmetro); teste só registra erro para não poluir a saída.
 */
export function resolvePrismaLogConfig(
  nodeEnv: Env['NODE_ENV'],
): PrismaLogConfig {
  switch (nodeEnv) {
    case 'production':
      return ['warn', 'error'];
    case 'test':
      return ['error'];
    case 'development':
    default:
      return ['info', 'warn', 'error'];
  }
}

interface TransactionScope {
  tx: Prisma.TransactionClient;
  pendingEvents: UniqueEntityID[];
}

/**
 * O client dentro da aplicação. Infraestrutura pura: só repositórios Prisma o
 * injetam — nunca um use case (esses dependem das ports, como `UnitOfWork`).
 *
 * Repositório usa SEMPRE `prisma.client.<modelo>`, nunca `prisma.<modelo>`:
 * só o `client` enxerga a transação aberta pelo `PrismaUnitOfWork`.
 */
@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  /**
   * Transação aberta pelo `PrismaUnitOfWork` no fluxo assíncrono atual, com os
   * agregados cujos eventos esperam o commit.
   */
  private readonly transaction = new AsyncLocalStorage<TransactionScope>();

  /**
   * O client com os delegates de modelo. O PrismaClient devolve um proxy do
   * construtor, mas em getters o `this` chega como o alvo cru (sem os
   * delegates `user`, ...): guardamos a referência vista no construtor.
   */
  private readonly root: Prisma.TransactionClient;

  constructor(env: EnvService) {
    super({
      adapter: new PrismaPg({ connectionString: env.get('DATABASE_URL') }),
      log: resolvePrismaLogConfig(env.get('NODE_ENV')),
    });
    this.root = this;
  }

  /**
   * O client que os repositórios devem usar: o da transação em curso, se
   * houver, senão o próprio. É assim que um repositório entra na unidade de
   * trabalho sem saber dela.
   */
  get client(): Prisma.TransactionClient {
    return this.transaction.getStore()?.tx ?? this.root;
  }

  isInTransaction(): boolean {
    return this.transaction.getStore() !== undefined;
  }

  /**
   * Os repositórios chamam no lugar de `DomainEvents.dispatchEventsForAggregate`.
   * Fora de transação despacha já; dentro, adia para depois do commit — um
   * rollback não pode mandar e-mail, e handler que grava não pode cair na
   * transação já fechada.
   */
  dispatchEventsAfterCommit(id: UniqueEntityID): void {
    const scope = this.transaction.getStore();

    if (scope) {
      scope.pendingEvents.push(id);
    } else {
      DomainEvents.dispatchEventsForAggregate(id);
    }
  }

  /** Aninhada reaproveita a transação externa (tudo ou nada, uma só). */
  async runInTransaction<T>(work: () => Promise<T>): Promise<T> {
    if (this.transaction.getStore()) {
      return work();
    }

    const pendingEvents: UniqueEntityID[] = [];
    let result: T;

    try {
      result = await this.$transaction((tx) =>
        this.transaction.run({ tx, pendingEvents }, work),
      );
    } catch (error) {
      for (const id of pendingEvents) {
        DomainEvents.discardEventsForAggregate(id);
      }

      throw error;
    }

    // Fora do escopo da transação: handlers usam o client normal
    this.transaction.exit(() => {
      for (const id of pendingEvents) {
        DomainEvents.dispatchEventsForAggregate(id);
      }
    });

    return result;
  }

  async onModuleInit(): Promise<void> {
    await this.$connect();
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
