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

- **17 niveles** con progresión de fundamentos:
  1. Operaciones básicas (`print`, `+`, `-`)
  2. Orden de las operaciones (`*` y paréntesis)
  3. Hola, mundo (textos entre comillas y concatenación con `+`)
  4. Variables (guardar y reutilizar un texto)
  5. Variables en acción (dos variables numéricas y una expresión)
  6. Condicionales (`if / elif / else` y sangría)
  7. Funciones (`def`, parámetros, `return`)
  8. Bucles (`for`, `range`)
  9. División entera y resto (`//`, `%`)
  10. Potencias (`**`)
  11. Lógica (`and`, `or`, `not` y comparaciones)
  12. Jefe de bloque: El Autómata de las Operaciones (mezcla de todo lo anterior)
  13. Bucle `while` (cuenta atrás)
  14. `break` y `continue`
  15. Listas, índices y `len()`
  16. Recorrer listas con `for`
  17. Jefe de bloque: El Guardián de las Listas (listas + `for`/`while` + condiciones)
- **Evaluación por salida + AST**: la «pantalla» compara la salida con la esperada y, además, el verificador inspecciona el **árbol sintáctico** del programa para exigir el «cómo» sin regex: operaciones reales (`+`, `-`, `*`, paréntesis, `//`, `%`, `**`), variables, `if`/`for`/`while`/`break`/`continue`, listas/índices, `and`/`not` y `return`.
- **Intérprete propio** de un subconjunto de Python (`js/interpreter.js`): sin dependencias externas, con límite de instrucciones (anti bucles infinitos) y errores amigables en español con línea.
- **Keywords nativos en inglés** (`def`, `if`, `elif`, `else`, `for`, `in`, `while`, `return`…), resaltados en el editor (keywords azul, textos verde, números naranja, comentarios gris).
- **Pestaña «Guía»**: explicaciones paso a paso del concepto actual (pensadas para quien no conoce nada), lecciones ya superadas para repasar, chuleta de Python, guía de símbolos del teclado `( ) " , : #` y glosario rápido (programa, sangría, bloque, error de sintaxis…). La tarjeta de misión queda solo con historia, objetivo, salida esperada y pistas.
- **Pistas con solución cargable**: la primera pista de cada nivel trae un programa completo con botón «Usar este código» (reemplaza el editor); la segunda explica el porqué.
- **Sangría automática desbloqueable**: se aprende a poner los 4 espacios a mano en el nivel 6 y, al superarlo, se desbloquea el talento «Sangría automática» (botón en la barra del editor para auto-indentar tras `:`).
- **RPG**: XP por nivel (total 4025), 10 rangos (Aprendiz → Eterno del Código) y árbol de 18 talentos.
- **Persistencia** en `localStorage` (progreso, nivel actual y código por nivel), aislada en `js/storage.js` con punto de integración para backend.

## Tests

```bash
node tests/run.js   # o: npm test
```

123 pruebas en Node sin dependencias: intérprete (operaciones, control, funciones, listas, errores con pista), estructura de los 17 niveles, pistas/ejemplos que resuelven, soluciones alternativas válidas y trampas que deben fallar. Se ejecutan en GitHub Actions (`.github/workflows/tests.yml`) en cada push a `main`.

## Estructura

```
index.html          Vista única accesible
css/styles.css      Tokens, layout responsive y componentes
js/interpreter.js   Lexer + parser + evaluador (Python-lite) y salida normalizada
js/levels.js        Niveles, verificación de objetivos, rangos y talentos
js/storage.js       Persistencia (localStorage → backend futuro)
js/app.js           Estado, UI, editor, consola, pantalla y talentos
js/world.js         (Reservado) mundo de granja 6x6 en canvas para un modo futuro
tests/run.js        Tests en Node (intérprete, niveles, trampas)
.github/workflows/  CI que ejecuta los tests en cada push
```

## Nota sobre el modo granja

La granja (`poner`, `estado`, `pasar_turno`, `cosechar` y el canvas de `js/world.js`) era la primera versión de la pre-alfa. Queda **reservada para una implementación futura** como modo dentro del RPG; no se carga en la versión actual.

## Plan de desarrollo

Todo lo que falta para cerrar la pre-alfa (currículo, evaluación, cuentas, RPG, modo granja y pulido) está en [`ROADMAP.md`](ROADMAP.md).

## Próximos pasos

- Cuentas y progreso en servidor (backend + base de datos).
- Más niveles: listas, `while`, funciones con varios parámetros, `class`.
- Modo granja como escenario aparte usando `js/world.js`.
- Migración a un lenguaje real (JS o Python) como decisión futura de diseño.

Proyecto gratuito y abierto.
