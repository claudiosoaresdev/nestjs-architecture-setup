# Changelog

Todas as mudanças relevantes deste projeto são registradas aqui.

O formato segue o [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e o projeto usa [Versionamento Semântico](https://semver.org/lang/pt-BR/).

## [Unreleased]

## [1.0.0] - 2026-12-17

### Added

- Skill `nestjs-architecture-setup` e `scripts/apply.sh`, que aplicam a arquitetura num projeto criado pela skill `nestjs-setup`.
- Camada `core`: `either`, `entities`, `errors`, `events`, `repositories`, `types` e as ports de cache, criptografia, e-mail e storage, com testes.
- Camada `infrastructure`: módulos `env`, `database` (Prisma 7), `auth` (JWT RS256), `cryptography`, `cache`, `mailer`, `storage`, `events` e `http`.
- Strategy pattern: cache `memory | redis`, hash `bcrypt | scrypt`, mailer `ethereal | smtp | resend`, storage `disk | r2 | s3`.
- docker-compose com Postgres e Redis de desenvolvimento e de teste; e2e com banco-template clonado por arquivo.
- `scripts/merge-project.mjs` e `scripts/pick-ports.mjs`; validação no CI e teste ponta a ponta.
