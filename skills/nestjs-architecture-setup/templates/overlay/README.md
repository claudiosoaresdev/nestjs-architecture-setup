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
│   ├── errors/              # UseCaseError, NotAllowedError, ResourceNotFoundError, ConcurrentUpdateError
│   ├── events/              # DomainEvent, DomainEvents (barramento), EventHandler
│   ├── repositories/        # Page, PageParams, paginação
│   ├── types/               # Optional<T, K>
│   ├── transactions/        # port UnitOfWork (tudo ou nada, sem tipo de ORM)
│   └── cache/ cryptography/ mailer/ storage/   # PORTS das capacidades genéricas
├── domain/<contexto>/       # (por vir) enterprise (entidades) + application (use cases, ports)
├── infrastructure/          # ADAPTERS + fiação do Nest
│   ├── env/                 # schema Zod validado no boot + EnvService tipado
│   ├── database/            # Prisma 7 (driver adapter pg), PrismaUnitOfWork + bindings de repositórios
│   ├── auth/                # JWT RS256, guard global fechado, @Public(), @CurrentUser()
│   ├── cryptography/        # HashGenerator/HashComparer (bcrypt|scrypt), Encrypter (JWT)
│   ├── cache/               # CacheRepository: memory | redis
│   ├── mailer/              # MailerRepository: ethereal | smtp (nodemailer) | resend
│   │                        # + TemplateRenderer (Handlebars) e templates/*.hbs
│   ├── storage/             # StorageRepository: disk | r2 | s3
│   ├── events/              # registro dos subscribers de domain events
│   └── http/                # controllers, ZodValidationPipe, envelope de erro, /health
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

### Transações (`UnitOfWork`)

Use case que grava mais de um agregado (ou precisa de trava de linha) recebe a port `UnitOfWork` (`src/core/transactions`) e envolve o trabalho em `unitOfWork.run(async () => { ... })`: qualquer exceção desfaz tudo e é relançada. O adapter (`PrismaUnitOfWork`) guarda o client da transação num `AsyncLocalStorage`, então:

- **Repositório Prisma usa sempre `prisma.client.<modelo>`**, nunca `prisma.<modelo>`: só o `client` enxerga a transação em curso (fora dela é o client normal).
- **Eventos depois do commit:** o repositório chama `prisma.dispatchEventsAfterCommit(agregado.id)` no lugar de `DomainEvents.dispatchEventsForAggregate`. Dentro da unidade o despacho espera o commit; num rollback os eventos são descartados (um e-mail não sai por uma gravação desfeita). Os handlers rodam fora da transação.
- **Aninhada** reaproveita a externa (uma unidade só). Nos testes unitários, `InMemoryUnitOfWork` (`test/transactions`).
- **Pool:** cada unidade ocupa uma conexão até o commit, com os padrões do Prisma (`maxWait` 2 s para conseguir conexão, `timeout` 5 s). Mantenha a unidade curta (sem e-mail nem HTTP dentro) e dimensione o pool para o pico de requests que abrem transação.

### Erros

Todo erro da API tem o mesmo envelope, aplicado pelo `HttpExceptionFilter` global (inclui guards e rota inexistente): `{ statusCode, code, message, details? }`. `details` aparece em `VALIDATION_FAILED` (campo → mensagens).

| Status    | `code`                                               |
| --------- | ---------------------------------------------------- |
| 400       | `VALIDATION_FAILED` (schema Zod ou JSON malformado)  |
| 401       | `UNAUTHENTICATED` (com `WWW-Authenticate: Bearer`)   |
| 403       | `FORBIDDEN` (`NotAllowedError`)                      |
| 404       | `RESOURCE_NOT_FOUND` (`ResourceNotFoundError`, rota) |
| 409       | `CONCURRENT_UPDATE` (`ConcurrentUpdateError`)        |
| 413       | `PAYLOAD_TOO_LARGE`                                  |
| outro 4xx | `REQUEST_REJECTED`                                   |
| 500       | `INTERNAL_ERROR` (o original vai só para o log)      |
| 503       | `SERVICE_UNAVAILABLE`                                |

No controller, traduza o `Left` do use case com `throw toHttpException(result.value)` (`src/infrastructure/http/errors`). Erro de domínio novo entra na tabela `MAPPINGS` dali, com o code em `ApiErrorCode`; erro sem mapeamento vira 500.

### Templates de e-mail (`.hbs`)

Os e-mails moram em `src/infrastructure/mailer/templates/`: cada um é o trio `<nome>.subject.hbs`, `<nome>.html.hbs` e `<nome>.text.hbs` (nome em kebab-case), e o HTML é embrulhado por `layouts/base.html.hbs`. Quem envia pede pelo nome via port `TemplateRenderer` (`src/core/mailer/`) e passa o resultado ao `MailerRepository`; o `nest build` copia os `.hbs` para `dist/` (assets do `nest-cli.json`). `welcome` é o exemplo: troque ou apague (junto da fixture no spec).

- Use sempre `{{valor}}` (escapado); `{{{ }}}` só no slot `body` do layout.
- Variável ausente lança (modo `strict`) e o assunto vira uma linha só (nada de injeção de cabeçalho).
- Os templates compilados ficam em cache: depois de editar um `.hbs`, reinicie a app em dev.
- Template novo precisa de fixture em `handlebars-template-renderer.spec.ts`; nos testes de quem envia, use o `FakeTemplateRenderer`.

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
