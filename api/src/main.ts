import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { loadDotEnvIfPresent } from './config/env.js';
import { configureHttpApp } from './config/http-app.js';

async function bootstrap() {
  loadDotEnvIfPresent();
  const app = await NestFactory.create(AppModule);
  configureHttpApp(app);
  // Llama a onApplicationShutdown (cierra Prisma) al recibir SIGTERM/SIGINT.
  app.enableShutdownHooks();
  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
