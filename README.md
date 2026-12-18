# NestJS Architecture Setup

[![Release](https://img.shields.io/github/v/release/claudiosoaresdev/nestjs-architecture-setup)](https://github.com/claudiosoaresdev/nestjs-architecture-setup/releases)
[![Validate](https://github.com/claudiosoaresdev/nestjs-architecture-setup/actions/workflows/validate.yml/badge.svg)](https://github.com/claudiosoaresdev/nestjs-architecture-setup/actions/workflows/validate.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

Skill para agentes de IA que aplica **Clean Architecture + DDD** numa API [NestJS](https://nestjs.com) criada pela skill [`nestjs-setup`](https://github.com/claudiosoaresdev/nestjs-setup): shared kernel, ports & adapters, Strategy pattern por variável de ambiente, Prisma 7, docker-compose com bancos de desenvolvimento e de teste, migração, seed e e2e isolados — e prova que tudo funciona antes do commit.

## Para que serve

Depois do projeto limpo vem sempre o mesmo trabalho: `Either`, entidades, domain events, env validado, Prisma num projeto ESM, JWT, cache, e-mail que não sai de verdade em dev, upload que vai para o disco em dev e para um bucket em produção, e um banco de teste que não apaga o de desenvolvimento. Esta skill entrega isso pronto, testado e documentado.

Use **depois** da `nestjs-setup`, num projeto novo e com o git limpo.

## O que aplica

### Camada `core` (shared kernel, TypeScript puro)

`either`, `entities` (Entity, AggregateRoot, ValueObject, UniqueEntityID, WatchedList), `errors`, `events` (barramento de domain events), `repositories` (paginação), `types` (`Optional`) e as **ports** de cache, criptografia, e-mail, templates de e-mail, storage e **unit of work** (`UnitOfWork`) — tudo com testes.

### Camada `infrastructure` (adapters)

| Módulo | O que faz |
| --- | --- |
| `env` | Schema Zod validado no boot; exige as chaves do provedor escolhido e recusa adapters de dev em produção |
| `database` | Prisma 7 com driver adapter `pg`, client ESM em `src/generated`; `PrismaUnitOfWork` com eventos de domínio só depois do commit |
| `auth` | JWT RS256, guard global fechado, `@Public()`, `@CurrentUser()` |
| `cryptography` | `HashGenerator`/`HashComparer` e `Encrypter` |
| `cache` | `CacheRepository` |
| `mailer` | `MailerRepository` e `TemplateRenderer` (Handlebars, trio `.hbs` por e-mail) |
| `storage` | `StorageRepository` com guarda contra path traversal |
| `events` | Registro dos subscribers de domain events |
| `http` | Envelope de erro único (`HttpExceptionFilter` global, `toHttpException`), `ZodValidationPipe` e `GET /health` |

Padrões de identidade provados numa API real que a skill deliberadamente **não** gera (token de uso único, trava de linha, endereço lápide, "não fui eu") estão descritos em [`references/iam-reference.md`](skills/nestjs-architecture-setup/references/iam-reference.md).

### Strategies

| Capacidade | Variável | Dev (default) | Produção | Alternativas |
| --- | --- | --- | --- | --- |
| Cache | `CACHE_PROVIDER` | `memory` | `memory` / `redis` | — |
| Hash de senha | `HASH_PROVIDER` | `bcrypt` | `bcrypt` | `scrypt` |
| E-mail | `MAILER_PROVIDER` | `ethereal` | `resend` | `smtp` (Nodemailer) |
| Arquivos | `STORAGE_PROVIDER` | `disk` | `r2` (Cloudflare) | `s3` |

### Bancos

| | Desenvolvimento | Teste |
| --- | --- | --- |
| Postgres | volume, porta 5432 | **tmpfs**, `fsync=off`, porta 5433 |
| Redis | senha + AOF, porta 6379 | sem persistência, porta 6380 |
| Migração | `npm run db:migrate` | automática |
| Seed | `prisma/seed.ts` idempotente | `prisma/seed.test.ts` determinístico |

Os e2e usam um **banco-template** migrado e semeado (recriado só quando schema, migrations ou seed de teste mudam) e cada arquivo de teste roda num **clone exclusivo** — isolados e em paralelo.

## Como funciona

```bash
bash skills/nestjs-architecture-setup/scripts/apply.sh ../minha-api [minha-api]
```

1. Abre `feature/architecture-setup` com `git flow`, se o repositório usa gitflow.
2. Copia `templates/overlay/` e funde `package.json`, `tsconfig.json`, `nest-cli.json` e `.gitignore`.
3. Instala as dependências, gera o Prisma Client e o par RS256.
4. Troca portas ocupadas por livres no `.env`.
5. Sobe o docker-compose, cria a migration `init` e roda o seed.
6. Roda `lint`, `typecheck`, `test`, `test:e2e` e `build`.
7. Commita, passando pelos hooks e pelo commitlint.

O script recusa projeto que não seja NestJS ESM, que já tenha `src/core`, com mudanças não commitadas ou com o Docker desligado.

## Instalação

```bash
git clone https://github.com/claudiosoaresdev/nestjs-architecture-setup.git
ln -s "$PWD/nestjs-architecture-setup/skills/nestjs-architecture-setup" ~/.claude/skills/nestjs-architecture-setup
```

Requisitos: Node 24+, npm 11+, Docker com Compose v2.

## Quando usar

- "Aplica a arquitetura no projeto nest que acabei de criar."
- "Configura core e infrastructure com Prisma, Redis, mailer e storage."

Ou chame direto: `/nestjs-architecture-setup`.

## Atualizar o template

Edite `skills/nestjs-architecture-setup/templates/overlay/` (mantenha `__PROJECT_NAME__` e `__DB_NAME__`), registre no `CHANGELOG.md` e rode:

```bash
node .github/scripts/validate.mjs
bash tests/e2e.sh   # precisa de rede e Docker
```

## Licença

[MIT](LICENSE)
