import type { INestApplication } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';

export const API_PREFIX = 'api/v1';

/** Origen del front en desarrollo (ng serve en el puerto 4300). */
const DEFAULT_WEB_ORIGIN = 'http://localhost:4300';

/** `WEB_ORIGIN` admite varios orígenes separados por coma. */
export function parseWebOrigins(value: string | undefined): string[] {
  const origins = (value ?? DEFAULT_WEB_ORIGIN)
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter((origin) => origin !== '');
  return origins.length > 0 ? origins : [DEFAULT_WEB_ORIGIN];
}

/**
 * Configuración HTTP de toda la app. La usan `main.ts` y los tests e2e, para
 * que los e2e prueben exactamente lo que corre en producción.
 */
export function configureHttpApp(
  app: INestApplication,
  env: NodeJS.ProcessEnv = process.env,
): void {
  app.setGlobalPrefix(API_PREFIX);

  // Render pone un proxy delante: sin esto `req.ip` sería la IP del proxy y
  // el rate limit metería a todas las familias en el mismo saco. Se confía
  // solo en el salto inmediato (1), así un cliente no puede inventar su IP
  // con X-Forwarded-For.
  const express = app as NestExpressApplication;
  express.set('trust proxy', 1);
  // No anunciar el framework en cada respuesta.
  express.disable('x-powered-by');

  app.enableCors({
    origin: parseWebOrigins(env.WEB_ORIGIN),
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Authorization', 'Content-Type'],
    maxAge: 600,
  });
}
