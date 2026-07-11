import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['tests/**/*.{test,spec}.ts'],
    // Force the deterministic offline mapper for the whole test suite so no
    // network/API key is ever required.
    env: {
      NODE_ENV: 'test',
      LLM_PROVIDER: 'mock',
      BATCH_SIZE: '5',
    },
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      include: ['src/**/*.ts'],
      exclude: ['src/server.ts', 'src/docs/**'],
    },
  },
});
