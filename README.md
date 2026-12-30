# CultivaCódigo — Pre-alfa

RPG gratuito y para todo público para aprender los fundamentos de la programación cultivando un mundo 2D.

## Cómo jugar

Sin build ni dependencias. Abre `index.html` en el navegador o sirve la carpeta:

```bash
python -m http.server 8000
# http://localhost:8000
```

## Qué incluye esta pre-alfa

- **5 niveles** con progresión:
  1. Funciones (`def`)
  2. Parámetros (`def tierra(x, y)`)
  3. Condicionales (`if / elif / else`)
  4. Bucles (`for / range`)
  5. Estado, turnos y cosecha (`pasar_turno`, `cosechar`)
- **Intérprete propio** de un subconjunto de Python (`js/interpreter.js`): sin dependencias externas, con límite de instrucciones (anti bucles infinitos) y errores amigables en español con línea.
- **Keywords nativos en inglés** (`def`, `if`, `elif`, `else`, `for`, `in`, `while`, `return`…), resaltados en el editor (keywords azul, textos verde, números naranja, comentarios gris). Los identificadores del juego y del jugador van en español (`poner`, `estado`, `tierra`, `plantar`…).
- **`poner`, `estado`, `pasar_turno`, `cosechar` no son funciones de Python**: son la API del mundo (los «hechizos base» que el juego presta, como una librería).
- **Pistas con solución cargable**: la primera pista de cada nivel muestra un programa completo con botón «Usar este código» (reemplaza el editor); la segunda explica el porqué. Incluye guía de teclado para `( ) " , : #`.
- **Sangría automática desbloqueable**: el nivel 1 se resuelve colocando los 4 espacios a mano (se aprende la sangría); al superarlo se desbloquea el talento «Sangría automática», que añade un botón en el editor para auto-indentar tras `:` al pulsar Enter.
- **Mundo 2D** en canvas 6×6 con 7 estados: vacío, tierra, agua, semilla, brote, planta, fruto.
- **RPG**: XP, rangos, y árbol de talentos (cada nivel desbloquea un concepto).
- **Persistencia** en `localStorage` (progreso, nivel actual y código por nivel), aislada en `js/storage.js` con punto de integración para backend.

## Estructura

```
index.html          Vista única accesible
css/styles.css      Tokens, layout responsive y componentes
js/interpreter.js   Lexer + parser + evaluador (Python-lite)
js/world.js         Simulación del mundo + render canvas
js/levels.js        Niveles, verificación de objetivos y rangos
js/storage.js       Persistencia (localStorage → backend futuro)
js/app.js           Estado, UI, editor, consola, talentos
```

## API del mundo (hechizos base)

> En la interfaz se muestran como «Hechizos base del mundo»; técnicamente son las funciones que `crearBuiltinsMundo()` (en `js/app.js`) inyecta en el intérprete y que delegan en `Mundo` (`js/world.js`).

| Llamada | Efecto |
|---|---|
| `poner(x, y, tipo)` | Coloca `"tierra"`, `"agua"` o `"semilla"` (solo sobre tierra). |
| `estado(x, y)` | Devuelve el contenido de la celda. |
| `pasar_turno()` | Avanza un turno; las plantas crecen si tienen agua al lado. |
| `cosechar(x, y)` | Recoge un `"fruto"` y devuelve `True`; deja tierra. |

## Próximos pasos

- Cuentas y progreso en servidor (backend + base de datos).
- Más niveles: `while`, listas, funciones que devuelven valores, `class`.
- Migración a un lenguaje real (JS o Python) como decisión futura de diseño.
- Animaciones de crecimiento por turnos y sonido.

Proyecto gratuito y abierto.
