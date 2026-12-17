import { execFileSync } from 'node:child_process';

/**
 * Antes de los tests de integración: exige TEST_DATABASE_URL y aplica las
 * migraciones a esa base (nunca a la de desarrollo).
 */
export default function setup(): void {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) {
    throw new Error(
      'Falta TEST_DATABASE_URL. Copia .env.example a .env y levanta Postgres con `npm run db:up`.',
    );
  }
  execFileSync('npx', ['prisma', 'migrate', 'deploy'], {
    // DIRECT_URL también: prisma.config.ts la prefiere, y nunca debe apuntar
    // a otra base que la de tests aquí.
    env: { ...process.env, DATABASE_URL: url, DIRECT_URL: url },
    stdio: 'inherit',
  });
}
