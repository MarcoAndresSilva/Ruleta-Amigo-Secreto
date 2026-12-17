import { partnerOf, setPartner, withoutPerson } from './couples';

describe('couples', () => {
  it('encuentra la pareja desde cualquiera de los dos lados', () => {
    const couples = [['a', 'b'] as const];
    expect(partnerOf(couples, 'a')).toBe('b');
    expect(partnerOf(couples, 'b')).toBe('a');
    expect(partnerOf(couples, 'c')).toBeNull();
  });

  it('al asignar una pareja nueva, deshace las anteriores de ambos', () => {
    const couples = [['a', 'b'] as const, ['c', 'd'] as const];
    const next = setPartner(couples, 'a', 'c');
    expect(next).toEqual([['a', 'c']]);
    expect(partnerOf(next, 'b')).toBeNull();
    expect(partnerOf(next, 'd')).toBeNull();
  });

  it('con null deshace la pareja', () => {
    expect(setPartner([[1, 2] as const], 2, null)).toEqual([]);
  });

  it('nadie forma pareja consigo mismo', () => {
    expect(setPartner([], 'a', 'a')).toEqual([]);
  });

  it('withoutPerson no toca las otras parejas', () => {
    expect(withoutPerson([[1, 2] as const, [3, 4] as const], 3)).toEqual([[1, 2]]);
  });
});
