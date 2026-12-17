#!/usr/bin/env node
// Garante que as portas do docker-compose estão livres nesta máquina. Para
// cada porta ocupada, escolhe a próxima livre e grava no .env — que o compose e
// os testes leem (o .env.test commitado fica com as portas padrão).
// Uso: node pick-ports.mjs <pasta-do-projeto>
import { readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { join } from "node:path";

const dir = process.argv[2];
if (!dir) {
  console.error("uso: pick-ports.mjs <pasta-do-projeto>");
  process.exit(2);
}

const envPath = join(dir, ".env");
let env = readFileSync(envPath, "utf8");
const taken = new Set();

const read = (key) => env.match(new RegExp(`^${key}=(.*)$`, "m"))?.[1];
const write = (key, value) => {
  env = env.replace(new RegExp(`^${key}=.*$`, "m"), `${key}=${value}`);
};

function isFree(port) {
  return new Promise((resolve) => {
    const server = createServer()
      .once("error", () => resolve(false))
      .once("listening", () => server.close(() => resolve(true)))
      .listen(port, "127.0.0.1");
  });
}

async function freePort(start) {
  for (let port = start; port < start + 200; port++) {
    if (!taken.has(port) && (await isFree(port))) {
      taken.add(port);
      return port;
    }
  }
  throw new Error(`nenhuma porta livre a partir de ${start}`);
}

function setUrlPort(key, port) {
  const url = read(key);
  if (!url) return;
  const parsed = new URL(url);
  parsed.port = String(port);
  write(key, parsed.toString());
}

const ports = [
  ["POSTGRES_PORT", 5432, "DATABASE_URL"],
  ["POSTGRES_TEST_PORT", 5433],
  ["REDIS_PORT", 6379, "REDIS_URL"],
  ["REDIS_TEST_PORT", 6380],
];

for (const [key, fallback, urlKey] of ports) {
  const wanted = Number(read(key) ?? fallback);
  const port = await freePort(wanted);

  if (port !== wanted) {
    console.log(`porta ${wanted} ocupada: ${key}=${port}`);
  }

  write(key, port);
  if (urlKey) setUrlPort(urlKey, port);
}

writeFileSync(envPath, env);
console.log("ok: portas livres gravadas no .env");
