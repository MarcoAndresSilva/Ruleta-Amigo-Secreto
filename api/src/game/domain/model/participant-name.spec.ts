import { InvalidParticipantNameError } from '../errors/game-errors.js';
import { ParticipantName } from './participant-name.js';

describe('ParticipantName', () => {
  it('recorta y colapsa espacios, guardando lo escrito', () => {
    const name = ParticipantName.create('  María   José  ');
    expect(name.value).toBe('María José');
  });

  it('compara sin distinguir mayúsculas', () => {
    expect(
      ParticipantName.create('ANA').sameAs(ParticipantName.create('ana')),
    ).toBe(true);
  });

  it('normaliza Unicode con NFC para comparar', () => {
    const composed = ParticipantName.create('José');
    const decomposed = ParticipantName.create('José');
    expect(composed.sameAs(decomposed)).toBe(true);
  });

  it('distingue nombres distintos', () => {
    expect(
      ParticipantName.create('Ana').sameAs(ParticipantName.create('Ane')),
    ).toBe(false);
  });

  it('rechaza un nombre vacío o solo con espacios', () => {
    expect(() => ParticipantName.create('   ')).toThrow(
      InvalidParticipantNameError,
    );
  });

  it('acepta 40 caracteres y rechaza 41', () => {
    expect(ParticipantName.create('a'.repeat(40)).value).toHaveLength(40);
    expect(() => ParticipantName.create('a'.repeat(41))).toThrow(
      InvalidParticipantNameError,
    );
  });
});
