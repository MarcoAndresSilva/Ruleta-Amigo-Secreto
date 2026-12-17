# API · Amigo Secreto

NestJS 12 + Prisma 7 + PostgreSQL. Contrato: [`docs/api-v1.md`](docs/api-v1.md).

## Puesta en marcha local

Requiere Node 26 y Docker.

```bash
npm install            # instala y genera el cliente de Prisma (postinstall)
cp .env.example .env   # DATABASE_URL, TEST_DATABASE_URL, PORT (3100) y WEB_ORIGIN
npm run db:up          # Postgres 17 en localhost:5433 (crea también amigo_test)
npm run db:migrate     # aplica las migraciones a la base de desarrollo
npm run start          # http://localhost:3100/api/v1 (health: /api/v1/health)
```

## Tests

| Comando | Qué corre | Necesita Docker |
|---|---|---|
| `npm test` | Dominio, casos de uso (repositorio en memoria) y adaptadores crypto | No |
| `npm run test:int` | Repositorio Prisma contra `amigo_test` (aplica migraciones antes) | Sí |
| `npm run test:e2e` | API completa por HTTP (flujo del juego, errores, CORS, rate limit) contra `amigo_test` | Sí |

## Base de datos

- Esquema: `prisma/schema.prisma`. Migraciones: `prisma/migrations/` (los CHECK de reglas van a mano en el SQL).
- `npm run db:migrate` usa `prisma migrate dev` (local, puede crear migraciones nuevas). En producción se usa `npm run db:deploy` (`prisma migrate deploy`, solo aplica).
- **Producción (Neon):** la app usa `DATABASE_URL` con el string *pooled* (`-pooler`). `prisma migrate deploy` necesita la conexión directa: define además `DIRECT_URL` (sin `-pooler`); `prisma.config.ts` la prefiere cuando existe. En local no hace falta.
- `npm run db:down` detiene el contenedor; los datos quedan en el volumen `amigo_db_data`.

### Cliente de Prisma generado

Prisma 7 genera el cliente como código TypeScript en
`src/game/infrastructure/persistence/generated/prisma/`. Esa carpeta **no se versiona**
(`api/.gitignore`): se regenera sola en cada `npm install` (script `postinstall`) o
a mano con `npm run db:generate`. Si cambias `schema.prisma`, vuelve a generarlo.
