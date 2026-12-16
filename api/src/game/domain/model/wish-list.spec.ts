import { InvalidWishesError } from '../errors/game-errors.js';
import { WishId } from './ids.js';
import { WishList } from './wish-list.js';

function idSequence(): () => WishId {
  let n = 1;
  return () => WishId(`w-${n++}`);
}

describe('WishList', () => {
  it('empieza vacía e incompleta', () => {
    const list = WishList.empty();
    expect(list.count).toBe(0);
    expect(list.isComplete()).toBe(false);
  });

  it('guarda deseos de a poco y está completa solo con 3', () => {
    const ids = idSequence();
    const one = WishList.empty().replace([{ text: 'Libro' }], ids);
    expect(one.isComplete()).toBe(false);
    const three = one.replace(
      [{ text: 'Libro' }, { text: 'Taza' }, { text: 'Calcetines' }],
      ids,
    );
    expect(three.isComplete()).toBe(true);
  });

  it('recorta el texto', () => {
    const list = WishList.empty().replace(
      [{ text: '  Libro  ' }],
      idSequence(),
    );
    expect(list.items[0].text).toBe('Libro');
  });

  it('conserva los ids por posición y solo pide ids para posiciones nuevas', () => {
    const ids = vi.fn(idSequence());
    const first = WishList.empty().replace([{ text: 'A' }, { text: 'B' }], ids);
    expect(ids).toHaveBeenCalledTimes(2);

    const second = first.replace(
      [{ text: 'A editado' }, { text: 'B' }, { text: 'C' }],
      ids,
    );
    expect(ids).toHaveBeenCalledTimes(3);
    expect(second.items.map((w) => w.id)).toEqual(['w-1', 'w-2', 'w-3']);
    expect(second.items[0].text).toBe('A editado');
  });

  it('permite vaciar la lista', () => {
    const list = WishList.empty()
      .replace([{ text: 'A' }], idSequence())
      .replace([], idSequence());
    expect(list.count).toBe(0);
  });

  it('no modifica la lista original', () => {
    const original = WishList.empty().replace([{ text: 'A' }], idSequence());
    original.replace([{ text: 'B' }], idSequence());
    expect(original.items[0].text).toBe('A');
  });

  it('rechaza más de 3 deseos', () => {
    const four = [{ text: 'A' }, { text: 'B' }, { text: 'C' }, { text: 'D' }];
    expect(() => WishList.empty().replace(four, idSequence())).toThrow(
      InvalidWishesError,
    );
  });

  it('rechaza un texto vacío e indica su posición', () => {
    try {
      WishList.empty().replace([{ text: 'A' }, { text: '  ' }], idSequence());
      expect.unreachable();
    } catch (error) {
      expect(error).toBeInstanceOf(InvalidWishesError);
      expect((error as InvalidWishesError).details).toEqual({ index: 1 });
    }
  });

  it('acepta 120 caracteres y rechaza 121', () => {
    const ok = WishList.empty().replace(
      [{ text: 'x'.repeat(120) }],
      idSequence(),
    );
    expect(ok.count).toBe(1);
    expect(() =>
      WishList.empty().replace([{ text: 'x'.repeat(121) }], idSequence()),
    ).toThrow(InvalidWishesError);
  });
});
