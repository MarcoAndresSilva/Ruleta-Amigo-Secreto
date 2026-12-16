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
- 3 deseos por persona (texto obligatorio, más un link o una nota opcional), editables antes y después del sorteo.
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

---

## 3. Privacidad

### 3.1 ¿Cómo se identifica cada persona sin login?
- **Elegida:** un link secreto por persona `/p/:token` y uno de organizador `/admin/:adminToken`, con tokens de 128 bits o más generados con `crypto.randomBytes` y codificados en base64url.
- **Descartadas:** ids secuenciales, tokens derivados del nombre, o login.
- **Por qué:** quien tiene el link puede entrar, y el token no se puede adivinar ni recorrer. Así no hace falta crear cuentas.

### 3.2 ¿Qué ve el organizador?
- **Elegida:** solo ✅/⏳ por persona y el botón de sortear. **Ningún endpoint de admin devuelve asignaciones.**
- **Por qué:** el organizador también juega. Si pudiera ver las asignaciones, se arruina el secreto.

### 3.3 Exposición de datos
- No hay endpoints de listado: la API responde solo a quien presenta un token.
- Los participantes y deseos se exponen con un **id público** distinto del token.
- Los tokens nunca se escriben en logs.
- **Por qué:** con el id público, la UI puede referirse a otra persona (por ejemplo, el sector de la ruleta) sin filtrar su llave de acceso.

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

---

## 5. Arquitectura hexagonal

### 5.1 ¿Por qué hexagonal en un proyecto chico?
- **Elegida:** hexagonal en los dos lados (domain / application con puertos / infrastructure con adaptadores, y además ui en el front).
- **Por qué:** el núcleo del producto (las reglas del juego y el sorteo) queda en TypeScript puro y se testea sin Nest ni base de datos. Los casos de uso se prueban con un repositorio en memoria.

### 5.2 Capas
- **api:** `domain` (Game, Participant, Wish, Sattolo) → `application` (casos de uso + puertos `GameRepository`, `TokenGenerator`, `Clock`) → `infrastructure` (controllers REST de entrada, repositorio Postgres de salida).
- **web:** `domain` (modelos) → `application` (estado con signals + puerto `GameApi`) → `infrastructure` (cliente HTTP) y `ui` (organizer y participant).
- Las dependencias apuntan hacia el dominio. Los componentes de `ui/` no usan `HttpClient` directo.
- **Por qué `TokenGenerator` y `Clock` son puertos:** así los tests controlan la aleatoriedad y el tiempo.

---

## 6. Hosting

### 6.1 ¿Dónde se despliega?
- **Opciones consideradas:** Postgres en Neon o Supabase; front en Netlify o Vercel; API en Render.
- **Elegida:** API en **Render**, Postgres en **Neon** y front en **Netlify**, todo en plan gratuito.
- **Costo conocido:** en el plan gratis, Render duerme la API tras unos 15 minutos sin tráfico y tarda unos 50 segundos en despertar.
- **Consecuencia:** el front muestra un aviso de "despertando el servidor…" en vez de parecer roto (Hito 5).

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
