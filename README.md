# Ruleta Amigo Secreto 🎄

Amigo secreto a distancia con ruleta. Cada persona recibe un link secreto por WhatsApp, escribe 3 deseos y, cuando el organizador sortea, gira su ruleta y descubre a quién le toca regalar.

## Estructura

| Carpeta | Qué es |
|---|---|
| `api/` | API REST en NestJS 12 (hexagonal, PostgreSQL) |
| `web/` | App en Angular 21 (standalone, signals) |

## Requisitos

- Node 26 (`nvm use` lee la versión desde `.nvmrc`)
- npm

## Desarrollo local

```bash
# API
cd api && npm install && npm run start:dev

# Front
cd web && npm install && npx ng serve
```

## Documentación

- [`CLAUDE.md`](CLAUDE.md): reglas del proyecto y forma de trabajo.
- [`ROADMAP.md`](ROADMAP.md): hitos y commits.
- [`ARCHITECTURE.md`](ARCHITECTURE.md): decisiones técnicas y por qué.
