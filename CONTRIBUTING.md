# Cómo contribuir a CultivaCódigo

¡Gracias por querer ayudar! El proyecto es gratuito y abierto (licencia MIT).

## Entorno

No hay dependencias externas ni paso de build. Solo necesitas **Node 18+** para tests/servidor y un navegador moderno.

```bash
npm test        # 126 tests de núcleo + 18 de servidor
npm start       # web + API de cuentas en http://localhost:3000
```

También puedes abrir `index.html` directamente (modo local sin cuentas).

## Estructura

```
css/      tokens · base · layout · components · views · responsive
js/core/  interpreter · storage · api
js/game/  levels (21 niveles y variantes) · progression · world (reservado)
js/ui/    highlight · editor · auth · pwa · app
server/   http/ · auth/ · repositories/ · services/  (API de cuentas, Node puro)
tests/    run.js · server.test.js
```

Cada módulo del navegador es un IIFE que expone un único objeto global (`CultivaHighlight`, `CultivaEditor`, `CultivaAuth`, `Interpreter`, `Progresion`, `Progreso`, `CultivaApi`).

## Convenciones

- JavaScript vanilla, sin frameworks ni dependencias de ejecución.
- Textos visibles y mensajes de error **en español**; palabras clave de Python en inglés (`def`, `if`, `for`…).
- Comentarios y docstrings en Español Técnico Profesional.
- Commits en **Conventional Commits** (`feat:`, `fix:`, `refactor:`, `docs:`, `test:`), en español.
- No uses `innerHTML` con datos del usuario: construye DOM con `textContent`.

## Añadir un nivel

1. En `js/game/levels.js`, añade un objeto al array `NIVELES` con: `id`, `titulo`, `concepto`, `etiqueta`, `xp`, `rama` (`manos|mente|ritmo|voz`), `explicacion` (4+ párrafos para principiantes) y `generar(semilla)`.
2. `generar(semilla)` debe usar `crearRng(semilla)` para producir un ejercicio **determinista** y devolver: `semilla`, `datos`, `historia`, `objetivoTexto`, `esperado`, `pistas` (2+, la primera con `codigo`), `codigoInicial`, `ejemplo` y `verificar(ctx)`.
3. `verificar(ctx)` recibe `{ lineas, salida, entorno, codigo, ast }`: compara salida con `compararSalida` y exige el «cómo» con los helpers de AST (`astTiene`, `astTieneBinaria`, `astTieneComparacion`) y el entorno.
4. Añade la trampa correspondiente en `tests/run.js` y ejecuta `npm test`.
5. Si cambias el shell (archivos en `css/`, `js/` o `index.html`), sube `VERSION` en `sw.js` y añade los archivos nuevos a `RECURSOS`.

## Añadir un talento

En `js/game/progression.js` (`TALENTOS`): `id`, `rama`, `nombre`, `runa`, `coste` (1–2), `descripcion`. Si afecta la XP, impleméntalo en `calcularRecompensa`; si es una habilidad de UI (como Revisor o Cuaderno), en `js/ui/app.js`.

## Servidor de cuentas

- Capas: `http/` (router/utilidades/errores), `auth/` (scrypt/tokens), `repositories/` (jsonStore atómico + repos), `services/` (lógica y validación).
- Los datos locales van a `server/data/db.json` (ignorado por git).
- El repositorio JSON es intercambiable por una base de datos real sin tocar los servicios.
- Cualquier cambio en la API debe tener su prueba en `tests/server.test.js`.

## Reportar problemas / proponer cambios

Abre un issue con: qué intentabas hacer, qué pasó, navegador/sistema y, si aplica, el código que estabas probando en un nivel.
