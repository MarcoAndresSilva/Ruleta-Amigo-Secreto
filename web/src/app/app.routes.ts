import { Routes } from '@angular/router';

/** Cada pantalla se carga perezosamente: el familiar que abre /p/:token no descarga el panel. */
export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Crear juego · Amigo Secreto',
    loadComponent: () =>
      import('./ui/organizer/create-game/create-game-page').then((m) => m.CreateGamePage),
  },
  {
    path: 'admin/:adminToken',
    title: 'Panel del organizador · Amigo Secreto',
    loadComponent: () =>
      import('./ui/organizer/admin-panel/admin-panel-page').then((m) => m.AdminPanelPage),
  },
  {
    path: 'p/:token',
    title: 'Mis deseos · Amigo Secreto',
    loadComponent: () =>
      import('./ui/participant/participant-page/participant-page').then((m) => m.ParticipantPage),
  },
  { path: '**', redirectTo: '' },
];
