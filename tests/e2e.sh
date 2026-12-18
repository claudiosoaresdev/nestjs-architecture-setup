#!/usr/bin/env bash
# Ponta a ponta: nestjs-setup → apply.sh (que já roda lint, typecheck, testes,
# e2e e build) → checagens extras. Precisa de rede e Docker.
# Uso: bash tests/e2e.sh [pasta-de-trabalho]
set -euo pipefail
here=$(cd "$(dirname "$0")/.." && pwd)
work="${1:-$(mktemp -d)}"
mkdir -p "$work"
export GIT_AUTHOR_NAME=ci GIT_AUTHOR_EMAIL=ci@example.com GIT_COMMITTER_NAME=ci GIT_COMMITTER_EMAIL=ci@example.com

[ -d "$work/nestjs-setup" ] || git clone -q --depth 1 https://github.com/claudiosoaresdev/nestjs-setup.git "$work/nestjs-setup"
bash "$work/nestjs-setup/skills/nestjs-setup/scripts/init.sh" "$work/app" app

cleanup() { (cd "$work/app" && docker compose down -v >/dev/null 2>&1) || true; }
trap cleanup EXIT

bash "$here/skills/nestjs-architecture-setup/scripts/apply.sh" "$work/app" app
cd "$work/app"

npm run format:check
# sem pipe para o grep -q: com pipefail, o SIGPIPE do git derrubaria o script
[[ "$(git log --format=%s)" == *"feat: add clean architecture core and infrastructure"* ]]
[ -z "$(git status --porcelain)" ] || { echo "árvore suja depois do apply" >&2; exit 1; }
git ls-files --error-unmatch .env >/dev/null 2>&1 && { echo ".env não pode ser commitado" >&2; exit 1; }
# o build leva os templates de e-mail (assets do nest-cli.json) para o dist
[ -f dist/infrastructure/mailer/templates/layouts/base.html.hbs ] || { echo "templates .hbs fora do dist" >&2; exit 1; }
# rodar de novo os e2e reusa o template (sem migrate/seed)
npm run test:e2e
# a arquitetura não pode ser aplicada duas vezes
bash "$here/skills/nestjs-architecture-setup/scripts/apply.sh" "$work/app" app >/dev/null 2>&1 && { echo "apply.sh deveria recusar src/core existente" >&2; exit 1; }
echo "e2e ok"
