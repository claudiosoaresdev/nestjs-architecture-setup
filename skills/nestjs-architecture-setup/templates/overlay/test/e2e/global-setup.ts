import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

import type { TestProject } from 'vitest/node';

import { generateJwtKeys } from '../auth/generate-jwt-keys.js';
import {
  databaseNameOf,
  quoteIdent,
  withAdminClient,
  withDatabase,
} from './database.js';
import { loadTestEnv } from './load-test-env.js';

export interface E2EDatabase {
  adminUrl: string;
  baseUrl: string;
  baseName: string;
  templateName: string;
}

declare module 'vitest' {
  export interface ProvidedContext {
    e2eDatabase: E2EDatabase;
    jwtKeys: { JWT_PRIVATE_KEY: string; JWT_PUBLIC_KEY: string };
  }
}

const PRISMA_BIN = resolve('node_modules/.bin/prisma');
const TSX_BIN = resolve('node_modules/.bin/tsx');

/**
 * Impressão digital do que define o conteúdo do template: schema, migrations e
 * seed de teste. Se nada mudou desde a última execução, o template é REUSADO —
 * a suíte não paga `migrate deploy` + seed a cada rodada.
 */
function fingerprint(): string {
  const hash = createHash('sha256');
  const files = [
    'prisma/schema.prisma',
    'prisma/seed.test.ts',
    'prisma/seed.test.data.ts',
    ...listFiles('prisma/migrations'),
  ].sort();

  for (const file of files) {
    hash.update(file).update(readFileSync(file));
  }

  return hash.digest('hex');
}

function listFiles(dir: string): string[] {
  try {
    return readdirSync(dir).flatMap((entry) => {
      const path = join(dir, entry);
      return statSync(path).isDirectory() ? listFiles(path) : [path];
    });
  } catch {
    return [];
  }
}

async function dropWorkerDatabases(db: E2EDatabase): Promise<void> {
  await withAdminClient(db.adminUrl, async (client) => {
    const { rows } = await client.query<{ datname: string }>(
      'SELECT datname FROM pg_database WHERE datname LIKE $1',
      [`${db.baseName}\\_w%`],
    );

    for (const { datname } of rows) {
      await client.query(
        `DROP DATABASE IF EXISTS ${quoteIdent(datname)} WITH (FORCE)`,
      );
    }
  });
}

/**
 * Prepara UMA vez por execução o banco-template dos e2e:
 *
 *   1. dropa clones órfãos de execuções que caíram no meio;
 *   2. se o fingerprint mudou, recria `<base>_template`, roda
 *      `prisma migrate deploy` e o `seed.test.ts` nele;
 *   3. entrega aos workers (via `provide`) os nomes e um par JWT efêmero.
 *
 * Cada arquivo de teste então clona o template (`setup-e2e.ts`).
 */
export default async function setup(project: TestProject) {
  loadTestEnv();

  const baseUrl = process.env.DATABASE_URL;

  if (!baseUrl) {
    throw new Error('DATABASE_URL is missing from .env.test');
  }

  const baseName = databaseNameOf(baseUrl);
  const db: E2EDatabase = {
    adminUrl: withDatabase(baseUrl, 'postgres'),
    baseUrl,
    baseName,
    templateName: `${baseName}_template`,
  };
  const templateUrl = withDatabase(baseUrl, db.templateName);
  const expected = fingerprint();

  await dropWorkerDatabases(db);

  const current = await withAdminClient(db.adminUrl, async (client) => {
    const { rows } = await client.query<{ comment: string | null }>(
      `SELECT shobj_description(oid, 'pg_database') AS comment
         FROM pg_database WHERE datname = $1`,
      [db.templateName],
    );
    return rows[0]?.comment ?? null;
  });

  if (current !== expected) {
    const template = quoteIdent(db.templateName);

    await withAdminClient(db.adminUrl, async (client) => {
      await client.query(
        `UPDATE pg_database SET datistemplate = false WHERE datname = $1`,
        [db.templateName],
      );
      await client.query(`DROP DATABASE IF EXISTS ${template} WITH (FORCE)`);
      await client.query(`CREATE DATABASE ${template}`);
    });

    const env = { ...process.env, DATABASE_URL: templateUrl };
    execFileSync(PRISMA_BIN, ['migrate', 'deploy'], { env, stdio: 'pipe' });
    execFileSync(TSX_BIN, ['prisma/seed.test.ts'], { env, stdio: 'inherit' });

    await withAdminClient(db.adminUrl, async (client) => {
      await client.query(`COMMENT ON DATABASE ${template} IS '${expected}'`);
      await client.query(`ALTER DATABASE ${template} IS_TEMPLATE true`);
    });
  }

  project.provide('e2eDatabase', db);
  project.provide('jwtKeys', generateJwtKeys());

  return () => dropWorkerDatabases(db);
}
