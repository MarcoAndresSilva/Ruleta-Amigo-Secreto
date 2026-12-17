# Amigo Secreto con Ruleta 🎄

App de amigo secreto a distancia para la familia. Cada persona recibe un link secreto por WhatsApp, escribe 3 deseos, y cuando el organizador sortea, gira su ruleta y descubre a quién le toca regalar.

## Cómo trabajamos (léelo primero)

- **Los agentes escriben el código. Marco revisa y versiona.**
- **El objetivo principal es que Marco aprenda** arquitectura hexagonal en un caso real: el núcleo (dominio), los puertos, los casos de uso y los adaptadores, y cómo fluye una request de punta a punta. No basta con entregar código que funcione: cada entrega tiene que poder entenderse y repasarse después.
- **Nunca** ejecutes `git add`, `git commit`, `git push`, `git reset`, `git rebase` ni nada que cambie el historial. Solo puedes usar `git status`, `git diff` y `git log` para mirar.
- Cada entrega se presenta como **commits parcelados por hito**, en el formato de abajo. Marco los revisa, hace `git add` de los archivos indicados y commitea él mismo.
- **Los commits cuentan la historia del hexágono:** se parcelan por pieza de la arquitectura (núcleo → puertos → casos de uso → adaptadores de salida → adaptadores de entrada), para que Marco pueda volver a cada commit y ver cómo se armó esa pieza. La cantidad sale de ahí: si un hito toca varias piezas, hay varios commits; si toca una sola, basta con uno. Nunca un commit por archivo ni por función: los tests van en el mismo commit que el código que prueban.
- Un cambio chico de docs o de reglas (unas líneas en `CLAUDE.md`, `ROADMAP.md` o `ARCHITECTURE.md`) no lleva commit propio: viaja con el siguiente commit del hito.
- Los comandos de cada entrega empiezan con `cd ~/proyectos/RuletaAmigoSecreto` (Marco trabaja con varios repos abiertos) y no usan variables de shell: rutas completas o carpetas.
- Antes de pasar al siguiente hito, Marco tiene que decir "ok" explícitamente. Si algo es una decisión de producto (alcance, UX, privacidad), pregúntale con opciones y una recomendación; no la tomes tú.
- Explica cada archivo nuevo en 1–2 líneas: qué hace y por qué está en esa capa.
- Cada entrega trae, antes de los commits, una sección **"Dónde estamos en el hexágono"**: qué piezas se agregaron, a qué puerto se conecta cada adaptador y el recorrido de un caso concreto (por ejemplo, "Marco pulsa ¡Sortear!") a través de las capas, nombrando los archivos.

### Formato de entrega de cada commit

````
### Commit 1/2 · Hito 1
**Mensaje:**
```
feat(api/domain): agregar algoritmo de Sattolo para el sorteo
```
**Archivos:**
| Archivo | Capa | Qué hace |
|---|---|---|
| api/src/game/domain/draw/sattolo.ts | 🟣 domain | Permutación cíclica: nadie se saca a sí mismo |
| api/src/game/domain/draw/sattolo.spec.ts | 🧪 test | 1000 sorteos sin auto-asignación |

**Para revisar:** qué mirar con atención.
**Comandos:**
```bash
cd ~/proyectos/RuletaAmigoSecreto
git add api/src/game/domain/draw/sattolo.ts api/src/game/domain/draw/sattolo.spec.ts
git commit -m "feat(api/domain): agregar algoritmo de Sattolo para el sorteo"
```
````

Etiquetas de capa: 🟣 domain · 🔵 application (casos de uso y puertos) · 🟠 infrastructure (adaptadores) · 🟢 ui · ⚙️ config · 🧪 test · 📄 docs.

### Conventional Commits

`tipo(alcance): descripción en minúscula, imperativo, en español`
- Tipos: `feat`, `fix`, `test`, `refactor`, `style`, `chore`, `docs`, `ci`, `build`.
- Alcances: `api/domain`, `api/app`, `api/infra`, `web/domain`, `web/app`, `web/infra`, `web/ui`, `repo`, `deploy`.

## Producto (MVP)

1. El organizador crea el juego: nombres (3 a 20, sin duplicados), evento, fecha, presupuesto y mensaje. Puede marcar **parejas** (cada persona, como máximo una); si hay alguna pareja, el mínimo sube a 4.
2. Recibe un link por persona `/p/:token` con botón de WhatsApp, más su link `/admin/:adminToken`.
3. Cada familiar agrega sus 3 deseos uno por uno (solo texto). Se guardan de a poco y son editables antes y después del sorteo.
4. El organizador ve ✅/⏳ por persona y, cuando todos completaron, pulsa **¡Sortear!**. Se sortea **una sola vez**.
   - **Antes del sorteo** puede agregar o quitar personas y corregir parejas; los links de quienes siguen en el juego no cambian.
   - **Después del sorteo** no hay vuelta atrás: si hace falta, crea un juego nuevo.
5. A nadie le toca su propia pareja.
6. Cada familiar gira su ruleta (solo anima el resultado ya asignado) y ve a quién le tocó, sus 3 deseos leídos en vivo, presupuesto, fecha y mensaje.

**Fuera del MVP:** exclusiones por otros motivos que no sean la pareja, login, historial, emails, imagen descargable.

## Reglas que no se rompen

- **Sorteo con Sattolo** en el dominio del back, con tests. Nadie se saca a sí mismo ni a su pareja: si el ciclo deja a alguien con su pareja, se vuelve a sortear con un tope de intentos. La regla de quién puede regalarle a quién vive en un solo lugar del dominio.
- **El organizador nunca ve las asignaciones** (quién le regala a quién): ningún endpoint de admin las devuelve. Sí ve las parejas que él mismo marcó.
- **Tokens** aleatorios criptográficos (mínimo 128 bits, `crypto.randomBytes`), nunca secuenciales ni derivados del nombre. No se loguean.
- La API responde solo a quien tiene el token. No hay endpoints de listado.
- Los deseos y participantes se exponen con un **id público** distinto del token.
- El front nunca decide el resultado: lo pide a la API.

## Stack

- **api/**: NestJS 12, Node 26, TypeScript estricto, PostgreSQL (Neon), tests con el runner por defecto de Nest.
- **web/**: Angular 21, standalone components, signals, control flow nuevo (`@if`, `@for`), SCSS.
- Monorepo con dos carpetas, sin herramientas extra (sin Nx).
- Hosting: API en Render, Postgres en Neon, front en Netlify.

## Arquitectura hexagonal

```
api/src/game/
  domain/          Game, Participant, Wish, sorteo Sattolo. TS puro: sin Nest, sin SQL.
  application/     Casos de uso + puertos (GameRepository, TokenGenerator, Clock, RandomSource).
  infrastructure/  Adaptadores: controllers REST (entrada), repositorio Postgres (salida).

web/src/app/
  domain/          Modelos e interfaces.
  application/     Estado con signals + puerto GameApi.
  infrastructure/  Cliente HTTP que implementa GameApi.
  ui/              organizer/ (crear, panel) y participant/ (deseos, espera, ruleta, revelación).
```

Las dependencias apuntan hacia adentro: `ui → application → domain` e `infrastructure → application → domain`. El dominio no importa nada de afuera. Si dudas en qué capa va algo, pregunta al Arquitecto.

## Equipo de agentes

| Agente | Área | Escribe código |
|---|---|---|
| arquitecto | Contrato de la API, dominio, decisiones técnicas | No (solo lee) |
| backend | `api/` | Sí |
| frontend | `web/` (lógica y pantallas) | Sí |
| disenador | Ruleta SVG, tema navideño, estilos móviles | Sí (solo estilos y la ruleta) |
| revisor | Capas, privacidad, flujo completo | No (solo lee) |
| lanzador | Deploy, variables de entorno, CI | Sí (solo config de deploy) |

El plan de hitos y commits está en `ROADMAP.md`.
