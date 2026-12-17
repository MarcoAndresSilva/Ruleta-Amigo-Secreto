import { provideHttpClient, withFetch } from '@angular/common/http';
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';

import { routes } from './app.routes';
import { GameApi } from './application/game-api';
import { SpinMemory } from './application/spin-memory';
import { HttpGameApi } from './infrastructure/http-game-api';
import { LocalStorageSpinMemory } from './infrastructure/local-storage-spin-memory';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // withComponentInputBinding: los parámetros de la ruta (:token, :adminToken) llegan como input().
    provideRouter(routes, withComponentInputBinding()),
    provideHttpClient(withFetch()),
    // Aquí se enchufa el adaptador al puerto: quien pida GameApi recibe HttpGameApi.
    { provide: GameApi, useClass: HttpGameApi },
    { provide: SpinMemory, useClass: LocalStorageSpinMemory },
  ],
};
