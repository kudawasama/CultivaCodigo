# CultivaCódigo — Pre-alfa

RPG gratuito y para todo público para aprender los **fundamentos de la programación desde cero**, nivel a nivel: operaciones → textos → variables → condicionales → funciones → bucles.

## Cómo jugar

Sin build ni dependencias. Abre `index.html` en el navegador o sirve la carpeta:

```bash
python -m http.server 8000
# http://localhost:8000
```

Demo publicada: https://kudawasama.github.io/CultivaCodigo/

## Qué incluye esta pre-alfa

- **7 mundos RPG → 111 misiones** (con dificultad Fácil/Media/Difícil/Prueba final y **nivel mínimo de jugador por mundo**). Cada mundo tiene siempre **14 misiones + la 15.ª como prueba final** (y 0–2 misiones ★ de práctica opcional):
  - **Mundo 1 · Nace un guerrero** (req. Nivel 1): 14 misiones + prueba final, enseñando `print`, textos, comillas y `+` paso a paso, más 1 misión de práctica opcional.
  - **Mundo 2 · El oráculo y los números** (req. Nivel 3): 10 micro-misiones de `+ - * /` y paréntesis, más el currículo de orden, `//`, `%`, `**`, prueba final y práctica.
  - **Mundo 3 · Cajas de memoria** (req. Nivel 4): 10 micro-misiones de variables, reasignación, `str()`/`int()` e intercambio, más textos/expresiones, prueba final y práctica.
  - **Mundo 4 · El arte de decidir** (req. Nivel 5): 12 micro-misiones de `if/else/elif`, comparaciones, `and/or/not` y anidados, más los retos de decisión, prueba final y práctica.
  - **Mundo 5 · Hechizos con nombre** (req. Nivel 6): 11 micro-misiones de `def`, parámetros, `return`, composición y textos, más el currículo de funciones y prueba final.
  - **Mundo 6 · El poder de repetir** (req. Nivel 7): 9 micro-misiones de `for`/`range`, acumuladores, índices, `while`, `len()`, más el currículo de bucles/listas, prueba final y 2 prácticas.
  - **Mundo 7 · Retos del oráculo** (req. Nivel 8): 12 retos mixtos (operaciones, listas filtradas, funciones con bucles, `break`) más `contar_mayores`, `or` + `+=` y jefe final.
  - Cada mundo exige su **nivel mínimo de jugador** y la prueba final del anterior; las misiones **no se repiten** (cada una es única) y las **opcionales de práctica** son independientes y también únicas. XP según dificultad (40/70/110/200 en las misiones nuevas; 14 415 XP base en total).
- **Evaluación por salida + AST**: la «pantalla» compara la salida con la esperada y, además, el verificador inspecciona el **árbol sintáctico** del programa para exigir el «cómo» sin regex: operaciones reales (`+`, `-`, `*`, paréntesis, `//`, `%`, `**`), variables, `if`/`for`/`while`/`break`/`continue`, listas/índices, `and`/`not`, funciones con parámetros, `return` y llamadas a `str()`/`int()`. Las funciones se prueban además con **argumentos ocultos** (no vale devolver el resultado fijo del ejemplo) y en la granja se exige el estado final exacto (sin bloques sobrantes ni parcelas sin cosechar).
- **Intérprete propio** de un subconjunto de Python (`js/interpreter.js`): sin dependencias externas, con límite de instrucciones (anti bucles infinitos) y errores amigables en español con línea.
- **Keywords nativos en inglés** (`def`, `if`, `elif`, `else`, `for`, `in`, `while`, `return`…), resaltados en el editor (keywords azul, textos verde, números naranja, comentarios gris).
- **Pestaña «Guía»**: explicaciones paso a paso del concepto actual (pensadas para quien no conoce nada), lecciones ya superadas para repasar, chuleta de Python, guía de símbolos del teclado `( ) " , : #` y glosario rápido (programa, sangría, bloque, error de sintaxis…). La tarjeta de misión queda solo con historia, objetivo, salida esperada y pistas.
- **Misiones únicas (sin repetición)**: cada misión tiene contenido y semilla fijos; no hay «Otro ejercicio» aleatorio. Las misiones ★ de práctica son independientes de las obligatorias y también únicas.
- **Regla de XP por ejercicio**: resolver el **mismo ejercicio con el mismo código** no vuelve a dar XP; repetir una misión ya superada no paga de nuevo. El registro guarda por ejercicio la mejor marca y el último código que dio XP.
- **Pistas con solución cargable**: la primera pista de cada nivel trae un programa completo con botón «Usar este código» (reemplaza el editor); la segunda explica el porqué.
- **Progresión por experiencia (no por ejercicio)**: cada ejercicio da XP base (50–500) y el **nivel de jugador** sube con una curva propia (100, 300, 600, 1000, 1500… XP). Títulos por nivel: Aprendiz, Iniciado, Conjurador, Tejedor de Lógica, Arquitecto del Código, Sabio de Operadores, Maestro del Código, Leyenda del Código. Asignación aumentada (`+=`, `-=`, `*=`, `/=`, `//=`, `%=`) soportada por el intérprete y practicada en los retos mixtos.
- **Chispas y XP en riesgo (ganar/perder)**: cada reto empieza con 3 chispas (4 con el talento «Chispa extra»). Cada ejecución fallida gasta una y reduce la XP en juego (×1.00 → ×0.83 → ×0.67 → ×0.50). Sin chispas se pulsa «Reintentar»: recuperas las chispas pero la XP del reto queda a la mitad. Las misiones son únicas y no se repiten; las opcionales ★ sirven para practicar y subir de nivel.
- **Puntos de talento y árbol único**: cada nivel de jugador da 1 punto para comprar talentos únicos (10 en 4 ramas: Manos, Mente, Ritmo, Voz): bonus de XP por rama, Mochila, **Revisor** (detecta despistes antes de ejecutar sin gastar chispa), **Chispa extra**, **Auto-sangría** (auto-indentado tras `:`), **Cuaderno** (pista extra con consejo y ejemplo) y **Autocompletado** (último del árbol, 2 puntos: sugerencias simples de palabras clave, funciones del juego y tus propios nombres; Tab/Enter acepta, flechas eligen, Esc cierra; solo completa palabras, no resuelve el ejercicio). Los talentos no se repiten y no alcanzan los puntos para comprarlos todos.
- **Persistencia local** en `localStorage` (versión 6: XP, misiones completadas, mundos/misiones actuales, talentos, registro por ejercicio, código por misión, modo, granja, sonido, tema e insignias; **reinicio limpio** al cambiar de versión — el progreso de la v5 no se migra).
- **Cuentas y progreso en servidor (opcional)**: registro/login, sesión con token (hash SHA-256 en servidor, contraseñas con `scrypt`), sincronización del progreso entre dispositivos y modo local si no hay servidor. La demo estática de GitHub Pages funciona sin cuentas; para usarlas hay que ejecutar el servidor incluido (ver abajo).
- **PWA / offline**: `manifest.webmanifest`, iconos PNG/SVG y service worker (`sw.js`) que precarga el shell; navegación red-primero con respaldo en caché, estáticos caché-primero y la API nunca se cachea. Instalable y jugable sin conexión (se registra en https/localhost).
- **Accesibilidad y móvil**: pestañas navegables con flechas/`Home`/`End`, `Esc` sale del editor, diálogo nativo de cuenta, foco visible, `aria-keyshortcuts` en Ejecutar, y en móvil inputs a 16 px (sin zoom en iOS), objetivos táctiles de 44 px y **botón Ejecutar flotante** (visible solo en ≤900 px y oculto fuera de la pestaña Jugar). El canvas de la granja respeta el **tema claro/oscuro** y el `theme-color` del navegador se actualiza con el tema.
- **Modo Granja (Fase 5)**: escenario 2D en canvas con 5 retos propios **con variantes aleatorias** (tierra, siembra y riego, turnos y cosecha, granja automática y jefe; botón «Otro reto de la granja») usando la API `poner(x, y, tipo)`, `estado(x, y)`, `pasar_turno()` y `cosechar(x, y)`. Selector de modo (Fundamentos / Granja) en la cabecera; comparte editor, chispas, pistas, XP y talentos.
- **RPG (Fase 4)**: **sonido** sintetizado con Web Audio (sin archivos; botón Sonido sí/no persistido), **mapa de aventura** por 5 bloques temáticos (pestaña Mapa; en modo Granja muestra sus 5 retos), **insignias** (10 logros que se reclaman solos y se muestran en Talentos), **tema claro/oscuro** (botón Tema, persistido) y **mascota «Brote»** que reacciona a aciertos, fallos, pistas, talentos y cambios de modo.
- **Sin consola redundante**: la salida de `print` vive en «Tu pantalla» y los errores/avisos junto al botón Ejecutar.
- **Respaldo de progreso**: botones «Exportar progreso» / «Importar progreso» en el pie (archivo JSON con metadatos; acepta paquetes o progreso suelto y migra desde v3/v4; pide confirmación antes de reemplazar).
- **Licencia MIT** (`LICENSE`), guía de contribución (`CONTRIBUTING.md`) y ADR del lenguaje (`docs/adr/0001-interprete-propio.md`).

## Cuentas y backend

```bash
npm start        # node server/index.js -> http://localhost:3000
```

Sirve la web y la API de cuentas en el mismo origen (sin dependencias externas, Node 18+).

- Variables: `PORT` (3000), `CULTIVA_DATOS` (ruta del JSON de datos; por defecto `server/data/db.json`, ignorado por git).
- Endpoints: `GET /api/health`, `POST /api/register`, `POST /api/login`, `POST /api/logout`, `GET /api/me`, `PUT /api/progress` (con `Authorization: Bearer <token>`).
- Seguridad mínima: contraseñas con `scrypt` + sal, tokens aleatorios (solo se guarda su hash), validación/saneado del progreso, límite de tamaño de cuerpo (1 MB), rate limit en login/registro, sólo se sirven archivos públicos (sin `server/`, `tests/`, `package.json` ni path traversal).
- Sincronización: al iniciar sesión gana el progreso con más XP (se aplica el remoto o se sube el local); después cada cambio se sube con debounce (800 ms) y, si falla la red, se queda en local.
- El almacén es un repositorio JSON (`server/repositories/jsonStore.js`) fácil de sustituir por una base de datos real.

## Despliegue del backend

La demo de GitHub Pages es estática (modo local). Para tener cuentas en producción:

- **Docker (cualquier VPS/Render/Fly/Cloud Run)**: `docker build -t cultivacodigo . && docker run -p 3000:3000 -v cultiva-datos:/data cultivacodigo`.
- **docker-compose**: `docker compose up -d` (volumen persistente `cultivacodigo-datos:/data`).
- **Render**: sube el repo y usa el blueprint `render.yaml` (nota: el disco persistente requiere plan de pago; sin disco los datos se pierden en cada redeploy).
- **Fly.io**: `fly launch --no-deploy`, `fly volumes create cultiva_data --size 1`, `fly deploy` (configuración en `fly.toml`).
- Variables: `PORT` (3000) y `CULTIVA_DATOS` (por defecto `/data/db.json` sobre el volumen). Health check: `/api/health`.
- Si sirves la web desde GitHub Pages y el backend en otro dominio, descomenta en `index.html` la línea `window.CULTIVA_API_BASE = 'https://tu-servidor/api'` (el servidor ya envía CORS para `/api`).

## Calidad: lint, tests y E2E

```bash
npm run lint        # node scripts/lint.js (sin dependencias)
npm test            # node tests/run.js && node tests/server.test.js
npm run test:e2e    # Chrome headless vía CDP (requiere Node 22+ y Chrome/Chromium)
npm run check       # lint + tests + E2E
```

- `tests/run.js`: **283 pruebas** de núcleo (intérprete con `+=`, progresión, mundos y compuertas de nivel, 111 misiones con 14+prueba final por mundo, trampas con casos ocultos, granja, Revisor, insignias y respaldo v6).
- `tests/server.test.js`: **19 pruebas** de la API (salud, estáticos, path traversal, registro/login, hash de contraseña, sesión, validación de progreso v5, 413, persistencia).
- `tests/e2e.js`: **18 comprobaciones** en Chrome headless (escritorio/móvil, FAB, nivel 1 con pista, XP e insignia, tema + canvas de granja, pestañas con flechas, `Esc`, autocompletado con talento, mapa y cero errores JS). Se omite con aviso si faltan Node 22+ o Chrome.
- `scripts/lint.js`: lint propio sin dependencias (sintaxis, espacios/tabuladores, `var`/`debugger`/`console.log` olvidados, llaves CSS, referencias de `index.html`, IDs usados por la UI, JSON válidos).

Todo se ejecuta en GitHub Actions (`.github/workflows/tests.yml`) en cada push a `main` con Node 22: lint + tests + E2E.

## Estructura

```
index.html              Vista única accesible
css/
  tokens.css            Variables de diseño (+ tema claro)
  base.css              Reset, tipografía, utilidades, accesibilidad
  layout.css            Cabecera, pestañas y grid
  components.css        Botones, editor, autocompletado, misión, estados, cuenta, mascota
  views.css             Pantalla, granja, mapa, guía, talentos, insignias, pie
  responsive.css        Media queries y botón Ejecutar flotante
js/
  core/
    interpreter.js      Lexer + parser + evaluador (Python-lite), `+=`, salida normalizada y `invocar`
    storage.js          Persistencia local v6 (reinicio limpio)
    backup.js           Exportar/importar progreso (paquete JSON v6 validado)
    revisor.js          Revisor de descuidos comunes (puro, talento «Revisor»)
    api.js              Cliente HTTP de cuentas (/api)
  game/
    levels.js           111 misiones (24 del currículo base + 87 fijas nuevas) y verificación AST
    worlds.js           7 mundos: nivel mínimo, orden de misiones, pruebas finales y práctica opcional
    progression.js      Curva de XP, títulos, talentos, recompensas y registro de ejercicios
    farm.js             5 retos del modo Granja con variantes aleatorias
    world.js            Mundo 6x6 (simulación + canvas con paletas oscuro/claro) usado por la Granja
  ui/
    highlight.js        Resaltado de sintaxis (puro)
    editor.js           Editor: resaltado, altura, Tab/Shift+Tab, auto-sangría, línea de error, autocompletado
    auth.js             UI de cuenta y sincronización con el servidor
    datos.js            UI de exportar/importar progreso
    granja.js           Modo Granja: carga de retos, ejecución, nav y render del mundo
    sonido.js           Efectos de sonido sintetizados (Web Audio)
    mapa.js             Mapa de niveles/retos por bloques temáticos
    insignias.js        Definiciones, evaluación y render de insignias
    pwa.js              Registro del service worker
    app.js              Orquestador: estado, misión, editor, resultados, talentos, guía, tema, mascota
server/
  index.js              Arranque HTTP (apagado ordenado SIGTERM/SIGINT)
  app.js                Composición: router API + estáticos + CORS + rate limit
  config.js             Configuración y carpetas públicas
  http/                 router, utilidades HTTP, ErrorHttp
  auth/                 passwords (scrypt) y tokens (SHA-256)
  repositories/         jsonStore, usuarios, sesiones, progresos
  services/             authService, progresoService (validación/saneado)
tests/                  run.js (núcleo) · server.test.js (API) · e2e.js (Chrome CDP)
scripts/
  generate-icons.js     Genera icons/icon-192.png y icon-512.png sin dependencias
  lint.js               Lint propio sin dependencias
docs/adr/               Decisiones de arquitectura (intérprete propio)
icons/                  favicon.svg + iconos PWA
manifest.webmanifest    Manifiesto PWA
sw.js                   Service Worker (offline)
Dockerfile · docker-compose.yml · render.yaml · fly.toml
LICENSE · CONTRIBUTING.md
.github/workflows/      CI: lint + tests + E2E (Node 22)
```

## Modo Granja

El modo Granja está integrado como modo de juego (selector Fundamentos / Granja en la cabecera): canvas 6×6, API `poner/estado/pasar_turno/cosechar`, 5 retos con variantes aleatorias y su propia sección en la Guía.

## Plan de desarrollo

Todo lo que falta para cerrar la pre-alfa (currículo, evaluación, cuentas, RPG, modo granja y pulido) está en [`ROADMAP.md`](ROADMAP.md).

## Próximos pasos

- Desplegar el backend de cuentas en un hosting (hoy se ejecuta en local con `npm start`).
- Probar en un dispositivo móvil real y revisar con lector de pantalla (queda pendiente de verificación física).
- RPG: habilidades restantes (temas visuales, mascota, deshacer).
- Opcional: autocompletado, plantilla de issues, más retos de granja.
- Revisar al cambiar el shell: subir `VERSION` en `sw.js` y actualizar `RECURSOS`.

Proyecto gratuito y abierto.
