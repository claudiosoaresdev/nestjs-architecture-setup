import swc from 'unplugin-swc';
import { defineConfig } from 'vitest/config';

// E2E/integração contra o Postgres e o Redis do docker-compose
// (`postgres-test` em tmpfs na 5433). Ver docs/database.md.
//
// Cada ARQUIVO de teste ganha um banco próprio, clonado do banco-template já
// migrado e semeado (`CREATE DATABASE ... TEMPLATE`, ~dezenas de ms). Por isso
// os arquivos rodam EM PARALELO sem um apagar o dado do outro.
export default defineConfig({
  resolve: { tsconfigPaths: true },
  plugins: [swc.vite({ module: { type: 'es6' } })],
  test: {
    globals: true,
    root: './',
    include: ['src/**/*.e2e-spec.ts', 'test/**/*.e2e-spec.ts'],
    exclude: ['node_modules', 'dist', 'coverage'],
    passWithNoTests: true,
    globalSetup: ['./test/e2e/global-setup.ts'],
    setupFiles: ['./test/e2e/setup-e2e.ts'],
    testTimeout: 20_000,
    hookTimeout: 60_000,
  },
});
