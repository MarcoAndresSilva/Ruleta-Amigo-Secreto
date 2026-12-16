import type { WishId } from './ids.js';

/** Un deseo es solo texto (1 a 120 caracteres, recortado), con su id público. */
export interface Wish {
  readonly id: WishId;
  readonly text: string;
}

/** Lo que manda el participante al guardar: el id lo asigna la lista. */
export interface WishInput {
  readonly text: string;
}
