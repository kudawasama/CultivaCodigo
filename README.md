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

- **21 niveles** con progresión de fundamentos:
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
  18. Funciones con varios parámetros (`def area(base, altura)`)
  19. Funciones que llaman a funciones (`doble(doble(n))`)
  20. Convertir tipos: `str()` e `int()`
  21. Jefe de bloque: El Hechicero de las Funciones (función con dos parámetros + `//` + `str()`)
- **Evaluación por salida + AST**: la «pantalla» compara la salida con la esperada y, además, el verificador inspecciona el **árbol sintáctico** del programa para exigir el «cómo» sin regex: operaciones reales (`+`, `-`, `*`, paréntesis, `//`, `%`, `**`), variables, `if`/`for`/`while`/`break`/`continue`, listas/índices, `and`/`not`, funciones con parámetros, `return` y llamadas a `str()`/`int()`.
- **Intérprete propio** de un subconjunto de Python (`js/interpreter.js`): sin dependencias externas, con límite de instrucciones (anti bucles infinitos) y errores amigables en español con línea.
- **Keywords nativos en inglés** (`def`, `if`, `elif`, `else`, `for`, `in`, `while`, `return`…), resaltados en el editor (keywords azul, textos verde, números naranja, comentarios gris).
- **Pestaña «Guía»**: explicaciones paso a paso del concepto actual (pensadas para quien no conoce nada), lecciones ya superadas para repasar, chuleta de Python, guía de símbolos del teclado `( ) " , : #` y glosario rápido (programa, sangría, bloque, error de sintaxis…). La tarjeta de misión queda solo con historia, objetivo, salida esperada y pistas.
- **Ejercicios aleatorios por nivel (infinitos)**: cada concepto genera variantes con otros números, nombres, listas u horas (deterministas por semilla). Botón «Otro ejercicio de este nivel» en la misión y en el resultado; el botón de nivel ya superado también sortea una variante nueva.
- **Regla de XP por ejercicio**: resolver el **mismo ejercicio con el mismo código** no vuelve a dar XP; si **cambias el código** (y sigue siendo correcto) o pides **otro ejercicio**, vuelves a ganar XP. El registro guarda por ejercicio la mejor marca y el último código que dio XP.
- **Pistas con solución cargable**: la primera pista de cada nivel trae un programa completo con botón «Usar este código» (reemplaza el editor); la segunda explica el porqué.
- **Progresión por experiencia (no por ejercicio)**: cada ejercicio da XP base (50–500) y el **nivel de jugador** sube con una curva propia (100, 300, 600, 1000, 1500… XP). Títulos por nivel: Aprendiz, Iniciado, Conjurador, Tejedor de Lógica, Arquitecto del Código, Sabio de Operadores, Maestro del Código, Leyenda del Código.
- **Chispas y XP en riesgo (ganar/perder)**: cada reto empieza con 3 chispas (4 con el talento «Chispa extra»). Cada ejecución fallida gasta una y reduce la XP en juego (×1.00 → ×0.83 → ×0.67 → ×0.50). Sin chispas se pulsa «Reintentar»: recuperas las chispas pero la XP del reto queda a la mitad. Repetir un reto superado solo paga si mejoras tu marca.
- **Puntos de talento y árbol único**: cada nivel de jugador da 1 punto para comprar talentos únicos (9 en 4 ramas: Manos, Mente, Ritmo, Voz): bonus de XP por rama, Mochila, **Revisor** (detecta despistes antes de ejecutar sin gastar chispa), **Chispa extra**, **Auto-sangría** (auto-indentado tras `:`), **Cuaderno** (pista extra con consejo y ejemplo)… Los talentos no se repiten y no alcanzan los puntos para comprarlos todos.
- **Persistencia** en `localStorage` (versión 4: XP, completados, talentos comprados, variante por nivel, registro por ejercicio, código por nivel; migra desde v3), aislada en `js/storage.js` con punto de integración para backend.

## Tests

```bash
node tests/run.js   # o: npm test
```

126 pruebas en Node sin dependencias: intérprete (operaciones, control, funciones, listas, errores con pista), progresión (curva de XP, puntos, chispas, recompensas, talentos, registro de ejercicios), 21 niveles × 8 variantes aleatorias (pista y ejemplo resuelven, la salida cambia entre variantes) y trampas/soluciones alternativas. Se ejecutan en GitHub Actions (`.github/workflows/tests.yml`) en cada push a `main`.

## Estructura

```
index.html          Vista única accesible
css/styles.css      Tokens, layout responsive y componentes
js/interpreter.js   Lexer + parser + evaluador (Python-lite) y salida normalizada
js/levels.js        Niveles y verificación de objetivos (con AST)
js/progress.js      Curva de XP, títulos, talentos y cálculo de recompensa (XP en riesgo)
js/storage.js       Persistencia v3 (localStorage → backend futuro)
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
