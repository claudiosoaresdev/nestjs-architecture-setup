# Changelog

Todas as mudanças relevantes deste projeto são registradas aqui.

O formato segue o [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e o projeto usa [Versionamento Semântico](https://semver.org/lang/pt-BR/).

## [Unreleased]

## [1.1.0] - 2026-12-18

### Added

- Port `UnitOfWork` (`src/core/transactions`) e `PrismaUnitOfWork`: transação interativa guardada num `AsyncLocalStorage` do `PrismaService`, com `prisma.client` (client da transação ou o normal), `runInTransaction` (aninhada reaproveita a externa) e `dispatchEventsAfterCommit` (eventos de domínio só depois do commit, descartados no rollback); `InMemoryUnitOfWork` para testes e e2e de commit, rollback, aninhamento e `$queryRaw`.
- `DomainEvents.discardEventsForAggregate`; handlers de evento fire-and-forget (erro ou rejeição só loga o nome do evento).
- Port `TemplateRenderer` e `HandlebarsTemplateRenderer` (modo `strict`, cache por arquivo, nome kebab-case, assunto numa linha), layout `base.html.hbs`, template de exemplo `welcome`, `FakeTemplateRenderer` e o asset `.hbs` no `nest-cli.json` (via `merge-project.mjs`).
- Envelope de erro REST `{ statusCode, code, message, details? }`: `ApiException`, `HttpExceptionFilter` global (`APP_FILTER`) e `toHttpException` para `ResourceNotFoundError` (404), `NotAllowedError` (403) e `ConcurrentUpdateError` (409), com o helper de e2e `expectApiError`.
- `ConcurrentUpdateError` no core; `HashComparer.dummyCompare` (tempo de login não revela a conta).
- `references/iam-reference.md`: padrões de identidade provados em produção que a skill não gera.

### Changed

- `ZodValidationPipe` lança `400 VALIDATION_FAILED` com `details` por campo (chave do parâmetro em erro escalar).
- `main.ts` usa `NestExpressApplication` e `trust proxy` de um salto.
- `createTestApp` aceita `configure(app)` antes do `init()`.
- `.prettierignore` deixa os templates de e-mail de fora (o Prettier reflui `.text.hbs` e `.subject.hbs`).
- `metadata.version` vai a `1.1.0` (release em preparo); o `validate.mjs` aceita versão acima da última lançada enquanto `[Unreleased]` tiver entradas.
- `tests/e2e.sh` confere que o build leva os `.hbs` ao `dist/`.

## [1.0.0] - 2026-12-17

### Added

- Skill `nestjs-architecture-setup` e `scripts/apply.sh`, que aplicam a arquitetura num projeto criado pela skill `nestjs-setup`.
- Camada `core`: `either`, `entities`, `errors`, `events`, `repositories`, `types` e as ports de cache, criptografia, e-mail e storage, com testes.
- Camada `infrastructure`: módulos `env`, `database` (Prisma 7), `auth` (JWT RS256), `cryptography`, `cache`, `mailer`, `storage`, `events` e `http`.
- Strategy pattern: cache `memory | redis`, hash `bcrypt | scrypt`, mailer `ethereal | smtp | resend`, storage `disk | r2 | s3`.
- docker-compose com Postgres e Redis de desenvolvimento e de teste; e2e com banco-template clonado por arquivo.
- `scripts/merge-project.mjs` e `scripts/pick-ports.mjs`; validação no CI e teste ponta a ponta.
