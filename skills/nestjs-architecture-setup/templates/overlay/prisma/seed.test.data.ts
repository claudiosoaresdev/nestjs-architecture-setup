/**
 * Baseline dos e2e: valores LITERAIS e estáveis. Módulo sem efeito colateral
 * para que um e2e importe a constante sem disparar o seed.
 */
export const TEST_USER = {
  id: '00000000-0000-4000-8000-000000000001',
  name: 'Test User',
  email: 'test.user@example.com',
  password: 'Test123@',
} as const;
