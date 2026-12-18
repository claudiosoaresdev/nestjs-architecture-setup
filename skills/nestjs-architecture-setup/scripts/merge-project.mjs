#!/usr/bin/env node
// Funde no projeto alvo o que não dá para copiar por cima: scripts do
// package.json, paths do tsconfig, assets do nest-cli.json e entradas do
// .gitignore. Idempotente.
// Uso: node merge-project.mjs <pasta-do-projeto>
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const dir = process.argv[2];
if (!dir) {
  console.error("uso: merge-project.mjs <pasta-do-projeto>");
  process.exit(2);
}

const readJson = (file) => JSON.parse(readFileSync(join(dir, file), "utf8"));
const writeJson = (file, data) =>
  writeFileSync(join(dir, file), `${JSON.stringify(data, null, 2)}\n`);

// ── package.json ────────────────────────────────────────────────────────────
const pkg = readJson("package.json");

const scripts = {
  "pretest:e2e": "docker compose up -d --wait postgres-test redis-test",
  "test:e2e": "vitest run --config ./vitest.config.e2e.ts",
  "db:generate": "prisma generate",
  "db:migrate:dev": "prisma migrate dev",
  "db:migrate": "prisma migrate deploy",
  "db:seed": "prisma db seed",
  "db:reset": "prisma migrate reset --force",
  "db:studio": "prisma studio",
  "docker:up": "docker compose up -d --wait && npm run db:migrate && npm run db:seed",
  "docker:down": "docker compose down",
  "jwt:keys": "node scripts/generate-jwt-keys.mjs",
  postinstall: "prisma generate",
};

pkg.scripts = { ...pkg.scripts, ...scripts };

// Testcontainers sai: os e2e usam o Postgres/Redis de teste do compose.
for (const dep of ["testcontainers", "@testcontainers/postgresql"]) {
  delete pkg.devDependencies?.[dep];
}

pkg.engines = { ...pkg.engines, node: ">=24" };
writeJson("package.json", pkg);

// ── tsconfig.json ───────────────────────────────────────────────────────────
const tsconfig = readJson("tsconfig.json");
tsconfig.compilerOptions ??= {};
tsconfig.compilerOptions.paths = {
  ...tsconfig.compilerOptions.paths,
  "@/*": ["./src/*"],
  "@test/*": ["./test/*"],
};
writeJson("tsconfig.json", tsconfig);

// ── nest-cli.json ───────────────────────────────────────────────────────────
// O `tsc` do `nest build` só emite .js: sem o asset, os templates de e-mail
// (.hbs) não chegam ao `dist/` e o `TemplateRenderer` falha em produção.
const nestCliPath = join(dir, "nest-cli.json");
const nestCli = existsSync(nestCliPath)
  ? readJson("nest-cli.json")
  : { $schema: "https://json.schemastore.org/nest-cli", collection: "@nestjs/schematics", sourceRoot: "src" };
nestCli.compilerOptions ??= {};
const mailTemplates = "infrastructure/mailer/templates/**/*.hbs";
const assets = nestCli.compilerOptions.assets ?? [];
if (!assets.some((asset) => (typeof asset === "string" ? asset : asset.include) === mailTemplates)) {
  assets.push(mailTemplates);
}
nestCli.compilerOptions.assets = assets;
// Em `start:dev`, editar um .hbs copia de novo (o cache do renderer ainda pede restart)
nestCli.compilerOptions.watchAssets ??= true;
writeJson("nest-cli.json", nestCli);

// ── .gitignore ──────────────────────────────────────────────────────────────
const gitignorePath = join(dir, ".gitignore");
let gitignore = existsSync(gitignorePath) ? readFileSync(gitignorePath, "utf8") : "";

const blocks = [
  ["/src/generated", "# Prisma client gerado (npm install → postinstall → prisma generate)"],
  ["/tmp", "# Uploads locais (STORAGE_PROVIDER=disk)"],
  [".env", "# Ambiente local"],
];

for (const [entry, comment] of blocks) {
  const present = gitignore.split("\n").some((line) => line.trim() === entry);
  if (!present) gitignore = `${gitignore.trimEnd()}\n\n${comment}\n${entry}\n`;
}

writeFileSync(gitignorePath, gitignore);
console.log("ok: package.json, tsconfig.json, nest-cli.json e .gitignore atualizados");
