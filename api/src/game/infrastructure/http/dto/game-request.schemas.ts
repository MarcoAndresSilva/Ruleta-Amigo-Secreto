import { z } from 'zod';

// Mensajes de zod en español: van en `details` del 400 y el front puede mostrarlos.
z.config(z.locales.es());

/**
 * DTOs de entrada: la FORMA de cada cuerpo (tipos y campos obligatorios).
 * Si no cuadra, la API responde 400 VALIDATION_ERROR antes de llegar al caso
 * de uso.
 *
 * Aquí NO van reglas de negocio (largos, cantidades, duplicados, fechas
 * reales): esas las valida el dominio y responden 422 con su propio código.
 * Por eso los strings no llevan `.min()`/`.max()` ni los arreglos un tope.
 *
 * Nest 12 valida estos esquemas con su `StandardSchemaValidationPipe` nativo
 * (`@Body({ schema })`). `z.object` descarta las claves desconocidas.
 */

export const createGameSchema = z.object({
  eventName: z.string(),
  eventDate: z.string(),
  budget: z.string(),
  message: z.string(),
  participants: z.array(z.object({ name: z.string() })),
  /** Parejas como índices de `participants`; el rango lo revisa el dominio. */
  couples: z.array(z.tuple([z.number(), z.number()])).default([]),
});
export type CreateGameBody = z.infer<typeof createGameSchema>;

export const addParticipantSchema = z.object({
  name: z.string(),
});
export type AddParticipantBody = z.infer<typeof addParticipantSchema>;

export const replaceCouplesSchema = z.object({
  /** Parejas como pares de id público; si un id no está, el dominio da 404. */
  couples: z.array(z.tuple([z.string(), z.string()])),
});
export type ReplaceCouplesBody = z.infer<typeof replaceCouplesSchema>;

export const saveWishesSchema = z.object({
  wishes: z.array(z.object({ text: z.string() })),
});
export type SaveWishesBody = z.infer<typeof saveWishesSchema>;
