import { existsSync } from 'node:fs';
import { defineConfig } from 'vitest/config';

// Los e2e levantan la app completa contra Postgres real, pero SIEMPRE contra
// la base de tests (TEST_DATABASE_URL), nunca la de desarrollo: la vacían.
if (existsSync('.env')) process.loadEnvFile('.env');
const testDatabaseUrl = process.env.TEST_DATABASE_URL;
if (!testDatabaseUrl) {
  throw new Error(
    'Falta TEST_DATABASE_URL. Copia .env.example a .env y levanta Postgres con `npm run db:up`.',
  );
}

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    env: {
      DATABASE_URL: testDatabaseUrl,
      WEB_ORIGIN: 'http://localhost:4300',
      // Alto para que el flujo completo no choque con el límite; la suite
      // de rate limit lo baja a propósito.
      RATE_LIMIT_PER_MINUTE: '1000',
    },
    // Comparten la base y la vacían entre suites: una a la vez.
    fileParallelism: false,
    // Aplica las migraciones a la base de tests (mismo setup que los int).
    globalSetup: ['./test/int/global-setup.ts'],
    testTimeout: 20_000,
  },
});
