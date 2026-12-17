import {
  Injectable,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import type { Request } from 'express';

/**
 * Formato aceptado: `Bearer <token>` con caracteres base64url. El tope de
 * largo evita consultar la base con textos gigantes; los tokens reales
 * tienen 22 caracteres.
 */
const BEARER_PATTERN = /^Bearer ([A-Za-z0-9_-]{1,128})$/i;

/** Dónde deja el guard el token, sin exponerlo como propiedad normal. */
export const ACCESS_TOKEN = Symbol('accessToken');

export type RequestWithToken = Request & { [ACCESS_TOKEN]?: string };

/**
 * Adaptador de entrada: lee `Authorization: Bearer <token>`. Si falta o está
 * mal formada responde 401. NO decide si el token existe ni de qué tipo es:
 * eso lo resuelve el caso de uso, que responde 404 NOT_FOUND igual para un
 * token inventado que para uno del tipo equivocado.
 */
@Injectable()
export class BearerTokenGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<RequestWithToken>();
    const header = request.headers.authorization;
    const match =
      typeof header === 'string' ? BEARER_PATTERN.exec(header.trim()) : null;
    if (!match) throw new UnauthorizedException();
    request[ACCESS_TOKEN] = match[1];
    return true;
  }
}
