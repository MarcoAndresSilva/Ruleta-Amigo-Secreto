# Contrato de la API v1 · Amigo Secreto

Base: `/api/v1`. Todo el cuerpo de las peticiones y respuestas es JSON (`Content-Type: application/json`).

## Convenciones

### Autenticación por token
- El token va siempre en la cabecera `Authorization: Bearer <token>`. **Nunca** viaja en la ruta de la API, para que no termine en logs de acceso ni en proxies.
- El front sigue usando las URLs `/p/:token` (participante) y `/admin/:adminToken` (organizador): saca el token de su propia ruta y lo manda en la cabecera.
- Hay dos tipos de token y cada grupo de rutas acepta solo uno:
  - `/admin/**` acepta solo el `adminToken` del juego.
  - `/me/**` acepta solo el `token` de un participante.
- Los tokens son aleatorios criptográficos (128 bits o más, base64url). No son secuenciales ni se derivan del nombre.
- Un token inexistente, el de un participante eliminado o un token del tipo equivocado responden igual: `404 NOT_FOUND`. Así no se puede distinguir un token válido de uno que no lo es.

### Identificadores públicos
- Participantes y deseos se exponen con un `id` público, UUID v4. Un `id` **nunca** es un token y no sirve para autenticarse.
- El juego no tiene id público: se llega a él solo por un token.

### Fechas
- `eventDate`: fecha del evento en formato `"YYYY-MM-DD"`, sin hora ni zona horaria. Tiene que ser una fecha real del calendario; no se valida si está en el pasado.
- `drawnAt`: instante del sorteo en ISO 8601 UTC (`"2026-12-20T18:30:00.000Z"`).
- La API guarda también la hora en que cada persona giró su ruleta por primera vez, pero **no la expone**: hacia afuera solo sale el booleano `revealed`.

### Reglas del juego que valida la API
- Participantes: mínimo 3, o 4 si hay alguna pareja; máximo 20.
- Nombre del participante: se recortan los espacios de los extremos y se colapsan los repetidos; de 1 a 40 caracteres. No puede repetirse dentro del juego (la comparación normaliza Unicode con `NFC` e ignora mayúsculas, con reglas del español). Se guarda tal como se escribió, recortado.
- Datos del evento: `eventName` de 1 a 80 caracteres; `budget` texto libre de 1 a 60 caracteres (ej. `"20 lucas máximo"`); `message` de 0 a 500 caracteres.
- Parejas: cada persona tiene como máximo una pareja; nadie forma pareja consigo mismo.
- Deseos: de 0 a 3 por persona; cada uno es solo texto, de 1 a 120 caracteres (se recorta). La lista está completa con exactamente 3. Para sortear, todos tienen que tener 3.
- El sorteo se hace **una sola vez**. Después del sorteo no se pueden agregar ni quitar personas, ni cambiar parejas. Los deseos sí se pueden editar antes y después.

### Privacidad
- **Ningún endpoint de admin devuelve asignaciones** (quién le regala a quién). El organizador ve las parejas que él mismo marcó y los links de cada participante.
- El organizador ve **si** cada persona ya giró su ruleta (`revealed`), nunca **a quién** le tocó ni a qué hora la giró.
- No hay endpoints de listado: la API responde solo a quien presenta un token.

### Forma de los errores
```json
{
  "error": {
    "code": "PARTICIPANT_COUNT_OUT_OF_RANGE",
    "message": "El juego necesita entre 4 y 20 participantes.",
    "details": { "min": 4, "max": 20, "actual": 3 }
  }
}
```
`message` está en español y es apto para mostrarse. `details` es opcional y depende del `code`.

---

## Endpoints

| # | Método | Ruta | Quién | Respuesta |
|---|---|---|---|---|
| 1 | POST | `/games` | sin token | 201 |
| 2 | GET | `/admin/game` | adminToken | 200 |
| 3 | POST | `/admin/game/participants` | adminToken | 201 |
| 4 | DELETE | `/admin/game/participants/:participantId` | adminToken | 204 |
| 5 | PUT | `/admin/game/couples` | adminToken | 200 |
| 6 | POST | `/admin/game/draw` | adminToken | 200 |
| 7 | GET | `/me` | token participante | 200 |
| 8 | PUT | `/me/wishes` | token participante | 200 |
| 9 | GET | `/me/result` | token participante | 200 |
| 10 | POST | `/me/reveal` | token participante | 204 |
| — | GET | `/health` | sin token | 200 `{ "status": "ok" }`. No toca la base ni cuenta para el rate limit; lo usa el health check de Render. |

**En cualquier endpoint** pueden salir `429 RATE_LIMITED` y `500 INTERNAL_ERROR`; no se repiten en cada uno.

### 1. `POST /games` · crear juego
Sin token. Las parejas se indican con **índices** del arreglo `participants`.

Request:
```json
{
  "eventName": "Navidad familia 2026",
  "eventDate": "2026-12-24",
  "budget": "20 lucas máximo",
  "message": "¡Nos vemos en la casa de la abuela!",
  "participants": [{ "name": "Marco" }, { "name": "Ana" }, { "name": "Luis" }, { "name": "Rosa" }],
  "couples": [[0, 1]]  // opcional; si se omite, sin parejas
}
```

Respuesta `201`:
```json
{
  "adminToken": "q8x0...base64url",
  "game": {
    "eventName": "Navidad familia 2026",
    "eventDate": "2026-12-24",
    "budget": "20 lucas máximo",
    "message": "¡Nos vemos en la casa de la abuela!",
    "status": "open",
    "drawnAt": null
  },
  "participants": [
    { "id": "6f1c...uuid", "name": "Marco", "token": "Zk3...base64url" },
    { "id": "a92e...uuid", "name": "Ana", "token": "Pq7...base64url" }
  ],
  "couples": [["6f1c...uuid", "a92e...uuid"]]
}
```
En la respuesta las parejas ya son pares de `id`.

Errores: `400 VALIDATION_ERROR`, `422 INVALID_GAME_DETAILS`, `422 INVALID_PARTICIPANT_NAME`, `422 DUPLICATE_PARTICIPANT_NAME`, `422 PARTICIPANT_COUNT_OUT_OF_RANGE`, `422 INVALID_COUPLE`.

### 2. `GET /admin/game` · panel del organizador
Respuesta `200`:
```json
{
  "game": {
    "eventName": "Navidad familia 2026",
    "eventDate": "2026-12-24",
    "budget": "20 lucas máximo",
    "message": "¡Nos vemos en la casa de la abuela!",
    "status": "open",
    "drawnAt": null
  },
  "participants": [
    { "id": "6f1c...uuid", "name": "Marco", "wishesComplete": true, "revealed": false, "token": "Zk3...base64url" },
    { "id": "a92e...uuid", "name": "Ana", "wishesComplete": false, "revealed": false, "token": "Pq7...base64url" }
  ],
  "couples": [["6f1c...uuid", "a92e...uuid"]],
  "canDraw": false
}
```
- `participants` va en orden de alta e incluye el `token` de cada uno, antes y después del sorteo, para que el organizador pueda reenviar los links.
- `canDraw` es `true` solo si el juego está `open`, la composición es válida y todos tienen 3 deseos.
- `revealed` es `true` si esa persona ya giró su ruleta (ver `POST /me/reveal`). Antes del sorteo siempre es `false`. No viene la hora ni a quién le tocó.
- **Nunca** incluye asignaciones.

Errores: `401 UNAUTHORIZED`, `404 NOT_FOUND`.

### 3. `POST /admin/game/participants` · agregar participante
Solo antes del sorteo. Los links de los demás no cambian.

Request: `{ "name": "Pedro" }`

Respuesta `201`: `{ "id": "c4d1...uuid", "name": "Pedro", "wishesComplete": false, "revealed": false, "token": "Hy2...base64url" }`

Errores: `400 VALIDATION_ERROR`, `401`, `404 NOT_FOUND`, `422 INVALID_PARTICIPANT_NAME`, `422 DUPLICATE_PARTICIPANT_NAME`, `422 PARTICIPANT_COUNT_OUT_OF_RANGE` (más de 20), `409 GAME_ALREADY_DRAWN`.

### 4. `DELETE /admin/game/participants/:participantId` · quitar participante
Solo antes del sorteo. Respuesta `204` sin cuerpo. Su token deja de servir (responde `404 NOT_FOUND`) y, si tenía pareja, esa pareja se deshace.

Errores: `401`, `404 NOT_FOUND`, `404 PARTICIPANT_NOT_FOUND`, `422 PARTICIPANT_COUNT_OUT_OF_RANGE` (quedaría bajo el mínimo, contando la pareja ya deshecha), `409 GAME_ALREADY_DRAWN`.

### 5. `PUT /admin/game/couples` · reemplazar parejas
Solo antes del sorteo. Reemplaza **todas** las parejas; `[]` las borra.

Request: `{ "couples": [["6f1c...uuid", "a92e...uuid"]] }`

Respuesta `200`: el mismo cuerpo que `GET /admin/game`.

Errores: `400 VALIDATION_ERROR`, `401`, `404 NOT_FOUND`, `404 PARTICIPANT_NOT_FOUND`, `422 INVALID_COUPLE`, `422 PARTICIPANT_COUNT_OUT_OF_RANGE` (hay parejas y menos de 4 personas), `409 GAME_ALREADY_DRAWN`.

### 6. `POST /admin/game/draw` · sortear
Sin cuerpo. Se sortea una sola vez.

Respuesta `200`: `{ "status": "drawn", "drawnAt": "2026-12-20T18:30:00.000Z" }`. **Sin asignaciones.**

Errores: `401`, `404 NOT_FOUND`, `409 GAME_ALREADY_DRAWN`, `409 WISHES_INCOMPLETE` (`details.pendingParticipantIds`), `422 PARTICIPANT_COUNT_OUT_OF_RANGE`, `500 DRAW_FAILED`.

### 7. `GET /me` · mi lugar en el juego
Respuesta `200`:
```json
{
  "me": { "id": "6f1c...uuid", "name": "Marco" },
  "game": {
    "eventName": "Navidad familia 2026",
    "eventDate": "2026-12-24",
    "budget": "20 lucas máximo",
    "message": "¡Nos vemos en la casa de la abuela!",
    "status": "open",
    "drawnAt": null
  },
  "wishes": [{ "id": "1b7e...uuid", "text": "Un libro de cocina" }],
  "wishesComplete": false
}
```

Errores: `401`, `404 NOT_FOUND`.

### 8. `PUT /me/wishes` · guardar mis deseos
Reemplaza la lista completa, con 0 a 3 deseos. Se permite antes y después del sorteo. El front puede agregarlos de a uno, mandando cada vez la lista entera.

Request: `{ "wishes": [{ "text": "Un libro de cocina" }, { "text": "Calcetines navideños" }] }`

Respuesta `200`:
```json
{
  "wishes": [
    { "id": "1b7e...uuid", "text": "Un libro de cocina" },
    { "id": "9d03...uuid", "text": "Calcetines navideños" }
  ],
  "wishesComplete": false
}
```
Los `id` se conservan **por posición**: el deseo en la posición 0 mantiene su id aunque cambie el texto; solo las posiciones nuevas reciben un id nuevo.

Errores: `400 VALIDATION_ERROR`, `401`, `404 NOT_FOUND`, `422 INVALID_WISHES` (texto vacío, más de 120 caracteres o más de 3 deseos; `details.index` indica cuál).

### 9. `GET /me/result` · mi resultado
Solo después del sorteo.

Respuesta `200`:
```json
{
  "receiver": {
    "id": "b3e9...uuid",
    "name": "Luis",
    "wishes": [
      { "id": "77aa...uuid", "text": "Una taza" },
      { "id": "88bb...uuid", "text": "Un puzzle" },
      { "id": "99cc...uuid", "text": "Chocolates" }
    ]
  },
  "game": {
    "eventName": "Navidad familia 2026",
    "eventDate": "2026-12-24",
    "budget": "20 lucas máximo",
    "message": "¡Nos vemos en la casa de la abuela!"
  },
  "wheel": {
    "sectors": [
      { "id": "a92e...uuid", "name": "Ana" },
      { "id": "b3e9...uuid", "name": "Luis" },
      { "id": "e5f2...uuid", "name": "Rosa" }
    ],
    "targetId": "b3e9...uuid"
  },
  "revealed": false
}
```
- Los deseos de `receiver` se leen **en vivo**: si los edita después del sorteo, se ve la versión actual.
- `wheel.sectors` trae a todos los participantes menos quien consulta, en orden de alta. `targetId` es el sector donde tiene que detenerse la ruleta. La ruleta solo anima este resultado; no decide nada.
- `revealed` es `true` si quien consulta ya giró su ruleta antes (`POST /me/reveal`). El front puede usarlo para mostrar el resultado sin volver a girar.

Errores: `401`, `404 NOT_FOUND`, `409 GAME_NOT_DRAWN`.

### 10. `POST /me/reveal` · ya giré mi ruleta
Sin cuerpo. El front lo llama cuando la ruleta se detiene. Solo después del sorteo.

Respuesta `204` sin cuerpo.
- Es **idempotente**: la API guarda la hora de la **primera** vez; las siguientes responden `204` y no la cambian.
- Desde ahí, `GET /me/result` trae `revealed: true` y el panel del organizador muestra `revealed: true` para esa persona.

Errores: `401`, `404 NOT_FOUND`, `409 GAME_NOT_DRAWN`.

---

## Códigos de error

| HTTP | code | Cuándo | details |
|---|---|---|---|
| 400 | `VALIDATION_ERROR` | El cuerpo no tiene la forma esperada (tipos, campos faltantes), el JSON está roto o es demasiado grande. | `fields: [{ path: "participants.0.name", message }]` cuando falla la forma; sin `details` si el JSON está roto o el cuerpo es demasiado grande. |
| 401 | `UNAUTHORIZED` | Falta la cabecera `Authorization` o está mal formada. | |
| 404 | `NOT_FOUND` | Token inexistente, de un participante eliminado o del tipo equivocado. Misma respuesta para admin y participante. También para una ruta que no existe (con otro mensaje). | |
| 404 | `PARTICIPANT_NOT_FOUND` | Un `participantId` que no pertenece al juego. | `participantId` |
| 422 | `INVALID_GAME_DETAILS` | Nombre del evento, fecha, presupuesto o mensaje fuera de regla. | `field` |
| 422 | `INVALID_PARTICIPANT_NAME` | Nombre vacío o de más de 40 caracteres. | |
| 422 | `DUPLICATE_PARTICIPANT_NAME` | Nombre repetido dentro del juego. | `name` |
| 422 | `PARTICIPANT_COUNT_OUT_OF_RANGE` | Menos de 3 (o de 4 con parejas) o más de 20. | `min`, `max`, `actual` |
| 422 | `INVALID_COUPLE` | Pareja consigo mismo, persona en dos parejas o índice fuera de rango. | `reason` |
| 422 | `INVALID_WISHES` | Texto vacío o de más de 120 caracteres, o más de 3 deseos. | `index` |
| 409 | `GAME_ALREADY_DRAWN` | Editar participantes o parejas, o sortear, después del sorteo. | |
| 409 | `WISHES_INCOMPLETE` | Sortear con alguien que no tiene 3 deseos. | `pendingParticipantIds` |
| 409 | `GAME_NOT_DRAWN` | Pedir `/me/result` o marcar `/me/reveal` antes del sorteo. | |
| 429 | `RATE_LIMITED` | Más de 60 peticiones por minuto desde la misma IP (`RATE_LIMIT_PER_MINUTE`). Vale en todos los endpoints menos `/health`. | |
| 500 | `DRAW_FAILED` | El sorteo agotó sus 1000 intentos sin encontrar una asignación válida. | |
| 500 | `INTERNAL_ERROR` | Error inesperado. El mensaje es genérico: nunca incluye el error original, consultas ni stacks. | |

## Fuera de esta versión
- No hay endpoints de listado de juegos ni de participantes.
- Editar los datos del evento (nombre, fecha, presupuesto, mensaje) después de crear el juego no está en el MVP.
- Volver a sortear no existe: si hace falta, se crea un juego nuevo.
