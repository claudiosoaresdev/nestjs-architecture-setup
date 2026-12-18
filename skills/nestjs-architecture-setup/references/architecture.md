# Arquitetura aplicada

## Árvore

```
src/
├── core/                    # shared kernel: TypeScript puro (lint proíbe framework)
│   ├── either.ts            # erro de negócio como valor (Left | Right)
│   ├── entities/            # Entity, AggregateRoot, ValueObject, UniqueEntityID, WatchedList
│   ├── errors/              # UseCaseError, NotAllowedError, ResourceNotFoundError, ConcurrentUpdateError
│   ├── events/              # DomainEvent, DomainEvents (barramento; descarta no rollback), EventHandler
│   ├── repositories/        # Page, PageParams, resolvePagination, buildPage
│   ├── types/               # Optional<T, K>
│   ├── transactions/        # port UnitOfWork (tudo ou nada, sem tipo de ORM)
│   ├── cache/               # port CacheRepository
│   ├── cryptography/        # ports HashGenerator, HashComparer, Encrypter
│   ├── mailer/              # ports MailerRepository e TemplateRenderer
│   └── storage/             # port StorageRepository + guarda de chave
├── domain/<contexto>/       # enterprise (entidades, eventos) + application (use cases, ports)
├── infrastructure/
│   ├── env/                 # schema Zod validado no boot + EnvService tipado
│   ├── database/            # PrismaService (adapter pg, client da transação), PrismaUnitOfWork,
│   │                        # bindings port → repositório Prisma
│   ├── auth/                # JwtStrategy RS256, JwtAuthGuard global, @Public(), @CurrentUser()
│   ├── cryptography/        # bcrypt | scrypt, JwtEncrypter
│   ├── cache/               # in-memory | redis
│   ├── mailer/              # ethereal | smtp (nodemailer) | resend; Handlebars + templates/*.hbs
│   ├── storage/             # disk | r2 | s3
│   ├── events/              # lista SUBSCRIBERS
│   └── http/                # controllers, ZodValidationPipe, envelope de erro (filtro global), GET /health
└── generated/prisma/        # client gerado (git-ignored)

test/                        # dublês (FakeHasher, FakeEncrypter, FakeMailerRepository,
                             # FakeTemplateRenderer, InMemoryStorageRepository,
                             # InMemoryUnitOfWork), helpers (expectApiError) e setup dos e2e
prisma/                      # schema, migrations, seed.ts, seed.test.ts, seed.test.data.ts
```

## Regra de dependência

`core` ← `domain` ← `infrastructure`. Nada de dentro importa de fora. O ESLint barra `@nestjs/*`, `@prisma/*`, `@/infrastructure/*` e `@/generated/*` em `src/core`.

- **Port** = classe abstrata (também é o token de DI). Mora em `core/` quando é capacidade técnica genérica (cache, e-mail, storage, criptografia) e em `domain/<contexto>/application/repositories/` quando é de um agregado.
- **Adapter** = implementação em `infrastructure/`, ligada no módulo: `{ provide: Port, useClass: Adapter }` ou `useFactory`.

## Transações, erros e e-mail

| Peça | Onde | Regra |
| --- | --- | --- |
| `UnitOfWork` | port em `core/transactions`, `PrismaUnitOfWork` no `DatabaseModule` | `run(work)` é tudo ou nada; aninhada reaproveita a externa; transação no `AsyncLocalStorage` do `PrismaService` |
| `prisma.client` | `PrismaService` | o client da transação em curso, senão o normal: único jeito de um repositório entrar na unidade |
| `dispatchEventsAfterCommit(id)` | `PrismaService` | fora de transação despacha já; dentro, depois do commit e fora dela; rollback chama `DomainEvents.discardEventsForAggregate` |
| Handler de evento | `DomainEvents` | fire-and-forget: erro síncrono ou rejeição só loga o nome do evento, não derruba o processo nem os próximos |
| Envelope de erro | `http/errors`, `HttpExceptionFilter` via `APP_FILTER` | `{ statusCode, code, message, details? }`; erro inesperado vira 500 `INTERNAL_ERROR` e só a stack vai para o log |
| `toHttpException` | `http/errors` | tabela por classe exata: `ResourceNotFoundError` 404, `NotAllowedError` 403, `ConcurrentUpdateError` 409; sem mapeamento, relança (500) |
| `TemplateRenderer` | port em `core/mailer`, `HandlebarsTemplateRenderer` no `MailerModule` | trio `<nome>.subject/html/text.hbs` + `layouts/base.html.hbs`; modo `strict`, cache por arquivo, nome kebab-case, assunto numa linha |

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
4. `src/infrastructure/database/prisma/repositories/prisma-users-repository.ts` + mapper; binding no `DatabaseModule`. Leia e grave **sempre** por `this.prisma.client.user` (nunca `this.prisma.user`): só o `client` entra na transação do `UnitOfWork`. Despache eventos com `this.prisma.dispatchEventsAfterCommit(user.id)`, que espera o commit e descarta no rollback.
5. Use case que grava mais de um agregado injeta `UnitOfWork` e roda dentro de `unitOfWork.run(...)`; no teste unitário, `InMemoryUnitOfWork`.
6. Controller em `src/infrastructure/http/controllers/` com `ZodValidationPipe`; `Left` vira `throw toHttpException(result.value)` (erro novo ganha linha em `to-http-exception.ts` e code em `ApiErrorCode`); use case nos `providers` do `HttpModule`; e2e co-localizado (`*.e2e-spec.ts`) com `createTestApp()` e `expectApiError()`.
7. Subscriber em `domain/<contexto>/application/subscribers/` e na lista `SUBSCRIBERS` do `EventsModule`; e-mail pelo `TemplateRenderer` (trio `.hbs` + fixture no spec do renderer) e `MailerRepository`.

Padrões de identidade provados numa API real que a skill **não** gera (tokens de uso único, trava de linha, lápide de endereço): `references/iam-reference.md`.
