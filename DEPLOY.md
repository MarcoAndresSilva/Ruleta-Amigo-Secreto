# Lanzamiento · Amigo Secreto

Guía para publicar la app con planes gratis: **Postgres en Neon**, **API en Render** y **front en Netlify**. Se hace una sola vez; después cada push a `main` despliega solo.

Antes de empezar:
- `main` en GitHub ya tiene `render.yaml`, `netlify.toml` y el cambio de `api/prisma.config.ts` que lee `DIRECT_URL`.
- El CI (pestaña **Actions** del repo) está en verde.

Nombres que se asumen (si alguno está tomado, ver [Si un nombre está tomado](#si-un-nombre-está-tomado)):

| Qué | URL |
|---|---|
| API (Render) | `https://ruleta-amigo-secreto-api.onrender.com` |
| Front (Netlify) | `https://ruleta-amigo-secreto.netlify.app` |

---

## 1. Neon: copiar los dos strings de conexión

Si todavía no existe: en Neon, **New Project** → nombre `ruleta-amigo-secreto`, Postgres **17**, región **AWS US East 1 (N. Virginia)**. Ya está creado (base `ruleta_bd`).

1. En la consola de Neon, abre el proyecto y pulsa **Connect**.
2. Con **Connection pooling** activado, copia el string. Es el **pooled**, porque el host lleva `-pooler`: va en `DATABASE_URL`.
3. Desactiva **Connection pooling** y copia el string de nuevo. Es el **directo**, sin `-pooler`: va en `DIRECT_URL`.

¿Por qué dos? La app usa el pooled, que aguanta muchas conexiones cortas. `prisma migrate deploy` necesita el directo: Neon lo exige para migrar, porque su pooler (PgBouncer en modo transacción) no soporta lo que usa la migración.

Guárdalos solo en el gestor de contraseñas o pégalos directo en Render. **No van en ningún archivo del repo.**

## 2. Render: crear la API desde el Blueprint

0. Si es la primera vez: entra a Render con tu cuenta de GitHub y, cuando lo pida, autoriza la **GitHub App de Render** con acceso al repo `Ruleta-Amigo-Secreto`. Si no le das acceso, el repo no aparece en la lista.
1. En el dashboard de Render: **New → Blueprint**.
2. Pulsa **Connect** junto a `MarcoAndresSilva/Ruleta-Amigo-Secreto`. Ponle un nombre al Blueprint (por ejemplo, `amigo-secreto`) y elige la rama `main`. Render encuentra `render.yaml` en la raíz.
3. Render pide las variables marcadas con `sync: false`:
   - `DATABASE_URL` → el string **pooled** de Neon.
   - `DIRECT_URL` → el string **directo** de Neon.
   - `WEB_ORIGIN` → `https://ruleta-amigo-secreto.netlify.app`. Es el URL que vas a crear en el paso 3; si al final es otro, lo corriges en el paso 4. Si lo dejas vacío, la API arranca igual, pero el front no va a poder llamarla hasta que lo completes.
4. **Deploy Blueprint**.

Qué hace el deploy, que está en `render.yaml`:
- Build: `npm ci && npm run build && npm run db:deploy`. Las migraciones van al final del build porque el plan gratis no permite *pre-deploy command*. Si la migración falla, el deploy se cancela y sigue corriendo la versión anterior.
- Start: `npm run start:prod`. Health check: `/api/v1/health`.
- Node 26, fijado con la variable `NODE_VERSION`.

**Ver los logs:** entra al servicio `ruleta-amigo-secreto-api`. La pestaña **Events** muestra cada deploy; al abrir uno ves el log del build, donde aparece la migración. La pestaña **Logs** muestra la app corriendo.

**Comprobar:** abre `https://ruleta-amigo-secreto-api.onrender.com/api/v1/health` en el navegador. Debe responder `{"status":"ok"}`.

**Ojo con `sync: false`:** Render pide esos valores solo al crear el servicio. Para cambiarlos después: servicio → **Environment** → editar → guardar. Render redespliega solo.

## 3. Netlify: publicar el front

1. En Netlify: **Add new project → Import a Git repository → GitHub**. Autoriza y elige el repo.
2. Netlify lee `netlify.toml`, que trae todo: base `web`, comando `npm run build`, publicación en `dist/web/browser` y Node 26. No cambies nada en el formulario.
3. Antes de publicar (o justo después, en la configuración del proyecto), ponle de nombre **`ruleta-amigo-secreto`**. El URL queda en `https://ruleta-amigo-secreto.netlify.app`.
4. **Publish** y espera a que el deploy quede en *Published*.
5. Copia el URL final del sitio.

## 4. Volver a Render: `WEB_ORIGIN`

Si el URL de Netlify es distinto del que pusiste en el paso 2, ve a Render → servicio → **Environment**, cambia `WEB_ORIGIN` por el URL real (por ejemplo, `https://mi-sitio.netlify.app`, sin `/` al final) y guarda. Si quieres permitir más de un origen, sepáralos con coma.

## 5. Prueba final desde el celular

Con datos móviles, no con el wifi de la casa, para probar como la familia:

1. Abre `https://ruleta-amigo-secreto.netlify.app` y crea un juego de prueba con 3 nombres.
2. Manda uno de los links `/p/...` por WhatsApp a **otro celular** y ábrelo desde ahí (el navegador interno de WhatsApp es el que va a usar la familia).
3. Escribe un deseo y recarga la página: el deseo sigue ahí.
4. Completa los 3 deseos de las 3 personas del juego de prueba.
5. En tu link `/admin/...`, revisa que estén las 3 ✅ y pulsa **¡Sortear!**. Comprueba que el panel **no** muestra quién le regala a quién.
6. Abre un link `/p/...`, gira la ruleta y revisa la revelación: nombre, deseos y presupuesto.
7. **Rate limit (opcional, una vez):** recarga una página más de 60 veces en un minuto desde un celular. Debe aparecer un error de "demasiadas peticiones", mientras que otro celular en otra red sigue funcionando. Si el segundo celular también queda bloqueado, avísame: hay que ajustar `trust proxy`.
8. Si todo anda, crea el juego de verdad y manda los links.

## Arranque lento (Render gratis)

- Si la API pasa **15 minutos sin visitas**, Render la duerme. La siguiente visita tarda **cerca de un minuto** en despertarla.
- Mientras tanto, la app muestra arriba el aviso dorado **"Despertando el servidor… puede tardar hasta un minuto"**. No está roto: basta con esperar, sin recargar.
- La base de Neon también se duerme a los 5 minutos, pero despierta en menos de un segundo.
- **Truco antes de mandar los links:** abre la app (o la URL de `/api/v1/health`) un minuto antes, así el primero que entre no espera.
- Límites del plan gratis: Render da 750 horas al mes por workspace (alcanza para un servicio todo el mes); Neon, 1 GB de almacenamiento y 100 horas de cómputo al mes por proyecto; Netlify, 300 créditos al mes (cada deploy de producción gasta 15, o sea, unos 20 deploys). Netlify se salta el build si un push no cambia nada en `web/`.

## Problemas comunes

**El front dice que no puede conectarse, y en la consola del navegador aparece "CORS".**
`WEB_ORIGIN` en Render no coincide exactamente con el URL de Netlify. Revisa que empiece con `https://` y que sea el dominio exacto. Guarda y espera el redeploy.

**404 al recargar un link `/p/...` o `/admin/...`.**
Netlify no está usando `netlify.toml`. En el log del deploy debe aparecer que leyó el archivo. Revisa que el proyecto apunte al repo y a la rama `main`, y que `netlify.toml` esté en la raíz del repo.

**El build de Render falla en `db:deploy` (migraciones).**
- `P1001` o *can't reach database*: revisa que `DIRECT_URL` sea el string **directo** (sin `-pooler`) y esté completo, con `?sslmode=require`.
- Se queda colgado o falla con un error de *advisory lock* o *prepared statement*: estás usando el string pooled para migrar. Usa el directo en `DIRECT_URL`.
- Si la API arranca pero falla en cada request con un error de tabla inexistente, la migración no corrió: revisa el log del build.

**El front llama a otra URL o recibe 404 de Render.**
El servicio de Render quedó con otro subdominio. Ver la sección siguiente.

## Si un nombre está tomado

- **Render:** el subdominio sale del nombre del servicio (`name:` en `render.yaml`). Si queda distinto de `ruleta-amigo-secreto-api.onrender.com`, que es lo que importa, mira el URL real en la parte de arriba del servicio. Pon ese URL en `web/src/environments/environment.ts` (`apiBaseUrl: 'https://<url-real>.onrender.com/api/v1'`), haz commit y push: Netlify redespliega el front solo.
- **Netlify:** elige otro nombre de proyecto y pon ese URL en `WEB_ORIGIN` (paso 4). No hay que tocar código.

## Mensaje para WhatsApp

Cada persona recibe **su propio** link `/p/...`, que se copia desde el panel del organizador (el botón de WhatsApp lo arma solo). El link general para crear juegos es:

```
https://ruleta-amigo-secreto.netlify.app
```

Texto sugerido para acompañar cada link:

```
🎄 ¡Amigo secreto familiar! Este es tu link personal, no lo compartas:
<link /p/... de la persona>
Entra, escribe tus 3 deseos y espera el sorteo. Si tarda en cargar la primera vez, espera un minuto: el servidor se está despertando.
```
