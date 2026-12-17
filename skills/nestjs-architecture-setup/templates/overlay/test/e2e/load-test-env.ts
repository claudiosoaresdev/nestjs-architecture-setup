import { existsSync, readFileSync } from 'node:fs';

import { config, parse } from 'dotenv';

function withPort(url: string | undefined, port: string): string | undefined {
  if (!url) {
    return url;
  }

  const parsed = new URL(url);
  parsed.port = port;

  return parsed.toString();
}

/**
 * Carrega o `.env.test` (commitado, portas padrão 5433/6380) POR CIMA do
 * processo e aplica as portas de teste da MÁQUINA, se o `.env` local as
 * redefinir (`POSTGRES_TEST_PORT`, `REDIS_TEST_PORT`). São as mesmas chaves que
 * o docker-compose lê — uma fonte só para a porta, sem editar arquivo
 * versionado quando a 5433 está ocupada numa máquina.
 */
export function loadTestEnv(): void {
  config({ path: '.env.test', override: true, quiet: true });

  if (!existsSync('.env')) {
    return;
  }

  const local = parse(readFileSync('.env'));

  if (local.POSTGRES_TEST_PORT) {
    process.env.DATABASE_URL = withPort(
      process.env.DATABASE_URL,
      local.POSTGRES_TEST_PORT,
    );
  }

  if (local.REDIS_TEST_PORT) {
    process.env.REDIS_URL = withPort(
      process.env.REDIS_URL,
      local.REDIS_TEST_PORT,
    );
  }
}
