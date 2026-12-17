import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AppModule } from '../../src/app.module.js';
import { configureHttpApp } from '../../src/config/http-app.js';
import { PrismaClient } from '../../src/game/infrastructure/persistence/generated/prisma/client.js';

/**
 * Levanta la app completa (AppModule + la misma configuración HTTP de
 * main.ts) contra la base de tests que fija vitest.config.e2e.ts.
 */
export async function createE2eApp(): Promise<INestApplication> {
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  const app = moduleRef.createNestApplication({ logger: ['error', 'warn'] });
  configureHttpApp(app);
  await app.init();
  return app;
}

/** Vacía todas las tablas del juego. Se llama al empezar cada suite. */
export async function truncateAll(app: INestApplication): Promise<void> {
  await app
    .get(PrismaClient)
    .$executeRawUnsafe(
      'TRUNCATE games, participants, wishes, couples, assignments CASCADE',
    );
}

export const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });
