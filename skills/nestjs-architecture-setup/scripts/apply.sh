#!/usr/bin/env bash
# Aplica a arquitetura (core + infrastructure + Prisma + docker-compose) num
# projeto criado pela skill nestjs-setup e prova que tudo funciona.
# Uso: apply.sh <pasta-do-projeto> [nome-do-projeto]
set -euo pipefail
SKILL="$(cd "$(dirname "$0")/.." && pwd)"
TARGET="$(cd "${1:?uso: apply.sh <pasta-do-projeto> [nome-do-projeto]}" && pwd)"
RAW_NAME="${2:-$(node -p "require('$TARGET/package.json').name")}"
# Nome do projeto no compose (a-z0-9-) e base dos bancos (a-z0-9_).
NAME="$(node -p "process.argv[1].toLowerCase().replace(/[^a-z0-9-]+/g,'-').replace(/^-+|-+$/g,'')" "$RAW_NAME")"
DB_NAME="$(node -p "process.argv[1].replace(/-/g,'_')" "$NAME")"
[ -n "$NAME" ] || { echo "erro: nome de projeto inválido: $RAW_NAME" >&2; exit 1; }

cd "$TARGET"

# ── Pré-condições ───────────────────────────────────────────────────────────
fail() { echo "erro: $*" >&2; exit 1; }
[ -f package.json ] || fail "$TARGET não tem package.json"
node -e "const p=require('./package.json'); if(!p.dependencies?.['@nestjs/core']) process.exit(1)" \
  || fail "não é um projeto NestJS (falta @nestjs/core)"
[ "$(node -p "require('./package.json').type")" = "module" ] \
  || fail "o projeto precisa ser ESM (\"type\": \"module\"), como o gerado pela skill nestjs-setup"
[ -d src/core ] && fail "src/core já existe: a arquitetura já foi aplicada"
git rev-parse --git-dir >/dev/null 2>&1 || fail "$TARGET não é um repositório git"
[ -z "$(git status --porcelain)" ] || fail "há mudanças não commitadas; commite ou descarte antes"
docker info >/dev/null 2>&1 || fail "Docker não está rodando (o compose e os e2e precisam dele)"

# ── Branch: feature do gitflow quando o repo usa gitflow ────────────────────
if [ "$(git config --get gitflow.initialized || true)" = "true" ] && command -v git-flow >/dev/null; then
  git flow feature start architecture-setup
fi

# ── Arquivos ────────────────────────────────────────────────────────────────
cp -R "$SKILL/templates/overlay/." "$TARGET/"
for f in README.md docker-compose.yml .env.example .env.test; do
  sed -i.bak -e "s/__PROJECT_NAME__/$NAME/g" -e "s/__DB_NAME__/$DB_NAME/g" "$f"
done
find . -name '*.bak' -not -path './node_modules/*' -delete
node "$SKILL/scripts/merge-project.mjs" "$TARGET"

# ── Dependências ────────────────────────────────────────────────────────────
npm uninstall testcontainers @testcontainers/postgresql >/dev/null 2>&1 || true
npm install --ignore-scripts \
  @nestjs/config@^12 @nestjs/jwt@^12 @nestjs/passport@^12 passport@^0.7 passport-jwt@^4 \
  @prisma/client@^7.10 @prisma/adapter-pg@^7.10 pg@^8 zod@^4 ioredis@^6 bcryptjs@^3 \
  nodemailer@^10 resend@^6 @aws-sdk/client-s3@^3 handlebars@^4.7
npm install --ignore-scripts -D \
  prisma@^7.10 tsx@^4 dotenv@^18 unplugin-swc@^2 @swc/core@^1 \
  @types/passport-jwt@^4 @types/nodemailer @types/pg@^8
# npm 11+ bloqueia install scripts não aprovados; Prisma e SWC precisam deles.
if npm install-scripts --help >/dev/null 2>&1; then
  npm install-scripts approve prisma @prisma/engines @swc/core esbuild >/dev/null
fi
npm rebuild prisma @prisma/engines @swc/core esbuild >/dev/null
npx prisma generate

# ── Ambiente local ──────────────────────────────────────────────────────────
cp .env.example .env
npm run jwt:keys -- --write
node "$SKILL/scripts/pick-ports.mjs" "$TARGET"

# ── Bancos: sobe o compose, cria a migration inicial e semeia ───────────────
docker compose up -d --wait
npx prisma migrate dev --name init
npm run db:seed

# ── Prova ───────────────────────────────────────────────────────────────────
npx prettier --write . >/dev/null
npm run lint
npm run typecheck
npm test
npm run test:e2e
npm run build

git add -A
git commit -q -m "feat: add clean architecture core and infrastructure" \
  -m "Core (either, entities, errors, events, repositories, types), infrastructure modules
(env, database, auth, cryptography, cache, mailer, storage, events, http), Prisma and
docker-compose for development and test databases."
echo "ok: arquitetura aplicada em $TARGET ($(git rev-parse --abbrev-ref HEAD))"
