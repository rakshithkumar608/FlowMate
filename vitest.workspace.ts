import { defineWorkspace } from 'vitest/config';

export default defineWorkspace([
  {
    test: {
      name: 'unit',
      include: ['packages/**/*.test.ts', 'apps/**/*.unit.test.ts'],
      environment: 'node',
    },
  },
  {
    test: {
      name: 'integration',
      include: ['apps/**/*.integration.test.ts'],
      environment: 'node',
      testTimeout: 30000,
      hookTimeout: 30000,
      pool: 'forks',
    },
  },
]);
