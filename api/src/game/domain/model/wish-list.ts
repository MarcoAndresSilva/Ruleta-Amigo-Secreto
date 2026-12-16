import { InvalidWishesError } from '../errors/game-errors.js';
import { GAME_RULES } from './game-rules.js';
import type { WishId } from './ids.js';
import type { Wish, WishInput } from './wish.js';

/**
 * Lista de 0 a 3 deseos. Está completa solo con exactamente 3.
 * Reemplazarla conserva los ids por posición.
 */
export class WishList {
  readonly items: readonly Wish[];

  private constructor(items: readonly Wish[]) {
    this.items = Object.freeze([...items]);
  }

  static empty(): WishList {
    return new WishList([]);
  }

  /** Reconstruye desde persistencia sin volver a validar. */
  static restore(items: readonly Wish[]): WishList {
    return new WishList(items);
  }

  /**
   * Devuelve una lista nueva con los textos recibidos. La posición i conserva
   * el id que ya tenía; solo las posiciones nuevas piden un id a `newWishId`.
   */
  replace(inputs: readonly WishInput[], newWishId: () => WishId): WishList {
    const max = GAME_RULES.wishesPerParticipant;
    if (inputs.length > max) {
      throw new InvalidWishesError(
        `Puedes guardar como máximo ${max} deseos.`,
        max,
      );
    }
    const { min, max: maxLength } = GAME_RULES.wishText;
    const texts = inputs.map((input, index) => {
      const text = input.text.trim();
      const length = text.length;
      if (length < min || length > maxLength) {
        throw new InvalidWishesError(
          `Cada deseo debe tener entre ${min} y ${maxLength} caracteres.`,
          index,
        );
      }
      return text;
    });
    const items = texts.map((text, index): Wish => ({
      id: this.items[index]?.id ?? newWishId(),
      text,
    }));
    return new WishList(items);
  }

  get count(): number {
    return this.items.length;
  }

  isComplete(): boolean {
    return this.items.length === GAME_RULES.wishesPerParticipant;
  }
}
