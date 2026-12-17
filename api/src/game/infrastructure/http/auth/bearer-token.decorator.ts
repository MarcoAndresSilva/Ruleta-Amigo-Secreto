import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import { ACCESS_TOKEN, type RequestWithToken } from './bearer-token.guard.js';

/**
 * Entrega al handler el token que dejó `BearerTokenGuard`. Si se usa sin el
 * guard es un error de programación (500), no del cliente.
 */
export const BearerToken = createParamDecorator(
  (_data: unknown, context: ExecutionContext): string => {
    const token = context.switchToHttp().getRequest<RequestWithToken>()[
      ACCESS_TOKEN
    ];
    if (!token) {
      throw new Error('@BearerToken() requiere @UseGuards(BearerTokenGuard).');
    }
    return token;
  },
);
