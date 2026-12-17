import pg from 'pg';

/** Troca o banco de uma connection string mantendo o resto. */
export function withDatabase(url: string, database: string): string {
  const parsed = new URL(url);
  parsed.pathname = `/${database}`;

  return parsed.toString();
}

export function databaseNameOf(url: string): string {
  return new URL(url).pathname.slice(1);
}

/** Identificador SQL seguro (só usamos nomes gerados por nós). */
export function quoteIdent(name: string): string {
  if (!/^[a-z0-9_]+$/.test(name)) {
    throw new Error(`Unsafe database name: ${name}`);
  }

  return `"${name}"`;
}

/** Abre um client no banco de manutenção, roda `fn` e fecha. */
export async function withAdminClient<T>(
  adminUrl: string,
  fn: (client: pg.Client) => Promise<T>,
): Promise<T> {
  const client = new pg.Client({ connectionString: adminUrl });
  await client.connect();

  try {
    return await fn(client);
  } finally {
    await client.end();
  }
}
