import { existsSync } from 'node:fs';
import { defineConfig } from 'prisma/config';

// Prisma 7 ya no carga .env solo. Usamos el lector nativo de Node (sin dotenv).
if (existsSync('.env')) process.loadEnvFile('.env');

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  datasource: {
    // Solo la usa el CLI (migrate). En Neon, `migrate deploy` exige la
    // conexión directa (DIRECT_URL, sin -pooler); Prisma 7 ya no tiene
    // `directUrl`, así que se elige aquí. La app usa DATABASE_URL (pooled)
    // en game.module.ts. En local DIRECT_URL no existe y no cambia nada.
    // `prisma generate` no necesita conexión: sin variables, generate funciona
    // (CI, postinstall) y migrate falla con un error claro.
    url: process.env.DIRECT_URL ?? process.env.DATABASE_URL ?? '',
  },
});
