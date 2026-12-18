# Como contribuir

Obrigado pelo interesse em melhorar a skill `nestjs-architecture-setup`.

## Reportar um problema

Abra uma [issue](https://github.com/claudiosoaresdev/nestjs-architecture-setup/issues/new/choose) com:

- o agente usado (Claude Code, Codex, Antigravity ou outro) e a versão;
- o que você pediu ao agente;
- o que aconteceu e o que você esperava.

## Propor uma mudança

1. Faça um fork e crie uma feature com gitflow a partir de `develop` (`git flow feature start minha-melhoria`).
2. Edite os arquivos em `skills/nestjs-architecture-setup/` (o projeto aplicado vem de `templates/overlay/`). O `SKILL.md` é a única fonte de instruções da skill; arquivos de apoio ficam nas subpastas dela.
3. Rode a validação local:

   ```bash
   node .github/scripts/validate.mjs
   bash tests/e2e.sh   # rede + Docker
   ```

4. Registre a mudança em `CHANGELOG.md`, na seção `[Unreleased]`.
5. Use [Conventional Commits](https://www.conventionalcommits.org/pt-br/) nas mensagens (`feat:`, `fix:`, `docs:`).
6. Abra o pull request descrevendo o problema e como você testou a skill num agente.

## Versionamento

O projeto segue [SemVer](https://semver.org/lang/pt-BR/). A versão aparece em dois lugares e deve ser igual: o `metadata.version` do `SKILL.md` e a seção da versão no `CHANGELOG.md`. O `validate.mjs` confere os dois; durante a preparação de uma release, a versão nova do `SKILL.md` pode ficar acima da última lançada enquanto as entradas estiverem em `[Unreleased]`, até o corte da release. Cada release ganha uma tag `vX.Y.Z` e uma release no GitHub.
