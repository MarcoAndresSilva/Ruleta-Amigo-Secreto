import { randomBytes, randomUUID } from 'node:crypto';
import { AccessToken } from '../../domain/model/ids.js';
import type { TokenGenerator } from '../../application/ports/token-generator.js';

/** 128 bits de azar criptográfico: 22 caracteres en base64url. */
const TOKEN_BYTES = 16;

/** Adaptador de TokenGenerator con `node:crypto`. Nunca loguea lo que genera. */
export class CryptoTokenGenerator implements TokenGenerator {
  newToken(): AccessToken {
    return AccessToken(randomBytes(TOKEN_BYTES).toString('base64url'));
  }

  newPublicId(): string {
    return randomUUID();
  }
}
