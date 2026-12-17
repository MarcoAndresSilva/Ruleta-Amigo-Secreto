import { Inject, Module, type OnApplicationShutdown } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { requireEnv } from '../../config/env.js';
import { Clock } from '../application/ports/clock.js';
import { GameRepository } from '../application/ports/game-repository.js';
import { RandomSource } from '../application/ports/random-source.js';
import { TokenGenerator } from '../application/ports/token-generator.js';
import { AddParticipant } from '../application/use-cases/add-participant.js';
import { CreateGame } from '../application/use-cases/create-game.js';
import { DrawGame } from '../application/use-cases/draw-game.js';
import { GetAdminPanel } from '../application/use-cases/get-admin-panel.js';
import { GetMyGame } from '../application/use-cases/get-my-game.js';
import { GetMyResult } from '../application/use-cases/get-my-result.js';
import { RemoveParticipant } from '../application/use-cases/remove-participant.js';
import { ReplaceCouples } from '../application/use-cases/replace-couples.js';
import { RevealMyResult } from '../application/use-cases/reveal-my-result.js';
import { SaveMyWishes } from '../application/use-cases/save-my-wishes.js';
import { SystemClock } from './clock/system-clock.js';
import { CryptoRandomSource } from './crypto/crypto-random-source.js';
import { CryptoTokenGenerator } from './crypto/crypto-token-generator.js';
import { AdminGameController } from './http/controllers/admin-game.controller.js';
import { GamesController } from './http/controllers/games.controller.js';
import { MeController } from './http/controllers/me.controller.js';
import { PrismaClient } from './persistence/generated/prisma/client.js';
import { PrismaGameRepository } from './persistence/prisma-game-repository.js';

const USE_CASES = [
  CreateGame,
  GetAdminPanel,
  AddParticipant,
  RemoveParticipant,
  ReplaceCouples,
  DrawGame,
  GetMyGame,
  SaveMyWishes,
  GetMyResult,
  RevealMyResult,
];

/**
 * Único lugar donde se juntan Nest, puertos y adaptadores: cada puerto
 * (clase abstracta de application) se enchufa a su adaptador, y los casos
 * de uso (clases puras, sin decoradores) se construyen con useFactory.
 */
@Module({
  // Adaptadores de entrada: traducen HTTP ↔ caso de uso.
  controllers: [GamesController, AdminGameController, MeController],
  providers: [
    // Conexión: PrismaClient con el driver adapter de `pg`. No conecta al
    // crearse; la primera consulta abre la conexión. Así la API arranca
    // aunque Postgres esté apagado.
    {
      provide: PrismaClient,
      useFactory: () =>
        new PrismaClient({
          adapter: new PrismaPg({
            connectionString: requireEnv('DATABASE_URL'),
          }),
          // Mensajes de error cortos, sin el detalle de la consulta (que
          // podría incluir un token). Igual el filtro HTTP nunca los expone.
          errorFormat: 'minimal',
        }),
    },

    // Puertos de salida → adaptadores.
    {
      provide: GameRepository,
      useFactory: (prisma: PrismaClient) => new PrismaGameRepository(prisma),
      inject: [PrismaClient],
    },
    { provide: TokenGenerator, useClass: CryptoTokenGenerator },
    { provide: RandomSource, useClass: CryptoRandomSource },
    { provide: Clock, useClass: SystemClock },

    // Casos de uso.
    {
      provide: CreateGame,
      useFactory: (games: GameRepository, tokens: TokenGenerator) =>
        new CreateGame(games, tokens),
      inject: [GameRepository, TokenGenerator],
    },
    {
      provide: GetAdminPanel,
      useFactory: (games: GameRepository) => new GetAdminPanel(games),
      inject: [GameRepository],
    },
    {
      provide: AddParticipant,
      useFactory: (games: GameRepository, tokens: TokenGenerator) =>
        new AddParticipant(games, tokens),
      inject: [GameRepository, TokenGenerator],
    },
    {
      provide: RemoveParticipant,
      useFactory: (games: GameRepository) => new RemoveParticipant(games),
      inject: [GameRepository],
    },
    {
      provide: ReplaceCouples,
      useFactory: (games: GameRepository) => new ReplaceCouples(games),
      inject: [GameRepository],
    },
    {
      provide: DrawGame,
      useFactory: (games: GameRepository, random: RandomSource, clock: Clock) =>
        new DrawGame(games, random, clock),
      inject: [GameRepository, RandomSource, Clock],
    },
    {
      provide: GetMyGame,
      useFactory: (games: GameRepository) => new GetMyGame(games),
      inject: [GameRepository],
    },
    {
      provide: SaveMyWishes,
      useFactory: (games: GameRepository, tokens: TokenGenerator) =>
        new SaveMyWishes(games, tokens),
      inject: [GameRepository, TokenGenerator],
    },
    {
      provide: GetMyResult,
      useFactory: (games: GameRepository) => new GetMyResult(games),
      inject: [GameRepository],
    },
    {
      provide: RevealMyResult,
      useFactory: (games: GameRepository, clock: Clock) =>
        new RevealMyResult(games, clock),
      inject: [GameRepository, Clock],
    },
  ],
  exports: USE_CASES,
})
export class GameModule implements OnApplicationShutdown {
  constructor(@Inject(PrismaClient) private readonly prisma: PrismaClient) {}

  /** Cierra el pool de conexiones al apagar (requiere enableShutdownHooks). */
  async onApplicationShutdown(): Promise<void> {
    await this.prisma.$disconnect();
  }
}
