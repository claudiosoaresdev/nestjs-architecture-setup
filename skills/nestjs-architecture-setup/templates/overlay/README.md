# __PROJECT_NAME__

API NestJS (ESM, TypeScript) em Clean Architecture + DDD, com ports & adapters e Strategy para as capacidades de infraestrutura.

## Começando

```bash
cp .env.example .env
npm run jwt:keys -- --write   # gera o par RS256 no .env
npm install                   # postinstall gera o Prisma Client
npm run docker:up             # Postgres + Redis (dev e teste), migra e semeia
npm run start:dev             # http://localhost:3333/health
```

Usuário do seed de desenvolvimento: `admin@example.com` / `Admin123@`.

## Arquitetura

```
src/
├── core/                    # shared kernel: TypeScript puro (lint proíbe framework)
│   ├── either.ts            # erro de negócio como valor (Left | Right)
│   ├── entities/            # Entity, AggregateRoot, ValueObject, UniqueEntityID, WatchedList
│   ├── errors/              # UseCaseError, NotAllowedError, ResourceNotFoundError
│   ├── events/              # DomainEvent, DomainEvents (barramento), EventHandler
│   ├── repositories/        # Page, PageParams, paginação
│   ├── types/               # Optional<T, K>
│   └── cache/ cryptography/ mailer/ storage/   # PORTS das capacidades genéricas
├── domain/<contexto>/       # (por vir) enterprise (entidades) + application (use cases, ports)
├── infrastructure/          # ADAPTERS + fiação do Nest
│   ├── env/                 # schema Zod validado no boot + EnvService tipado
│   ├── database/            # Prisma 7 (driver adapter pg) + bindings de repositórios
│   ├── auth/                # JWT RS256, guard global fechado, @Public(), @CurrentUser()
│   ├── cryptography/        # HashGenerator/HashComparer (bcrypt|scrypt), Encrypter (JWT)
│   ├── cache/               # CacheRepository: memory | redis
│   ├── mailer/              # MailerRepository: ethereal | smtp (nodemailer) | resend
│   ├── storage/             # StorageRepository: disk | r2 | s3
│   ├── events/              # registro dos subscribers de domain events
│   └── http/                # controllers, ZodValidationPipe, /health
└── generated/prisma/        # client gerado (git-ignored)
```

Regra de dependência: `core` ← `domain` ← `infrastructure`. A port (classe abstrata) mora dentro; o adapter mora em `infrastructure/` e é ligado por DI.

### Strategies (escolhidas por variável de ambiente)

| Capacidade    | Variável           | Dev (default) | Produção           | Alternativas        |
| ------------- | ------------------ | ------------- | ------------------ | ------------------- |
| Cache         | `CACHE_PROVIDER`   | `memory`      | `memory` / `redis` | —                   |
| Hash de senha | `HASH_PROVIDER`    | `bcrypt`      | `bcrypt`           | `scrypt`            |
| E-mail        | `MAILER_PROVIDER`  | `ethereal`    | `resend`           | `smtp` (Nodemailer) |
| Arquivos      | `STORAGE_PROVIDER` | `disk`        | `r2`               | `s3`                |

Cada módulo tem uma factory pura (`create-*-repository.ts`) que constrói **só** o adapter escolhido: credencial de produção nunca é exigida em dev, e o `default` de cada `switch` é sempre o seguro. O schema de env exige as chaves do provedor escolhido e recusa `ethereal` e `disk` em produção.

## Bancos: desenvolvimento, teste, migração e seed

|          | Desenvolvimento                         | Teste                                           |
| -------- | --------------------------------------- | ----------------------------------------------- |
| Serviço  | `postgres` (5432, volume)               | `postgres-test` (5433, **tmpfs**, `fsync=off`)  |
| Redis    | `redis` (6379, senha, AOF)              | `redis-test` (6380, sem persistência)           |
| Migração | `npm run db:migrate` (`migrate deploy`) | automática no `global-setup`                    |
| Seed     | `prisma/seed.ts` (idempotente)          | `prisma/seed.test.ts` (literal, determinístico) |

- **Nova migração:** `npm run db:migrate:dev -- --name <nome>`.
- **Zerar o banco de dev:** `npm run db:reset` (recria o schema e roda o seed).
- **E2E:** `npm run test:e2e` sobe só `postgres-test` e `redis-test`. O `global-setup` mantém um banco-**template** migrado e semeado e só o recria quando schema, migrations ou seed de teste mudam (fingerprint). Cada arquivo de teste roda num **clone exclusivo** (`CREATE DATABASE … TEMPLATE`, dezenas de ms), então os arquivos rodam em paralelo sem um apagar o dado do outro.
- **Produção:** rode `npm run db:migrate` antes de trocar a versão no ar (no Render: `preDeployCommand: npx prisma migrate deploy`). O seed de dev se recusa a rodar com `NODE_ENV=production`.

## Scripts

| Script                                                                 | Para quê                                      |
| ---------------------------------------------------------------------- | --------------------------------------------- |
| `start:dev` / `build` / `start:prod`                                   | Rodar e compilar                              |
| `lint` / `format` / `typecheck`                                        | Qualidade                                     |
| `test` / `test:coverage`                                               | Unitários (sem banco, sem rede)               |
| `test:e2e`                                                             | Integração contra Postgres/Redis de teste     |
| `test:pw`                                                              | Playwright contra o build de produção         |
| `db:migrate:dev` / `db:migrate` / `db:seed` / `db:reset` / `db:studio` | Prisma                                        |
| `docker:up` / `docker:down`                                            | Infra local                                   |
| `jwt:keys`                                                             | Gera par RS256 (`-- --write` grava no `.env`) |

