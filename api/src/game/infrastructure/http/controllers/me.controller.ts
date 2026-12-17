import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { GetMyGame } from '../../../application/use-cases/get-my-game.js';
import { GetMyResult } from '../../../application/use-cases/get-my-result.js';
import { RevealMyResult } from '../../../application/use-cases/reveal-my-result.js';
import { SaveMyWishes } from '../../../application/use-cases/save-my-wishes.js';
import type {
  MyGameView,
  MyResultView,
  MyWishesView,
} from '../../../application/views/game-views.js';
import { BearerToken } from '../auth/bearer-token.decorator.js';
import { BearerTokenGuard } from '../auth/bearer-token.guard.js';
import {
  saveWishesSchema,
  type SaveWishesBody,
} from '../dto/game-request.schemas.js';

/**
 * Rutas del participante. El caso de uso solo acepta el token de un
 * participante vigente; un `adminToken` aquí responde 404.
 */
@Controller('me')
@UseGuards(BearerTokenGuard)
export class MeController {
  constructor(
    private readonly getMyGame: GetMyGame,
    private readonly saveMyWishes: SaveMyWishes,
    private readonly getMyResult: GetMyResult,
    private readonly revealMyResult: RevealMyResult,
  ) {}

  @Get()
  me(@BearerToken() token: string): Promise<MyGameView> {
    return this.getMyGame.execute({ token });
  }

  @Put('wishes')
  @HttpCode(HttpStatus.OK)
  wishes(
    @BearerToken() token: string,
    @Body({ schema: saveWishesSchema }) body: SaveWishesBody,
  ): Promise<MyWishesView> {
    return this.saveMyWishes.execute({ token, wishes: body.wishes });
  }

  @Get('result')
  result(@BearerToken() token: string): Promise<MyResultView> {
    return this.getMyResult.execute({ token });
  }

  /** La ruleta se detuvo: sin cuerpo, idempotente, responde 204. */
  @Post('reveal')
  @HttpCode(HttpStatus.NO_CONTENT)
  reveal(@BearerToken() token: string): Promise<void> {
    return this.revealMyResult.execute({ token });
  }
}
