---
name: nestjs-architecture-setup
description: Aplica Clean Architecture + DDD numa API NestJS criada pela skill nestjs-setup - camada core (either, entities, errors, events, repositories, types e as ports de cache, criptografia, e-mail, templates de e-mail, storage e unit of work) e camada infrastructure (env, database com Prisma 7 e unit of work transacional com eventos de domínio só depois do commit, auth JWT RS256, cryptography, cache, mailer com templates Handlebars, storage, events, http com envelope de erro único) com Strategy pattern (cache memory|redis, hash bcrypt|scrypt, mailer ethereal|smtp|resend, storage disk|r2|s3), docker-compose com Postgres e Redis de dev e de teste, migração, seed e e2e com banco-template clonado por arquivo - e prova tudo com lint, typecheck, testes unitários, e2e e build. Use quando o usuário pedir "aplicar a arquitetura no projeto nest", "configurar core e infrastructure", "clean architecture no nestjs", "nestjs com prisma, redis, mailer e storage", ou rodar /nestjs-architecture-setup.
license: MIT
metadata:
  author: claudiosoaresdev
  version: "1.1.0"
---

# nestjs-architecture-setup

Leva uma API NestJS recém-criada pela skill `nestjs-setup` ao padrão de arquitetura completo: shared kernel, ports & adapters, Strategy por variável de ambiente, unit of work transacional, templates de e-mail, envelope de erro REST e infraestrutura local de bancos pronta para desenvolvimento e testes.

Os arquivos vêm de `templates/overlay/` e quem aplica é o `scripts/apply.sh`. Não escreva os módulos à mão.

`<skill>` abaixo é a pasta desta skill (onde está este `SKILL.md`).

## Passo 1 — Conferir

Pergunte a pasta do projeto (e, se quiser, o nome; padrão: `name` do `package.json`). O script recusa e explica quando:

- não é um projeto NestJS ESM (`"type": "module"`), como o que a `nestjs-setup` gera;
- `src/core` já existe (a arquitetura já foi aplicada);
- há mudanças não commitadas;
- o Docker não está rodando.

Se o projeto ainda não existe, crie antes com a skill `nestjs-setup`.

## Passo 2 — Aplicar

```bash
bash "<skill>/scripts/apply.sh" <pasta-do-projeto> [nome-do-projeto]
```

O script:

1. abre `feature/architecture-setup` com `git flow` se o repositório usa gitflow;
2. copia `templates/overlay/` e troca `__PROJECT_NAME__` e `__DB_NAME__`;
3. funde scripts no `package.json`, paths `@/*` e `@test/*` no `tsconfig.json`, os `.hbs` nos assets do `nest-cli.json` e entradas no `.gitignore` (`scripts/merge-project.mjs`); tira o Testcontainers;
4. instala as dependências (inclui `handlebars`) e aprova os install scripts do Prisma e do SWC (npm 11+);
5. cria o `.env`, gera o par RS256 e troca portas ocupadas por livres (`scripts/pick-ports.mjs`);
6. sobe o compose, cria a migration `init` e roda o seed de desenvolvimento;
7. roda `prettier`, `lint`, `typecheck`, `test`, `test:e2e` e `build`;
8. commita `feat: add clean architecture core and infrastructure` (hooks e commitlint incluídos).

Não declare pronto se algum passo falhar: mostre o erro.

## Passo 3 — Resumir

Diga o que foi criado (use a árvore e as tabelas de strategies e de transações, erros e e-mail de `references/architecture.md`), as portas que o `pick-ports` trocou, o usuário do seed (`admin@example.com` / `Admin123@`) e o que fica para o usuário: variáveis de produção (Resend, R2, par JWT próprio), CI com Docker e `git flow feature finish` quando revisar.

## Decisões (explique em uma frase cada no resumo)

| Escolha | Motivo |
| --- | --- |
| Ports em `src/core`, adapters em `src/infrastructure` | Quem usa define o contrato; trocar tecnologia não toca regra de negócio |
| Factory pura por capacidade (`create-*-repository.ts`) | Strategy testável sem montar módulo e construção preguiçosa: credencial de produção nunca é exigida em dev |
| `default` do `switch` sempre no adapter seguro | Errar a variável nunca manda e-mail real nem grava em bucket real |
| Schema Zod do env com `superRefine` | Exige as chaves do provedor escolhido e recusa `ethereal`/`disk` em produção, no boot |
| JWT RS256 com `algorithms: ['RS256']` e guard global fechado | Bloqueia confusão de algoritmo; rota aberta exige `@Public()` explícito |
| Prisma 7 com driver adapter `pg` e client em `src/generated` (ESM, imports `.js`) | Formato que `"type": "module"` + `nodenext` exige |
| `postgres-test` em tmpfs com `fsync=off` | Banco descartável; sem esperar disco |
| Banco-template + `CREATE DATABASE … TEMPLATE` por arquivo de e2e | Isolamento total e arquivos em paralelo; template só é recriado quando schema, migrations ou seed de teste mudam |
| `seed.ts` idempotente; `seed.test.ts` fora do `prisma.config.ts` | Nenhum comando de conveniência roda o seed de teste no banco de dev |
| SWC no Vitest | O DI do Nest precisa de `emitDecoratorMetadata`, que o Oxc não emite |
| `UnitOfWork` como port; transação no `AsyncLocalStorage` e repositórios em `prisma.client` | Use case faz tudo ou nada sem conhecer o Prisma; repositório entra na transação sem receber o client por parâmetro |
| Eventos de domínio só depois do commit (`dispatchEventsAfterCommit`), descartados no rollback | Gravação desfeita nunca manda e-mail; handler roda fora da transação já fechada |
| Handler de evento fire-and-forget que só loga o nome do evento | Falha de um subscriber não derruba o processo nem os outros, e o log não vaza e-mail ou token |
| `TemplateRenderer` como port, Handlebars em modo `strict` e assunto numa linha | Trocar o motor não toca o domínio; variável faltando é bug visível; nada de injeção de cabeçalho |
| Envelope `{ statusCode, code, message, details? }` com filtro global e `toHttpException` por classe exata | Cliente decide pelo `code`; erro sem mapeamento vira 500 sem vazar detalhe |
| `trust proxy` 1 e `dummyCompare` no `HashComparer` | `req.ip` do cliente atrás de um proxy sem aceitar `X-Forwarded-For` forjado; tempo de login não revela se a conta existe |
| `.env.test` commitado com portas padrão; portas da máquina no `.env` | Uma fonte só para as portas, lida pelo compose e pelos testes |

## Armadilhas

- **Docker desligado:** compose, migração e `test:e2e` falham; `npm test` não depende dele.
- **Porta trocada:** o `pick-ports` grava no `.env`; quem clonar o repositório depois roda `npm run jwt:keys -- --write` e ajusta as portas se precisar.
- **Subscriber de evento novo:** só funciona listado em `SUBSCRIBERS` do `EventsModule`.
- **Repositório fora da transação:** quem usa `prisma.<modelo>` no lugar de `prisma.client.<modelo>` grava fora do `UnitOfWork` (não desfaz no rollback). Despache eventos por `prisma.dispatchEventsAfterCommit(id)`.
- **Template de e-mail:** `.hbs` novo precisa do trio (`subject`, `html`, `text`) e de fixture no spec do renderer; editar um `.hbs` em dev pede restart (cache).
- **Sem proxy na frente:** remova o `trust proxy` do `main.ts`, senão o cliente escolhe o próprio `req.ip`.
- **Seed:** use o mesmo `HASH_PROVIDER` da aplicação, senão o login do usuário semeado falha.
- **Produção:** rode `npm run db:migrate` antes de trocar a versão (Render: `preDeployCommand: npx prisma migrate deploy`).

Detalhes de camadas, regra de dependência e como adicionar um contexto: `references/architecture.md`. Padrões de identidade provados em produção que a skill não gera (token de uso único, trava de linha, lápide, "não fui eu"): `references/iam-reference.md`.
