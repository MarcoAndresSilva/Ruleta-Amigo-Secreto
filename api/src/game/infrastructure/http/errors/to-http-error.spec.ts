import {
  NotFoundException,
  UnauthorizedException,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { GameNotFoundError } from '../../../application/errors/game-not-found.error.js';
import {
  DrawFailedError,
  GameAlreadyDrawnError,
  ParticipantCountOutOfRangeError,
  ParticipantNotFoundError,
  WishesIncompleteError,
} from '../../../domain/errors/game-errors.js';
import { RequestValidationError } from '../dto/request-validation.js';
import { redactTokens } from './http-error.filter.js';
import { toHttpError } from './to-http-error.js';

describe('toHttpError', () => {
  it('error de dominio → status de la tabla, con code, message y details', () => {
    const result = toHttpError(new ParticipantCountOutOfRangeError(4, 20, 3));
    expect(result.status).toBe(422);
    expect(result.body).toEqual({
      error: {
        code: 'PARTICIPANT_COUNT_OUT_OF_RANGE',
        message: 'El juego necesita entre 4 y 20 participantes.',
        details: { min: 4, max: 20, actual: 3 },
      },
    });
    expect(result.unexpected).toBe(false);
  });

  it.each([
    [new GameAlreadyDrawnError(), 409, 'GAME_ALREADY_DRAWN'],
    [new WishesIncompleteError(['a']), 409, 'WISHES_INCOMPLETE'],
    [new ParticipantNotFoundError('x'), 404, 'PARTICIPANT_NOT_FOUND'],
    [new DrawFailedError(), 500, 'DRAW_FAILED'],
  ])('%s → %i %s', (error, status, code) => {
    const result = toHttpError(error);
    expect(result.status).toBe(status);
    expect(result.body.error.code).toBe(code);
  });

  it('error de dominio sin details no trae la clave details', () => {
    expect(
      toHttpError(new GameAlreadyDrawnError()).body.error,
    ).not.toHaveProperty('details');
  });

  it('GameNotFoundError → 404 NOT_FOUND', () => {
    const result = toHttpError(new GameNotFoundError());
    expect(result.status).toBe(404);
    expect(result.body.error.code).toBe('NOT_FOUND');
  });

  it('cuerpo con forma inválida → 400 VALIDATION_ERROR con los campos', () => {
    const fields = [{ path: 'name', message: 'se esperaba texto' }];
    const result = toHttpError(new RequestValidationError(fields));
    expect(result.status).toBe(400);
    expect(result.body.error).toMatchObject({
      code: 'VALIDATION_ERROR',
      details: { fields },
    });
  });

  it.each([
    [new UnauthorizedException(), 401, 'UNAUTHORIZED'],
    [new NotFoundException('Cannot GET /x'), 404, 'NOT_FOUND'],
    [
      new HttpException('Too Many', HttpStatus.TOO_MANY_REQUESTS),
      429,
      'RATE_LIMITED',
    ],
    [
      Object.assign(new Error('Unexpected token'), {
        status: 400,
        expose: true,
      }),
      400,
      'VALIDATION_ERROR',
    ],
  ])('excepción HTTP %s → %i %s', (error, status, code) => {
    const result = toHttpError(error);
    expect(result.status).toBe(status);
    expect(result.body.error.code).toBe(code);
  });

  it('error inesperado → 500 genérico, sin el mensaje original', () => {
    const leaky = new Error(
      'Invalid `prisma.game.findUnique()` where token = abc',
    );
    const result = toHttpError(leaky);
    expect(result.status).toBe(500);
    expect(result.unexpected).toBe(true);
    expect(result.body.error.code).toBe('INTERNAL_ERROR');
    expect(JSON.stringify(result.body)).not.toContain('prisma');
    expect(result.body.error).not.toHaveProperty('details');
  });
});

describe('redactTokens', () => {
  it('tapa secuencias con forma de token', () => {
    expect(redactTokens('token = q8x0Zk3Pq7Hy2abcdEFGH_- falló')).toBe(
      'token = [redactado] falló',
    );
  });
});
