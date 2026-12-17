import {
  Injectable,
  type OnModuleDestroy,
  type OnModuleInit,
} from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';

import { PrismaClient } from '@/generated/prisma/client.js';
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

/**
 * O client dentro da aplicação. Infraestrutura pura: só repositórios Prisma o
 * injetam — nunca um use case (esses dependem das ports).
 */
@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  constructor(env: EnvService) {
    super({
      adapter: new PrismaPg({ connectionString: env.get('DATABASE_URL') }),
      log: resolvePrismaLogConfig(env.get('NODE_ENV')),
    });
  }

  async onModuleInit(): Promise<void> {
    await this.$connect();
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
