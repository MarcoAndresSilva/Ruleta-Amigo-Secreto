import { existsSync } from 'node:fs';
import { defineConfig } from 'vitest/config';

// Tests de integración contra Postgres real (docker compose). Necesitan
// TEST_DATABASE_URL; se toma del entorno o de .env si existe.
if (existsSync('.env')) process.loadEnvFile('.env');

// Zona horaria lejos de UTC: si la fecha del evento (`YYYY-MM-DD`) se
// corriera un día al pasar por Postgres, el test lo detecta también en CI,
// que corre en UTC y ahí no lo notaría.
process.env.TZ = 'Pacific/Auckland';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.int-spec.ts'],
    // Todos comparten la misma base y la vacían antes de cada test.
    fileParallelism: false,
    globalSetup: ['./test/int/global-setup.ts'],
    testTimeout: 20_000,
  },
});
