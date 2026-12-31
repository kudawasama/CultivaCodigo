# Plan de desarrollo — Pre-alfa de CultivaCódigo

> Estado: **pre-alfa jugable** · 7 mundos RPG · 111 misiones (14 + prueba final por mundo; + 5 retos de granja) · demo en https://kudawasama.github.io/CultivaCodigo/
> Este documento ordena todo lo que falta para considerar la pre-alfa «cerrada» y lista para una beta.
> Al final está el sprint sugerido para empezar.

---

## Estado actual (lo que ya está)

- [x] Intérprete propio de un subconjunto de Python (`js/interpreter.js`), keywords nativos en inglés, errores en español con línea y límite de instrucciones.
- [x] **Mundos RPG y misiones (rediseño de currículo)**: 7 mundos con narrativa, **nivel mínimo de jugador como compuerta**, misiones con dificultad (Fácil/Media/Difícil/Prueba final), **Mundo 1 con 14 misiones + prueba final** (print/textos paso a paso), misiones **únicas que no se repiten**, práctica opcional independiente y pruebas finales por mundo. Persistencia **v6** (reinicio limpio).
- [x] Currículo: operaciones (incluye `//`, `%`, `**` y paréntesis), textos, variables, expresiones, condicionales y lógica (`and`/`or`/`not`), funciones (varios parámetros, composición), `str()`/`int()`, bucles `for`/`while`, `break`/`continue`, listas/índices/`len()`, asignación aumentada (`+=`…), retos mixtos y jefe final.
- [x] Regla de XP por ejercicio: mismo ejercicio + mismo código = 0 XP; código distinto correcto u otro ejercicio = XP de nuevo.
- [x] Evaluación por salida esperada + verificador con AST: exige operaciones, variables, `if`/`for`/`while`/`break`/`continue`, listas/índices, `and`/`not` y `return` reales sin regex.
- [x] Tests automatizados en `tests/run.js` (283 pruebas), `tests/server.test.js` (19) y `tests/e2e.js` (18 comprobaciones en Chrome headless) + lint propio (`scripts/lint.js`); CI ejecuta `npm run check` (lint + tests + E2E) con Node 22.
- [x] Pantalla de salida, editor con resaltado de sintaxis, auto-altura y auto-sangría desbloqueable (nivel 6).
- [x] Pistas con programa completo cargable («Usar este código»).
- [x] Pestaña Guía: lección actual detallada, lecciones superadas, chuleta, símbolos y glosario.
- [x] RPG: nivel de jugador por XP con curva propia (100, 300, 600, 1000…), 8 títulos por nivel, 9 talentos únicos en 4 ramas comprables con puntos de talento, chispas por reto con XP en riesgo y «Reintentar».
- [x] Persistencia local (`localStorage`, versión 5, con migración desde v4 y v3) aislada en `js/core/storage.js`.
- [x] **Modo Granja (Fase 5)**: mundo 6x6 en canvas (`js/game/world.js`), 5 retos con API `poner/estado/pasar_turno/cosechar` (`js/game/farm.js`), retos únicos y deterministas, selector de modo en cabecera, XP/chispas/pistas compartidas y persistencia v6 (`modo` + `granja`).
- [x] **RPG (Fase 4)**: sonido sintetizado (`js/ui/sonido.js`, botón en cabecera), mapa de aventura por bloques temáticos (`js/ui/mapa.js`, pestaña Mapa) e insignias (`js/ui/insignias.js`, 9 logros).
- [x] **Backend de cuentas (Fase 3)**: servidor Node sin dependencias con capas (`http/`, `auth/`, `repositories/`, `services/`), registro/login/logout, sesiones con token (hash en servidor), contraseñas `scrypt`, validación/saneado del progreso, rate limit, estáticos seguros y cliente de sincronización en el frontend (`js/core/api.js`, `js/ui/auth.js`).
- [x] Arquitectura frontend modular por carpetas: `css/`, `js/core/`, `js/game/`, `js/ui/`, `server/`, `tests/`.
- [x] Publicado con GitHub Pages.
- [x] `js/world.js` (granja 6×6) reservado y desconectado para un modo futuro.

---

## Fase 1 — Ampliar el currículo de fundamentos

Objetivo: cubrir el resto de bases de programación sin salir de la pre-alfa.

- [x] **1.1 Operadores numéricos**: `//` (división entera), `%` (resto), `**` (potencia). Niveles 9 y 10 + talentos «División y resto» y «Potencias».
- [x] **1.2 Lógica**: `and`, `or`, `not`, comparaciones completas (`==`, `!=`, `>=`, `<=`). Nivel 11 + talento «Lógica»; `or` se practica en el reto mixto 23. `+=` (y `-=`, `*=`, `/=`, `//=`, `%=`) soportados en el intérprete y practicados en 23 y 24.
- [x] **1.3 Repetición indefinida**: `while`, `break`, `continue`. Niveles 13 y 14 + talentos «Bucle while» y «Saltos de bucle».
- [x] **1.4 Listas**: crear listas, índices (incluidos negativos), `len()`, recorrer listas con `for`. Niveles 15 y 16 + talentos «Listas» y «Recorridos».
- [x] **1.5 Funciones avanzadas**: varios parámetros, `str()`/`int()`, funciones que se llaman entre sí. Niveles 18–20 + jefe 21.
- [~] **1.6 Refuerzo**: tres «jefes» de bloque sin tiempo (nivel 12, El Autómata de las Operaciones; nivel 17, El Guardián de las Listas; nivel 21, El Hechicero de las Funciones). Faltan retos extra opcionales.
- [x] **1.7 Mapa de conceptos**: 6 bloques temáticos en la pestaña Mapa (`js/ui/mapa.js`) para los 24 niveles y mapa propio de Granja; IDs nuevos desde el 22 sin renumerar.
- [x] **1.8 Coherencia didáctica**: los 24 niveles (y los 5 retos de Granja) tienen historia, objetivo, explicación detallada en la Guía, ejemplo, pista con código + explicación; verificado por los tests de estructura y de variantes.

**Hecho cuando:** ~16–18 niveles, todos con lo mismo que los 8 actuales, y la Guía explica cada uno para principiantes.

---

## Fase 2 — Evaluación robusta, editor y tests

- [x] **2.1 Evaluación anti-trampa**: verificador con el AST del parser (no regex) — p. ej. nivel 1 exige una operación `+` y una `-`, no `print(12)`.
- [x] **2.2 Casos de prueba**: la salida se ejecuta y compara como en la plataforma, más comprobaciones de variables/valores clave (`hora`, `doble`, `frutas`, `equipo`, `numeros`, salida). **Casos ocultos**: `doble`, `area`, `cuadruple` y `total_con_iva` se invocan con argumentos distintos al ejemplo (no vale devolver el resultado fijo) y la granja exige el estado final exacto.
- [x] **2.3 Contrato de verificación** documentado en `js/levels.js`: `{ lineas, salida, entorno, codigo, ast }`.
- [x] **2.4 Editor**: línea del error resaltada en el resaltado, `Shift+Tab` para quitar sangría, deshacer nativo del navegador.
- [x] **2.5 Mensajes de error con pista**: `=` en vez de `==` en condiciones, paréntesis olvidados en llamadas, sangría inesperada, dos puntos olvidados, bucle infinito y recursión.
- [x] **2.6 Tests automatizados** en `tests/run.js` (Node, 114 pruebas) + GitHub Actions; flujo de UI verificado en headless.
- [x] **2.7 Autocompletado básico** como talento tardío (palabras clave, funciones del juego y nombres propios; solo completa palabras, no resuelve el ejercicio).
- [x] **2.8 Nota de alcance**: el intérprete asigna variables en el ámbito actual (como Python: asignar dentro de una función crea una local).

**Hecho cuando:** `node tests/run.js` corre en CI y una solución copiada a medias/hardcodeada no supera el nivel. ✅ (salvo 2.7, opcional)

---

## Fase 3 — Cuentas y progreso en servidor

- [x] **3.1 Stack**: Node puro (sin dependencias) + repositorio JSON con escritura atómica, diseñado para sustituirse por SQLite/Postgres sin tocar servicios.
- [x] **3.2 Autenticación**: usuario + contraseña (`scrypt` + sal), token de sesión aleatorio (30 días; solo se guarda su hash), login/registro/logout.
- [x] **3.3 Sincronización**: subir progreso al servidor, cargar al iniciar sesión, anónimo en local y al entrar gana el de más XP (se aplica remoto o se sube el local).
- [x] **3.4 Cliente**: `js/core/api.js` + `js/ui/auth.js` con diálogo de cuenta, estado de sesión, subida con debounce y modo local si no hay servidor.
- [x] **3.5 Seguridad mínima**: validación/saneado del progreso, límite de cuerpo (1 MB), rate limit en login/registro, estáticos restringidos a carpetas públicas, sin path traversal.
- [~] **3.6 Despliegue**: listo para publicar (`Dockerfile`, `docker-compose.yml`, `render.yaml`, `fly.toml`, apagado ordenado, `CULTIVA_API_BASE` para Pages + CORS) y **exportar/importar progreso** implementado. Falta ejecutar el despliegue en un hosting real.

**Hecho cuando:** el mismo jugador ve su XP y su código en dos dispositivos y el progreso sobrevive a borrar la caché.

---

## Fase 4 — RPG y motivación

- [~] **4.1 Talentos con habilidades jugables**: hechos Revisor, Cuaderno, Auto-sangría, Chispa extra, bonus de XP por rama/Mochila y **Autocompletado** (último del árbol). También tema claro/oscuro y mascota «Brote». Falta solo deshacer.
- [x] **4.2 Mapa de niveles/mundos**: pestaña Mapa con los 7 mundos y sus 111 misiones (bloqueo por nivel mínimo y por prueba final) y mapa propio del modo Granja (5 retos).
- [x] **4.3 Sonido y animaciones**: efectos sintetizados con Web Audio (exito, error, nivel, talento, insignia), botón Sonido sí/no persistido; transiciones suaves respetando `prefers-reduced-motion`.
- [x] **4.4 Insignias/logros**: 10 insignias (primer hechizo, practicante, coleccionista, 3 jefes de bloque, oráculo vencido, granjero, cosecha maestra, leyenda) con reclamo automático y panel en Talentos.
- [x] **4.6 Tema claro/oscuro y mascota**: botón Tema persistido (`data-theme="light"`), mascota «Brote» con mensajes según el evento y consola redundante eliminada.
- [x] **4.5 Balance**: XP por dificultad (40/70/110/200, 14 415 XP base), 111 misiones únicas y compuertas de nivel por mundo (1/3/4/5/6/7/8) para practicar antes de avanzar.

**Hecho cuando:** existen al menos 3 habilidades desbloqueables que se usan de verdad dentro del juego.

---

## Fase 5 — Modo granja (futuro dentro de la pre-alfa)

- [x] **5.1 Reconectar `js/game/world.js`** como modo escenario, reutilizando editor, consola y pistas.
- [x] **5.2 API de la granja**: `poner(x, y, tipo)`, `estado(x, y)`, `pasar_turno()`, `cosechar(x, y)` inyectada solo en los retos de este modo.
- [x] **5.3 Niveles del modo**: 5 retos (tierra, siembra y riego, turnos y cosecha, granja automática con bucles y jefe de 4 parcelas).
- [x] **5.4 Selector de modo** (Fundamentos / Granja) en la cabecera y persistencia separada (`modo` + `granja` en v5).

**Hecho cuando:** el modo granja se juega de principio a fin sin tocar el modo fundamentos. ✅

---

## Fase 6 — Pulido técnico y publicación

- [~] **6.1 Accesibilidad**: pestañas con flechas/`Home`/`End` (`role="tablist"`), `Esc` sale del editor, diálogo nativo, foco visible y `prefers-reduced-motion`. Falta revisión con lector de pantalla real.
- [~] **6.2 Móvil**: inputs a 16 px (sin zoom iOS), objetivos táctiles 44 px, pestañas con scroll horizontal, botones a ancho completo y **botón Ejecutar flotante** (≤900 px, solo en Jugar). Verificado con emulación móvil; falta probar en dispositivo físico.
- [x] **6.3 PWA/offline**: `manifest.webmanifest`, iconos 192/512 + SVG (`scripts/generate-icons.js`), service worker `sw.js` (precache del shell, navegación red-primero con respaldo en caché, API nunca se cachea) registrado en https/localhost.
- [x] **6.4 Licencia**: MIT añadida (`LICENSE`).
- [x] **6.5 Repo**: `CONTRIBUTING.md`, `og:`/`theme-color`/favicon, estructura documentada; plantilla de issues pendiente.
- [x] **6.6 ADR de lenguaje**: `docs/adr/0001-interprete-propio.md` (mantener intérprete propio en pre-alfa, revisar en beta).
- [~] **6.7 Rendimiento**: sin fuentes externas ni dependencias; iconos ligeros (0.9 KB / 3.4 KB) y shell pequeño. Falta medir en conexión lenta.
- [x] **6.8 Calidad**: refactor de `app.js` (extraídos `js/ui/granja.js` y `js/core/revisor.js`), lint propio (`scripts/lint.js`) y E2E en Chrome headless dentro de CI.

**Hecho cuando:** accesible por teclado, jugable en móvil, instalable/offline y con licencia. ✅ (offline, licencia y teclado verificados; móvil físico y lector de pantalla pendientes de prueba real)

---

## Fuera de pre-alfa (beta o después)

- `class`, `try/except`, f-strings, expresiones multilínea, diccionarios.
- Cuentas sociales, foros, retos entre usuarios.
- Backend escalado y analítica.
- Traducción de la interfaz a otros idiomas.

---

## Priorización propuesta

| Orden | Fase | Valor para el jugador | Esfuerzo | Depende de |
|---|---|---|---|---|
| 1 | Fase 1 (currículo) | Alto | Medio | — |
| 2 | Fase 2 (evaluación + tests) | Alto | Medio | Fase 1 |
| 3 | Fase 4.1 (habilidades RPG) | Medio | Bajo | Fase 1 |
| 4 | Fase 3 (cuentas) | Alto | Alto | — |
| 5 | Fase 5 (modo granja) | Medio | Medio | Fase 1 |
| 6 | Fase 6 (pulido) | Medio | Bajo/Medio | transversal |

---

## Sprint sugerido para empezar (2–3 iteraciones)

1. **Iteración A — Operadores y lógica** ✅ *completada* (niveles 9–12): `//`, `%` y `**`; `and`/`or`/`not` y comparaciones; primer jefe de bloque con mezcla de operaciones y lógica.
2. **Iteración B — Control y listas** ✅ *completada* (niveles 13–17): `while`, `break`/`continue`; listas, índices y `len()`; recorrer listas con `for`; jefe de bloque de control.
3. **Iteración C — Evaluación y tests** ✅ *completada*: AST, mensajes con pista, línea de error resaltada, `Shift+Tab`, 123 tests y CI.
4. **Iteración D — Progresión y talentos** ✅ *completada*: nivel de jugador por XP con curva propia, puntos de talento, 9 talentos únicos en 4 ramas, chispas con XP en riesgo, Revisor y Cuaderno, persistencia v3.
5. **Iteración E — Funciones avanzadas** ✅ *completada* (niveles 18–21): varios parámetros, funciones que llaman a funciones, `str()`/`int()` y jefe de bloque de funciones.
6. **Fase 3 — Cuentas y backend** ✅ *completada en local*: servidor Node modular, registro/login, sincronización y modo local. **Siguiente:** Fase 6 — pulido (accesibilidad, móvil real, PWA/offline, LICENSE) y desplegar el backend.

Después: Fase 3 (backend) para abrir a usuarios reales.

---

## Riesgos y decisiones abiertas

- **Frescura vs. evaluación**: exigir el «cómo» (operaciones reales) puede rechazar soluciones válidas; hay que definir qué se comprueba exactamente por nivel.
- **Stack del backend** y forma de autenticación (correo/contraseña, enlace mágico, OAuth).
- **Licencia** (MIT propuesta) y política de contribuciones.
- **Lenguaje real**: migrar a Python/Pyodide o quedarse con el intérprete propio.
- **Sangría en móvil**: los espacios son incómodos en pantallas táctiles; valorar inserción de bloques guiada.
- **Alcance del modo granja**: no debe retrasar cuentas ni el currículo.

---

## Definición de «pre-alfa terminada»

- [x] 16–18 niveles de fundamentos con explicación, ejemplo, pista y verificación estricta (hay 21).
- [x] Tests automatizados en CI (283 núcleo + 19 servidor + 18 E2E) y lint sin dependencias.
- [x] Cuentas con progreso sincronizado (implementado y probado en local; falta desplegar el backend).
- [x] Modo granja jugable (5 retos con canvas).
- [x] Al menos 3 habilidades RPG usables (Revisor, Cuaderno, Auto-sangría, Chispa extra, bonos de XP).
- [x] Offline/instalable (PWA) y jugable por teclado; [~] falta probar en móvil físico.
- [x] Licencia MIT y README/CONTRIBUTING cerrados.
