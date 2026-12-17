import { InjectionToken } from '@angular/core';
import { environment } from '../../environments/environment';

/**
 * Base de la API (por ejemplo `http://localhost:3100/api/v1`). Sale del environment;
 * es un token de DI para que los tests puedan cambiarla sin tocar archivos.
 */
export const API_BASE_URL = new InjectionToken<string>('API_BASE_URL', {
  providedIn: 'root',
  factory: () => environment.apiBaseUrl,
});
