# ADR 0001 — Intérprete propio Python-lite en lugar de Python real (Pyodide)

- **Estado:** aceptada (pre-alfa)
- **Fecha:** 2026-12
- **Contexto:** el juego enseña fundamentos con sintaxis Python nativa (`def`, `if/elif/else`, `for`, `while`, `return`, `class` a futuro) sin instalar nada y funcionando en GitHub Pages e incluso abriendo `index.html` desde el disco.

## Decisión

Mantener un **intérprete propio** (`js/core/interpreter.js`, lexer + parser + evaluador para un subconjunto de Python) durante la pre-alfa y revisar la decisión antes de la beta.

## Alternativas consideradas

| Opción | Pros | Contras |
|---|---|---|
| **Intérprete propio** (elegida) | ~30 KB, sin red, funciona en `file://` y Pages, control total de errores en español con línea, límite de instrucciones anti-bucles infinitos, ejecución síncrona sin Web Worker | Solo soporta el subconjunto implementado; hay que mantenerlo |
| **Pyodide** (CPython en WASM) | Python real completo | ~10–20 MB de descarga inicial, arranque lento, requiere servir por HTTP (no `file://`), errores nativos en inglés, más difícil de aislar |
| **Skulpt** | Python en JS, más ligero que Pyodide | Dependencia externa, mantenimiento irregular, poco control sobre los errores |
| **Lenguaje propio inventado** | Más simple de implementar | Contradice el objetivo de enseñar sintaxis real |

## Consecuencias

- Lo que se enseña es Python real en sintaxis y semántica (palabras clave nativas, `//`, `**`, `and/or/not`, listas con índices negativos, parámetros, `return`, ámbito local en funciones…), pero solo el subconjunto soportado por el intérprete.
- No están soportados todavía: `class`, `try/except`, f-strings, `+=`, diccionarios, expresiones multilínea, `import`.
- El límite de 30 000 instrucciones convierte los bucles infinitos en un error amable.
- Las variantes de cada nivel se ejecutan en milisegundos, lo que permite 21 niveles × N variantes y tests en Node sin navegador.
- **Revisar en beta**: si el juego crece hacia Python completo, evaluar migrar a Pyodide (idealmente solo en niveles avanzados) o ampliar el intérprete. Antes de migrar, el curso debe cubrir el subconjunto actual al 100 %.
