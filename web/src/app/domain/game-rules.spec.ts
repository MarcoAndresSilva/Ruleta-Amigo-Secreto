import { cleanName, isDuplicateName, minParticipants } from './game-rules';

describe('game-rules', () => {
  it('el mínimo sube a 4 si hay parejas', () => {
    expect(minParticipants(false)).toBe(3);
    expect(minParticipants(true)).toBe(4);
  });

  it('limpia espacios como la API', () => {
    expect(cleanName('  Tía   Rosa  ')).toBe('Tía Rosa');
  });

  it('detecta duplicados ignorando mayúsculas, espacios y forma Unicode', () => {
    const existing = ['José', 'Ana María'];
    expect(isDuplicateName('  ana   MARÍA ', existing)).toBe(true);
    // "José" escrito con la tilde como carácter combinante (NFD)
    expect(isDuplicateName('José', existing)).toBe(true);
    expect(isDuplicateName('Jose', existing)).toBe(false);
  });
});
