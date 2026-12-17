import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { AddParticipant } from '../../../application/use-cases/add-participant.js';
import { DrawGame } from '../../../application/use-cases/draw-game.js';
import { GetAdminPanel } from '../../../application/use-cases/get-admin-panel.js';
import { RemoveParticipant } from '../../../application/use-cases/remove-participant.js';
import { ReplaceCouples } from '../../../application/use-cases/replace-couples.js';
import type {
  AdminPanelView,
  AdminParticipantView,
  DrawView,
} from '../../../application/views/game-views.js';
import { BearerToken } from '../auth/bearer-token.decorator.js';
import { BearerTokenGuard } from '../auth/bearer-token.guard.js';
import {
  addParticipantSchema,
  replaceCouplesSchema,
  type AddParticipantBody,
  type ReplaceCouplesBody,
} from '../dto/game-request.schemas.js';

/**
 * Rutas del organizador. El token del header se pasa tal cual al caso de
 * uso, que solo lo acepta si es el `adminToken` de un juego; si no, 404.
 * Ninguna respuesta trae asignaciones: las vistas de admin no las tienen.
 */
@Controller('admin/game')
@UseGuards(BearerTokenGuard)
export class AdminGameController {
  constructor(
    private readonly getAdminPanel: GetAdminPanel,
    private readonly addParticipant: AddParticipant,
    private readonly removeParticipant: RemoveParticipant,
    private readonly replaceCouples: ReplaceCouples,
    private readonly drawGame: DrawGame,
  ) {}

  @Get()
  panel(@BearerToken() adminToken: string): Promise<AdminPanelView> {
    return this.getAdminPanel.execute({ adminToken });
  }

  @Post('participants')
  @HttpCode(HttpStatus.CREATED)
  add(
    @BearerToken() adminToken: string,
    @Body({ schema: addParticipantSchema }) body: AddParticipantBody,
  ): Promise<AdminParticipantView> {
    return this.addParticipant.execute({ adminToken, name: body.name });
  }

  @Delete('participants/:participantId')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @BearerToken() adminToken: string,
    @Param('participantId') participantId: string,
  ): Promise<void> {
    return this.removeParticipant.execute({ adminToken, participantId });
  }

  @Put('couples')
  @HttpCode(HttpStatus.OK)
  couples(
    @BearerToken() adminToken: string,
    @Body({ schema: replaceCouplesSchema }) body: ReplaceCouplesBody,
  ): Promise<AdminPanelView> {
    return this.replaceCouples.execute({ adminToken, couples: body.couples });
  }

  @Post('draw')
  @HttpCode(HttpStatus.OK)
  draw(@BearerToken() adminToken: string): Promise<DrawView> {
    return this.drawGame.execute({ adminToken });
  }
}
