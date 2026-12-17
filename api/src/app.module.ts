import { Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD, APP_PIPE } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { createRequestValidationPipe } from './game/infrastructure/http/dto/request-validation.js';
import { HttpErrorFilter } from './game/infrastructure/http/errors/http-error.filter.js';
import { GameModule } from './game/infrastructure/game.module.js';
import { HealthController } from './health.controller.js';

/** Límite por IP y por minuto; una familia usando la app no se acerca. */
const DEFAULT_RATE_LIMIT_PER_MINUTE = 60;

/**
 * Raíz de la app. Aquí se registran las piezas GLOBALES de HTTP (con
 * APP_*, para que también apliquen en los tests e2e): rate limit, validación
 * de cuerpos y filtro de errores.
 */
@Module({
  imports: [
    ThrottlerModule.forRootAsync({
      useFactory: () => [
        {
          ttl: 60_000,
          limit:
            Number(process.env.RATE_LIMIT_PER_MINUTE) ||
            DEFAULT_RATE_LIMIT_PER_MINUTE,
        },
      ],
    }),
    GameModule,
  ],
  controllers: [HealthController],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_PIPE, useFactory: createRequestValidationPipe },
    { provide: APP_FILTER, useClass: HttpErrorFilter },
  ],
})
export class AppModule {}
