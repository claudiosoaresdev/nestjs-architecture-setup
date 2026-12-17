import { resolvePrismaLogConfig } from './prisma.service.js';

describe('resolvePrismaLogConfig', () => {
  it('never logs queries in production', () => {
    expect(resolvePrismaLogConfig('production')).toEqual(['warn', 'error']);
  });

  it('keeps tests quiet', () => {
    expect(resolvePrismaLogConfig('test')).toEqual(['error']);
  });

  it('is verbose in development', () => {
    expect(resolvePrismaLogConfig('development')).toEqual([
      'info',
      'warn',
      'error',
    ]);
  });
});
