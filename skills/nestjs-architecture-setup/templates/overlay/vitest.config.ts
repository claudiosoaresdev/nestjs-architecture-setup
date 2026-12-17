import swc from 'unplugin-swc';
import { defineConfig } from 'vitest/config';

// Unitário: sem banco, sem rede, sem `.env`. SWC no lugar do Oxc porque o DI
// do Nest depende de `emitDecoratorMetadata`, que o Oxc não emite.
export default defineConfig({
  resolve: { tsconfigPaths: true },
  plugins: [swc.vite({ module: { type: 'es6' } })],
  test: {
    globals: true,
    root: './',
    include: ['src/**/*.spec.ts', 'test/**/*.spec.ts'],
    exclude: ['node_modules', 'dist', 'coverage', '**/*.e2e-spec.ts'],
    passWithNoTests: true,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html', 'lcov'],
      include: ['src/**/*.ts'],
      exclude: [
        'src/main.ts',
        'src/generated/**',
        'src/**/*.spec.ts',
        'src/**/*.e2e-spec.ts',
        'src/**/*.module.ts',
      ],
    },
  },
});
