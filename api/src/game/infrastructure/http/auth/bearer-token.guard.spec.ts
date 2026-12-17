import { UnauthorizedException, type ExecutionContext } from '@nestjs/common';
import {
  ACCESS_TOKEN,
  BearerTokenGuard,
  type RequestWithToken,
} from './bearer-token.guard.js';

function contextWith(authorization?: string): {
  context: ExecutionContext;
  request: RequestWithToken;
} {
  const request = {
    headers: authorization === undefined ? {} : { authorization },
  } as RequestWithToken;
  const context = {
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
  return { context, request };
}

describe('BearerTokenGuard', () => {
  const guard = new BearerTokenGuard();

  it('deja pasar un Bearer bien formado y guarda el token en la request', () => {
    const { context, request } = contextWith('Bearer Zk3_abc-123');
    expect(guard.canActivate(context)).toBe(true);
    expect(request[ACCESS_TOKEN]).toBe('Zk3_abc-123');
  });

  it('acepta el esquema sin importar mayúsculas', () => {
    const { context, request } = contextWith('bearer abc');
    expect(guard.canActivate(context)).toBe(true);
    expect(request[ACCESS_TOKEN]).toBe('abc');
  });

  it.each([
    ['sin cabecera', undefined],
    ['vacía', ''],
    ['sin esquema', 'abc123'],
    ['otro esquema', 'Basic abc123'],
    ['Bearer sin token', 'Bearer '],
    ['caracteres fuera de base64url', 'Bearer abc.def'],
    ['dos tokens', 'Bearer abc def'],
    ['demasiado largo', `Bearer ${'a'.repeat(129)}`],
  ])('responde 401 si la cabecera está %s', (_case, header) => {
    const { context } = contextWith(header);
    expect(() => guard.canActivate(context)).toThrow(UnauthorizedException);
  });
});
