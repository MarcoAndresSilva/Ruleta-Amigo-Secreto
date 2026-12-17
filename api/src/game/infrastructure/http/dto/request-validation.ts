import {
  StandardSchemaValidationPipe,
  type StandardSchemaValidationPipeOptions,
} from '@nestjs/common';

/** Un problema que reporta el esquema (tipo de Standard Schema, vía Nest). */
type SchemaIssue = Parameters<
  NonNullable<StandardSchemaValidationPipeOptions['exceptionFactory']>
>[0][number];

export interface InvalidField {
  /** Ruta del campo con puntos, ej. `participants.0.name`; `''` es el cuerpo entero. */
  readonly path: string;
  readonly message: string;
}

/**
 * El cuerpo no tiene la forma esperada. Es un error del adaptador HTTP (no
 * del dominio): el filtro de errores lo traduce a 400 VALIDATION_ERROR.
 */
export class RequestValidationError extends Error {
  constructor(readonly fields: readonly InvalidField[]) {
    super('La petición no tiene la forma esperada.');
    this.name = 'RequestValidationError';
  }
}

function toInvalidField(issue: SchemaIssue): InvalidField {
  const path = (issue.path ?? [])
    .map((segment) =>
      typeof segment === 'object' ? String(segment.key) : String(segment),
    )
    .join('.');
  return { path, message: issue.message };
}

/**
 * Pipe global de validación: el de Nest 12 para Standard Schema (zod), con
 * nuestra excepción para que el error salga con la forma del contrato.
 * Solo actúa en parámetros que declaran `{ schema }`.
 */
export function createRequestValidationPipe(): StandardSchemaValidationPipe {
  return new StandardSchemaValidationPipe({
    exceptionFactory: (issues) =>
      new RequestValidationError(issues.map(toInvalidField)),
  });
}
