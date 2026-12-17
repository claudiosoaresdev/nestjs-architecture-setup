# Arquitetura aplicada

## Árvore

```
src/
├── core/                    # shared kernel: TypeScript puro (lint proíbe framework)
│   ├── either.ts            # erro de negócio como valor (Left | Right)
│   ├── entities/            # Entity, AggregateRoot, ValueObject, UniqueEntityID, WatchedList
│   ├── errors/              # UseCaseError, NotAllowedError, ResourceNotFoundError
│   ├── events/              # DomainEvent, DomainEvents (barramento), EventHandler
│   ├── repositories/        # Page, PageParams, resolvePagination, buildPage
│   ├── types/               # Optional<T, K>
│   ├── cache/               # port CacheRepository
│   ├── cryptography/        # ports HashGenerator, HashComparer, Encrypter
│   ├── mailer/              # port MailerRepository
│   └── storage/             # port StorageRepository + guarda de chave
├── domain/<contexto>/       # enterprise (entidades, eventos) + application (use cases, ports)
├── infrastructure/
│   ├── env/                 # schema Zod validado no boot + EnvService tipado
│   ├── database/            # PrismaService (adapter pg) + bindings port → repositório Prisma
│   ├── auth/                # JwtStrategy RS256, JwtAuthGuard global, @Public(), @CurrentUser()
│   ├── cryptography/        # bcrypt | scrypt, JwtEncrypter
│   ├── cache/               # in-memory | redis
│   ├── mailer/              # ethereal | smtp (nodemailer) | resend
│   ├── storage/             # disk | r2 | s3
│   ├── events/              # lista SUBSCRIBERS
│   └── http/                # controllers, ZodValidationPipe, GET /health
└── generated/prisma/        # client gerado (git-ignored)

test/                        # dublês (FakeHasher, FakeEncrypter, FakeMailerRepository,
                             # InMemoryStorageRepository), helpers e setup dos e2e
prisma/                      # schema, migrations, seed.ts, seed.test.ts, seed.test.data.ts
```

## Regra de dependência

`core` ← `domain` ← `infrastructure`. Nada de dentro importa de fora. O ESLint barra `@nestjs/*`, `@prisma/*`, `@/infrastructure/*` e `@/generated/*` em `src/core`.

- **Port** = classe abstrata (também é o token de DI). Mora em `core/` quando é capacidade técnica genérica (cache, e-mail, storage, criptografia) e em `domain/<contexto>/application/repositories/` quando é de um agregado.
- **Adapter** = implementação em `infrastructure/`, ligada no módulo: `{ provide: Port, useClass: Adapter }` ou `useFactory`.

## Strategies

| Capacidade | Variável | Dev (default) | Produção | Alternativas |
| --- | --- | --- | --- | --- |
| Cache | `CACHE_PROVIDER` | `memory` | `memory` / `redis` | — |
| Hash de senha | `HASH_PROVIDER` | `bcrypt` | `bcrypt` | `scrypt` |
| E-mail | `MAILER_PROVIDER` | `ethereal` | `resend` | `smtp` |
| Arquivos | `STORAGE_PROVIDER` | `disk` | `r2` | `s3` |

## Bancos

| | Desenvolvimento | Teste |
| --- | --- | --- |
| Postgres | `postgres` (5432, volume) | `postgres-test` (5433, tmpfs, `fsync=off`) |
| Redis | `redis` (6379, senha, AOF) | `redis-test` (6380, sem persistência) |
| Migração | `npm run db:migrate` | automática no `global-setup` dos e2e |
| Seed | `prisma/seed.ts` (idempotente) | `prisma/seed.test.ts` (literal) |

Fluxo dos e2e: o `global-setup` mantém `<db>_test_template` migrado e semeado (recriado só quando muda o fingerprint de schema, migrations e seed de teste); cada arquivo roda num clone `<db>_test_w<id>` e o apaga no fim.

## Adicionar um contexto (ex.: `users`)

1. `src/domain/users/enterprise/entities/user.ts` — `extends AggregateRoot<UserProps>` com `static create()`.
2. `src/domain/users/application/repositories/users-repository.ts` — port abstrata.
3. `src/domain/users/application/use-cases/register-user.ts` — `@Injectable()`, retorna `Either<Erro, { user }>`; teste unitário com repositório em memória em `test/repositories/`.
4. `src/infrastructure/database/prisma/repositories/prisma-users-repository.ts` + mapper; binding no `DatabaseModule`. Despache eventos depois de persistir: `DomainEvents.dispatchEventsForAggregate(user.id)`.
5. Controller em `src/infrastructure/http/controllers/` com `ZodValidationPipe`; use case nos `providers` do `HttpModule`; e2e co-localizado (`*.e2e-spec.ts`) com `createTestApp()`.
6. Subscriber em `domain/<contexto>/application/subscribers/` e na lista `SUBSCRIBERS` do `EventsModule`.
