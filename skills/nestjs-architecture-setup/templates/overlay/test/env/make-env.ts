import type { Env } from '@/infrastructure/env/env.js';
import { EnvService } from '@/infrastructure/env/env.service.js';

/** Ambiente mínimo válido para testes unitários (nenhum valor é real). */
export const BASE_TEST_ENV: Record<string, string> = {
  NODE_ENV: 'test',
  DATABASE_URL: 'postgresql://postgres:postgres@localhost:5433/app_test',
  JWT_PRIVATE_KEY: 'test-private-key',
  JWT_PUBLIC_KEY: 'test-public-key',
  MAILER_FROM_EMAIL: 'no-reply@example.com',
  MAILER_FROM_NAME: 'App',
};

/** `EnvService` dublado: devolve os valores dados, sem ConfigModule. */
export function makeEnvService(values: Partial<Env>): EnvService {
  return {
    get: (key: keyof Env) => values[key],
  } as unknown as EnvService;
}
