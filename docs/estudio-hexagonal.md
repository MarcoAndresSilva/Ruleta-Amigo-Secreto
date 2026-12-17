# Guía de estudio · Arquitectura hexagonal de punta a punta 🎄

Esta guía recorre el código real de la Ruleta para entender **cómo se mueve un dato** desde que alguien toca un botón en el celular hasta que queda guardado en Postgres, y de vuelta. Cada paso apunta a un archivo (en VS Code, Ctrl+clic abre el link).

**Cómo usarla:**
1. Lee la §1 (el mapa) y la §2 (el vocabulario) una vez.
2. Sigue un recorrido de la §3 con el código abierto al lado, archivo por archivo.
3. Haz los ejercicios de la §4 sin mirar la respuesta.
4. Repite con el siguiente recorrido. Cada uno toca las mismas capas desde otro ángulo.

> Las decisiones de por qué se hizo así están en [`ARCHITECTURE.md`](../ARCHITECTURE.md). Esta guía explica **cómo funciona**.

---

## 1. El mapa

### La idea en una frase
El **núcleo** (las reglas del juego) no sabe que existen HTTP, Postgres ni Angular. Todo lo de afuera se conecta a él a través de **puertos** (interfaces), y cada tecnología concreta es un **adaptador** que se enchufa a un puerto.

### Back (`api/src/game/`)

```
        ADAPTADORES DE ENTRADA  (infrastructure/http/)
        controllers REST · guard del token · validación · filtro de errores
                              │  llaman a
   ┌──────────────────────────▼───────────────── application/ ─────────────┐
   │  CASOS DE USO (use-cases/)   CreateGame · SaveMyWishes · DrawGame ...  │
   │  VISTAS (views/)             lo que sale hacia afuera, sin secretos    │
   │                                                                        │
   │        ┌──────────────────── domain/ (EL NÚCLEO) ───────────────┐      │
   │        │  Game · Participant · WishList · Couples               │      │
   │        │  sattolo · canGiftTo · drawAssignment · errores        │      │
   │        │  TypeScript puro: no importa NADA de afuera            │      │
   │        └────────────────────────────────────────────────────────┘      │
   │                                                                        │
   │  PUERTOS DE SALIDA (ports/)  GameRepository · TokenGenerator ·         │
   │                              Clock · RandomSource                      │
   └───────────┬──────────────────┬────────────────┬──────────────┬─────────┘
               │ implementados por (infrastructure/)
               ▼                  ▼                ▼              ▼
     PrismaGameRepository  CryptoTokenGenerator  SystemClock  CryptoRandomSource
        → Postgres          → crypto.randomBytes  → new Date()  → crypto.randomInt

   CABLEADO: infrastructure/game.module.ts. El único archivo que junta Nest,
   puertos y adaptadores ("este puerto lo atiende este adaptador").
```

### Front (`web/src/app/`)

```
        ADAPTADORES DE ENTRADA (ui/): las pantallas
        create-game-page · admin-panel-page · participant-page
                              │ inject(Store)
   ┌──────────────────────────▼──────────── application/ ───────────────┐
   │  STORES con signals: CreateGameStore · AdminPanelStore ·            │
   │                      ParticipantStore · ConnectionStatus            │
   │  PUERTO DE SALIDA: GameApi (abstract class)                         │
   │        ┌──────── domain/ ────────┐                                  │
   │        │ game.model · game-rules │                                  │
   │        └─────────────────────────┘                                  │
   └──────────────────────────┬──────────────────────────────────────────┘
                              ▼ implementado por
        ADAPTADOR DE SALIDA (infrastructure/): HttpGameApi → HttpClient

   CABLEADO: app.config.ts → { provide: GameApi, useClass: HttpGameApi }
```

### La regla de oro: las flechas apuntan hacia adentro
- `ui → application → domain` e `infrastructure → application → domain`.
- **El dominio nunca importa nada de las otras capas.** Para comprobarlo: `grep -rn "from '@nestjs\|from 'node:\|prisma" api/src/game/domain` no devuelve nada.
- **`application/` del back no importa Nest ni infraestructura.** Comprobación: `grep -rn "@nestjs\|infrastructure" api/src/game/application` no devuelve nada.

---

## 2. Vocabulario con ejemplos de este proyecto

| Concepto | Qué es | Ejemplo real |
|---|---|---|
| **Núcleo / dominio** | Las reglas del negocio. No sabe de dónde vienen los datos ni a dónde van. | [`domain/model/game.ts`](../api/src/game/domain/model/game.ts): "no se puede sortear dos veces", "con parejas el mínimo es 4". |
| **Entidad / agregado** | Objeto con identidad que protege sus reglas. El agregado raíz es la puerta de entrada a todo lo de adentro. | `Game` es la raíz: para cambiar deseos, parejas o participantes, siempre se pasa por `Game`. |
| **Value object** | Valor sin identidad que se valida a sí mismo. | [`participant-name.ts`](../api/src/game/domain/model/participant-name.ts): recorta y valida el nombre y sabe comparar "Ana" con " ana ". |
| **Caso de uso** | Una acción que pide alguien de afuera. Orquesta: busca, le pide al dominio que haga el cambio y guarda. **No tiene reglas de negocio.** | [`use-cases/draw-game.ts`](../api/src/game/application/use-cases/draw-game.ts): 10 líneas. La regla del sorteo está en el dominio. |
| **Puerto de salida** | Interfaz que el núcleo o los casos de uso **necesitan** del mundo exterior. La define quien la usa, no quien la implementa. | [`ports/game-repository.ts`](../api/src/game/application/ports/game-repository.ts): "guárdame este juego", "dame el juego de este token". No dice nada de SQL. |
| **Adaptador de salida** | Implementación concreta de un puerto de salida con una tecnología. | [`persistence/prisma-game-repository.ts`](../api/src/game/infrastructure/persistence/prisma-game-repository.ts) implementa `GameRepository` con Prisma y Postgres. |
| **Adaptador de entrada** | Traduce el mundo exterior (HTTP, una pantalla) a una llamada a un caso de uso. | Back: los controllers de `infrastructure/http/`. Front: las pantallas de `ui/`. |
| **Vista / DTO de salida** | La forma exacta de lo que sale hacia afuera. Ahí se decide qué **no** se muestra. | [`views/game-views.ts`](../api/src/game/application/views/game-views.ts): el panel del admin no trae asignaciones; la vista del participante no trae tokens. |
| **Cableado (composition root)** | El único lugar que decide "este puerto lo atiende este adaptador". | [`game.module.ts`](../api/src/game/infrastructure/game.module.ts#L57) en el back; [`app.config.ts`](../web/src/app/app.config.ts#L16) en el front. |
| **Snapshot** | Una foto plana del agregado (solo datos), para guardarlo y reconstruirlo. | `game.toSnapshot()` y `Game.restore(snapshot)`. Solo los usa el repositorio. |

### ¿Por qué cada puerto es un puerto?

| Puerto | Si fuera una llamada directa… | Siendo puerto… |
|---|---|---|
| `GameRepository` | Los casos de uso tendrían SQL adentro y los tests necesitarían una base de datos. | Los tests usan [`in-memory-game-repository.ts`](../api/src/game/application/testing/in-memory-game-repository.ts) y producción usa Prisma. El caso de uso no nota la diferencia. |
| `TokenGenerator` | Los tests tendrían tokens aleatorios imposibles de comparar. | En los tests salen `tok-1`, `tok-2`…; en producción, `randomBytes(16)`. |
| `Clock` | `drawnAt` cambiaría en cada ejecución de los tests. | En los tests la hora está fija. |
| `RandomSource` | El sorteo sería imposible de reproducir en un test. | En los tests, azar con semilla (siempre igual); en producción, `crypto.randomInt`. |

---

## 3. Recorridos del dato

Cada paso indica **dónde** está, **qué forma tiene el dato** en ese punto y **por qué** está en esa capa.

### Recorrido A · "Mamá abre su link y agrega el deseo «Un libro»"

Es el mejor para empezar: cruza el front completo, el back completo y la base de datos.

**🟢 1. UI del front: el botón** · [`participant-page.ts`](../web/src/app/ui/participant/participant-page/participant-page.ts#L34)
- Mamá abrió `/p/Zk3…`. El router entrega el `:token` como `input()` del componente (`withComponentInputBinding` en `app.config.ts`).
- Escribe "Un libro" y toca **Agregar** → `add()` → `this.store.addWish(texto)`.
- **Dato:** `string` ("Un libro").
- **Por qué aquí:** la pantalla solo sabe de botones e inputs. No sabe que existe HTTP: nunca importa `HttpClient`.

**🔵 2. Aplicación del front: el store** · [`participant.store.ts`](../web/src/app/application/participant.store.ts#L53)
- `addWish` valida el largo (guía de UX con `domain/game-rules.ts`), arma la **lista completa** de deseos y llama a `save()` → `this.api.saveWishes(token, textos)` (línea 82).
- `connection.track(...)` envuelve la llamada: si tarda más de 3 s, aparece "Despertando el servidor…".
- **Dato:** `string[]` (["Un libro"]).
- **Por qué aquí:** el store guarda el estado (signals) y decide qué pedir. Habla con el **puerto** `GameApi`, no con HTTP.

**🔵 3. Puerto del front** · [`application/game-api.ts`](../web/src/app/application/game-api.ts)
- `abstract saveWishes(token, texts): Promise<SavedWishes>`. Es solo un contrato.
- **Pregunta clave:** ¿quién lo implementa? Lo decide [`app.config.ts`](../web/src/app/app.config.ts#L16): `{ provide: GameApi, useClass: HttpGameApi }`. En los tests, [`fake-game-api.ts`](../web/src/app/application/testing/fake-game-api.ts) implementa el mismo puerto en memoria.

**🟠 4. Adaptador de salida del front** · [`http-game-api.ts`](../web/src/app/infrastructure/http-game-api.ts#L78)
- Traduce a HTTP: `PUT {apiBaseUrl}/me/wishes`, con cuerpo `{"wishes":[{"text":"Un libro"}]}` y cabecera `Authorization: Bearer Zk3…` (línea 89).
- **El token nunca va en la URL de la API** (ARCHITECTURE §3.4).
- **Dato:** request HTTP con JSON.

**— Cruza internet —** (en local: `localhost:4300` → `localhost:3100`)

**🟠 5. Adaptador de entrada del back** · `infrastructure/http/`
- **CORS y prefijo** ([`config/http-app.ts`](../api/src/config/http-app.ts)): solo dejan pasar al origen del front y enrutan `/api/v1`.
- **El guard** ([`bearer-token.guard.ts`](../api/src/game/infrastructure/http/auth/bearer-token.guard.ts#L29)) lee `Authorization: Bearer …`. Si falta o está mal formado, responde 401. **No consulta la base**: si el token existe o no, lo decide el caso de uso.
- **La validación** ([`game-request.schemas.ts`](../api/src/game/infrastructure/http/dto/game-request.schemas.ts#L41), con zod) revisa solo la **forma**: que `wishes` sea un arreglo de `{ text: string }`. Si está mal, responde 400. Si los textos son válidos (largo, cantidad), lo decide el dominio, no este archivo.
- **El controller** ([`me.controller.ts`](../api/src/game/infrastructure/http/controllers/me.controller.ts#L43)) hace una sola cosa: `this.saveMyWishes.execute({ token, wishes: body.wishes })`. **No tiene lógica de negocio.**
- **Dato:** HTTP → `{ token: string, wishes: { text: string }[] }`.
- **Si algo falla más adentro**, el error sube hasta [`http-error.filter.ts`](../api/src/game/infrastructure/http/errors/http-error.filter.ts#L30), que lo traduce con `toHttpError` a `{ error: { code, message } }` y al status correcto (por ejemplo, `InvalidWishesError` → 422). Así el dominio lanza errores de negocio sin saber nada de códigos HTTP.

**🔵 6. Caso de uso** · [`save-my-wishes.ts`](../api/src/game/application/use-cases/save-my-wishes.ts)
- `games.updateByParticipantToken(token, cambio)`: le pide al repositorio el juego de ese token, bloqueado, y le pasa **qué cambio aplicar**.
- El cambio es: `game.saveWishes(participantId, wishes, () => nuevoId)` y después `toMyWishesView(...)`.
- Si el token no existe, el repositorio devuelve `null` → `GameNotFoundError` → 404.
- **Por qué aquí:** el caso de uso **orquesta** (buscar → cambiar → guardar → responder), pero no decide si el deseo es válido. Eso es del dominio.

**🟠 7. Adaptador de salida: carga con bloqueo** · [`prisma-game-repository.ts`](../api/src/game/infrastructure/persistence/prisma-game-repository.ts#L83)
- Abre una transacción y ejecuta `SELECT … FROM participants p JOIN games g … WHERE p.token = … FOR UPDATE OF g`, que bloquea el juego.
- `loadGame` → filas de Prisma → [`game-rows.ts`](../api/src/game/infrastructure/persistence/game-rows.ts#L42) `rowToSnapshot` → `Game.restore(snapshot)`.
- **Dato:** filas SQL → `GameSnapshot` (datos planos) → `Game` (objeto con reglas).
- **Por qué aquí:** solo este archivo sabe que existe Prisma. Traduce **filas ↔ dominio**.

**🟣 8. Núcleo: la regla** · [`game.ts`](../api/src/game/domain/model/game.ts#L250) → [`participant.ts`](../api/src/game/domain/model/participant.ts#L29) → [`wish-list.ts`](../api/src/game/domain/model/wish-list.ts#L30)
- `Game.saveWishes` busca al participante y le pide `replaceWishes`.
- `WishList.replace` aplica las reglas: como máximo 3; cada texto se recorta y debe tener de 1 a 120 caracteres; **los ids se conservan por posición** (el deseo 1 mantiene su id aunque lo edites).
- Si algo no cumple: `InvalidWishesError` → 422, con mensaje en español.
- **Por qué aquí:** es una **regla del juego**. Seguiría siendo cierta si mañana la app fuera de consola en vez de web.

**🟠 9. Adaptador de salida: guarda** · `saveGame`, en el mismo archivo ([línea 121](../api/src/game/infrastructure/persistence/prisma-game-repository.ts#L121))
- `game.toSnapshot()` → `snapshotToWishRows(...)` → borra y vuelve a insertar los deseos de ese juego → **COMMIT** (se libera el bloqueo).
- **Dato:** `Game` → `GameSnapshot` → filas en `wishes (id, participant_id, position, text)`.

**🔵 10. Vuelta: la vista** · [`game-views.ts`](../api/src/game/application/views/game-views.ts)
- `toMyWishesView` arma `{ wishes: [{ id, text }], wishesComplete: false }`. **Sin tokens**, y eso lo comprueba un test.
- El controller lo devuelve como JSON → `HttpGameApi` resuelve la Promise → el store actualiza el signal `wishes` → la pantalla muestra "Deseo 2 de 3".

**Resumen de las formas del dato:**
```
"Un libro" → string[] → HTTP PUT JSON → { token, wishes } → Game (con reglas)
           → GameSnapshot → filas SQL → … → MyWishesView JSON → signal → pantalla
```

---

### Recorrido B · "Marco pulsa ¡Sortear!"

Este muestra **por qué existen los puertos `RandomSource` y `Clock`**, y cómo se evita un doble sorteo.

1. **🟢 UI del front:** en [`admin-panel-page.ts`](../web/src/app/ui/organizer/admin-panel/admin-panel-page.ts), la confirmación en dos pasos → `AdminPanelStore.draw()` → `api.draw(adminToken)` → `POST /admin/game/draw` con Bearer.
2. **🟠 Controller del back** · [`admin-game.controller.ts`](../api/src/game/infrastructure/http/controllers/admin-game.controller.ts) → `drawGame.execute({ adminToken })`. Antes pasa el rate limit (`ThrottlerGuard`, 60 por minuto por IP) y el guard del token.
3. **🔵 Caso de uso** · [`draw-game.ts`](../api/src/game/application/use-cases/draw-game.ts): pide el juego bloqueado y aplica `game.draw((max) => this.random.int(max), this.clock.now())`.
   - **Fíjate:** el caso de uso no sabe de dónde salen el azar ni la hora. Los recibe por constructor como **puertos**.
4. **🟠 Repositorio** · [`updateByAdminToken`](../api/src/game/infrastructure/persistence/prisma-game-repository.ts#L67): `SELECT id FROM games WHERE admin_token = … FOR UPDATE`.
   - **¿Y si Marco toca dos veces muy rápido?** La segunda request espera en esta línea. Cuando la primera termina, la segunda carga el juego ya `drawn` y el dominio lanza `GameAlreadyDrawnError` → 409.
5. **🟣 Núcleo** · [`Game.draw`](../api/src/game/domain/model/game.ts#L261):
   - verifica que el juego esté abierto, que todos tengan 3 deseos y que la composición sea válida (`assertComposition`);
   - llama a [`drawAssignment`](../api/src/game/domain/draw/draw-assignment.ts) → [`sattolo`](../api/src/game/domain/draw/sattolo.ts) (un ciclo, nadie se saca a sí mismo) → revisa cada par con [`canGiftTo`](../api/src/game/domain/draw/gifting-rule.ts) (nadie a su pareja) → si falla, reintenta (hasta 1000 veces).
6. **¿De dónde salió el azar?** [`game.module.ts`](../api/src/game/infrastructure/game.module.ts#L62) dice `{ provide: RandomSource, useClass: CryptoRandomSource }`, y [`crypto-random-source.ts`](../api/src/game/infrastructure/crypto/crypto-random-source.ts) usa `crypto.randomInt`. En los tests, el mismo puerto lo atiende un azar **con semilla**: el sorteo sale siempre igual y un test que falla se puede reproducir.
7. **🟠 Guarda:** inserta las filas de `assignments` **una sola vez**.
8. **🔵 Vista:** `toDrawView` → `{ status: "drawn", drawnAt }`. **Sin asignaciones**: el organizador nunca ve quién le regala a quién.

---

### Recorrido C · "Marco crea el juego"

Este muestra **quién fabrica los ids y los tokens** y por qué el dominio no lo hace.

1. **🟢 UI del front:** [`create-game-page.ts`](../web/src/app/ui/organizer/create-game/create-game-page.ts) → [`create-game.store.ts`](../web/src/app/application/create-game.store.ts). Las parejas se marcan con claves locales; al enviar, el store las traduce a **índices** del arreglo (`couples: [[0,1]]`), porque todavía no existen ids.
2. **🟠 HttpGameApi** → `POST /games`, **sin token** (todavía no existe ninguno).
3. **🔵 Caso de uso** · [`create-game.ts`](../api/src/game/application/use-cases/create-game.ts):
   - le pide a `TokenGenerator` un id público y un token para cada persona, más el `adminToken`;
   - traduce los índices de parejas a ids (un índice inválido → `INDEX_OUT_OF_RANGE`);
   - llama a `Game.create(...)`.
   - **Por qué el dominio no genera los tokens:** generarlos requiere `crypto`, que es tecnología. El dominio los **recibe** ya hechos y solo valida reglas.
4. **🟣 Núcleo** · [`Game.create`](../api/src/game/domain/model/game.ts#L106): valida el evento, los nombres únicos, la cantidad (3 a 20, o 4 con parejas) y que las parejas sean válidas.
5. **🟠 Repositorio** · [`create`](../api/src/game/infrastructure/persistence/prisma-game-repository.ts#L32): `toSnapshot()` → inserta en `games`, `participants` y `couples`.
6. **🔵 Vista** · `toCreatedGameView`: **es la única respuesta que trae todos los tokens**, porque el organizador los necesita para repartir los links.
7. **🟢 Front:** navega a `/admin/:adminToken` y el panel arma los links `/p/<token>` con el botón de WhatsApp ([`share-links.ts`](../web/src/app/application/share-links.ts)).

---

## 4. Ejercicios

Hazlos con el código abierto. La respuesta está al final de cada uno, plegada.

**1. ¿Qué archivos cambiarían si reemplazas Prisma por SQL a mano con `pg`?**
<details><summary>Respuesta</summary>
Solo `api/src/game/infrastructure/persistence/` (repositorio y traducción de filas), la línea de `game.module.ts` que cablea `GameRepository` y las dependencias. Ningún caso de uso, ningún archivo del dominio y ningún test unitario. Eso es el hexágono funcionando.
</details>

**2. La familia pide: "que los hermanos tampoco se saquen entre sí". ¿Dónde va la regla?**
<details><summary>Respuesta</summary>
En `domain/draw/gifting-rule.ts` (`canGiftTo`), que es el único lugar que decide quién puede regalarle a quién. Además, el dominio necesitaría saber quién es hermano de quién (un value object como `Couples`) y la pantalla de crear juego tendría que permitir marcarlo. Sattolo no cambia.
</details>

**3. Pon un breakpoint o un `console.log` en `WishList.replace` y corre `npm test` en `api/`. ¿Cuántos tests pasan por ahí sin una base de datos?**
<details><summary>Respuesta</summary>
Muchos: los de `wish-list.spec.ts`, `game.spec.ts` y los casos de uso con el repositorio en memoria. Ninguno necesita Postgres, porque el núcleo no depende de él.
</details>

**4. ¿Por qué `DrawGame` no hace `new Date()` directamente?**
<details><summary>Respuesta</summary>
Porque entonces el test no podría saber qué `drawnAt` esperar. Con el puerto `Clock`, el test inyecta un `FixedClock` y compara una fecha exacta.
</details>

**5. Busca todos los lugares donde se llama a `toSnapshot()` en código de producción. ¿Por qué solo ahí?**
<details><summary>Respuesta</summary>
Solo en `prisma-game-repository.ts`. El snapshot trae TODO, incluidos los tokens y la asignación. Si un controller o una vista lo usara para responder, se filtrarían secretos. Por eso las respuestas se arman con mappers explícitos en `views/game-views.ts`.
</details>

**6. En el front, ¿qué cambiarías para que la app funcione sin internet con datos falsos?**
<details><summary>Respuesta</summary>
Una línea en `app.config.ts`: `{ provide: GameApi, useClass: FakeGameApi }`. Los stores y las pantallas no cambian.
</details>

**7. En VS Code, sobre `abstract class GameRepository`, usa "Go to Implementations" (Ctrl+F12). ¿Cuántas implementaciones hay y dónde se usa cada una?**
<details><summary>Respuesta</summary>
Dos: `PrismaGameRepository` (producción, cableada en `game.module.ts`) e `InMemoryGameRepository` (tests de casos de uso). Un puerto, dos adaptadores.
</details>

---

## 5. El historial como capítulos

Los commits están armados por pieza del hexágono. Para ver una pieza aislada: `git log --oneline` y después `git show <hash>`.

| Capítulo | Qué mirar |
|---|---|
| El núcleo | `feat(api/domain): agregar dominio del juego y sorteo…` |
| Los puertos | `feat(api/app): agregar puertos de salida del juego` |
| Los casos de uso | `feat(api/app): agregar casos de uso del juego con tests en memoria` |
| Adaptadores simples | `feat(api/infra): agregar tokens, azar criptográfico y reloj del sistema` |
| Adaptador Postgres | `feat(api/infra): agregar repositorio postgres con prisma…` |
| Cableado | `feat(api/infra): cablear puertos y adaptadores…` |
| Front por capas | `feat(web/domain)…`, `feat(web/app)…`, `feat(web/infra)…`, `feat(web/ui)…` |
