import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { CreateGame } from '../../../application/use-cases/create-game.js';
import type { CreatedGameView } from '../../../application/views/game-views.js';
import {
  createGameSchema,
  type CreateGameBody,
} from '../dto/game-request.schemas.js';

/** Crear un juego: la única ruta sin token. */
@Controller('games')
export class GamesController {
  constructor(private readonly createGame: CreateGame) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(
    @Body({ schema: createGameSchema }) body: CreateGameBody,
  ): Promise<CreatedGameView> {
    const { participants, couples, ...details } = body;
    return this.createGame.execute({ details, participants, couples });
  }
}
