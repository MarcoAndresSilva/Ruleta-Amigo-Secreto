/**
 * Operaciones puras sobre parejas, genéricas en el tipo de la clave:
 * índices o claves locales al crear el juego, ids públicos en el panel.
 * Garantizan la regla "cada persona tiene como máximo una pareja".
 */

export type Pair<K> = readonly [K, K];

/** Devuelve la pareja de `person`, o `null` si no tiene. */
export function partnerOf<K>(couples: readonly Pair<K>[], person: K): K | null {
  for (const [a, b] of couples) {
    if (a === person) return b;
    if (b === person) return a;
  }
  return null;
}

/** Quita cualquier pareja en la que participe `person`. */
export function withoutPerson<K>(couples: readonly Pair<K>[], person: K): Pair<K>[] {
  return couples.filter(([a, b]) => a !== person && b !== person);
}

/**
 * Asigna `partner` como pareja de `person` (o la deshace si `partner` es `null`).
 * Si alguno de los dos ya tenía otra pareja, esa pareja anterior se deshace.
 */
export function setPartner<K>(
  couples: readonly Pair<K>[],
  person: K,
  partner: K | null,
): Pair<K>[] {
  let next = withoutPerson(couples, person);
  if (partner === null || partner === person) return next;
  next = withoutPerson(next, partner);
  return [...next, [person, partner] as const];
}
