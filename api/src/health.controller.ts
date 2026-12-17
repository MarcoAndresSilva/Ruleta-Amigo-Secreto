import { Controller, Get } from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';

/**
 * Health check para Render: responde sin tocar la base de datos, así no
 * despierta ni gasta conexiones de Neon. Fuera del rate limit, porque Render
 * lo consulta seguido.
 */
@Controller('health')
@SkipThrottle()
export class HealthController {
  @Get()
  check(): { status: 'ok' } {
    return { status: 'ok' };
  }
}
