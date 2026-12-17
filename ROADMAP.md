# Ruta de trabajo 🎄

Cada hito termina con: 🧭 plan del Arquitecto → 🛠️ código del agente → 🚦 semáforo del Revisor → ✅ Marco revisa, commitea y hace push.
Los commits son una propuesta: su cantidad depende de cuánto se toque en cada hito. Cada agente puede ajustarlos al entregar, avisando.

**Ramas:** todo va directo en `main`. Al cerrar cada hito, Marco hace push cuando el Revisor da 🟢. (Si más adelante quieres una rama `develop` para probar, se agrega sin cambiar nada más.)

---

## Hito 0 · Esqueleto del repo
Agentes: Arquitecto, Backend, Frontend, Lanzador · ~40 min

1. `chore(repo): agregar README, .gitignore, .editorconfig y .nvmrc con Node 26`
2. `docs(repo): agregar CLAUDE.md, ROADMAP y definición de agentes`
3. `chore(api): generar proyecto NestJS 12 con TypeScript estricto`
4. `chore(web): generar proyecto Angular 21 standalone con SCSS`
5. `chore(api): crear carpetas domain, application e infrastructure`
6. `chore(web): crear carpetas domain, application, infrastructure y ui`

**Listo cuando:** `npm run start` levanta la API y `ng serve` levanta el front.

## Hito 1 · Dominio del back y sorteo
Agentes: Arquitecto, Backend · ~45 min

1. `docs(repo): registrar decisiones de deseos, presupuesto, tokens y azar`
2. `chore(api): quitar @nestjs/observe del proyecto generado`
3. `docs(api): agregar contrato de la API v1`
4. `feat(api/domain): agregar dominio del juego y sorteo con Sattolo, parejas y tests`

**Listo cuando:** tests en verde, incluido el de 1000 sorteos sin nadie sacándose a sí mismo ni a su pareja.

## Hito 2 · Casos de uso y Postgres
Agentes: Backend · ~75 min

1. `feat(api/app): agregar casos de uso y puertos con tests en memoria` (puertos GameRepository, TokenGenerator, Clock y RandomSource; casos de uso crear juego, editar participantes y parejas antes del sorteo, guardar deseos, ver estado, sortear y ver resultado)
2. `feat(api/infra): agregar tokens y azar criptográficos y repositorio Postgres` (generador de tokens y azar, conexión, migración inicial y repositorio)

**Listo cuando:** los casos de uso pasan sus tests y el repositorio guarda y lee de un Postgres local o de Neon.

## Hito 3 · API REST
Agentes: Backend, Revisor · ~45 min

1. `feat(api/infra): agregar endpoints REST con validación y mapeo de errores` (organizador y participante, DTOs, errores de dominio a HTTP, con e2e del flujo completo)
2. `feat(api/infra): configurar CORS y rate limit básico`

**Listo cuando:** el flujo completo funciona con curl o Postman y el Revisor confirma que el admin no ve asignaciones.

## Hito 4 · Front del organizador
Agentes: Frontend · ~70 min

1. `feat(web): agregar modelos, estado con signals y cliente HTTP` (domain, application con GameApi, infrastructure y entornos)
2. `feat(web/ui): agregar pantallas del organizador` (crear juego con parejas, panel con avance, edición antes del sorteo, botón sortear y links con botón de WhatsApp)

**Listo cuando:** puedes crear un juego desde el navegador y copiar los links.

## Hito 5 · Front del participante
Agentes: Frontend · ~45 min

1. `feat(web/ui): agregar pantallas del participante` (agregar deseos uno por uno hasta 3, editarlos, espera hasta el sorteo y aviso de servidor despertando)

**Listo cuando:** varias personas, con sus links, pueden completar y editar sus deseos.

## Hito 6 · Ruleta y revelación
Agentes: Diseñador, Frontend · ~90 min

1. `style(web/ui): agregar tema navideño y tokens de diseño`
2. `feat(web/ui): agregar ruleta SVG animada y pantalla de revelación` (sectores, giro hasta el resultado asignado, deseos en vivo)
3. `style(web/ui): ajustar vistas para celular y movimiento reducido`

**Listo cuando:** en el celular giras la ruleta, cae en tu persona y ves sus deseos, presupuesto, fecha y mensaje.

## Hito 7 · Lanzamiento
Agentes: Lanzador, Revisor · ~50 min

1. `ci(repo): agregar GitHub Actions con tests y build`
2. `build(deploy): agregar config de Render y Netlify, guía de lanzamiento y .env.example`

**Listo cuando:** la familia abre sus links desde WhatsApp y todo funciona en celulares reales.

---

**Total:** 8 hitos, unos 22 commits, alrededor de 8 horas de trabajo.
