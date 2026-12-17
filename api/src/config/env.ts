import { existsSync } from 'node:fs';

/**
 * Carga `.env` si existe (desarrollo local). En producción las variables
 * llegan del entorno del hosting y no hay archivo. No pisa variables ya
 * definidas.
 */
export function loadDotEnvIfPresent(path = '.env'): void {
  if (existsSync(path)) process.loadEnvFile(path);
}

/** Lee una variable obligatoria; si falta, falla al arrancar con un mensaje claro. */
export function requireEnv(name: string): string {
  const value = process.env[name];
  if (value === undefined || value.trim() === '') {
    throw new Error(
      `Falta la variable de entorno ${name}. Revisa .env.example.`,
    );
  }
  return value;
}
