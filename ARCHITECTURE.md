# Arquitectura · decisiones técnicas 🎄

Diario de decisiones: qué se eligió, entre qué alternativas y por qué. Cada entrada se agrega cuando se toma la decisión; si una se revierte, se marca como reemplazada y se enlaza la nueva en vez de borrarla.

Formato de cada decisión: **Pregunta → opciones → elegida → por qué**.

**Vocabulario:** *pareja* es la pareja real de alguien (esposo, esposa); *asignación* es el resultado del sorteo (quién le regala a quién).

---

## 1. Alcance

### 1.1 ¿Para quién y para qué?
- **Elegida:** app de amigo secreto **a distancia** para la familia de Marco. Puede crecer a producto, pero el MVP es para uso propio.
- **Descartadas:** link grupal único, o un solo dispositivo compartido que se va pasando.
- **Por qué:** la familia no está en el mismo lugar; cada persona necesita descubrir su resultado sola, en su celular.

### 1.2 ¿Qué entra en el MVP?
- **Entra:** crear juego y links individuales; panel del organizador con avance y botón sortear; formulario de deseos y pantalla de espera; ruleta SVG animada y revelación; diseño navideño pensado para celular; deploy gratuito.
- **Entra también:** que a nadie le toque su propia pareja (ver 2.3).
- **Queda fuera (v2):** exclusiones por otros motivos que no sean la pareja, login, historial de juegos, emails e imagen descargable con el resultado.
- **Por qué:** es lo mínimo para jugar una ronda completa. La exclusión de parejas entró porque en la familia hay varios matrimonios y sacarse a la propia pareja arruina el juego; las demás exclusiones se postergan. El login choca con la idea de "abrir el link y listo".

### 1.3 Reglas del juego
- De 3 a 20 participantes, sin nombres duplicados.
- El organizador puede marcar parejas al crear el juego: cada persona tiene como máximo una. Si hay alguna pareja, el mínimo sube a 4.
- 3 deseos por persona, editables antes y después del sorteo (ver 1.5).
- El organizador sortea cuando todos completaron. Se sortea **una sola vez**.
- La revelación muestra a quién le tocó, con sus 3 deseos leídos en vivo, el presupuesto, la fecha y el mensaje. Se puede volver a ver cuando se quiera.
- **Por qué hay 3 como mínimo:** con 2 personas, el sorteo es obvio y cada una sabe a quién le tocó a la otra.
- **Por qué los deseos se leen en vivo:** si alguien edita su lista después del sorteo, quien le regala ve la versión actual.

### 1.4 ¿Qué pasa si el organizador se equivoca?
- **Opciones:** (a) **editar antes del sorteo**: agregar o quitar personas y corregir parejas, y después del sorteo no hay vuelta atrás; (b) lo mismo, más un botón para volver a sortear; (c) nada se edita: ante un error se crea un juego nuevo.
- **Elegida:** (a).
- **Por qué:** cubre los errores reales (falta alguien, una pareja mal marcada) sin reenviar todos los links, porque los de quienes siguen en el juego no cambian. No se permite volver a sortear porque quien ya giró su ruleta vio un resultado: un segundo sorteo invalidaría lo que ya vio y ese secreto quedaría filtrado.
- **Consecuencias:** al quitar a alguien, su link deja de funcionar y, si tenía pareja, esa pareja se deshace. Las reglas (mínimo de personas, parejas válidas) se validan en cada edición y otra vez al sortear.
- **Crear más juegos:** siempre se puede; cada juego tiene sus propios links. Sin login ni historial, cada juego se administra con su link de admin, y si se pierde no hay forma de recuperarlo.

### 1.5 ¿Cómo son los deseos y el presupuesto?
- **Deseo, opciones:** (a) texto + link opcional + nota opcional; (b) texto + un campo "link o nota"; (c) **solo texto**.
- **Elegida:** (c). Cada deseo es un texto de hasta 120 caracteres. En pantalla se agrega uno por uno ("Agregar un deseo") hasta llegar a 3.
- **Por qué:** es lo que la familia va a usar ("libro", "perfume"), y no hay que validar links ni decidir cómo mostrarlos.
- **¿Se guardan de a poco?** Sí: se guardan de 0 a 3, y la persona aparece ✅ solo cuando tiene los 3. **Por qué:** en el celular, alguien puede escribir uno hoy y dos mañana sin perder lo que ya escribió. El sorteo igual exige los 3 de todos.
- **Presupuesto, opciones:** (a) **texto libre**; (b) monto + moneda; (c) monto en CLP.
- **Elegida:** (a), hasta 60 caracteres (por ejemplo "20 lucas máximo"). Lo define el organizador al crear el juego.
- **Por qué:** nadie hace cálculos con el presupuesto, solo se muestra.

---

## 2. Sorteo

### 2.1 ¿Cómo se decide quién le regala a quién?
- **Opciones:** (a) barajar y reintentar si alguien se saca a sí mismo; (b) asignar uno por uno al azar (se puede trabar con la última persona); (c) **algoritmo de Sattolo**.
- **Elegida:** Sattolo, en el dominio del back.
- **Por qué:** genera una permutación cíclica, así que nadie se saca a sí mismo por construcción, sin trabas al final. Además, forma un solo ciclo que pasa por todos.
- **Actualizada en 2.3:** con la exclusión de parejas, Sattolo se combina con un reintento acotado.

### 2.2 ¿Quién decide el resultado?
- **Elegida:** el back calcula y guarda el sorteo una vez. La ruleta del front **solo anima** el resultado que le entrega la API.
- **Descartada:** que la ruleta gire "de verdad" en el cliente.
- **Por qué:** si el resultado saliera del cliente, cada persona podría obtener uno distinto, repetir el giro o manipularlo.

### 2.3 ¿Cómo se evita que a alguien le toque su pareja?
- **Contexto:** en la familia hay varios matrimonios (Marco y su esposa, sus padres, sus suegros). Que a alguien le toque su propia pareja arruina el juego. Entre padres e hijos, o entre hermanos, no importa.
- **Modelo, opciones:** (a) **parejas**: cada persona tiene como máximo una pareja, marcada por el organizador al crear el juego; (b) exclusiones libres: cada persona tiene una lista de "no me puede tocar".
- **Modelo elegido:** (a) parejas.
- **Por qué:** es lo único que se necesita hoy y siempre tiene solución con 4 personas o más. Las exclusiones libres pueden no tener solución y obligan a una pantalla de creación más compleja.
- **Algoritmo, opciones:** (a) **Sattolo + reintento acotado**: si el ciclo deja a alguien junto a su pareja, se vuelve a sortear; (b) búsqueda con backtracking.
- **Algoritmo elegido:** (a).
- **Por qué:** conserva el ciclo único y la simplicidad de Sattolo. En el peor caso (20 personas en 10 parejas) cada intento sale bien con probabilidad de alrededor de 1/3, así que con un tope de 1000 intentos la probabilidad de fallar es despreciable. El backtracking siempre encuentra solución, pero es más código y más difícil de probar.
- **Por qué el mínimo sube a 4 con parejas:** en un ciclo de 3 personas, cada una queda pegada a las otras dos, así que la pareja siempre termina regalándose. Con 4 o más, siempre existe un ciclo válido.
- **Para extender:** la regla "¿A puede regalarle a B?" vive en un solo lugar del dominio. Sumar otros motivos de exclusión (v2) es agregar casos a esa regla, sin cambiar el sorteo; si las exclusiones dejan de ser solo parejas, hay que volver a revisar si sigue habiendo solución siempre.

### 2.4 ¿De dónde sale el azar?
- **Elegida:** el dominio no genera azar. Recibe una función `RandomInt` (un entero uniforme en `[0, n)`). En producción la provee un puerto `RandomSource` con `crypto.randomInt`; en los tests, un generador con semilla.
- **Por qué:** `crypto.randomInt` es criptográfico y no tiene sesgo, así que nadie puede predecir el sorteo. Con una semilla, un test que falla se puede reproducir. Por la misma razón, el dominio tampoco genera ids ni tokens: los recibe ya creados.

### 2.5 ¿Dónde viven las parejas?
- **Elegida:** solo en el juego, como un conjunto simétrico de pares. No hay un `partnerId` dentro de cada participante.
- **Por qué:** con una sola fuente de verdad, nunca puede quedar una pareja marcada de un lado y no del otro. La base de datos puede guardarlas como quiera; el repositorio traduce.

---

## 3. Privacidad

### 3.1 ¿Cómo se identifica cada persona sin login?
- **Elegida:** un link secreto por persona `/p/:token` y uno de organizador `/admin/:adminToken`, con tokens de 128 bits o más generados con `crypto.randomBytes` y codificados en base64url.
- **Descartadas:** ids secuenciales, tokens derivados del nombre, o login.
- **Por qué:** quien tiene el link puede entrar, y el token no se puede adivinar ni recorrer. Así no hace falta crear cuentas.

### 3.2 ¿Qué ve el organizador?
- **Elegida:** ✅/⏳ por persona, las parejas que marcó, los links de cada uno y el botón de sortear. **Ningún endpoint de admin devuelve asignaciones.**
- **Por qué:** el organizador también juega. Si pudiera ver las asignaciones, se arruina el secreto.
- **Los links siguen visibles en el panel**, antes y después del sorteo, para poder reenviar uno perdido.
- **Límite conocido:** el organizador reparte los links, así que técnicamente podría abrir el de otra persona y ver su asignación. Quitar los links del panel protegería poco, porque ya los tuvo todos al crear el juego. La regla se cumple en la API; lo demás descansa en la confianza familiar.
- **Después del sorteo** ve quién ya giró su ruleta (`revealed: true/false`), nunca a quién le tocó ni a qué hora. El front avisa con `POST /me/reveal` al detenerse la ruleta; si el aviso falla, se reintenta en silencio en la siguiente visita.

### 3.3 Exposición de datos
- No hay endpoints de listado: la API responde solo a quien presenta un token.
- Los participantes y deseos se exponen con un **id público** distinto del token.
- Los tokens nunca se escriben en logs.
- **Por qué:** con el id público, la UI puede referirse a otra persona (por ejemplo, el sector de la ruleta) sin filtrar su llave de acceso.

### 3.4 ¿Cómo viaja el token a la API?
- **Opciones:** (a) en la ruta (`/api/v1/p/:token`); (b) **en la cabecera `Authorization: Bearer <token>`**.
- **Elegida:** (b). El front sigue mostrando las URLs `/p/:token` y `/admin/:adminToken`; de ahí saca el token y lo manda en la cabecera.
- **Por qué:** las rutas terminan en los logs de acceso del hosting y en las trazas; las cabeceras de autorización no. Así se cumple la regla de no loguear tokens, y las rutas de la API pueden loguearse tranquilas.
- `/admin/**` solo acepta el token de organizador y `/me/**` solo el de participante. Un token que no existe responde 404, igual para los dos tipos, para no dar pistas.

### 3.5 ¿Telemetría externa?
- El generador de Nest 12 trae `@nestjs/observe`, que manda trazas de las requests a un servicio externo.
- **Elegida:** quitarlo.
- **Por qué:** sacaría datos de la familia hacia un tercero, y el MVP no lo necesita.

### 3.6 El token en la URL del front
- El link `/p/:token` lleva el token en la URL del **front**, porque es lo que se manda por WhatsApp.
- **Para que no se filtre:** `<meta name="referrer" content="no-referrer">` en `index.html` y la cabecera `Referrer-Policy: no-referrer` en Netlify (el navegador no manda la URL a otros sitios), y **ningún recurso de terceros** (ni fuentes de Google ni CDNs ni analytics). Todo se sirve desde el propio sitio.

### 3.7 Errores, abuso y logs en la API
- **Errores:** un solo filtro traduce los errores del dominio a HTTP con una tabla exhaustiva (`Record<DomainErrorCode, status>`: si aparece un código nuevo, TypeScript obliga a mapearlo). Lo inesperado responde 500 `INTERNAL_ERROR` con un mensaje genérico, sin el error original (Prisma puede incluir fragmentos de consultas). En los logs de los 500 se tapa cualquier secuencia con forma de token.
- **Abuso:** rate limit de 60 requests por minuto por IP (`@nestjs/throttler`), con `trust proxy` para leer la IP real detrás del proxy de Render. El contador vive en memoria: alcanza para una sola instancia.
- **El guard no consulta la base:** solo revisa que la cabecera tenga la forma `Bearer <token>`. Si el token existe o no, lo decide el caso de uso, que responde 404 sin dar pistas de cuál de los dos tipos de token era.

---

## 4. Stack

### 4.1 Lenguaje y frameworks
- **Elegida:** Angular 21 en `web/` y NestJS 12 en `api/`, con TypeScript estricto y Node 26.
- **Por qué:** es el mismo stack que Marco usa en el trabajo. El proyecto también sirve para practicar hexagonal con herramientas que ya domina.

### 4.2 ¿Angular 21 o 22?
- **Elegida:** Angular 21 (rama LTS, `@angular/cli` 21.2.x).
- **Por qué:** Angular 22 ya existe, pero el plan se cerró sobre 21 y su rama LTS da estabilidad. Cambiar a 22 requiere que Marco lo apruebe.

### 4.3 Estructura del repositorio
- **Opciones:** dos repos; monorepo con Nx; **monorepo simple con dos carpetas**.
- **Elegida:** monorepo simple (`api/` y `web/`), cada carpeta con su propio `package.json`.
- **Por qué:** un solo lugar para versionar y revisar. Nx sobra para dos proyectos que no comparten código.

### 4.4 Base de datos
- **Elegida:** PostgreSQL.
- **Por qué:** los datos son relacionales (juego → participantes → deseos → asignación), y hay Postgres gratis administrado.

### 4.5 Herramientas que trae cada generador
- `nest new` (v12) crea un proyecto **ESM** (`"type": "module"`) con **Vitest** y **oxlint**. `ng new` (v21) usa **Vitest**, zoneless y standalone.
- **Elegida:** se mantienen los defaults de cada generador.
- **Por qué:** pelear contra los defaults de una versión mayor cuesta más que adoptarlos, y los dos proyectos quedan con el mismo runner de tests.
- **Ajustes:** se borran `api/CLAUDE.md` y `api/AGENTS.md` (genéricos: mandan las reglas de la raíz); se quitan `packageManager` de `web/package.json` (para no amarrar una versión de npm) y `web/.editorconfig` (hay uno en la raíz).

### 4.6 ¿Cómo habla la API con Postgres?
- **Opciones:** `pg` con SQL a mano; Kysely (query builder tipado); Drizzle; TypeORM; **Prisma**.
- **Elegida:** Prisma 7.10.1 (la última estable; la 8 estaba en release candidate), con el driver adapter `@prisma/adapter-pg` y el generador `prisma-client` en ESM. Migraciones con `prisma migrate dev` en local y `prisma migrate deploy` en producción.
- **Por qué:** es la herramienta más conocida en equipos Nest y Marco la va a reconocer en el trabajo. El riesgo de Prisma es que su cliente generado termine usándose como modelo; aquí eso se evita porque el cliente vive solo dentro de `infrastructure/persistence/`, y el repositorio traduce filas ↔ snapshot del dominio (`game-rows.ts`).
- **Lo que demuestra el hexágono:** cambiar Prisma por Kysely o SQL a mano tocaría solo `infrastructure/persistence/`; los puertos, los casos de uso y el dominio quedan iguales.
- **Detalles:**
  - el cliente generado no se versiona, se genera en `postinstall`;
  - las columnas `date` vuelven como medianoche UTC, así que se convierten a `"YYYY-MM-DD"` en el repositorio para que la fecha del evento nunca cambie de día;
  - los CHECK que Prisma no sabe expresar se escribieron a mano en la migración inicial.

### 4.7 ¿Qué pasa si dos personas sortean al mismo tiempo?
- **Opciones:** (a) **bloqueo pesimista** (`SELECT … FOR UPDATE` sobre el juego dentro de una transacción); (b) bloqueo optimista con una columna `version`.
- **Elegida:** (a). Toda modificación carga el juego con `FOR UPDATE`, aplica el cambio del dominio y guarda, todo en una transacción.
- **Por qué:** si llegan dos "¡Sortear!", el segundo espera, lee el juego ya sorteado y el dominio responde "ya sorteado". El snapshot del dominio no trae versión, así que (b) obligaba a arrastrarla aparte. A escala familiar, esperar unos milisegundos no cuesta nada.
- **Segunda barrera:** la asignación vive en su propia tabla, con `giver_id` como clave primaria; se inserta una sola vez y nunca se actualiza ni se borra.

### 4.8 Postgres para desarrollar
- **Elegida:** Postgres 17 en Docker (`api/docker-compose.yml`), expuesto en el puerto **5433**, con una base `amigo` para desarrollar y otra `amigo_test` para los tests de integración.
- **Por qué:** local, gratis y desechable. El 5432 lo usa otro proyecto de la misma máquina. Los tests de integración (`npm run test:int`) van aparte, así que `npm test` nunca necesita Docker.

### 4.9 Validación de las requests
- **Opciones:** class-validator + class-transformer (clases DTO con decoradores) o **zod** con el `StandardSchemaValidationPipe` que trae Nest 12.
- **Elegida:** zod 4.
- **Por qué:** una sola dependencia, compatible con ESM y sin clases DTO. Los esquemas validan solo la **forma** del cuerpo (400); las reglas de negocio (largos, cantidades) siguen en el dominio (422). Así no se duplican.

### 4.10 Formularios en Angular 21
- **Opciones:** signal forms (`@angular/forms/signals`) o formularios reactivos.
- **Elegida:** formularios reactivos para los inputs y signals para el estado.
- **Por qué:** en la versión instalada, los signal forms están marcados como experimentales.

---

## 5. Arquitectura hexagonal

### 5.1 ¿Por qué hexagonal en un proyecto chico?
- **Elegida:** hexagonal en los dos lados (domain / application con puertos / infrastructure con adaptadores, y además ui en el front).
- **Por qué:** el núcleo del producto (las reglas del juego y el sorteo) queda en TypeScript puro y se testea sin Nest ni base de datos. Los casos de uso se prueban con un repositorio en memoria.

### 5.2 Capas
- **api:** `domain` (Game, Participant, Wish, Sattolo) → `application` (casos de uso + puertos `GameRepository`, `TokenGenerator`, `Clock`, `RandomSource`) → `infrastructure` (controllers REST de entrada, repositorio Postgres de salida).
- **web:** `domain` (modelos) → `application` (estado con signals + puerto `GameApi`) → `infrastructure` (cliente HTTP) y `ui` (organizer y participant).
- Las dependencias apuntan hacia el dominio. Los componentes de `ui/` no usan `HttpClient` directo.
- **Por qué `TokenGenerator`, `Clock` y `RandomSource` son puertos:** así los tests controlan la aleatoriedad y el tiempo.

### 5.3 ¿Los casos de uso conocen Nest?
- **Opciones:** (a) casos de uso con `@Injectable()`; (b) **clases puras**, y un solo módulo de Nest que las cablea.
- **Elegida:** (b). Los puertos son `abstract class`: sirven a la vez como contrato y como token de inyección, sin decoradores. `infrastructure/game.module.ts` es el único archivo que junta Nest, puertos y adaptadores (`useClass` y `useFactory`).
- **Por qué:** la frontera del hexágono queda visible en el código: `application/` no importa nada de Nest, y eso se comprueba con un grep. El costo son unos `useFactory` en el módulo.

### 5.4 El hexágono del front
- **Puerto `GameApi`** (`application/game-api.ts`): `abstract class` (contrato y token de DI de Angular) que devuelve **Promises**, no Observables. Así los stores usan async/await y el puerto no depende de RxJS; la conversión con `firstValueFrom` queda dentro del adaptador `HttpGameApi`.
- **Recibe el token como argumento**, sin decir cómo viaja. El adaptador decide que va en la cabecera `Authorization`.
- **Dos implementaciones:** `HttpGameApi` en la app (cableada en `app.config.ts`) y `FakeGameApi` en los tests. Los stores no notan la diferencia.
- **Las pantallas no calculan reglas del servidor:** después de cada acción del panel, el store vuelve a pedir `GET /admin/game`, así `canDraw` y ✅/⏳ siempre vienen del back. Las reglas de `domain/game-rules.ts` del front solo guían la UX; la API valida igual.
- **El aviso "Despertando el servidor…"** vive en `application/` (`ConnectionStatus`): envuelve cada llamada y se activa si tarda más de 3 s. Es estado de la aplicación, no de una pantalla.

---

## 6. Hosting

### 6.1 ¿Dónde se despliega?
- **Opciones consideradas:** Postgres en Neon o Supabase; front en Netlify o Vercel; API en Render.
- **Elegida:** API en **Render**, Postgres en **Neon** y front en **Netlify**, todo en plan gratuito. Neon y Render en la misma región (**AWS US East 1, N. Virginia**), porque Render gratis no tiene región en Sudamérica y lo que más pesa es la latencia entre la API y la base.
- **Costo conocido:** en el plan gratis, Render duerme la API tras unos 15 minutos sin tráfico y tarda unos 50 segundos en despertar.
- **Consecuencia:** el front muestra un aviso de "despertando el servidor…" en vez de parecer roto (Hito 5).

### 6.2 ¿Cómo se despliega?
- **API (Render, Blueprint `render.yaml`):** el build hace `npm ci && npm run build && npm run db:deploy`. Las migraciones corren al final del build porque el plan gratis de Render no tiene *pre-deploy command*; si una migración falla, el deploy se cancela y sigue la versión anterior. El health check es `GET /api/v1/health`, que no toca la base.
- **Dos strings de Neon:** la app usa `DATABASE_URL` (con pooler) y `prisma migrate deploy` usa `DIRECT_URL` (sin pooler), porque Neon exige conexión directa para migrar y Prisma 7 eliminó `directUrl`: el CLI lee la URL de `prisma.config.ts`.
- **Node 26** se fija con `NODE_VERSION` en Render y en Netlify, porque ninguna de las dos lee el `.nvmrc` de la raíz cuando el servicio vive en una subcarpeta.
- **Front (Netlify, `netlify.toml`):** build de `web/`, redirect SPA (`/* /index.html 200`) para que recargar `/p/:token` no dé 404, y `Referrer-Policy: no-referrer` como cabecera, además del `<meta>`, porque los tokens viajan en la URL del front.
- **Sin CSP por ahora:** el CSS crítico que inserta Angular usa `onload` y se rompería con una política estricta. Queda para después del lanzamiento.
- **CI (GitHub Actions):** en cada push a `main`: lint, build y tests unitarios de `api/`, y build y tests de `web/`. Los tests de integración y e2e necesitan Postgres y se corren en local.

---

## 7. Forma de trabajo

### 7.1 ¿Quién escribe el código?
- **Opciones:** (a) Marco escribe guiado por agentes, con explicación línea por línea (su forma habitual); (b) **los agentes escriben y Marco revisa**.
- **Elegida:** (b). Marco hace siempre `git add`, `git commit` y `git push` él mismo.
- **Por qué:** se avanza más rápido sin perder el control: cada entrega viene como commits parcelados, con la capa hexagonal de cada archivo explicada, y nada entra al historial sin la revisión de Marco.

### 7.2 Equipo de agentes
- **Elegida:** 6 agentes con un área, 3 funciones y un entregable cada uno: arquitecto y revisor (solo leen), backend (`api/`), frontend (`web/`), diseñador (ruleta y estilos) y lanzador (deploy y CI).
- **Por qué:** está inspirado en un ejemplo de equipo de agentes que trajo Marco. Separar las áreas evita que un agente toque capas que no le corresponden, y el revisor da un semáforo independiente antes de cada commit.

### 7.3 Ramas y commits
- **Elegida:** todo en `main`, con Conventional Commits en español y un commit por idea.
- **Por qué:** con un solo desarrollador que revisa cada hito, una rama `develop` no aporta todavía. Se puede agregar después sin cambiar nada más.
