declare const brand: unique symbol;

/** String marcado: evita mezclar por error un id de participante con un token. */
type Brand<T, B extends string> = T & { readonly [brand]: B };

/** Id público (UUID v4) de un participante. Nunca es un token. */
export type ParticipantId = Brand<string, 'ParticipantId'>;
/** Id público (UUID v4) de un deseo. */
export type WishId = Brand<string, 'WishId'>;
/** Token secreto de acceso (admin o participante). Nunca se loguea. */
export type AccessToken = Brand<string, 'AccessToken'>;
/** Id interno del juego. No se expone en la API. */
export type GameId = Brand<string, 'GameId'>;

// El dominio no genera ids ni tokens: los recibe ya creados desde afuera
// (puertos de la capa application). Estas funciones solo marcan el tipo.
export const ParticipantId = (value: string): ParticipantId =>
  value as ParticipantId;
export const WishId = (value: string): WishId => value as WishId;
export const AccessToken = (value: string): AccessToken => value as AccessToken;
export const GameId = (value: string): GameId => value as GameId;
