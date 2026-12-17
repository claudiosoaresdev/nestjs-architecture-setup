import { randomBytes } from 'node:crypto';

import { inject } from 'vitest';

import { DomainEvents } from '@/core/events/domain-events.js';

import { quoteIdent, withAdminClient, withDatabase } from './database.js';
import { loadTestEnv } from './load-test-env.js';

/**
 * Roda antes de CADA arquivo de e2e: clona o template num banco exclusivo do
 * arquivo e aponta `DATABASE_URL` para ele. Isolamento total entre arquivos,
 * que por isso rodam em paralelo; o clone leva dezenas de ms.
 */
loadTestEnv();

const db = inject('e2eDatabase');
Object.assign(process.env, inject('jwtKeys'));

const databaseName = `${db.baseName}_w${randomBytes(6).toString('hex')}`;

await withAdminClient(db.adminUrl, async (client) => {
  // Dois clones simultâneos do mesmo template podem colidir
  // ("source database is being accessed by other users"): tenta de novo.
  for (let attempt = 1; ; attempt++) {
    try {
      await client.query(
        `CREATE DATABASE ${quoteIdent(databaseName)} TEMPLATE ${quoteIdent(db.templateName)}`,
      );
      return;
    } catch (error) {
      const code = (error as { code?: string }).code;

      if (code !== '55006' || attempt >= 20) {
        throw error;
      }

      await new Promise((resolve) => setTimeout(resolve, 50 * attempt));
    }
  }
});

process.env.DATABASE_URL = withDatabase(db.baseUrl, databaseName);

beforeEach(() => {
  DomainEvents.shouldRun = true;
});

afterAll(async () => {
  DomainEvents.clearHandlers();
  DomainEvents.clearMarkedAggregates();

  await withAdminClient(db.adminUrl, (client) =>
    client.query(
      `DROP DATABASE IF EXISTS ${quoteIdent(databaseName)} WITH (FORCE)`,
    ),
  );
});
