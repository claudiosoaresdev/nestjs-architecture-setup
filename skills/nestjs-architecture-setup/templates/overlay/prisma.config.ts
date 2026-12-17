import 'dotenv/config';

import { defineConfig } from 'prisma/config';

// `dotenv/config` NÃO sobrescreve o que já está no processo: é assim que
// `scripts/with-env.mjs .env.test` e o `global-setup` dos e2e apontam o Prisma
// para outro banco.
//
// O seed registrado aqui é SÓ o de desenvolvimento. O `seed.test.ts` fica de
// fora de propósito: nenhum comando de conveniência (`migrate reset`,
// `db seed`) consegue dispará-lo contra o banco errado.
export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  datasource: {
    url: process.env.DATABASE_URL,
  },
});
