# Ruta de trabajo 🎄

Cada hito termina con: 🧭 plan del Arquitecto → 🛠️ código del agente → 🚦 semáforo del Revisor → ✅ Marco revisa, commitea y hace push.
Los commits son una propuesta: cada agente puede ajustarlos al entregar, avisando.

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

1. `chore(api): quitar @nestjs/observe del proyecto generado`
2. `docs(api): agregar contrato de la API v1`
3. `feat(api/domain): agregar errores de dominio`
4. `feat(api/domain): agregar participante, deseos y parejas con sus reglas`
5. `feat(api/domain): agregar juego y sorteo con Sattolo y exclusión de parejas`
6. `test(api/domain): cubrir reglas del juego y sorteo sin auto-asignación ni parejas`

**Listo cuando:** tests en verde, incluido el de 1000 sorteos sin nadie sacándose a sí mismo ni a su pareja.

## Hito 2 · Casos de uso y Postgres
Agentes: Backend · ~75 min

1. `feat(api/app): agregar puertos GameRepository, TokenGenerator, Clock y RandomSource`
2. `feat(api/app): agregar caso de uso crear juego`
3. `feat(api/app): agregar casos de uso guardar deseos, ver estado y editar participantes antes del sorteo`
4. `feat(api/app): agregar casos de uso sortear y ver resultado`
5. `test(api/app): cubrir casos de uso con repositorio en memoria`
6. `feat(api/infra): agregar generador de tokens y azar criptográficos`
7. `feat(api/infra): agregar conexión a Postgres y migración inicial`
8. `feat(api/infra): agregar repositorio Postgres de juegos`

**Listo cuando:** los casos de uso pasan sus tests y el repositorio guarda y lee de un Postgres local o de Neon.

## Hito 3 · API REST
Agentes: Backend, Revisor · ~45 min

1. `feat(api/infra): agregar endpoints del organizador (crear, panel, editar participantes, sortear)`
2. `feat(api/infra): agregar endpoints del participante (deseos, resultado)`
3. `feat(api/infra): validar DTOs y mapear errores de dominio a HTTP`
4. `feat(api/infra): configurar CORS y rate limit básico`
5. `test(api): agregar pruebas e2e del flujo completo`

**Listo cuando:** el flujo completo funciona con curl o Postman y el Revisor confirma que el admin no ve asignaciones.

## Hito 4 · Front del organizador
Agentes: Frontend · ~70 min

1. `feat(web/domain): agregar modelos del juego`
2. `feat(web/app): agregar puerto GameApi y estado con signals`
3. `feat(web/infra): agregar cliente HTTP y configuración de entornos`
4. `feat(web/ui): agregar pantalla crear juego con parejas`
5. `feat(web/ui): agregar panel del organizador con avance, edición antes del sorteo y botón sortear`
6. `feat(web/ui): agregar links individuales con botón de WhatsApp`

**Listo cuando:** puedes crear un juego desde el navegador y copiar los links.

## Hito 5 · Front del participante
Agentes: Frontend · ~45 min

1. `feat(web/ui): agregar formulario de 3 deseos editable`
2. `feat(web/ui): agregar pantalla de espera hasta el sorteo`
3. `feat(web/ui): agregar aviso de servidor despertando`

**Listo cuando:** varias personas, con sus links, pueden completar y editar sus deseos.

## Hito 6 · Ruleta y revelación
Agentes: Diseñador, Frontend · ~90 min

1. `style(web/ui): agregar tema navideño y tokens de diseño`
2. `feat(web/ui): agregar ruleta SVG con sectores por participante`
3. `feat(web/ui): animar ruleta hasta el resultado asignado`
4. `feat(web/ui): agregar pantalla de revelación con deseos en vivo`
5. `style(web/ui): ajustar vistas para celular y movimiento reducido`

**Listo cuando:** en el celular giras la ruleta, cae en tu persona y ves sus deseos, presupuesto, fecha y mensaje.

## Hito 7 · Lanzamiento
Agentes: Lanzador, Revisor · ~50 min

1. `ci(repo): agregar GitHub Actions con tests y build`
2. `build(deploy): agregar config de Render para la API`
3. `build(deploy): agregar config de Netlify para el front`
4. `docs(deploy): agregar guía de lanzamiento y .env.example`

**Listo cuando:** la familia abre sus links desde WhatsApp y todo funciona en celulares reales.

---

**Total:** 8 hitos, unos 43 commits, alrededor de 8 horas de trabajo.
