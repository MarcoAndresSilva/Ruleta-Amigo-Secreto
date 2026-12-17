import {
  Catch,
  Logger,
  type ArgumentsHost,
  type ExceptionFilter,
} from '@nestjs/common';
import type { Response } from 'express';
import { toHttpError } from './to-http-error.js';

/**
 * Cualquier secuencia base64url de 20+ caracteres se tapa antes de loguear:
 * así un token que viaje dentro de un error (ej. un mensaje de Prisma con la
 * consulta) nunca llega a los logs. Puede tapar de más; es a propósito.
 */
const TOKEN_LIKE = /[A-Za-z0-9_-]{20,}/g;

export function redactTokens(text: string): string {
  return text.replace(TOKEN_LIKE, '[redactado]');
}

/**
 * Filtro global: toda excepción sale con `{ error: { code, message, details } }`.
 * Solo loguea los 500, con el stack redactado y sin URL, cabeceras ni cuerpo
 * de la request (donde podría venir un token).
 */
@Catch()
export class HttpErrorFilter implements ExceptionFilter {
  private readonly logger = new Logger('HttpErrorFilter');

  catch(exception: unknown, host: ArgumentsHost): void {
    const { status, body, unexpected } = toHttpError(exception);
    if (unexpected) {
      const trace =
        exception instanceof Error
          ? (exception.stack ?? `${exception.name}: ${exception.message}`)
          : String(exception);
      this.logger.error(`${body.error.code}: ${redactTokens(trace)}`);
    }
    host.switchToHttp().getResponse<Response>().status(status).json(body);
  }
}
