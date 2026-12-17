import { CryptoTokenGenerator } from './crypto-token-generator.js';

describe('CryptoTokenGenerator', () => {
  const generator = new CryptoTokenGenerator();

  it('genera tokens base64url de 22 caracteres (128 bits)', () => {
    const token = generator.newToken();
    expect(token).toMatch(/^[A-Za-z0-9_-]{22}$/);
    expect(Buffer.from(token, 'base64url')).toHaveLength(16);
  });

  it('1000 tokens son todos distintos', () => {
    const tokens = new Set(
      Array.from({ length: 1000 }, () => generator.newToken()),
    );
    expect(tokens.size).toBe(1000);
  });

  it('los ids públicos son UUID v4 y no se parecen a un token', () => {
    const id = generator.newPublicId();
    expect(id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
  });
});
