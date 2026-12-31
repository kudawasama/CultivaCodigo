/*
 * CultivaCódigo — Niveles de la pre-alfa (fundamentos de programación).
 *
 * Cada nivel representa un CONCEPTO y genera EJERCICIOS ALEATORIOS (variantes)
 * a partir de una semilla: `nivel.generar(semilla)` devuelve el ejercicio:
 *   { semilla, historia, objetivoTexto, esperado, pistas, codigoInicial, ejemplo, verificar, datos }
 *
 * Contrato del verificador: `verificar(ctx)` recibe
 *   ctx = { lineas, salida, entorno, codigo, ast }
 * - lineas: salida normalizada de print() (una entrada por línea)
 * - entorno: Entorno global de ejecución (variables y funciones definidas)
 * - codigo: texto escrito por el jugador (solo para mensajes)
 * - ast: árbol sintáctico del programa (para comprobar el «cómo» sin regex)
 */
(function (global) {
  'use strict';

  const NOMBRES_BASE = new Set(['print', 'range', 'len', 'str', 'int']);

  /* ===== Generador pseudoaleatorio determinista (Mulberry32) ===== */

  function crearRng(semilla) {
    let estado = (Number(semilla) >>> 0) || 1;
    function siguiente() {
      estado |= 0;
      estado = (estado + 0x6D2B79F5) | 0;
      let t = Math.imul(estado ^ (estado >>> 15), 1 | estado);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    const rng = () => siguiente();
    rng.entero = (min, max) => min + Math.floor(siguiente() * (max - min + 1));
    rng.elegir = (lista) => lista[Math.floor(siguiente() * lista.length)];
    rng.varios = (lista, cantidad) => {
      const copia = lista.slice();
      const salida = [];
      for (let i = 0; i < cantidad && copia.length > 0; i++) {
        const indice = Math.floor(siguiente() * copia.length);
        salida.push(copia.splice(indice, 1)[0]);
      }
      return salida;
    };
    return rng;
  }

  /* ===== Utilidades de verificación ===== */

  function compararSalida(lineas, esperado) {
    const igual = lineas.length === esperado.length && lineas.every((linea, i) => linea === esperado[i]);
    if (igual) return { ok: true };
    const mostrado = lineas.length ? lineas.map((l) => `«${l}»`).join(', ') : 'nada';
    const querido = esperado.map((l) => `«${l}»`).join(', ');
    return { ok: false, detalle: `Tu programa mostró ${mostrado}, pero se esperaba ${querido}.` };
  }

  function contarVariables(entorno) {
    let total = 0;
    for (const [nombre, valor] of entorno.variables) {
      if (NOMBRES_BASE.has(nombre)) continue;
      if (global.Interpreter.esFuncion(valor)) continue;
      total++;
    }
    return total;
  }

  /** Prueba la función del jugador con argumentos ocultos (no solo con el ejemplo). */
  function probarFuncion(entorno, nombre, casos) {
    const funcion = entorno.obtener(nombre);
    if (!global.Interpreter.esFuncion(funcion)) {
      return { ok: false, detalle: `Falta la función ${nombre}().` };
    }
    for (const caso of casos) {
      let resultado;
      try {
        resultado = global.Interpreter.invocar(funcion, caso.args);
      } catch (error) {
        return {
          ok: false,
          detalle: `Al llamar a ${nombre}(${caso.args.join(', ')}) tu función falló: ${error.message}`,
        };
      }
      if (resultado !== caso.esperado) {
        const mostrado = global.Interpreter.formatear(resultado);
        const querido = global.Interpreter.formatear(caso.esperado);
        return {
          ok: false,
          detalle: `Con ${nombre}(${caso.args.join(', ')}) se esperaba ${querido} y tu función devolvió ${mostrado}. Debe funcionar para cualquier valor, no solo para el del ejemplo.`,
        };
      }
    }
    return { ok: true };
  }

  /* ===== Utilidades para inspeccionar el AST ===== */

  function recorrerAST(nodo, visitar) {
    if (!nodo) return;
    if (Array.isArray(nodo)) {
      for (const item of nodo) recorrerAST(item, visitar);
      return;
    }
    if (typeof nodo !== 'object') return;
    if (typeof nodo.tipo === 'string') visitar(nodo);
    for (const clave of Object.keys(nodo)) {
      if (clave === 'tipo' || clave === 'linea') continue;
      recorrerAST(nodo[clave], visitar);
    }
  }

  function astTiene(ast, condicion) {
    let encontrado = false;
    recorrerAST(ast, (nodo) => {
      if (!encontrado && condicion(nodo)) encontrado = true;
    });
    return encontrado;
  }

  function astTieneBinaria(ast, op) {
    return astTiene(ast, (nodo) => nodo.tipo === 'Binaria' && nodo.op === op);
  }

  function astTieneComparacion(ast, op) {
    return astTiene(ast, (nodo) => nodo.tipo === 'Comparacion' && nodo.op === op);
  }

  const NUMERICO = /^-?\d+(\.\d+)?$/;

  /* ===== Niveles ===== */

  const NIVELES = [
    {
      id: 1,
      titulo: 'Operaciones básicas',
      concepto: 'Operaciones',
      etiqueta: 'print(7 + 5)',
      xp: 50,
      rama: 'manos',
      explicacion: [
        'Un programa es una lista de órdenes que la computadora ejecuta en orden: primero la línea 1, luego la 2, y así hacia abajo.',
        'print(...) significa «imprime»: muestra en la pantalla lo que pongas dentro de los paréntesis. Es la forma de ver lo que tu programa calcula. Por ejemplo, print(2 + 2) muestra 4.',
        'Los números se escriben tal cual: 7, 5, 10. No llevan comillas, porque las comillas son solo para los textos.',
        'Las operaciones funcionan como en matemáticas: + suma, - resta, * multiplica (con asterisco, no con la letra equis) y / divide.',
        'Para cada reto escribirás una línea de print(...) por cada resultado que quieras mostrar. Cada print(...) muestra su resultado en una línea nueva de la pantalla.',
      ],
      generar(semilla) {
        const rng = crearRng(semilla);
        const a = rng.entero(4, 19);
        const b = rng.entero(2, 9);
        const c = rng.entero(10, 25);
        const d = rng.entero(2, Math.min(9, c - 1));
        const suma = a + b;
        const resta = c - d;
        const esperado = [String(suma), String(resta)];
        const codigo = `print(${a} + ${b})\nprint(${c} - ${d})`;
        return {
          semilla,
          datos: { a, b, c, d },
          historia: `Bienvenido, aprendiz. Tu primer hechizo es ordenar al oráculo que calcule. Escribe un programa que muestre en pantalla el resultado de ${a} + ${b} y el de ${c} - ${d}.`,
          objetivoTexto: `La pantalla debe mostrar ${suma} y ${resta}, cada número en una línea.`,
          esperado,
          pistas: [
            { texto: 'Así se resuelve: cada print(...) muestra una línea con el resultado de su operación.', codigo },
            { texto: 'Prueba a cambiar los números y ejecutar: la pantalla mostrará el resultado nuevo. La coma de los decimales en programación se escribe con punto (3.5), no con coma.' },
          ],
          codigoInicial: `# Muestra el resultado de ${a} + ${b} y el de ${c} - ${d}, uno por línea.\n# Usa print(...), por ejemplo: print(2 + 2)\n`,
          ejemplo: codigo,
          verificar(ctx) {
            const salida = compararSalida(ctx.lineas, esperado);
            if (!salida.ok) return salida;
            if (!astTieneBinaria(ctx.ast, '+') || !astTieneBinaria(ctx.ast, '-')) {
              return { ok: false, detalle: 'La salida es correcta, pero este reto pide calcular las operaciones: usa + y - dentro de print(...), no escribas el resultado a mano.' };
            }
            return { ok: true };
          },
        };
      },
    },

    {
      id: 2,
      titulo: 'El orden de las operaciones',
      concepto: 'Operaciones y paréntesis',
      etiqueta: '2 + 3 * 4',
      xp: 75,
      rama: 'manos',
      explicacion: [
        'Cuando una operación tiene varias partes, la computadora sigue el mismo orden que aprendiste en matemáticas: primero multiplicaciones y divisiones, después sumas y restas, y siempre de izquierda a derecha.',
        'Por eso 2 + 3 * 4 da 14 y no 20: primero se hace 3 * 4 (que es 12) y luego 2 + 12.',
        'Si quieres cambiar ese orden, usa paréntesis ( y ). Lo que está dentro de los paréntesis se calcula antes que todo lo demás: (2 + 3) * 4 da 20 porque primero 2 + 3 = 5 y después 5 * 4 = 20.',
        'Cuidado con no confundir dos cosas: los paréntesis de print(...) son los de la función, y los que van dentro de la operación son los que agrupan. En print((2 + 3) * 4) hay dos pares, uno dentro del otro.',
      ],
      generar(semilla) {
        const rng = crearRng(semilla);
        const a = rng.entero(2, 9);
        const b = rng.entero(2, 9);
        const c = rng.entero(2, 9);
        const sinParentesis = a + b * c;
        const conParentesis = (a + b) * c;
        const esperado = [String(sinParentesis), String(conParentesis)];
        const codigo = `print(${a} + ${b} * ${c})\nprint((${a} + ${b}) * ${c})`;
        return {
          semilla,
          datos: { a, b, c },
          historia: `El oráculo mezcla operaciones. Demuestra que controlas el orden: primero muestra el resultado de ${a} + ${b} * ${c} y después el de (${a} + ${b}) * ${c}.`,
          objetivoTexto: `La pantalla debe mostrar ${sinParentesis} y ${conParentesis}, en ese orden.`,
          esperado,
          pistas: [
            { texto: 'Solución: la primera línea calcula primero la multiplicación; la segunda usa paréntesis para sumar antes.', codigo },
            { texto: `Sin paréntesis: ${a} + ${b} * ${c} = ${a} + ${b * c} = ${sinParentesis}. Con paréntesis: (${a} + ${b}) * ${c} = ${a + b} * ${c} = ${conParentesis}.` },
          ],
          codigoInicial: `# Muestra primero ${a} + ${b} * ${c} y después (${a} + ${b}) * ${c}.\n`,
          ejemplo: codigo,
          verificar(ctx) {
            const salida = compararSalida(ctx.lineas, esperado);
            if (!salida.ok) return salida;
            if (!astTieneBinaria(ctx.ast, '*')) {
              return { ok: false, detalle: 'Debes usar la multiplicación * para el primer cálculo.' };
            }
            const agrupado = astTiene(ctx.ast, (nodo) => nodo.tipo === 'Binaria' && nodo.op === '*'
              && nodo.izq && nodo.izq.tipo === 'Binaria' && nodo.izq.op === '+');
            if (!agrupado) {
              return { ok: false, detalle: `El segundo cálculo debe sumar primero dentro de paréntesis: (${a} + ${b}) * ${c}.` };
            }
            return { ok: true };
          },
        };
      },
    },

    {
      id: 3,
      titulo: 'Hola, mundo',
      concepto: 'Textos (strings)',
      etiqueta: '" "',
      xp: 100,
      rama: 'voz',
      explicacion: [
        'Un texto (también llamado string o cadena) es cualquier secuencia de letras, espacios y signos. Para que la computadora sepa que es un texto y no un nombre de variable, se escribe entre comillas: "Hola".',
        'Las comillas pueden ser dobles (" ") o simples (\' \'), pero deben abrir y cerrar el texto. Las comillas no se ven en la pantalla: solo marcan dónde empieza y termina el texto.',
        'El signo + sirve para dos cosas: sumar números y unir textos. Si juntas dos textos con +, los pega uno detrás del otro: "Hola, " + "mundo" produce "Hola, mundo".',
        'A este primer programa se le llama «Hola, mundo» y es tradición en la programación. Fíjate en el espacio después de la coma dentro de las comillas: si lo olvidas, todo queda pegado.',
      ],
      generar(semilla) {
        const rng = crearRng(semilla);
        const parejas = [
          ['Hola, ', 'mundo'],
          ['Hola, ', 'aprendiz'],
          ['Bienvenido, ', 'héroe'],
          ['Buenos días, ', 'mundo'],
          ['Saludos, ', 'oráculo'],
          ['Hola, ', 'programador'],
        ];
        const [izquierda, derecha] = rng.elegir(parejas);
        const frase = izquierda + derecha;
        const esperado = [frase];
        const codigo = `print("${izquierda}" + "${derecha}")`;
        return {
          semilla,
          datos: { frase, izquierda, derecha },
          historia: `Todo RPG empieza con un saludo. Haz que la pantalla muestre exactamente: ${frase}`,
          objetivoTexto: `La pantalla debe mostrar «${frase}», con la coma y el espacio.`,
          esperado: [frase],
          pistas: [
            { texto: 'Solución: une dos textos con +. También funcionaría escribirlo en una sola pieza dentro de las comillas.', codigo },
            { texto: 'Las comillas no se muestran en pantalla: solo sirven para que el programa sepa que es un texto. Puedes usar comillas dobles o simples, pero deben cerrar la pareja.' },
          ],
          codigoInicial: `# Haz que la pantalla muestre: ${frase}\n# Recuerda: los textos van entre comillas.\n`,
          ejemplo: codigo,
          verificar(ctx) {
            const salida = compararSalida(ctx.lineas, esperado);
            if (!salida.ok) return salida;
            if (!astTiene(ctx.ast, (nodo) => nodo.tipo === 'Literal' && typeof nodo.valor === 'string')) {
              return { ok: false, detalle: 'Debes crear el texto entre comillas (un string) dentro de print(...).' };
            }
            return { ok: true };
          },
        };
      },
    },

    {
      id: 4,
      titulo: 'Variables',
      concepto: 'Variables',
      etiqueta: 'nombre = "Ada"',
      xp: 125,
      rama: 'voz',
      explicacion: [
        'Una variable es como una caja con nombre en la memoria de la computadora: dentro guardas un valor (un texto, un número...) para usarlo más tarde cuando lo necesites.',
        'Se crea con el signo =: nombre = "Ada" se lee «guarda el texto "Ada" en la caja llamada nombre». El signo = no significa «igual que» como en matemáticas; es una orden: «guarda esto en».',
        'Las comillas van solo en el valor. El nombre de la variable nunca lleva comillas. Cada vez que escribes nombre, la computadora lo sustituye por lo que hay dentro de la caja.',
        'Para cada reto: guarda el nombre que te den en una variable y luego arma el saludo uniendo el texto "Hola, " con tu variable.',
      ],
      generar(semilla) {
        const rng = crearRng(semilla);
        const nombre = rng.elegir(['Ada', 'Alan', 'Grace', 'Linus', 'Margaret', 'Hedy', 'Tim', 'Radia', 'Guido', 'Marie']);
        const saludo = `Hola, ${nombre}`;
        const esperado = [saludo];
        const codigo = `nombre = "${nombre}"\nprint("Hola, " + nombre)`;
        return {
          semilla,
          datos: { nombre, saludo },
          historia: `Un buen hechicero guarda sus datos. Crea una variable, guárdale el nombre «${nombre}» y muestra el saludo «${saludo}» en la pantalla.`,
          objetivoTexto: `La pantalla debe mostrar «${saludo}», usando al menos una variable propia.`,
          esperado: [saludo],
          pistas: [
            { texto: 'Solución: guarda el texto en una variable y luego úsala dentro de print(...).', codigo },
            { texto: 'Cambia el valor de la variable y vuelve a ejecutar: el saludo cambia solo. Eso es lo útil de las variables.' },
          ],
          codigoInicial: `# Guarda el nombre "${nombre}" en una variable y muestra: ${saludo}\n`,
          ejemplo: codigo,
          verificar(ctx) {
            const salida = compararSalida(ctx.lineas, esperado);
            if (!salida.ok) return salida;
            if (!astTiene(ctx.ast, (nodo) => nodo.tipo === 'Asignar') || contarVariables(ctx.entorno) < 1) {
              return { ok: false, detalle: 'La salida es correcta, pero debes usar al menos una variable propia (por ejemplo: nombre = "' + nombre + '" y luego print("Hola, " + nombre)).' };
            }
            return { ok: true };
          },
        };
      },
    },

    {
      id: 5,
      titulo: 'Variables en acción',
      concepto: 'Variables y expresiones',
      etiqueta: 'total = a * b',
      xp: 150,
      rama: 'voz',
      explicacion: [
        'Las variables también guardan números: precio = 5 guarda el número 5 en la caja llamada precio.',
        'Puedes usar variables dentro de operaciones como si fueran números normales: total = precio * cantidad multiplica lo que hay en las dos cajas y guarda el resultado en una tercera variable llamada total.',
        'En cada reto debes usar al menos dos variables propias. El objetivo no es solo mostrar el resultado, sino lograrlo calculando con las variables, para que si cambias una el resultado se actualice solo.',
        'Puedes llamar a tus variables como quieras (por ejemplo a y b), pero nombres con significado como precio y cantidad hacen el código más fácil de leer.',
      ],
      generar(semilla) {
        const rng = crearRng(semilla);
        const x = rng.entero(2, 9);
        const y = rng.entero(2, 9);
        const producto = x * y;
        const esperado = [String(producto)];
        const codigo = `precio = ${x}\ncantidad = ${y}\ntotal = precio * cantidad\nprint(total)`;
        return {
          semilla,
          datos: { x, y, producto },
          historia: `El mercado del pueblo necesita una calculadora. Crea dos variables numéricas que multiplicadas den ${producto} y muestra el resultado.`,
          objetivoTexto: `La pantalla debe mostrar ${producto}, usando al menos dos variables propias y multiplicándolas con *.`,
          esperado: [String(producto)],
          pistas: [
            { texto: 'Solución: dos variables numéricas, una tercera con su producto y print(total).', codigo },
            { texto: `El nombre de las variables lo eliges tú. Lo importante es usarlas: print(${x} * ${y}) daría el mismo resultado, pero sin usar variables.` },
          ],
          codigoInicial: `# Crea dos variables numéricas, multiplícalas y muestra el resultado: ${producto}\n`,
          ejemplo: codigo,
          verificar(ctx) {
            const salida = compararSalida(ctx.lineas, esperado);
            if (!salida.ok) return salida;
            if (contarVariables(ctx.entorno) < 2) {
              return { ok: false, detalle: `La salida es correcta, pero debes usar al menos dos variables propias (por ejemplo: precio = ${x} y cantidad = ${y}).` };
            }
            const multiplicaVariables = astTiene(ctx.ast, (nodo) => nodo.tipo === 'Binaria' && nodo.op === '*'
              && nodo.izq && nodo.der && nodo.izq.tipo === 'Nombre' && nodo.der.tipo === 'Nombre');
            if (!multiplicaVariables) {
              return { ok: false, detalle: 'Multiplica dos variables entre sí con * (por ejemplo: total = precio * cantidad).' };
            }
            return { ok: true };
          },
        };
      },
    },

    {
      id: 6,
      titulo: 'Decisiones',
      concepto: 'Condicionales',
      etiqueta: 'if / elif / else',
      xp: 175,
      rama: 'mente',
      explicacion: [
        'Hasta ahora tu programa hace siempre lo mismo. Con un if (que significa «si») le enseñas a elegir: un bloque de código solo se ejecuta cuando una condición es verdadera.',
        'Una condición es una comparación entre dos valores: hora < 12 se lee «hora es menor que 12». Otras comparaciones: > (mayor), <= (menor o igual), >= (mayor o igual), == (igual) y != (distinto). Ojo: para comparar se usan dos iguales (==), no uno.',
        'La línea del if termina con dos puntos (:). Las instrucciones que van dentro se escriben en las líneas siguientes, con 4 espacios al principio: esa sangría (el margen) es lo que le dice a la computadora qué instrucciones pertenecen al if.',
        'elif significa «si no se cumplió lo anterior, comprueba esto otro». else significa «en cualquier otro caso». Solo se ejecuta el primer bloque que coincida: si hora es 14, la condición 14 < 12 es falsa y la siguiente, 14 < 20, es verdadera.',
        'Puedes conseguir el talento «Auto-sangría» en la pestaña Talentos: un botón en el editor que colocará esos 4 espacios por ti al pulsar Enter después de «:».',
      ],
      generar(semilla) {
        const rng = crearRng(semilla);
        const hora = rng.entero(0, 23);
        const saludo = hora < 12 ? 'Buenos días' : (hora < 20 ? 'Buenas tardes' : 'Buenas noches');
        const esperado = [saludo];
        const codigo = [
          `hora = ${hora}`,
          '',
          'if hora < 12:',
          '    print("Buenos días")',
          'elif hora < 20:',
          '    print("Buenas tardes")',
          'else:',
          '    print("Buenas noches")',
        ].join('\n');
        return {
          semilla,
          datos: { hora, saludo },
          historia: `El oráculo solo saluda según la hora. Declara hora = ${hora} y haz que el programa muestre «Buenos días» si hora < 12, «Buenas tardes» si hora < 20 y «Buenas noches» en otro caso.`,
          objetivoTexto: `La pantalla debe mostrar «${saludo}» usando if/elif/else, con la variable hora = ${hora}.`,
          esperado: [saludo],
          pistas: [
            { texto: 'Solución: una cadena if/elif/else. Fíjate en los 4 espacios de sangría dentro de cada bloque (puedes pulsar Tab para ponerlos).', codigo },
            { texto: `Solo se ejecuta el primer bloque cuya condición sea verdadera. Con hora = ${hora}: ${hora} < 12 es ${hora < 12 ? 'verdadero' : 'falso'}${hora < 12 ? '' : `, y ${hora} < 20 es ${hora < 20 ? 'verdadero' : 'falso'}`}. Prueba a cambiar hora y ejecutar.` },
          ],
          codigoInicial: `# Declara hora = ${hora} y saluda según la hora con if / elif / else.\n# Buenos días si hora < 12, Buenas tardes si hora < 20, Buenas noches si no.\n`,
          ejemplo: codigo,
          verificar(ctx) {
            if (!ctx.entorno.tiene('hora')) {
              return { ok: false, detalle: `Declara la variable hora = ${hora} al principio del programa.` };
            }
            if (ctx.entorno.obtener('hora') !== hora) {
              return { ok: false, detalle: `Deja hora = ${hora} para este ejercicio (así la pantalla debe mostrar «${saludo}»).` };
            }
            if (!astTiene(ctx.ast, (nodo) => nodo.tipo === 'Si')) {
              return { ok: false, detalle: 'Este reto pide usar un if: el saludo debe depender de la variable hora.' };
            }
            return compararSalida(ctx.lineas, esperado);
          },
        };
      },
    },

    {
      id: 7,
      titulo: 'Tu primer hechizo',
      concepto: 'Funciones',
      etiqueta: 'def / return',
      xp: 200,
      rama: 'voz',
      explicacion: [
        'Una función es un bloque de código con nombre que puedes reutilizar todas las veces que quieras. Es como un hechizo que preparas una vez y luego invocas cuando lo necesitas.',
        'Se define con def: def doble(n):. El nombre es doble y entre paréntesis va el parámetro n, un valor que la función recibe cada vez que la llamas.',
        'La línea del def termina en «:» y el cuerpo de la función va debajo con 4 espacios de sangría. return (devolver) entrega el resultado a quien llamó a la función: return n * 2 devuelve el doble de n.',
        'Definir la función no la ejecuta. Se ejecuta cuando la llamas: doble(8) le pasa el número 8 como n, y el resultado (16) se puede usar dentro de print(...) para que aparezca en la pantalla.',
      ],
      generar(semilla) {
        const rng = crearRng(semilla);
        const n = rng.entero(3, 12);
        const doble = n * 2;
        const esperado = [String(doble)];
        const codigo = `def doble(n):\n    return n * 2\n\nprint(doble(${n}))`;
        return {
          semilla,
          datos: { n, doble },
          historia: `Es hora de crear tu propia habilidad. Define una función doble(n) que devuelva el doble de n, y muestra doble(${n}) en pantalla: debe salir ${doble}.`,
          objetivoTexto: `La pantalla debe mostrar ${doble}, usando una función llamada doble con return.`,
          esperado: [String(doble)],
          pistas: [
            { texto: 'Solución: define doble con el parámetro n, devuelve n * 2 y llámala dentro de print(...).', codigo },
            { texto: 'Definir la función no la ejecuta: se ejecuta cuando escribes doble(...). Fíjate en los 4 espacios de la línea de return, que van dentro de la función.' },
          ],
          codigoInicial: `# Define doble(n) con def y return, y muestra doble(${n}) en pantalla.\n`,
          ejemplo: codigo,
          verificar(ctx) {
            const valor = ctx.entorno.obtener('doble');
            if (!global.Interpreter.esFuncion(valor)) {
              return { ok: false, detalle: 'Define la función doble(n) con «def».' };
            }
            if (global.Interpreter.parametrosDe(valor).length !== 1) {
              return { ok: false, detalle: 'La función doble debe recibir un solo parámetro: doble(n).' };
            }
            if (!astTiene(ctx.ast, (nodo) => nodo.tipo === 'Return')) {
              return { ok: false, detalle: 'La función doble debe devolver el resultado con return.' };
            }
            const ocultos = probarFuncion(ctx.entorno, 'doble', [
              { args: [0], esperado: 0 },
              { args: [1], esperado: 2 },
              { args: [5], esperado: 10 },
              { args: [13], esperado: 26 },
            ]);
            if (!ocultos.ok) return ocultos;
            return compararSalida(ctx.lineas, esperado);
          },
        };
      },
    },

    {
      id: 8,
      titulo: 'Bucles',
      concepto: 'Bucles',
      etiqueta: 'for / range',
      xp: 250,
      rama: 'ritmo',
      explicacion: [
        'Un bucle repite un bloque de código varias veces. En lugar de copiar y pegar la misma instrucción, la escribes una vez y le dices al programa cuántas veces repetirla.',
        'for i in range(1, 6): se lee «para cada valor de i en la secuencia que genera range(1, 6), haz lo siguiente». i es una variable que va tomando cada número de la secuencia, un valor por vuelta.',
        'range(1, 6) genera los números 1, 2, 3, 4 y 5: empieza en 1 y se detiene justo antes del segundo número (el 6 no se incluye).',
        'Otra vez, la línea del for termina en «:» y lo que se repite va debajo con 4 espacios de sangría. En cada reto, print(i) se ejecuta una vez por número y muestra uno por línea.',
      ],
      generar(semilla) {
        const rng = crearRng(semilla);
        const inicio = rng.entero(1, 3);
        const cantidad = rng.entero(3, 5);
        const fin = inicio + cantidad - 1;
        const esperado = [];
        for (let i = inicio; i <= fin; i++) esperado.push(String(i));
        const codigo = `for i in range(${inicio}, ${fin + 1}):\n    print(i)`;
        return {
          semilla,
          datos: { inicio, fin },
          historia: `El oráculo quiere contar del ${inicio} al ${fin}: muestra los números del ${inicio} al ${fin}, uno por línea. Un bucle for lo hace en dos líneas.`,
          objetivoTexto: `La pantalla debe mostrar del ${inicio} al ${fin}, cada número en una línea, usando un bucle for.`,
          esperado,
          pistas: [
            { texto: `Solución: recorre i de ${inicio} a ${fin} con range(${inicio}, ${fin + 1}) e imprime i en cada vuelta.`, codigo },
            { texto: `range(${inicio}, ${fin + 1}) empieza en ${inicio} y se detiene antes de ${fin + 1}. Si escribieras range(${fin + 1}), empezarías en 0.` },
          ],
          codigoInicial: `# Muestra los números del ${inicio} al ${fin}, uno por línea, con un bucle for.\n`,
          ejemplo: codigo,
          verificar(ctx) {
            if (!astTiene(ctx.ast, (nodo) => nodo.tipo === 'Para')) {
              return { ok: false, detalle: 'Debes usar un bucle for con range(...) para mostrar los números.' };
            }
            return compararSalida(ctx.lineas, esperado);
          },
        };
      },
    },

    {
      id: 9,
      titulo: 'Reparto justo',
      concepto: 'División entera y resto',
      etiqueta: '//  %',
      xp: 250,
      rama: 'manos',
      explicacion: [
        'La división normal / da un resultado con decimales: 17 / 5 da 3.4. Pero muchas veces no quieres decimales, sino saber cuántas unidades enteras caben y cuánto sobra.',
        'La división entera // responde «cuántas veces cabe el segundo número en el primero, sin decimales»: 17 // 5 = 3, porque 5 cabe 3 veces enteras en 17 (5 + 5 + 5 = 15).',
        'El operador % (el resto o módulo) responde «cuánto sobra después de repartir»: 17 % 5 = 2, porque 17 menos 15 deja 2.',
        'Truco para recordarlo: el resultado de // y el de % se reparten el mismo número. 17 = (5 * 3) + 2. Y si el reparto es exacto, el resto es 0 (por ejemplo 20 % 5 = 0).',
        'Para cada reto escribirás una línea con print(total // cofres) y otra con print(total % cofres), usando los números que te den.',
      ],
      generar(semilla) {
        const rng = crearRng(semilla);
        const cofres = rng.entero(3, 7);
        const cada = rng.entero(2, 6);
        const sobran = rng.entero(1, cofres - 1);
        const total = cofres * cada + sobran;
        const esperado = [String(cada), String(sobran)];
        const codigo = `print(${total} // ${cofres})\nprint(${total} % ${cofres})`;
        return {
          semilla,
          datos: { total, cofres, cada, sobran },
          historia: `El oráculo tiene ${total} monedas y las reparte entre ${cofres} cofres por igual. Muestra primero cuántas monedas van en cada cofre y después cuántas monedas sobran.`,
          objetivoTexto: `La pantalla debe mostrar ${cada} y ${sobran}, en ese orden (${total} // ${cofres} y ${total} % ${cofres}).`,
          esperado,
          pistas: [
            { texto: 'Solución: la primera línea muestra la división entera (cuántas caben) y la segunda el resto (cuánto sobra).', codigo },
            { texto: `Compruébalo: ${cofres} * ${cada} + ${sobran} = ${total}. Por eso ${total} // ${cofres} da ${cada} y ${total} % ${cofres} da ${sobran}.` },
          ],
          codigoInicial: `# Reparte ${total} monedas entre ${cofres} cofres.\n# Muestra cuántas van en cada cofre (//) y cuántas sobran (%).\n`,
          ejemplo: codigo,
          verificar(ctx) {
            if (!astTieneBinaria(ctx.ast, '//')) {
              return { ok: false, detalle: 'Debes usar el operador // (división entera) para saber cuántas monedas van en cada cofre.' };
            }
            if (!astTieneBinaria(ctx.ast, '%')) {
              return { ok: false, detalle: 'Debes usar el operador % (resto) para saber cuántas monedas sobran.' };
            }
            return compararSalida(ctx.lineas, esperado);
          },
        };
      },
    },

    {
      id: 10,
      titulo: 'Potencias',
      concepto: 'Operador de potencia',
      etiqueta: '**',
      xp: 275,
      rama: 'manos',
      explicacion: [
        'El operador ** (dos asteriscos juntos) sirve para calcular potencias: 2 ** 6 significa «2 multiplicado por sí mismo 6 veces».',
        '2 ** 6 = 2 * 2 * 2 * 2 * 2 * 2 = 64. Fíjate en la serie: 2 ** 2 es 4, 2 ** 3 es 8 y 2 ** 4 es 16; cada vez que subes el exponente, el resultado se multiplica por 2.',
        'La potencia se calcula antes que la multiplicación, la suma y la división, igual que en matemáticas. Si quieres cambiar el orden, usa paréntesis: (1 + 1) ** 6 también da 64.',
        'Recuerda que // es la división entera: 46 // 4 = 11 porque 4 cabe 11 veces enteras en 46 (4 * 11 = 44 y sobran 2).',
        'Para cada reto escribirás una línea con la potencia (print(base ** exponente)) y otra con la división entera (print(dividendo // divisor)) usando los números que te den.',
      ],
      generar(semilla) {
        const rng = crearRng(semilla);
        const base = rng.entero(2, 4);
        const exponente = rng.entero(3, 5);
        const divisor = rng.entero(2, 6);
        const cociente = rng.entero(3, 9);
        const resto = rng.entero(0, divisor - 1);
        const dividendo = divisor * cociente + resto;
        const potencia = base ** exponente;
        const esperado = [String(potencia), String(cociente)];
        const codigo = `print(${base} ** ${exponente})\nprint(${dividendo} // ${divisor})`;
        return {
          semilla,
          datos: { base, exponente, dividendo, divisor, potencia, cociente },
          historia: `Una vieja leyenda habla de ${base} elevado a ${exponente} y de ${dividendo} monedas repartidas entre ${divisor} cofres. Muestra la potencia ${base} ** ${exponente} y la división entera ${dividendo} // ${divisor}.`,
          objetivoTexto: `La pantalla debe mostrar ${potencia} y ${cociente}, en ese orden (${base} ** ${exponente} y ${dividendo} // ${divisor}).`,
          esperado,
          pistas: [
            { texto: 'Solución: la primera línea usa la potencia y la segunda la división entera.', codigo },
            { texto: `Cuidado con los asteriscos: un solo asterisco multiplica (${base} * ${exponente} = ${base * exponente}); dos asteriscos calculan la potencia (${base} ** ${exponente} = ${potencia}).` },
          ],
          codigoInicial: `# Muestra primero la potencia ${base} ** ${exponente} y después la división entera ${dividendo} // ${divisor}.\n`,
          ejemplo: codigo,
          verificar(ctx) {
            if (!astTieneBinaria(ctx.ast, '**')) {
              return { ok: false, detalle: `Debes usar el operador ** (potencia) para calcular ${base} ** ${exponente}.` };
            }
            if (!astTieneBinaria(ctx.ast, '//')) {
              return { ok: false, detalle: `Debes usar el operador // (división entera) para calcular ${dividendo} // ${divisor}.` };
            }
            return compararSalida(ctx.lineas, esperado);
          },
        };
      },
    },

    {
      id: 11,
      titulo: 'Decisiones compuestas',
      concepto: 'Lógica: and, or, not',
      etiqueta: 'and / or / not',
      xp: 300,
      rama: 'mente',
      explicacion: [
        'Hasta ahora cada if tenía una sola condición. Con los operadores lógicos puedes combinar varias condiciones en una sola.',
        'and significa «y»: una expresión con and solo es verdadera si las DOS partes son verdaderas. Por ejemplo, edad >= 18 and carnet solo se cumple si la edad es 18 o más Y además hay carnet.',
        'or significa «o»: es verdadera si al menos una de las dos partes es verdadera. Por ejemplo, dia == "sábado" or dia == "domingo" se cumple en cualquiera de esos dos días.',
        'not significa «no»: invierte un valor verdadero en falso y al revés. not carnet es verdadero cuando carnet es False. True y False (con mayúscula inicial) son los dos valores de verdad.',
        'Las comparaciones (==, !=, <, >, <=, >=) producen True o False y se pueden combinar con and, or y not. Ejemplo: not (edad < 18) es lo mismo que edad >= 18.',
        'En cada reto: si edad >= 18 and carnet, muestra «Puede conducir»; si no, «No puede conducir». Y aparte: si not carnet, muestra «Revisión pendiente»; si no, «Todo en regla».',
      ],
      generar(semilla) {
        const rng = crearRng(semilla);
        const edad = rng.entero(15, 24);
        const carnet = rng() < 0.7;
        const puede = edad >= 18 && carnet;
        const salida1 = puede ? 'Puede conducir' : 'No puede conducir';
        const salida2 = carnet ? 'Todo en regla' : 'Revisión pendiente';
        const esperado = [salida1, salida2];
        const codigo = [
          `edad = ${edad}`,
          `carnet = ${carnet ? 'True' : 'False'}`,
          '',
          'if edad >= 18 and carnet:',
          '    print("Puede conducir")',
          'else:',
          '    print("No puede conducir")',
          '',
          'if not carnet:',
          '    print("Revisión pendiente")',
          'else:',
          '    print("Todo en regla")',
        ].join('\n');
        return {
          semilla,
          datos: { edad, carnet, puede, salida1, salida2 },
          historia: `El guardia de la ciudad necesita tu ayuda con las condiciones. Declara edad = ${edad} y carnet = ${carnet ? 'True' : 'False'} y muestra: «Puede conducir» si la edad es 18 o más y tiene carnet (si no, «No puede conducir»); y «Revisión pendiente» si no tiene carnet (si no, «Todo en regla»).`,
          objetivoTexto: `La pantalla debe mostrar «${salida1}» y «${salida2}», en ese orden, usando and y not.`,
          esperado,
          pistas: [
            { texto: 'Solución: dos estructuras if/else seguidas, una con and y otra con not.', codigo },
            { texto: `Prueba a cambiar carnet a ${carnet ? 'False' : 'True'} y ejecutar: las salidas cambiarán según las condiciones.` },
          ],
          codigoInicial: `# Declara edad = ${edad} y carnet = ${carnet ? 'True' : 'False'}.\n# Muestra "Puede conducir" si edad >= 18 and carnet; si no, "No puede conducir".\n# Muestra "Revisión pendiente" si not carnet; si no, "Todo en regla".\n`,
          ejemplo: codigo,
          verificar(ctx) {
            if (!ctx.entorno.tiene('edad')) {
              return { ok: false, detalle: `Declara la variable edad = ${edad} al principio del programa.` };
            }
            if (!ctx.entorno.tiene('carnet')) {
              return { ok: false, detalle: `Declara la variable carnet = ${carnet ? 'True' : 'False'} al principio del programa.` };
            }
            if (ctx.entorno.obtener('edad') !== edad) {
              return { ok: false, detalle: `Deja edad = ${edad} para este ejercicio.` };
            }
            if (ctx.entorno.obtener('carnet') !== carnet) {
              return { ok: false, detalle: `Deja carnet = ${carnet ? 'True' : 'False'} para este ejercicio (así debe mostrarse «${salida1}» y «${salida2}»).` };
            }
            if (!astTiene(ctx.ast, (nodo) => nodo.tipo === 'Logico' && nodo.op === 'and')) {
              return { ok: false, detalle: 'Este reto pide combinar condiciones con el operador and.' };
            }
            if (!astTiene(ctx.ast, (nodo) => nodo.tipo === 'Unario' && nodo.op === 'not')) {
              return { ok: false, detalle: 'Este reto pide usar también el operador not (para la segunda salida).' };
            }
            return compararSalida(ctx.lineas, esperado);
          },
        };
      },
    },

    {
      id: 12,
      titulo: 'Jefe: El Autómata de las Operaciones',
      concepto: 'Jefe de bloque · Operaciones y lógica',
      etiqueta: '¡JEFE!',
      xp: 350,
      rama: 'manos',
      explicacion: [
        'Este es el primer jefe de bloque: un reto que mezcla todo lo aprendido sobre operaciones. No hay tiempo límite; puedes ejecutar tantas veces como quieras.',
        '2 ** 5 es una potencia: 2 * 2 * 2 * 2 * 2 = 32.',
        '47 // 6 es una división entera: 6 cabe 7 veces enteras en 47 (6 * 7 = 42), así que da 7. Y 47 % 6 es lo que sobra: 47 - 42 = 5. Observa que 6 * 7 + 5 = 47.',
        'Las comparaciones, como (3 + 4) * 2 > 10, devuelven True o False. Primero se calcula lo de dentro del paréntesis: 3 + 4 = 7; luego 7 * 2 = 14; y por último 14 > 10 es verdadero, o sea True.',
        'Repasa el orden de las operaciones: primero paréntesis, luego potencias, después multiplicaciones y divisiones, luego sumas y restas, y al final las comparaciones. Con paréntesis puedes forzar cualquier orden.',
      ],
      generar(semilla) {
        const rng = crearRng(semilla);
        const base = rng.entero(2, 3);
        const exponente = rng.entero(4, 6);
        const divisor = rng.entero(4, 9);
        const cociente = rng.entero(5, 9);
        const resto = rng.entero(1, divisor - 1);
        const dividendo = divisor * cociente + resto;
        const x = rng.entero(2, 5);
        const y = rng.entero(2, 5);
        const z = rng.entero(2, 3);
        const limite = rng.entero(5, 24);
        const izquierda = (x + y) * z;
        const comparacion = izquierda > limite;
        const potencia = base ** exponente;
        const esperado = [String(potencia), String(cociente), String(resto), comparacion ? 'True' : 'False'];
        const codigo = [
          `print(${base} ** ${exponente})`,
          `print(${dividendo} // ${divisor})`,
          `print(${dividendo} % ${divisor})`,
          `print((${x} + ${y}) * ${z} > ${limite})`,
        ].join('\n');
        return {
          semilla,
          datos: { base, exponente, dividendo, divisor, x, y, z, limite, potencia, cociente, resto, comparacion },
          historia: `JEFE DE BLOQUE: el Autómata de las Operaciones te desafía. Para vencerlo muestra en pantalla, en este orden: la potencia ${base} ** ${exponente}, la división entera ${dividendo} // ${divisor}, el resto ${dividendo} % ${divisor} y el resultado de la comparación (${x} + ${y}) * ${z} > ${limite}.`,
          objetivoTexto: `La pantalla debe mostrar ${esperado.join(', ')}, cada valor en una línea.`,
          esperado,
          pistas: [
            { texto: 'Solución del jefe: una línea por cálculo, en el mismo orden que pide el enunciado.', codigo },
            { texto: 'Repaso rápido: ** potencia, // división entera, % resto y > comparación (devuelve True o False). Si te equivocas en un número, cambia solo esa línea y vuelve a ejecutar.' },
          ],
          codigoInicial: `# JEFE DE BLOQUE: muestra en este orden:\n# ${base} ** ${exponente}, ${dividendo} // ${divisor}, ${dividendo} % ${divisor} y (${x} + ${y}) * ${z} > ${limite}\n`,
          ejemplo: codigo,
          verificar(ctx) {
            const faltan = [];
            if (!astTieneBinaria(ctx.ast, '**')) faltan.push('** (potencia)');
            if (!astTieneBinaria(ctx.ast, '//')) faltan.push('// (división entera)');
            if (!astTieneBinaria(ctx.ast, '%')) faltan.push('% (resto)');
            if (!astTieneComparacion(ctx.ast, '>')) faltan.push('> (comparación)');
            if (faltan.length) {
              return { ok: false, detalle: `Al Autómata le faltan operadores en tu código: ${faltan.join(', ')}.` };
            }
            return compararSalida(ctx.lineas, esperado);
          },
        };
      },
    },

    {
      id: 13,
      titulo: 'Cuenta atrás',
      concepto: 'Bucle while',
      etiqueta: 'while',
      xp: 300,
      rama: 'ritmo',
      explicacion: [
        'Un bucle while («mientras») repite un bloque de código mientras su condición siga siendo verdadera. Es distinto de for: aquí no hay una lista ni un range, sino una condición que se comprueba antes de cada vuelta.',
        'La estructura es: while condición: y debajo, con 4 espacios de sangría, las instrucciones que se repiten. Si la condición es falsa desde el principio, el bloque no se ejecuta ninguna vez.',
        'El peligro del while es olvidar cambiar algo dentro del bucle para que la condición llegue a ser falsa. Si mientras n >= 1 nunca modificas n, la condición siempre será verdadera y el bucle no terminará nunca: eso es un bucle infinito. (En este juego se corta a las 30 000 instrucciones y te avisa.)',
        'Para hacer una cuenta atrás: empieza con n en el número más alto que te pidan, muestra n dentro del while y resta 1 a n en cada vuelta con n = n - 1. Cuando n llegue a 0, la condición n >= 1 será falsa y el bucle se detendrá.',
        'Fíjate en n = n - 1: se lee «guarda en n el valor de n menos 1». No es una comparación; es una asignación que actualiza la variable.',
      ],
      generar(semilla) {
        const rng = crearRng(semilla);
        const inicio = rng.entero(4, 9);
        const esperado = [];
        for (let i = inicio; i >= 1; i--) esperado.push(String(i));
        const codigo = `n = ${inicio}\n\nwhile n >= 1:\n    print(n)\n    n = n - 1`;
        return {
          semilla,
          datos: { inicio },
          historia: `El oráculo necesita una cuenta atrás para cerrar el portal: muestra los números del ${inicio} al 1, uno por línea, usando un bucle while.`,
          objetivoTexto: `La pantalla debe mostrar ${esperado.join(', ')}, cada número en una línea, usando while.`,
          esperado,
          pistas: [
            { texto: `Solución: una variable n que empieza en ${inicio} y va bajando dentro del while.`, codigo },
            { texto: 'Si te olvidas de la línea n = n - 1, la condición nunca deja de ser verdadera y verás el aviso de «demasiadas instrucciones». Prueba también a cambiar n >= 1 por una condición más exigente.' },
          ],
          codigoInicial: `# Muestra la cuenta atrás del ${inicio} al 1 con un bucle while.\n`,
          ejemplo: codigo,
          verificar(ctx) {
            if (!astTiene(ctx.ast, (nodo) => nodo.tipo === 'Mientras')) {
              return { ok: false, detalle: 'Debes usar un bucle while para la cuenta atrás.' };
            }
            return compararSalida(ctx.lineas, esperado);
          },
        };
      },
    },

    {
      id: 14,
      titulo: 'Saltos de bucle',
      concepto: 'break y continue',
      etiqueta: 'break / continue',
      xp: 325,
      rama: 'ritmo',
      explicacion: [
        'Dentro de un bucle (for o while) puedes decidir cuándo saltarte una vuelta o cuándo salir del bucle antes de tiempo.',
        'continue salta el resto del bloque en ESA vuelta y pasa directamente a la siguiente. Si dentro de un for recorres números con if i == 4: continue, la vuelta del 4 se salta: no se ejecuta el print(i) de ese valor.',
        'break sale del bucle por completo, como si el bucle hubiera terminado. Si con if i == 8: break, en cuanto i llega a 8 se corta el for: ni el 8 ni los números siguientes se muestran.',
        'Fíjate en la diferencia: continue «se salta uno»; break «se acabó el bucle». Ambos funcionan dentro de for y de while, y van dentro de un if para decidir cuándo se aplican.',
        'Ordena el código con cuidado: primero comprueba si toca saltar, luego si toca parar y al final imprime. Si imprimes antes de las comprobaciones, se colará algún número.',
      ],
      generar(semilla) {
        const rng = crearRng(semilla);
        const total = rng.entero(9, 12);
        const saltar = rng.entero(2, 6);
        const parar = rng.entero(saltar + 2, total - 1);
        const esperado = [];
        for (let i = 1; i < parar; i++) {
          if (i !== saltar) esperado.push(String(i));
        }
        const codigo = [
          `for i in range(1, ${total + 1}):`,
          `    if i == ${saltar}:`,
          '        continue',
          `    if i == ${parar}:`,
          '        break',
          '    print(i)',
        ].join('\n');
        return {
          semilla,
          datos: { total, saltar, parar },
          historia: `El oráculo recita los números del 1 al ${total}, pero el ${saltar} le da mala suerte y el ${parar} abre la puerta prohibida. Muestra del 1 al ${total} saltándote el ${saltar} y deteniéndote justo antes del ${parar}.`,
          objetivoTexto: `La pantalla debe mostrar ${esperado.join(', ')}, uno por línea, usando break y continue.`,
          esperado,
          pistas: [
            { texto: `Solución: un for del 1 al ${total} con dos if: uno con continue para saltar el ${saltar} y otro con break para cortar en el ${parar}.`, codigo },
            { texto: `Prueba a quitar el continue y ejecutar: verás aparecer el ${saltar}. Prueba a quitar el break: se seguirán mostrando números hasta el ${total}.` },
          ],
          codigoInicial: `# Muestra del 1 al ${total}, saltando el ${saltar} y deteniéndote antes del ${parar}.\n# Usa continue para saltar y break para detener.\n`,
          ejemplo: codigo,
          verificar(ctx) {
            if (!astTiene(ctx.ast, (nodo) => nodo.tipo === 'Continue')) {
              return { ok: false, detalle: `Debes usar continue para saltarte el número ${saltar}.` };
            }
            if (!astTiene(ctx.ast, (nodo) => nodo.tipo === 'Break')) {
              return { ok: false, detalle: `Debes usar break para detener el bucle antes de llegar al ${parar}.` };
            }
            return compararSalida(ctx.lineas, esperado);
          },
        };
      },
    },

    {
      id: 15,
      titulo: 'Listas e índices',
      concepto: 'Listas',
      etiqueta: '[ ] · len()',
      xp: 350,
      rama: 'voz',
      explicacion: [
        'Una lista es una colección ordenada de valores. Se escribe entre corchetes y separando los elementos con comas: frutas = ["manzana", "pera", "uva"].',
        'Cada elemento tiene una posición, llamada índice. Los índices empiezan a contar en 0: frutas[0] es "manzana", frutas[1] es "pera" y frutas[2] es "uva". ¡El último elemento NO es el del número de elementos, sino uno menos!',
        'Existe un atajo para el último: el índice -1 cuenta desde el final. frutas[-1] es "uva" y frutas[-2] es "pera".',
        'len(...) significa «longitud»: len(frutas) devuelve cuántos elementos tiene la lista. También funciona con textos: len("hola") es 4.',
        'Si pides un índice que no existe (por ejemplo frutas[5] en una lista de 3), el programa da error. Cuenta con cuidado: en una lista de 3 elementos, los índices válidos son 0, 1 y 2 (o -1, -2 y -3).',
      ],
      generar(semilla) {
        const rng = crearRng(semilla);
        const listas = [
          ['manzana', 'pera', 'uva'],
          ['rojo', 'verde', 'azul'],
          ['lunes', 'martes', 'miércoles'],
          ['sol', 'luna', 'estrella'],
          ['gato', 'perro', 'ratón'],
          ['café', 'té', 'leche'],
          ['norte', 'sur', 'este'],
        ];
        const items = rng.elegir(listas);
        const [primero, , ultimo] = items;
        const listaTexto = items.map((x) => `"${x}"`).join(', ');
        const esperado = ['3', primero, ultimo];
        const codigo = `frutas = [${listaTexto}]\n\nprint(len(frutas))\nprint(frutas[0])\nprint(frutas[-1])`;
        return {
          semilla,
          datos: { items },
          historia: `El guardián te entrega una cesta: crea una lista llamada frutas con exactamente estos textos: ${items.map((x) => `"${x}"`).join(', ')}. Muestra cuántas frutas hay con len(frutas), y después la primera y la última.`,
          objetivoTexto: `La pantalla debe mostrar 3, ${primero} y ${ultimo}, en ese orden, usando una lista llamada frutas, len() y sus índices.`,
          esperado,
          pistas: [
            { texto: `Solución: crea la lista con los tres textos, imprime len(frutas), luego frutas[0] y por último frutas[-1].`, codigo },
            { texto: `Prueba frutas[1] para ver "${items[1]}" y frutas[-2] para verla también desde el final. Si añades otro elemento a la lista, len(frutas) pasará a 4 automáticamente.` },
          ],
          codigoInicial: `# Crea la lista frutas con ${listaTexto}.\n# Muestra cuántas frutas hay (len) y luego la primera y la última.\n`,
          ejemplo: codigo,
          verificar(ctx) {
            const frutas = ctx.entorno.obtener('frutas');
            if (!Array.isArray(frutas)) {
              return { ok: false, detalle: `Crea una lista llamada frutas con los tres textos: [${listaTexto}].` };
            }
            if (frutas.length !== 3) {
              return { ok: false, detalle: `La lista frutas debe tener exactamente 3 elementos y tiene ${frutas.length}.` };
            }
            if (!astTiene(ctx.ast, (nodo) => nodo.tipo === 'Indice')) {
              return { ok: false, detalle: 'Accede a los elementos de la lista con índices, por ejemplo frutas[0] y frutas[-1].' };
            }
            return compararSalida(ctx.lineas, esperado);
          },
        };
      },
    },

    {
      id: 16,
      titulo: 'Recorrer listas',
      concepto: 'For sobre listas',
      etiqueta: 'for x in lista',
      xp: 350,
      rama: 'voz',
      explicacion: [
        'Ya sabes recorrer una secuencia de números con for i in range(...). El for también puede recorrer directamente una lista: en cada vuelta, la variable del bucle toma el valor del siguiente elemento.',
        'Se escribe for nombre in equipo: y debajo, con 4 espacios de sangría, las instrucciones que se repiten. En la primera vuelta nombre vale el primer elemento; en la segunda, el segundo; y así.',
        'La variable del bucle (aquí nombre) la eliges tú; no hace falta que sea i. Lo importante es que dentro del bucle contiene el elemento actual, sea un texto o un número.',
        'Como nombre ya es un texto, puedes concatenarlo con +: "Hola, " + nombre produce "Hola, Ada" si el elemento es "Ada". El bucle termina solo cuando ya no quedan más elementos en la lista.',
        'Recorrer una lista es más cómodo que usar índices cuando quieres todos sus elementos: no necesitas len() ni range(), y funciona igual si la lista crece o se encoge.',
      ],
      generar(semilla) {
        const rng = crearRng(semilla);
        const nombres = ['Ada', 'Alan', 'Grace', 'Linus', 'Margaret', 'Hedy', 'Tim', 'Radia', 'Guido', 'Marie', 'Katherine', 'Dennis'];
        const equipo = rng.varios(nombres, 3);
        const esperado = equipo.map((nombre) => `Hola, ${nombre}`);
        const listaTexto = equipo.map((n) => `"${n}"`).join(', ');
        const codigo = `equipo = [${listaTexto}]\n\nfor nombre in equipo:\n    print("Hola, " + nombre)`;
        return {
          semilla,
          datos: { equipo },
          historia: `El equipo de héroes se presenta. Crea una lista llamada equipo con exactamente estos nombres: ${equipo.map((n) => `"${n}"`).join(', ')}. Recórrela con un bucle for y muestra un saludo por persona: «Hola, » seguido del nombre.`,
          objetivoTexto: `La pantalla debe mostrar ${esperado.map((x) => `«${x}»`).join(', ')}, uno por línea, recorriendo la lista equipo con for.`,
          esperado,
          pistas: [
            { texto: 'Solución: crea la lista con los tres nombres y recórrela con for nombre in equipo, imprimiendo el saludo.', codigo },
            { texto: 'Prueba a añadir otro nombre a la lista y ejecutar: el bucle mostrará un saludo más automáticamente, sin escribir una línea nueva.' },
          ],
          codigoInicial: `# Crea la lista equipo con ${listaTexto}.\n# Recórrela con for y muestra "Hola, " + nombre en cada vuelta.\n`,
          ejemplo: codigo,
          verificar(ctx) {
            const equipoEnv = ctx.entorno.obtener('equipo');
            if (!Array.isArray(equipoEnv)) {
              return { ok: false, detalle: `Crea una lista llamada equipo con los tres nombres: [${listaTexto}].` };
            }
            if (equipoEnv.length !== 3) {
              return { ok: false, detalle: `La lista equipo debe tener exactamente 3 nombres y tiene ${equipoEnv.length}.` };
            }
            if (!astTiene(ctx.ast, (nodo) => nodo.tipo === 'Para')) {
              return { ok: false, detalle: 'Recorre la lista con un bucle for: for nombre in equipo.' };
            }
            return compararSalida(ctx.lineas, esperado);
          },
        };
      },
    },

    {
      id: 17,
      titulo: 'Jefe: El Guardián de las Listas',
      concepto: 'Jefe de bloque · Control y listas',
      etiqueta: '¡JEFE!',
      xp: 400,
      rama: 'ritmo',
      explicacion: [
        'Este es el segundo jefe de bloque. Mezcla listas, bucle for, condición, resto (%) y bucle while: si te atascas, repasa los niveles 9, 13, 14 y 15.',
        'Recuerda cómo se comprueba si un número es par: numero % 2 == 0. El operador % devuelve lo que sobra al dividir entre 2; si sobra 0, el número es par.',
        'Para recorrer la lista y filtrar: for numero in numeros: y dentro un if numero % 2 == 0: que imprime solo los pares. Los impares simplemente no entran en el if.',
        'Después, la cuenta atrás: una variable n con el número más alto que te pidan, while n >= 1:, muestra n y resta 1. Al llegar n a 0 la condición es falsa y el bucle acaba.',
        'Puedes combinar varios bloques en un mismo programa: primero el for, luego el while, en el orden del enunciado. Ejecuta y comprueba la salida línea a línea.',
      ],
      generar(semilla) {
        const rng = crearRng(semilla);
        const pares = [];
        while (pares.length < 3) {
          const n = rng.entero(2, 25) * 2;
          if (!pares.includes(n)) pares.push(n);
        }
        const impares = [];
        while (impares.length < 3) {
          const n = rng.entero(1, 25) * 2 + 1;
          if (!impares.includes(n)) impares.push(n);
        }
        const numeros = rng.varios(pares.concat(impares), 6);
        const cuenta = rng.entero(3, 5);
        const esperado = numeros.filter((n) => n % 2 === 0).map(String);
        for (let i = cuenta; i >= 1; i--) esperado.push(String(i));
        const listaTexto = numeros.join(', ');
        const codigo = [
          `numeros = [${listaTexto}]`,
          '',
          'for numero in numeros:',
          '    if numero % 2 == 0:',
          '        print(numero)',
          '',
          `n = ${cuenta}`,
          'while n >= 1:',
          '    print(n)',
          '    n = n - 1',
        ].join('\n');
        return {
          semilla,
          datos: { numeros, cuenta },
          historia: `JEFE DE BLOQUE: el Guardián te desafía. Crea una lista llamada numeros con exactamente [${listaTexto}]. Recórrela con for y muestra solo los números pares (los que tienen resto 0 al dividirlos entre 2). Al terminar, muestra una cuenta atrás del ${cuenta} al 1 con un bucle while.`,
          objetivoTexto: `La pantalla debe mostrar ${esperado.join(', ')}, uno por línea.`,
          esperado,
          pistas: [
            { texto: 'Solución del jefe: un for sobre la lista con un if que filtra los pares y, después, un while para la cuenta atrás.', codigo },
            { texto: 'Si te falta algún par o te sobra algún impar, revisa la condición del if: debe ser numero % 2 == 0. Si la cuenta atrás no termina, revisa que hayas restado 1 a n dentro del while.' },
          ],
          codigoInicial: `# JEFE DE BLOQUE\n# Crea numeros = [${listaTexto}] y muestra solo los pares con for.\n# Después muestra la cuenta atrás del ${cuenta} al 1 con while.\n`,
          ejemplo: codigo,
          verificar(ctx) {
            const numerosEnv = ctx.entorno.obtener('numeros');
            if (!Array.isArray(numerosEnv) || numerosEnv.length !== 6) {
              return { ok: false, detalle: `Crea una lista llamada numeros con exactamente los 6 valores: [${listaTexto}].` };
            }
            const faltan = [];
            if (!astTiene(ctx.ast, (nodo) => nodo.tipo === 'Para')) faltan.push('for');
            if (!astTiene(ctx.ast, (nodo) => nodo.tipo === 'Mientras')) faltan.push('while');
            if (!astTiene(ctx.ast, (nodo) => nodo.tipo === 'Si')) faltan.push('if');
            if (!astTieneBinaria(ctx.ast, '%')) faltan.push('% (resto)');
            if (faltan.length) {
              return { ok: false, detalle: `Al Guardián le faltan elementos en tu código: ${faltan.join(', ')}.` };
            }
            return compararSalida(ctx.lineas, esperado);
          },
        };
      },
    },

    {
      id: 18,
      titulo: 'Funciones con varios parámetros',
      concepto: 'Función con dos parámetros',
      etiqueta: 'def f(a, b)',
      xp: 400,
      rama: 'voz',
      explicacion: [
        'Una función puede recibir varios parámetros, separados por comas: def area(base, altura): recibe dos valores cada vez que la llamas.',
        'Al llamarla, cada argumento ocupa su sitio en orden: area(5, 3) pasa el 5 a base y el 3 a altura. El orden importa: en area(3, 5) el 3 sería la base y el 5 la altura.',
        'Dentro de la función puedes usar los parámetros como variables normales: base * altura multiplica los dos valores recibidos y return devuelve el resultado.',
        'Y se llama con los dos valores entre paréntesis separados por coma: print(area(5, 3)) muestra 15. Si llamas con un número distinto de argumentos, el programa da error.',
      ],
      generar(semilla) {
        const rng = crearRng(semilla);
        const base = rng.entero(3, 15);
        const altura = rng.entero(2, 12);
        const superficie = base * altura;
        const esperado = [String(superficie)];
        const codigo = `def area(base, altura):\n    return base * altura\n\nprint(area(${base}, ${altura}))`;
        return {
          semilla,
          datos: { base, altura, superficie },
          historia: `El albañil del pueblo necesita calcular superficies. Define una función area(base, altura) que devuelva base * altura, y muestra area(${base}, ${altura}) en pantalla.`,
          objetivoTexto: `La pantalla debe mostrar ${superficie}, usando una función llamada area con dos parámetros y return.`,
          esperado,
          pistas: [
            { texto: 'Solución: define area con dos parámetros separados por coma, multiplica base por altura y devuelve el resultado con return.', codigo },
            { texto: `Fíjate en el orden de los argumentos: area(${base}, ${altura}) pasa ${base} a base y ${altura} a altura. Prueba a llamarla con otros números y ejecutar.` },
          ],
          codigoInicial: `# Define area(base, altura) con def y return, y muestra area(${base}, ${altura}) en pantalla.\n`,
          ejemplo: codigo,
          verificar(ctx) {
            const valor = ctx.entorno.obtener('area');
            if (!global.Interpreter.esFuncion(valor)) {
              return { ok: false, detalle: 'Define la función area(base, altura) con «def».' };
            }
            if (global.Interpreter.parametrosDe(valor).length !== 2) {
              return { ok: false, detalle: 'La función area debe recibir dos parámetros: area(base, altura).' };
            }
            if (!astTiene(ctx.ast, (nodo) => nodo.tipo === 'Return')) {
              return { ok: false, detalle: 'La función area debe devolver el resultado con return.' };
            }
            const ocultos = probarFuncion(ctx.entorno, 'area', [
              { args: [2, 3], esperado: 6 },
              { args: [5, 4], esperado: 20 },
              { args: [1, 7], esperado: 7 },
              { args: [6, 6], esperado: 36 },
            ]);
            if (!ocultos.ok) return ocultos;
            return compararSalida(ctx.lineas, esperado);
          },
        };
      },
    },

    {
      id: 19,
      titulo: 'Funciones que llaman a funciones',
      concepto: 'Funciones compuestas',
      etiqueta: 'doble(doble(n))',
      xp: 425,
      rama: 'voz',
      explicacion: [
        'Las funciones pueden llamar a otras funciones: dentro de una función puedes usar cualquier otra que ya hayas definido, y su resultado queda disponible.',
        'Por ejemplo, si doble(n) devuelve el doble, entonces doble(doble(n)) aplica el hechizo dos veces: primero calcula doble(n) y luego vuelve a doblar ese resultado, obteniendo el cuádruple.',
        'Así se construyen funciones más grandes a partir de funciones pequeñas: cada una hace una sola cosa, se entiende mejor y se puede reutilizar.',
        'Para cada reto define doble(n) y cuadruple(n). Dentro de cuadruple usa doble(doble(n)) y devuelve el resultado con return. Después llama a cuadruple(k) dentro de print(...).',
      ],
      generar(semilla) {
        const rng = crearRng(semilla);
        const k = rng.entero(2, 12);
        const resultado = k * 4;
        const esperado = [String(resultado)];
        const codigo = [
          'def doble(n):',
          '    return n * 2',
          '',
          'def cuadruple(n):',
          '    return doble(doble(n))',
          '',
          `print(cuadruple(${k}))`,
        ].join('\n');
        return {
          semilla,
          datos: { k, resultado },
          historia: `El oráculo quiere reutilizar hechizos: define doble(n) que devuelva n * 2 y cuadruple(n) que llame a doble dos veces. Muestra cuadruple(${k}) en pantalla.`,
          objetivoTexto: `La pantalla debe mostrar ${resultado}, usando las funciones doble y cuadruple (cuadruple debe llamar a doble).`,
          esperado,
          pistas: [
            { texto: 'Solución: doble devuelve n * 2; cuadruple devuelve doble(doble(n)); al final print(cuadruple(k)).', codigo },
            { texto: `doble(doble(${k})) se resuelve de dentro hacia fuera: primero doble(${k}) = ${k * 2} y luego doble(${k * 2}) = ${resultado}.` },
          ],
          codigoInicial: `# Define doble(n) y cuadruple(n) (llamando a doble) y muestra cuadruple(${k}).\n`,
          ejemplo: codigo,
          verificar(ctx) {
            const dobleFn = ctx.entorno.obtener('doble');
            const cuadrupleFn = ctx.entorno.obtener('cuadruple');
            if (!global.Interpreter.esFuncion(dobleFn)) {
              return { ok: false, detalle: 'Define la función doble(n) con «def».' };
            }
            if (!global.Interpreter.esFuncion(cuadrupleFn)) {
              return { ok: false, detalle: 'Define la función cuadruple(n) con «def».' };
            }
            if (global.Interpreter.parametrosDe(cuadrupleFn).length !== 1) {
              return { ok: false, detalle: 'La función cuadruple debe recibir un solo parámetro: cuadruple(n).' };
            }
            const usaDoble = astTiene(ctx.ast, (nodo) => nodo.tipo === 'Funcion' && nodo.nombre === 'cuadruple'
              && astTiene(nodo.cuerpo, (hijo) => hijo.tipo === 'Llamada' && hijo.funcion
                && hijo.funcion.tipo === 'Nombre' && hijo.funcion.nombre === 'doble'));
            if (!usaDoble) {
              return { ok: false, detalle: 'Dentro de cuadruple(n) debes llamar a doble(...) para reutilizarla.' };
            }
            if (!astTiene(ctx.ast, (nodo) => nodo.tipo === 'Return')) {
              return { ok: false, detalle: 'Las funciones doble y cuadruple deben devolver el resultado con return.' };
            }
            const ocultosDoble = probarFuncion(ctx.entorno, 'doble', [
              { args: [0], esperado: 0 },
              { args: [3], esperado: 6 },
              { args: [7], esperado: 14 },
            ]);
            if (!ocultosDoble.ok) return ocultosDoble;
            const ocultosCuadruple = probarFuncion(ctx.entorno, 'cuadruple', [
              { args: [0], esperado: 0 },
              { args: [2], esperado: 8 },
              { args: [5], esperado: 20 },
            ]);
            if (!ocultosCuadruple.ok) return ocultosCuadruple;
            return compararSalida(ctx.lineas, esperado);
          },
        };
      },
    },

    {
      id: 20,
      titulo: 'Convertir tipos: str() e int()',
      concepto: 'Conversión de tipos',
      etiqueta: 'str() · int()',
      xp: 450,
      rama: 'voz',
      explicacion: [
        'En programación cada valor tiene un tipo: los números son números (15) y los textos son textos ("15"). Aunque se vean parecidos, no son lo mismo: no puedes sumar un número y un texto directamente.',
        'str(...) convierte un número (o cualquier valor) en texto: str(15) produce "15". Sirve para unir números dentro de un texto: "Tienes " + str(edad) + " años".',
        'int(...) hace lo contrario: convierte un texto numérico en número: int("7") produce el número 7, y entonces sí puedes operar con él: int("7") + 1 da 8.',
        'Si escribieras "Tienes " + edad + " años" con edad numérica, el programa daría error por mezclar textos y números; con str(edad) queda resuelto. Y si escribieras "7" + 1, intentarías sumar texto y número: error; con int("7") se convierte primero.',
      ],
      generar(semilla) {
        const rng = crearRng(semilla);
        const edad = rng.entero(10, 80);
        const numeroTexto = String(rng.entero(2, 9));
        const numero = Number(numeroTexto);
        const esperado = [`Tienes ${edad} años`, String(numero + 1)];
        const codigo = [
          `edad = ${edad}`,
          `print("Tienes " + str(edad) + " años")`,
          `print(int("${numeroTexto}") + 1)`,
        ].join('\n');
        return {
          semilla,
          datos: { edad, numeroTexto, numero },
          historia: `El pergamino mezcla textos y números. Declara edad = ${edad} y muestra el texto «Tienes ${edad} años» usando str(). Después convierte el texto "${numeroTexto}" a número con int() y muestra el resultado de sumarle 1.`,
          objetivoTexto: `La pantalla debe mostrar «Tienes ${edad} años» y ${numero + 1}, en ese orden, usando str() e int().`,
          esperado,
          pistas: [
            { texto: 'Solución: str(edad) convierte el número en texto para unirlo con +; int("...") convierte el texto en número para poder sumarle 1.', codigo },
            { texto: 'Prueba a quitar str(...) de la primera línea y ejecutar: verás un error por mezclar un texto con un número. Lo mismo pasa si quitas int(...) en la segunda.' },
          ],
          codigoInicial: `# Declara edad = ${edad} y muestra "Tienes ${edad} años" usando str().\n# Convierte el texto "${numeroTexto}" a número con int() y muestra el resultado de sumarle 1.\n`,
          ejemplo: codigo,
          verificar(ctx) {
            if (!ctx.entorno.tiene('edad')) {
              return { ok: false, detalle: `Declara la variable edad = ${edad} al principio del programa.` };
            }
            if (ctx.entorno.obtener('edad') !== edad) {
              return { ok: false, detalle: `Deja edad = ${edad} para este ejercicio.` };
            }
            const usaStr = astTiene(ctx.ast, (nodo) => nodo.tipo === 'Llamada' && nodo.funcion
              && nodo.funcion.tipo === 'Nombre' && nodo.funcion.nombre === 'str');
            if (!usaStr) {
              return { ok: false, detalle: `Debes usar str(edad) para convertir el número ${edad} en texto y unirlo al mensaje.` };
            }
            const usaInt = astTiene(ctx.ast, (nodo) => nodo.tipo === 'Llamada' && nodo.funcion
              && nodo.funcion.tipo === 'Nombre' && nodo.funcion.nombre === 'int');
            if (!usaInt) {
              return { ok: false, detalle: `Debes usar int("${numeroTexto}") para convertir el texto en número antes de sumarle 1.` };
            }
            return compararSalida(ctx.lineas, esperado);
          },
        };
      },
    },

    {
      id: 21,
      titulo: 'Jefe: El Hechicero de las Funciones',
      concepto: 'Jefe de bloque · Funciones y tipos',
      etiqueta: '¡JEFE!',
      xp: 500,
      rama: 'voz',
      explicacion: [
        'Tercer jefe de bloque: mezcla funciones con varios parámetros, return, operaciones (// y *) y conversión de tipos con str().',
        'La función total_con_iva(precio, iva) recibe dos números. Primero calcula el IVA: precio * iva // 100 (el // redondea hacia abajo; por ejemplo 240 * 21 // 100 = 5040 // 100 = 50).',
        'Después suma ese IVA al precio y devuelve el total con return: 240 + 50 = 290.',
        'Para mostrar el resultado dentro de un texto, conviértelo con str(): "Total con IVA: " + str(total_con_iva(p, i)). Así un texto y un número convertido se pueden unir con +.',
        'Puedes cambiar los valores de p e i y ejecutar: la función sirve para cualquier precio y cualquier IVA.',
      ],
      generar(semilla) {
        const rng = crearRng(semilla);
        const precio = rng.entero(5, 40) * 10;
        const iva = rng.elegir([4, 10, 16, 21]);
        const impuesto = Math.floor((precio * iva) / 100);
        const total = precio + impuesto;
        const esperado = [`Total con IVA: ${total}`];
        const codigo = [
          'def total_con_iva(precio, iva):',
          '    return precio + precio * iva // 100',
          '',
          `p = ${precio}`,
          `i = ${iva}`,
          'print("Total con IVA: " + str(total_con_iva(p, i)))',
        ].join('\n');
        return {
          semilla,
          datos: { precio, iva, impuesto, total },
          historia: `JEFE DE BLOQUE: el Hechicero de las Funciones te desafía. Define total_con_iva(precio, iva) que devuelva precio + precio * iva // 100. Con p = ${precio} e i = ${iva}, muestra «Total con IVA: » seguido del resultado convertido a texto con str().`,
          objetivoTexto: `La pantalla debe mostrar «Total con IVA: ${total}», usando una función total_con_iva con dos parámetros, //, * y str().`,
          esperado,
          pistas: [
            { texto: 'Solución del jefe: define la función con dos parámetros, devuelve precio + precio * iva // 100 y muestra el resultado convertido con str().', codigo },
            { texto: `Comprobación: ${precio} * ${iva} // 100 = ${impuesto} de IVA, y ${precio} + ${impuesto} = ${total}. Si el resultado no coincide, revisa el orden: primero el IVA y luego la suma.` },
          ],
          codigoInicial: `# JEFE DE BLOQUE\n# Define total_con_iva(precio, iva) y muestra "Total con IVA: " + str(total_con_iva(${precio}, ${iva})).\n`,
          ejemplo: codigo,
          verificar(ctx) {
            const valor = ctx.entorno.obtener('total_con_iva');
            if (!global.Interpreter.esFuncion(valor)) {
              return { ok: false, detalle: 'Define la función total_con_iva(precio, iva) con «def».' };
            }
            if (global.Interpreter.parametrosDe(valor).length !== 2) {
              return { ok: false, detalle: 'La función total_con_iva debe recibir dos parámetros: total_con_iva(precio, iva).' };
            }
            const faltan = [];
            if (!astTiene(ctx.ast, (nodo) => nodo.tipo === 'Return')) faltan.push('return');
            if (!astTieneBinaria(ctx.ast, '//')) faltan.push('//');
            if (!astTieneBinaria(ctx.ast, '*')) faltan.push('*');
            const usaStr = astTiene(ctx.ast, (nodo) => nodo.tipo === 'Llamada' && nodo.funcion
              && nodo.funcion.tipo === 'Nombre' && nodo.funcion.nombre === 'str');
            if (!usaStr) faltan.push('str()');
            if (faltan.length) {
              return { ok: false, detalle: `Al Hechicero le faltan elementos en tu código: ${faltan.join(', ')}.` };
            }
            const ocultos = probarFuncion(ctx.entorno, 'total_con_iva', [
              { args: [100, 10], esperado: 110 },
              { args: [200, 21], esperado: 242 },
              { args: [50, 4], esperado: 52 },
              { args: [80, 0], esperado: 80 },
            ]);
            if (!ocultos.ok) return ocultos;
            return compararSalida(ctx.lineas, esperado);
          },
        };
      },
    },

    {
      id: 22,
      titulo: 'Reto mixto: contar mayores',
      concepto: 'Función + lista + if',
      etiqueta: 'def + for + if',
      xp: 450,
      rama: 'voz',
      explicacion: [
        'Primer reto mixto: junta lo aprendido de funciones, listas, bucles y condiciones en un solo programa.',
        'La función contar_mayores(lista, limite) recibe dos parámetros: una lista de números y un número límite. Dentro recorre la lista con for y, por cada elemento, comprueba con if si es mayor que el límite.',
        'Necesitas un contador: empieza en total = 0 y, cada vez que un número cumpla la condición, súmale 1 con total = total + 1. Al terminar el bucle, return total devuelve la cuenta.',
        'Fíjate en que la comparación debe ser estricta (numero > limite): si usas >= contarías también los iguales al límite y la función fallaría en las pruebas con otros valores.',
        'Al final crea la lista numeros con los valores del enunciado, llama a contar_mayores(numeros, límite) y muestra el resultado con print(...).',
      ],
      generar(semilla) {
        const rng = crearRng(semilla);
        const numeros = [];
        while (numeros.length < 6) {
          const n = rng.entero(1, 40);
          if (!numeros.includes(n)) numeros.push(n);
        }
        const limite = rng.entero(10, 30);
        const cuenta = numeros.filter((n) => n > limite).length;
        const esperado = [String(cuenta)];
        const listaTexto = numeros.join(', ');
        const codigo = [
          `numeros = [${listaTexto}]`,
          '',
          'def contar_mayores(lista, limite):',
          '    total = 0',
          '    for numero in lista:',
          '        if numero > limite:',
          '            total = total + 1',
          '    return total',
          '',
          `print(contar_mayores(numeros, ${limite}))`,
        ].join('\n');
        return {
          semilla,
          datos: { numeros, limite, cuenta },
          historia: `Reto mixto: crea la lista numeros = [${listaTexto}]. Define contar_mayores(lista, limite) que recorra la lista y devuelva cuántos números son estrictamente mayores que limite. Después muestra contar_mayores(numeros, ${limite}).`,
          objetivoTexto: `La pantalla debe mostrar ${cuenta}, usando una función contar_mayores(lista, limite) con for e if.`,
          esperado,
          pistas: [
            { texto: 'Solución: contador a 0, for sobre la lista, un if con numero > limite que sume 1 al contador y return al final.', codigo },
            { texto: `Pruébala mentalmente: de [${listaTexto}], ¿cuántos son mayores que ${limite}? La función debe dar ${cuenta} con esos números y también funcionar con cualquier otra lista.` },
          ],
          codigoInicial: `# Reto mixto: define contar_mayores(lista, limite) y muestra contar_mayores([${listaTexto}], ${limite}).\n`,
          ejemplo: codigo,
          verificar(ctx) {
            const numerosEnv = ctx.entorno.obtener('numeros');
            if (!Array.isArray(numerosEnv) || numerosEnv.length !== 6) {
              return { ok: false, detalle: `Crea la lista numeros con exactamente los 6 valores: [${listaTexto}].` };
            }
            const funcion = ctx.entorno.obtener('contar_mayores');
            if (!global.Interpreter.esFuncion(funcion)) {
              return { ok: false, detalle: 'Define la función contar_mayores(lista, limite) con «def».' };
            }
            if (global.Interpreter.parametrosDe(funcion).length !== 2) {
              return { ok: false, detalle: 'La función contar_mayores debe recibir dos parámetros: contar_mayores(lista, limite).' };
            }
            if (!astTiene(ctx.ast, (nodo) => nodo.tipo === 'Para')) return { ok: false, detalle: 'Recorre la lista con un bucle for dentro de la función.' };
            if (!astTiene(ctx.ast, (nodo) => nodo.tipo === 'Si')) return { ok: false, detalle: 'Comprueba cada número con un if dentro del bucle.' };
            if (!astTieneComparacion(ctx.ast, '>')) return { ok: false, detalle: 'Compara cada número con el límite usando >.' };
            const ocultos = probarFuncion(ctx.entorno, 'contar_mayores', [
              { args: [[], 5], esperado: 0 },
              { args: [[1, 9], 5], esperado: 1 },
              { args: [[6, 7, 8], 5], esperado: 3 },
              { args: [[5, 5, 5], 5], esperado: 0 },
              { args: [[10, 20, 30], 15], esperado: 2 },
            ]);
            if (!ocultos.ok) return ocultos;
            return compararSalida(ctx.lineas, esperado);
          },
        };
      },
    },

    {
      id: 23,
      titulo: 'Reto mixto: fin de semana',
      concepto: 'Lógica or y acumulador +=',
      etiqueta: 'or · +=',
      xp: 475,
      rama: 'mente',
      explicacion: [
        'Este reto combina listas, bucles for, condiciones y dos herramientas nuevas: el operador lógico or y la asignación con +=.',
        'or («o») es verdadero si se cumple al menos una de las dos condiciones: dia == "sábado" or dia == "domingo" se cumple en sábado y también en domingo.',
        '+= es un atajo para acumular: total += 1 hace lo mismo que total = total + 1. Suma el valor de la derecha a la variable de la izquierda y guarda el resultado en ella. También funciona con textos: saludo += "!" añade un signo.',
        'Para contar: empieza con findes = 0; dentro del for, si el día cumple la condición unida con or, haz findes += 1. Al terminar el bucle, print(findes) muestra el total.',
        'Este reto pide usar tanto or como +=: si usas dos if separados sin or o escribes findes = findes + 1, el verificador te lo recordará.',
      ],
      generar(semilla) {
        const rng = crearRng(semilla);
        const pool = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
        const dias = rng.varios(pool, 5);
        const findes = dias.filter((d) => d === 'sábado' || d === 'domingo').length;
        const esperado = [String(findes)];
        const listaTexto = dias.map((d) => `"${d}"`).join(', ');
        const codigo = [
          `dias = [${listaTexto}]`,
          'findes = 0',
          '',
          'for dia in dias:',
          '    if dia == "sábado" or dia == "domingo":',
          '        findes += 1',
          '',
          'print(findes)',
        ].join('\n');
        return {
          semilla,
          datos: { dias, findes },
          historia: `Reto mixto: crea la lista dias con estos textos exactos: ${listaTexto}. Recórrela con for y cuenta cuántos días son fin de semana («sábado» o «domingo») usando or y el acumulador +=. Muestra el total.`,
          objetivoTexto: `La pantalla debe mostrar ${findes}, usando la lista dias, un bucle for, el operador or y +=.`,
          esperado,
          pistas: [
            { texto: 'Solución: lista con los días, contador findes = 0, for, if con or y findes += 1, y print al final.', codigo },
            { texto: `Cuenta a mano: de [${listaTexto}], ¿cuántos son sábado o domingo? Debe dar ${findes}. Prueba a cambiar la lista y verás que el bucle se adapta.` },
          ],
          codigoInicial: `# Reto mixto: crea dias = [${listaTexto}] y cuenta los fines de semana con or y +=.\n`,
          ejemplo: codigo,
          verificar(ctx) {
            const diasEnv = ctx.entorno.obtener('dias');
            if (!Array.isArray(diasEnv) || diasEnv.length !== 5) {
              return { ok: false, detalle: `Crea la lista dias con exactamente los 5 textos: [${listaTexto}].` };
            }
            if (!astTiene(ctx.ast, (nodo) => nodo.tipo === 'Logico' && nodo.op === 'or')) {
              return { ok: false, detalle: 'Usa el operador or para unir las dos condiciones (sábado o domingo).' };
            }
            if (!astTiene(ctx.ast, (nodo) => nodo.tipo === 'AsignarCompuesto' && nodo.op === '+=')) {
              return { ok: false, detalle: 'Usa el acumulador += para sumar los días de fin de semana (findes += 1).' };
            }
            const findesEnv = ctx.entorno.obtener('findes');
            if (findesEnv !== findes) {
              return { ok: false, detalle: `La variable findes debe terminar valiendo ${findes} y vale ${findesEnv === undefined ? 'nada (no declarada)' : findesEnv}.` };
            }
            return compararSalida(ctx.lineas, esperado);
          },
        };
      },
    },

    {
      id: 24,
      titulo: 'Jefe final: El Oráculo del Código',
      concepto: 'Jefe final · Funciones, while y +=',
      etiqueta: '¡JEFE FINAL!',
      xp: 500,
      rama: 'ritmo',
      explicacion: [
        'Último desafío de la pre-alfa: mezcla funciones, bucle while, acumulador +=, return y conversión a texto con str().',
        'Define suma_hasta(n): debe devolver la suma de todos los números del 1 al n. Empieza total = 0 e i = 1; con un while i <= n suma i a total (total += i) y aumenta i (i += 1) en cada vuelta.',
        'Cuando i supera a n el while termina y return total entrega la suma. Comprueba: suma_hasta(3) = 1 + 2 + 3 = 6. Si n es 0, el while no entra y devuelve 0.',
        'La función debe funcionar para cualquier n, no solo para el del enunciado: el verificador la prueba con varios valores ocultos.',
        'Al final muestra el resultado con el texto «Suma: » unido con str(): print("Suma: " + str(suma_hasta(N))).',
      ],
      generar(semilla) {
        const rng = crearRng(semilla);
        const n = rng.entero(4, 12);
        const total = (n * (n + 1)) / 2;
        const esperado = [`Suma: ${total}`];
        const codigo = [
          'def suma_hasta(n):',
          '    total = 0',
          '    i = 1',
          '    while i <= n:',
          '        total += i',
          '        i += 1',
          '    return total',
          '',
          `print("Suma: " + str(suma_hasta(${n})))`,
        ].join('\n');
        return {
          semilla,
          datos: { n, total },
          historia: `JEFE FINAL: el Oráculo del Código te desafía. Define suma_hasta(n) que devuelva la suma de 1 a n usando while y +=. Después muestra «Suma: » seguido de suma_hasta(${n}) convertido con str().`,
          objetivoTexto: `La pantalla debe mostrar «Suma: ${total}», usando una función suma_hasta con while, +=, return y str().`,
          esperado,
          pistas: [
            { texto: 'Solución del jefe: total = 0, i = 1, while i <= n con total += i e i += 1, return total y print con str().', codigo },
            { texto: `Comprobación: 1 + 2 + ... + ${n} = ${total}. Si n es 0 el while no entra y suma_hasta(0) devuelve 0; el verificador prueba también esos casos.` },
          ],
          codigoInicial: `# JEFE FINAL\n# Define suma_hasta(n) con while y +=, y muestra "Suma: " + str(suma_hasta(${n})).\n`,
          ejemplo: codigo,
          verificar(ctx) {
            const funcion = ctx.entorno.obtener('suma_hasta');
            if (!global.Interpreter.esFuncion(funcion)) return { ok: false, detalle: 'Define la función suma_hasta(n) con «def».' };
            if (global.Interpreter.parametrosDe(funcion).length !== 1) return { ok: false, detalle: 'La función suma_hasta debe recibir un solo parámetro: suma_hasta(n).' };
            if (!astTiene(ctx.ast, (nodo) => nodo.tipo === 'Mientras')) return { ok: false, detalle: 'Usa un bucle while dentro de la función.' };
            if (!astTiene(ctx.ast, (nodo) => nodo.tipo === 'AsignarCompuesto' && nodo.op === '+=')) return { ok: false, detalle: 'Usa la asignación += para acumular (total += i) y avanzar (i += 1).' };
            if (!astTiene(ctx.ast, (nodo) => nodo.tipo === 'Return')) return { ok: false, detalle: 'La función debe devolver el total con return.' };
            const usaStr = astTiene(ctx.ast, (nodo) => nodo.tipo === 'Llamada' && nodo.funcion && nodo.funcion.tipo === 'Nombre' && nodo.funcion.nombre === 'str');
            if (!usaStr) return { ok: false, detalle: 'Convierte el resultado a texto con str() para unirlo a «Suma: ».' };
            const ocultos = probarFuncion(ctx.entorno, 'suma_hasta', [
              { args: [0], esperado: 0 },
              { args: [1], esperado: 1 },
              { args: [5], esperado: 15 },
              { args: [10], esperado: 55 },
              { args: [12], esperado: 78 },
            ]);
            if (!ocultos.ok) return ocultos;
            return compararSalida(ctx.lineas, esperado);
          },
        };
      },
    },
  ];

  /* ===== Misiones fijas (Mundo 1, pruebas finales y práctica opcional) ===== */

  function misionFija(def) {
    return {
      ...def,
      fija: true,
      generar() {
        return {
          semilla: def.id,
          historia: def.historia,
          objetivoTexto: def.objetivoTexto,
          esperado: def.esperado,
          pistas: def.pistas,
          codigoInicial: def.codigoInicial,
          ejemplo: def.ejemplo,
          verificar: def.verificar,
        };
      },
    };
  }

  function misionSalida(def) {
    return misionFija({
      ...def,
      verificar(ctx) {
        const salida = compararSalida(ctx.lineas, def.esperado);
        if (!salida.ok) return salida;
        if (def.extra) return def.extra(ctx);
        return { ok: true };
      },
    });
  }

  const usaPrint = (ctx) => astTiene(ctx.ast, (n) => n.tipo === 'Llamada' && n.funcion && n.funcion.tipo === 'Nombre' && n.funcion.nombre === 'print')
    ? { ok: true }
    : { ok: false, detalle: 'Usa print(...) para mostrar el resultado.' };
  const usaMas = (ctx) => astTieneBinaria(ctx.ast, '+')
    ? { ok: true }
    : { ok: false, detalle: 'Este reto pide unir textos con el operador +.' };
  const usaTexto = (ctx) => astTiene(ctx.ast, (n) => n.tipo === 'Literal' && typeof n.valor === 'string')
    ? { ok: true }
    : { ok: false, detalle: 'Los textos deben ir entre comillas.' };

  function misionMicro(id, titulo, etiqueta, xp, historia, objetivo, esperado, explicacion, codigo, segundaPista, extra, codigoInicial) {
    return misionSalida({
      id,
      titulo,
      concepto: 'Mundo 1 · Nace un guerrero',
      etiqueta,
      xp,
      rama: 'voz',
      historia,
      objetivoTexto: objetivo,
      esperado,
      explicacion,
      pistas: [{ texto: 'Solución: copia esta línea (o insértala con el botón) y ejecuta.', codigo }, { texto: segundaPista }],
      codigoInicial: codigoInicial || `# ${objetivo}\n`,
      ejemplo: codigo,
      extra,
    });
  }

  const NUEVAS_MISIONES = [
    /* ---- Mundo 1: 14 misiones + prueba final (ids 25-39) + práctica 42 ---- */
    misionMicro(25, 'Aprende a hablar con los demás', 'print("...")', 40,
      'Despiertas sin voz en el Valle del Alba. El oráculo te enseña el hechizo de la palabra: muestra en pantalla: Hola, mundo',
      'La pantalla debe mostrar «Hola, mundo».', ['Hola, mundo'],
      ['print(...) significa «imprime»: muestra en pantalla lo que pongas dentro de los paréntesis.',
       'Los textos van entre comillas: "Hola, mundo". Las comillas no se ven en la pantalla; solo marcan dónde empieza y acaba el texto.',
       'Escribe print con su texto entre comillas y ejecuta.'],
      'print("Hola, mundo")',
      'Sin print(...) el texto no se muestra; sin comillas, la computadora cree que es un nombre. Usa siempre las dos cosas.',
      usaPrint, '# Muestra en pantalla: Hola, mundo\n'),

    misionMicro(26, 'Anuncia tu nombre', 'print("Soy Ada")', 40,
      'El oráculo quiere saber quién eres. Muestra en pantalla: Soy Ada',
      'La pantalla debe mostrar «Soy Ada».', ['Soy Ada'],
      ['print(...) muestra exactamente el texto que le des, respetando mayúsculas y espacios.',
       'El texto va entre comillas: "Soy Ada".',
       'Cambia el contenido de las comillas para cambiar el mensaje.'],
      'print("Soy Ada")',
      'Fíjate en la mayúscula de Ada y en el espacio entre Soy y Ada: la pantalla debe verse idéntica.',
      usaTexto, '# Muestra en pantalla: Soy Ada\n'),

    misionMicro(27, 'Saluda al oráculo', 'print("Saludos, oráculo")', 40,
      'El oráculo está escuchando. Preséntate con el saludo exacto: Saludos, oráculo',
      'La pantalla debe mostrar «Saludos, oráculo».', ['Saludos, oráculo'],
      ['El texto puede llevar tildes y comas: van dentro de las comillas.',
       'Aquí hay una coma y una tilde: escríbelas tal cual.',
       'print("Saludos, oráculo") muestra el saludo en una línea.'],
      'print("Saludos, oráculo")',
      'Copia con cuidado la coma y la tilde. Puedes usar el botón «Usar este código» de esta pista.',
      usaTexto, '# Muestra en pantalla: Saludos, oráculo\n'),

    misionMicro(28, 'Dos líneas, dos hechizos', 'dos print', 40,
      'El heraldo debe dar dos mensajes distintos: Hola, mundo y Estoy listo. Cada uno en una línea.',
      'La pantalla debe mostrar «Hola, mundo» y «Estoy listo», una en cada línea.', ['Hola, mundo', 'Estoy listo'],
      ['Cada print(...) muestra su texto en una línea nueva: si escribes dos print, salen dos líneas.',
       'El orden importa: primero el saludo y después el mensaje.',
       'Puedes escribir tantas líneas de print como quieras.'],
      'print("Hola, mundo")\nprint("Estoy listo")',
      'Escribe un print por cada línea que quieras mostrar. No hace falta unirlos con nada.',
      usaPrint, '# Muestra dos líneas: Hola, mundo / Estoy listo\n'),

    misionMicro(29, 'Une dos textos con +', 'texto + texto', 70,
      'El oráculo solo acepta el saludo si lo construyes uniendo dos piezas: "Hola, " y "mundo".',
      'La pantalla debe mostrar «Hola, mundo» usando el operador +.', ['Hola, mundo'],
      ['El signo + también une textos: "Hola, " + "mundo" produce "Hola, mundo".',
       'Fíjate en el espacio después de la coma dentro de la primera pieza: sin él quedaría Hola,mundo.',
       'Tab es un operador, no una coma: escribe print("Hola, " + "mundo").'],
      'print("Hola, " + "mundo")',
      'Los textos pegados deben llevar un + entre ellos. Respeta el espacio dentro de las comillas.',
      usaMas, '# Muestra Hola, mundo uniendo "Hola, " y "mundo" con +\n'),

    misionMicro(30, 'Une tu nombre', 'texto + texto', 70,
      'Construye el mensaje uniendo dos textos: "Soy " y "Ada". Muestra en pantalla: Soy Ada',
      'La pantalla debe mostrar «Soy Ada» usando +.', ['Soy Ada'],
      ['"Soy " ya incluye el espacio al final; "Ada" es la segunda pieza.',
       'Con + se pegan las dos piezas en orden: "Soy " + "Ada".',
       'Puedes cambiar una de las piezas y el mensaje cambia.'],
      'print("Soy " + "Ada")',
      'Si olvidas el espacio en "Soy ", la pantalla mostrará SoyAda. Prueba a corregirlo.',
      usaMas, '# Muestra Soy Ada uniendo "Soy " y "Ada" con +\n'),

    misionMicro(31, 'El heraldo', 'texto + texto + texto', 70,
      'Une tres piezas en el mismo orden: "Hola, ", "soy " y "Ada". El resultado debe ser: Hola, soy Ada',
      'La pantalla debe mostrar «Hola, soy Ada» usando +.', ['Hola, soy Ada'],
      ['Los operadores + se aplican de izquierda a derecha: ("Hola, " + "soy ") + "Ada".',
       'Cada pieza entre comillas conserva sus espacios.',
       'Junta las tres piezas con + dentro de print(...).'],
      'print("Hola, " + "soy " + "Ada")',
      'Comprueba que no falta ni sobra ningún espacio dentro de las comillas.',
      usaMas, '# Muestra Hola, soy Ada uniendo tres textos con +\n'),

    misionMicro(32, 'Comillas simples', "print('...')", 70,
      'A veces los pergaminos usan comillas simples. Muestra en pantalla: Hola, mundo usando comillas simples.',
      'La pantalla debe mostrar «Hola, mundo».', ['Hola, mundo'],
      ['Un texto puede ir entre comillas dobles (" ") o entre comillas simples (\' \').',
       'Las comillas simples se escriben con la tecla junto a Enter.',
       'Usa print con tu texto entre comillas simples: print(\'Hola, mundo\').'],
      "print('Hola, mundo')",
      'No mezcles comillas: si abres con simple, cierra con simple.',
      usaTexto, '# Muestra Hola, mundo usando comillas simples\n'),

    misionMicro(33, 'El grito del héroe', 'texto + texto', 70,
      'Añade una exclamación al saludo uniendo "Hola, mundo" con "!". Muestra en pantalla: Hola, mundo!',
      'La pantalla debe mostrar «Hola, mundo!» usando +.', ['Hola, mundo!'],
      ['La segunda pieza es solo el signo: "!".',
       'Une las dos piezas con + dentro de print(...).',
       'El resultado pega la exclamación al final del saludo.'],
      'print("Hola, mundo" + "!")',
      'Fíjate en que "!" lleva las comillas y el signo dentro.',
      usaMas, '# Muestra Hola, mundo! uniendo el saludo con "!"\n'),

    misionMicro(34, 'Tres líneas del valle', 'tres print', 110,
      'El oráculo exige tres mensajes en orden, uno por línea: Nace un guerrero / Valle del Alba / Hola, mundo',
      'La pantalla debe mostrar esas tres líneas en orden.', ['Nace un guerrero', 'Valle del Alba', 'Hola, mundo'],
      ['Tres print seguidos producen tres líneas en el mismo orden.',
       'Cada texto va entre comillas dentro de su propio print.',
       'Puedes usar un print con ... + ... si quieres unir piezas, pero aquí basta con tres print.'],
      'print("Nace un guerrero")\nprint("Valle del Alba")\nprint("Hola, mundo")',
      'El texto de cada línea debe coincidir letra por letra, incluidas las mayúsculas.',
      usaPrint, '# Muestra tres líneas: Nace un guerrero / Valle del Alba / Hola, mundo\n'),

    misionMicro(35, 'Mensaje del oráculo', 'print("...")', 110,
      'El oráculo dicta su mensaje y no admite errores: Oráculo: bienvenido, aprendiz.',
      'La pantalla debe mostrar exactamente «Oráculo: bienvenido, aprendiz.».', ['Oráculo: bienvenido, aprendiz.'],
      ['El texto tiene dos puntos, una coma y un punto final: todo va dentro de las comillas.',
       'Las tildes (á) también van dentro de las comillas.',
       'Un solo print muestra toda la frase en una línea.'],
      'print("Oráculo: bienvenido, aprendiz.")',
      'Revisa los signos: «:» después de Oráculo, coma después de bienvenido y punto al final.',
      usaTexto, '# Muestra: Oráculo: bienvenido, aprendiz.\n'),

    misionMicro(36, 'Une cuatro piezas', 'texto + texto + texto + texto', 110,
      'Construye «Hola, mundo!» uniendo cuatro piezas: "Hola", ", ", "mundo" y "!".',
      'La pantalla debe mostrar «Hola, mundo!» usando +.', ['Hola, mundo!'],
      ['El orden de las piezas es el orden del resultado: "Hola" + ", " + "mundo" + "!".',
       'Los espacios y signos van dentro de las piezas correspondientes.',
       'Puedes encadenar tantos + como piezas necesites.'],
      'print("Hola" + ", " + "mundo" + "!")',
      'Comprueba cada pieza: "Hola" sin coma, ", " con coma y espacio, "mundo" y "!".',
      usaMas, '# Muestra Hola, mundo! uniendo cuatro piezas con +\n'),

    misionMicro(37, 'El discurso', 'dos líneas con +', 110,
      'El heraldo da dos mensajes, y cada uno debe construirse uniendo dos textos: Hola, mundo y Soy Ada.',
      'La pantalla debe mostrar «Hola, mundo» y «Soy Ada», usando + en ambos.', ['Hola, mundo', 'Soy Ada'],
      ['Cada línea es un print con dos textos unidos por +.',
       'Primera línea: "Hola, " + "mundo"; segunda: "Soy " + "Ada".',
       'No olvides que cada print va en su propia línea del código.'],
      'print("Hola, " + "mundo")\nprint("Soy " + "Ada")',
      'El verificador exige el operador + en tu código, no solo el texto correcto.',
      usaMas, '# Muestra dos líneas: Hola, mundo / Soy Ada, cada una con +\n'),

    misionMicro(38, 'Prepara tu presentación', 'texto + texto + texto', 110,
      'Prepara tu discurso completo uniendo tres textos: "Hola, soy ", "Ada" y " y estoy listo".',
      'La pantalla debe mostrar «Hola, soy Ada y estoy listo» usando +.', ['Hola, soy Ada y estoy listo'],
      ['Ordena las piezas: "Hola, soy " + "Ada" + " y estoy listo".',
       'El espacio antes de «y» está al principio de la tercera pieza: " y estoy listo".',
       'Un solo print con la cadena de + muestra toda la presentación.'],
      'print("Hola, soy " + "Ada" + " y estoy listo")',
      'Si dos palabras quedan pegadas, te falta un espacio dentro de alguna comilla.',
      usaMas, '# Muestra: Hola, soy Ada y estoy listo (con +)\n'),

    misionSalida({
      id: 39,
      titulo: 'La prueba del heraldo',
      concepto: 'Prueba final · Mundo 1',
      etiqueta: '¡PRUEBA FINAL!',
      xp: 200,
      rama: 'voz',
      historia: 'PRUEBA FINAL DEL MUNDO 1: el heraldo debe anunciar cuatro mensajes, uno por línea: Nace un guerrero / Hola, mundo / Soy Ada / Listo para el campo de batalla. Usa print y une al menos un mensaje con +.',
      objetivoTexto: 'La pantalla debe mostrar las cuatro líneas en orden y usar al menos un +.',
      esperado: ['Nace un guerrero', 'Hola, mundo', 'Soy Ada', 'Listo para el campo de batalla'],
      explicacion: [
        'La prueba final reúne todo el Mundo 1: varios print, textos entre comillas y una unión con +.',
        'Cada mensaje va en su propio print y en el orden pedido.',
        'Une al menos uno de los mensajes con + para demostrar que sabes construir textos: por ejemplo "Hola, " + "mundo".',
      ],
      pistas: [
        { texto: 'Solución: cuatro print en orden, con el segundo construido con +.', codigo: 'print("Nace un guerrero")\nprint("Hola, " + "mundo")\nprint("Soy Ada")\nprint("Listo para el campo de batalla")' },
        { texto: 'Comprueba línea a línea: mayúsculas, comas y espacios deben coincidir con el objetivo.' },
      ],
      codigoInicial: '# PRUEBA FINAL DEL MUNDO 1: muestra las cuatro líneas en orden (usa + al menos una vez).\n',
      ejemplo: 'print("Nace un guerrero")\nprint("Hola, " + "mundo")\nprint("Soy Ada")\nprint("Listo para el campo de batalla")',
      extra: usaMas,
    }),

    /* ---- Práctica independiente (opcional, única) ---- */
    misionSalida({
      id: 42,
      titulo: 'Práctica: saludos del valle',
      concepto: 'Práctica · Mundo 1',
      etiqueta: 'práctica',
      xp: 40,
      rama: 'voz',
      historia: 'Práctica opcional: muestra dos líneas, Hola, mundo y Bienvenido, héroe.',
      objetivoTexto: 'La pantalla debe mostrar «Hola, mundo» y «Bienvenido, héroe».',
      esperado: ['Hola, mundo', 'Bienvenido, héroe'],
      explicacion: ['Práctica libre del Mundo 1: dos print, uno por línea.', 'Cada mensaje va entre comillas y en el orden pedido.', 'Puedes repetir el reto en cualquier momento, pero la XP solo se gana la primera vez.'],
      pistas: [
        { texto: 'Solución: dos print con los textos exactos.', codigo: 'print("Hola, mundo")\nprint("Bienvenido, héroe")' },
        { texto: 'Revisa la coma de «Bienvenido, héroe».' },
      ],
      codigoInicial: '# Práctica: muestra Hola, mundo y Bienvenido, héroe (una por línea)\n',
      ejemplo: 'print("Hola, mundo")\nprint("Bienvenido, héroe")',
      extra: usaPrint,
    }),

    misionSalida({
      id: 43,
      titulo: 'Práctica: cuentas del mercado',
      concepto: 'Práctica · Mundo 2',
      etiqueta: 'práctica',
      xp: 70,
      rama: 'manos',
      historia: 'Práctica opcional de números: muestra el resultado de 8 * 7, de 50 // 6 y de 50 % 6, uno por línea.',
      objetivoTexto: 'La pantalla debe mostrar 56, 8 y 2, en ese orden.',
      esperado: ['56', '8', '2'],
      explicacion: ['Usa multiplicación (*), división entera (//) y resto (%) dentro de print.', '50 // 6 = 8 porque 6 entra 8 veces enteras en 50; 50 % 6 = 2 porque sobran 2.', 'Puedes comprobarlo: 6 * 8 + 2 = 50.'],
      pistas: [
        { texto: 'Solución: tres print con las operaciones.', codigo: 'print(8 * 7)\nprint(50 // 6)\nprint(50 % 6)' },
        { texto: 'No escribas los resultados a mano: el verificador exige los operadores * , // y %.' },
      ],
      codigoInicial: '# Muestra 8 * 7, 50 // 6 y 50 % 6\n',
      ejemplo: 'print(8 * 7)\nprint(50 // 6)\nprint(50 % 6)',
      extra: (ctx) => (!astTieneBinaria(ctx.ast, '*') || !astTieneBinaria(ctx.ast, '//') || !astTieneBinaria(ctx.ast, '%'))
        ? { ok: false, detalle: 'Usa los operadores *, // y % en tu código.' } : { ok: true },
    }),

    misionSalida({
      id: 44,
      titulo: 'Práctica: ficha del aventurero',
      concepto: 'Práctica · Mundo 3',
      etiqueta: 'práctica',
      xp: 70,
      rama: 'voz',
      historia: 'Práctica opcional: declara nombre = "Ada" y nivel = 3, y muestra «Ada: nivel 3» usando + y str().',
      objetivoTexto: 'La pantalla debe mostrar «Ada: nivel 3» usando variables y str().',
      esperado: ['Ada: nivel 3'],
      explicacion: ['Guarda el texto y el número en dos variables.', 'str(nivel) convierte el número en texto para poder unirlo con +.', 'Muestra la unión con print(...).'],
      pistas: [
        { texto: 'Solución: dos variables y un print con + y str().', codigo: 'nombre = "Ada"\nnivel = 3\nprint(nombre + ": nivel " + str(nivel))' },
        { texto: 'Sin str(nivel) no puedes unir un número a un texto.' },
      ],
      codigoInicial: '# Declara nombre = "Ada" y nivel = 3; muestra: Ada: nivel 3\n',
      ejemplo: 'nombre = "Ada"\nnivel = 3\nprint(nombre + ": nivel " + str(nivel))',
      extra: (ctx) => {
        if (ctx.entorno.obtener('nombre') !== 'Ada' || ctx.entorno.obtener('nivel') !== 3) return { ok: false, detalle: 'Declara nombre = "Ada" y nivel = 3.' };
        if (!astTiene(ctx.ast, (n) => n.tipo === 'Llamada' && n.funcion && n.funcion.tipo === 'Nombre' && n.funcion.nombre === 'str')) return { ok: false, detalle: 'Usa str(nivel) para convertir el número en texto.' };
        return { ok: true };
      },
    }),

    misionSalida({
      id: 45,
      titulo: 'Práctica: par o impar',
      concepto: 'Práctica · Mundo 4',
      etiqueta: 'práctica',
      xp: 70,
      rama: 'mente',
      historia: 'Práctica opcional: declara numero = 8. Si numero % 2 == 0 muestra «par»; si no, «impar».',
      objetivoTexto: 'La pantalla debe mostrar «par», con numero = 8 y un if.',
      esperado: ['par'],
      explicacion: ['numero % 2 devuelve el resto de dividir entre 2: 0 si es par, 1 si es impar.', 'Con if comparas ese resto con 0 y decides qué mostrar.', 'No olvides declarar numero = 8 antes del if.'],
      pistas: [
        { texto: 'Solución: variable numero, if con % y ==, y un else.', codigo: 'numero = 8\nif numero % 2 == 0:\n    print("par")\nelse:\n    print("impar")' },
        { texto: 'Fíjate en los dos iguales (==) para comparar y en los dos puntos del if.' },
      ],
      codigoInicial: '# Declara numero = 8 y muestra par o impar con if\n',
      ejemplo: 'numero = 8\nif numero % 2 == 0:\n    print("par")\nelse:\n    print("impar")',
      extra: (ctx) => {
        if (ctx.entorno.obtener('numero') !== 8) return { ok: false, detalle: 'Deja la variable numero = 8.' };
        if (!astTiene(ctx.ast, (n) => n.tipo === 'Si')) return { ok: false, detalle: 'Usa un if para decidir.' };
        if (!astTieneBinaria(ctx.ast, '%')) return { ok: false, detalle: 'Comprueba la paridad con el operador %.' };
        return { ok: true };
      },
    }),

    misionFija({
      id: 46,
      titulo: 'Práctica: el eco del valle',
      concepto: 'Práctica · Mundo 6',
      etiqueta: 'práctica',
      xp: 110,
      rama: 'ritmo',
      historia: 'Práctica opcional: define eco(texto, veces) que muestre texto en pantalla veces veces (una por línea) y llama a eco("Hola", 3).',
      objetivoTexto: 'La pantalla debe mostrar «Hola» tres veces y usar una función eco con un bucle for.',
      esperado: ['Hola', 'Hola', 'Hola'],
      explicacion: ['Una función puede recibir dos parámetros, como texto y veces.', 'Dentro, un for i in range(veces): repite el print(texto) las veces pedidas.', 'Después de definirla, llámala con eco("Hola", 3).'],
      pistas: [
        { texto: 'Solución: función eco con dos parámetros y un for que imprime.', codigo: 'def eco(texto, veces):\n    for i in range(veces):\n        print(texto)\n\neco("Hola", 3)' },
        { texto: 'El verificador exige que eco reciba 2 parámetros y que uses un bucle for.' },
      ],
      codigoInicial: '# Define eco(texto, veces) con un for y llama a eco("Hola", 3)\n',
      ejemplo: 'def eco(texto, veces):\n    for i in range(veces):\n        print(texto)\n\neco("Hola", 3)',
      verificar(ctx) {
        const funcion = ctx.entorno.obtener('eco');
        if (!global.Interpreter.esFuncion(funcion)) return { ok: false, detalle: 'Define la función eco(texto, veces) con def.' };
        if (global.Interpreter.parametrosDe(funcion).length !== 2) return { ok: false, detalle: 'eco debe recibir dos parámetros: eco(texto, veces).' };
        if (!astTiene(ctx.ast, (n) => n.tipo === 'Para')) return { ok: false, detalle: 'Usa un bucle for dentro de eco para repetir el print.' };
        return compararSalida(ctx.lineas, ['Hola', 'Hola', 'Hola']);
      },
    }),

    misionFija({
      id: 47,
      titulo: 'Práctica: suma de la lista',
      concepto: 'Práctica · Mundo 6',
      etiqueta: 'práctica',
      xp: 110,
      rama: 'ritmo',
      historia: 'Práctica opcional: crea numeros = [3, 5, 7, 10], define suma_lista(lista) que sume sus elementos con un bucle for y devuelva el total, y muestra suma_lista(numeros).',
      objetivoTexto: 'La pantalla debe mostrar 25 usando una función suma_lista que recorra la lista.',
      esperado: ['25'],
      explicacion: ['Empieza con total = 0 y recorre la lista con for numero in lista.', 'En cada vuelta suma el número con total += numero; al final return total.', 'La función debe servir para cualquier lista, no solo para esta.'],
      pistas: [
        { texto: 'Solución: for sobre la lista sumando en un acumulador con +=.', codigo: 'numeros = [3, 5, 7, 10]\n\ndef suma_lista(lista):\n    total = 0\n    for numero in lista:\n        total += numero\n    return total\n\nprint(suma_lista(numeros))' },
        { texto: 'Comprueba: 3 + 5 + 7 + 10 = 25. El verificador probará la función con otras listas.' },
      ],
      codigoInicial: '# Crea numeros = [3, 5, 7, 10], define suma_lista(lista) y muestra suma_lista(numeros)\n',
      ejemplo: 'numeros = [3, 5, 7, 10]\n\ndef suma_lista(lista):\n    total = 0\n    for numero in lista:\n        total += numero\n    return total\n\nprint(suma_lista(numeros))',
      verificar(ctx) {
        const numeros = ctx.entorno.obtener('numeros');
        if (!Array.isArray(numeros) || numeros.length !== 4) return { ok: false, detalle: 'Crea la lista numeros = [3, 5, 7, 10].' };
        const funcion = ctx.entorno.obtener('suma_lista');
        if (!global.Interpreter.esFuncion(funcion)) return { ok: false, detalle: 'Define la función suma_lista(lista) con def.' };
        if (global.Interpreter.parametrosDe(funcion).length !== 1) return { ok: false, detalle: 'suma_lista debe recibir un parámetro: suma_lista(lista).' };
        if (!astTiene(ctx.ast, (n) => n.tipo === 'Para')) return { ok: false, detalle: 'Recorre la lista con un bucle for dentro de la función.' };
        const ocultos = probarFuncion(ctx.entorno, 'suma_lista', [
          { args: [[]], esperado: 0 },
          { args: [[1, 2, 3]], esperado: 6 },
          { args: [[10, 20]], esperado: 30 },
        ]);
        if (!ocultos.ok) return ocultos;
        return compararSalida(ctx.lineas, ['25']);
      },
    }),

    /* ---- Pruebas finales nuevas de los mundos 3 y 4 ---- */
    misionSalida({
      id: 40,
      titulo: 'Prueba del cofre: memoria y texto',
      concepto: 'Prueba final · Mundo 3',
      etiqueta: '¡PRUEBA FINAL!',
      xp: 200,
      rama: 'voz',
      historia: 'PRUEBA FINAL DEL MUNDO 3: declara edad = 12 y monedas = 5. Muestra «Edad: 12» y «Monedas: 5» usando str(), y después el resultado de int("8") + 4.',
      objetivoTexto: 'La pantalla debe mostrar «Edad: 12», «Monedas: 5» y «12».',
      esperado: ['Edad: 12', 'Monedas: 5', '12'],
      explicacion: ['Las variables guardan los números; str(...) los convierte en texto para unirlos con +.', 'int("8") convierte el texto "8" en número 8, y 8 + 4 da 12.', 'Usa tres print: dos con str(variable) y uno con int(...) + 4.'],
      pistas: [
        { texto: 'Solución: variables edad y monedas, dos print con str y uno con int.', codigo: 'edad = 12\nmonedas = 5\nprint("Edad: " + str(edad))\nprint("Monedas: " + str(monedas))\nprint(int("8") + 4)' },
        { texto: 'Cuidado con los espacios después de los dos puntos: van dentro de las comillas ("Edad: ").' },
      ],
      codigoInicial: '# Declara edad = 12 y monedas = 5; muestra Edad: 12, Monedas: 5 y 12\n',
      ejemplo: 'edad = 12\nmonedas = 5\nprint("Edad: " + str(edad))\nprint("Monedas: " + str(monedas))\nprint(int("8") + 4)',
      extra: (ctx) => {
        if (ctx.entorno.obtener('edad') !== 12 || ctx.entorno.obtener('monedas') !== 5) return { ok: false, detalle: 'Declara edad = 12 y monedas = 5.' };
        const tiene = (nombre) => astTiene(ctx.ast, (n) => n.tipo === 'Llamada' && n.funcion && n.funcion.tipo === 'Nombre' && n.funcion.nombre === nombre);
        if (!tiene('str') || !tiene('int')) return { ok: false, detalle: 'Usa str() para los textos y int() para convertir "8".' };
        return { ok: true };
      },
    }),

    misionSalida({
      id: 41,
      titulo: 'Prueba: el guardián de las puertas',
      concepto: 'Prueba final · Mundo 4',
      etiqueta: '¡PRUEBA FINAL!',
      xp: 200,
      rama: 'mente',
      historia: 'PRUEBA FINAL DEL MUNDO 4: declara numero = 7. Muestra «impar» si numero no es par; «entre 1 y 9» si numero > 0 and numero < 10 (si no, «fuera de rango»); y «listo» si not (numero == 0).',
      objetivoTexto: 'La pantalla debe mostrar «impar», «entre 1 y 9» y «listo», en ese orden, usando if, and y not.',
      esperado: ['impar', 'entre 1 y 9', 'listo'],
      explicacion: ['Primera puerta: numero % 2 == 0 decide par/impar con if/else.', 'Segunda puerta: combina dos comparaciones con and (numero > 0 and numero < 10) y añade else.', 'Tercera puerta: usa not para invertir una comparación: not (numero == 0).'],
      pistas: [
        { texto: 'Solución: tres if/else seguidos, uno con %, otro con and y otro con not.', codigo: 'numero = 7\n\nif numero % 2 == 0:\n    print("par")\nelse:\n    print("impar")\n\nif numero > 0 and numero < 10:\n    print("entre 1 y 9")\nelse:\n    print("fuera de rango")\n\nif not (numero == 0):\n    print("listo")' },
        { texto: 'El verificador exige la variable numero = 7, un if, el operador and y el operador not.' },
      ],
      codigoInicial: '# PRUEBA FINAL DEL MUNDO 4: declara numero = 7 y muestra impar / entre 1 y 9 / listo\n',
      ejemplo: 'numero = 7\n\nif numero % 2 == 0:\n    print("par")\nelse:\n    print("impar")\n\nif numero > 0 and numero < 10:\n    print("entre 1 y 9")\nelse:\n    print("fuera de rango")\n\nif not (numero == 0):\n    print("listo")',
      extra: (ctx) => {
        if (ctx.entorno.obtener('numero') !== 7) return { ok: false, detalle: 'Deja la variable numero = 7.' };
        if (!astTiene(ctx.ast, (n) => n.tipo === 'Si')) return { ok: false, detalle: 'Usa if para decidir.' };
        if (!astTiene(ctx.ast, (n) => n.tipo === 'Logico' && n.op === 'and')) return { ok: false, detalle: 'Combina las dos comparaciones con and.' };
        if (!astTiene(ctx.ast, (n) => n.tipo === 'Unario' && n.op === 'not')) return { ok: false, detalle: 'Usa not para la tercera salida.' };
        return { ok: true };
      },
    }),
  ];

  for (const mision of NUEVAS_MISIONES) NIVELES.push(mision);

  /* ===== Micro-misiones por mundo (ampliación a 14 + prueba final) ===== */

  const requiereBinaria = (...ops) => (ctx) => ops.every((op) => astTieneBinaria(ctx.ast, op))
    ? { ok: true }
    : { ok: false, detalle: `Este reto pide usar el operador: ${ops.join(', ')}.` };
  const requiereLlamada = (nombre) => (ctx) => astTiene(ctx.ast, (n) => n.tipo === 'Llamada' && n.funcion && n.funcion.tipo === 'Nombre' && n.funcion.nombre === nombre)
    ? { ok: true }
    : { ok: false, detalle: `Este reto pide usar ${nombre}(...).` };
  const requiereNodo = (tipo, detalle) => (ctx) => astTiene(ctx.ast, (n) => n.tipo === tipo)
    ? { ok: true }
    : { ok: false, detalle };
  const requiereLogico = (op) => (ctx) => astTiene(ctx.ast, (n) => n.tipo === 'Logico' && n.op === op)
    ? { ok: true }
    : { ok: false, detalle: `Combina condiciones con el operador ${op}.` };
  const requiereNo = (ctx) => astTiene(ctx.ast, (n) => n.tipo === 'Unario' && n.op === 'not')
    ? { ok: true }
    : { ok: false, detalle: 'Usa el operador not en la condición.' };
  const requiereComparacion = (op) => (ctx) => astTieneComparacion(ctx.ast, op)
    ? { ok: true }
    : { ok: false, detalle: `Usa la comparación ${op}.` };
  const requiereEnv = (valores, extra) => (ctx) => {
    for (const clave of Object.keys(valores)) {
      if (ctx.entorno.obtener(clave) !== valores[clave]) {
        return { ok: false, detalle: `Comprueba la variable ${clave} = ${JSON.stringify(valores[clave])}.` };
      }
    }
    return extra ? extra(ctx) : { ok: true };
  };
  const requiereAsignarCompuesto = (op) => (ctx) => astTiene(ctx.ast, (n) => n.tipo === 'AsignarCompuesto' && (!op || n.op === op))
    ? { ok: true }
    : { ok: false, detalle: `Usa la asignación aumentada ${op || '+='}.` };
  const requiereFuncion = (nombre, parametros, casos) => (ctx) => {
    const fn = ctx.entorno.obtener(nombre);
    if (!global.Interpreter.esFuncion(fn)) return { ok: false, detalle: `Define la función ${nombre}() con «def».` };
    if (global.Interpreter.parametrosDe(fn).length !== parametros) {
      return { ok: false, detalle: `${nombre}() debe recibir ${parametros} parámetro(s).` };
    }
    if (casos && casos.length) return probarFuncion(ctx.entorno, nombre, casos);
    return { ok: true };
  };
  const combinacion = (...fns) => (ctx) => {
    for (const fn of fns) {
      const r = fn(ctx);
      if (!r.ok) return r;
    }
    return { ok: true };
  };

  const CONCEPTO_POR_RAMA = { manos: 'Operaciones', voz: 'Datos y texto', mente: 'Decisiones', ritmo: 'Bucles y listas' };

  function micro(id, rama, titulo, etiqueta, xp, historia, esperado, codigo, clave, extra, codigoInicial) {
    return misionSalida({
      id,
      titulo,
      concepto: CONCEPTO_POR_RAMA[rama] || 'Misiones',
      etiqueta,
      xp,
      rama,
      historia,
      objetivoTexto: `La pantalla debe mostrar ${esperado.map((l) => '«' + l + '»').join(', ')}.`,
      esperado,
      explicacion: [
        clave,
        'Ejecuta el programa y compara lo que aparece en la pantalla con el resultado esperado.',
        'Si algo falla, lee el aviso junto al botón Ejecutar: te dice la línea y qué corregir.',
      ],
      pistas: [
        { texto: 'Solución: puedes insertarla con el botón o escribirla tú.', codigo },
        { texto: `Comprueba que tu programa muestre exactamente: ${esperado.join(' / ')}.` },
      ],
      codigoInicial: codigoInicial || `# ${titulo}: escribe tu código aquí\n`,
      ejemplo: codigo,
      extra,
    });
  }

  const MICRO_MISIONES = [
    /* ---- Mundo 2 · El oráculo y los números (manos) ---- */
    micro(48, 'manos', 'Suma del herrero', '+', 40, 'El herrero suma 9 + 4 monedas de hierro. Muestra el resultado de 9 + 4.', ['13'], 'print(9 + 4)', 'El operador + suma números y print muestra el resultado.', requiereBinaria('+')),
    micro(49, 'manos', 'Resta del mercader', '-', 40, 'El mercader tenía 15 monedas y gastó 6. Muestra el resultado de 15 - 6.', ['9'], 'print(15 - 6)', 'El operador - resta: 15 - 6 es 9.', requiereBinaria('-')),
    micro(50, 'manos', 'Multiplica las antorchas', '*', 40, '6 estanterías con 7 antorchas cada una. Muestra el resultado de 6 * 7.', ['42'], 'print(6 * 7)', 'El operador * multiplica; se escribe con asterisco, no con la letra equis.', requiereBinaria('*')),
    micro(51, 'manos', 'Reparte el pan', '/', 40, 'Reparte 20 panes entre 4 aldeanos. Muestra el resultado de 20 / 4.', ['5'], 'print(20 / 4)', 'El operador / divide y da el resultado exacto cuando es entero.', requiereBinaria('/')),
    micro(52, 'manos', 'Paréntesis del sabio', '( )', 70, 'Calcula (8 + 2) * 3: primero el paréntesis y luego la multiplicación.', ['30'], 'print((8 + 2) * 3)', 'Lo que está dentro de los paréntesis se calcula primero: 8 + 2 = 10 y 10 * 3 = 30.', requiereBinaria('*', '+')),
    micro(53, 'manos', 'Doble operación', 'dos print', 70, 'Muestra dos resultados, uno por línea: 10 + 5 y 20 - 8.', ['15', '12'], 'print(10 + 5)\nprint(20 - 8)', 'Un print por línea; cada uno calcula su propia operación.', requiereBinaria('+', '-')),
    micro(54, 'manos', 'Multiplica y suma', 'precedencia', 70, 'Muestra el resultado de 4 * 3 + 5 respetando el orden de las operaciones.', ['17'], 'print(4 * 3 + 5)', 'La multiplicación se hace antes que la suma: 4 * 3 = 12 y 12 + 5 = 17.', requiereBinaria('*', '+')),
    micro(55, 'manos', 'Doble paréntesis', '( ) * ( )', 110, 'Muestra el resultado de (10 - 2) * (3 + 1).', ['32'], 'print((10 - 2) * (3 + 1))', 'Calcula cada paréntesis por separado: 8 y 4; luego 8 * 4 = 32.', requiereBinaria('*', '-', '+')),
    micro(56, 'manos', 'La cuenta del oráculo', 'tres cuentas', 110, 'Muestra tres líneas: 7 * 8, 100 - 37 y 81 / 9.', ['56', '63', '9'], 'print(7 * 8)\nprint(100 - 37)\nprint(81 / 9)', 'Tres operaciones distintas, una por print.', requiereBinaria('*', '-', '/')),
    micro(57, 'manos', 'Con y sin paréntesis', 'precedencia', 110, 'Muestra 3 + 4 * 2 y después (3 + 4) * 2 para ver la diferencia.', ['11', '14'], 'print(3 + 4 * 2)\nprint((3 + 4) * 2)', 'Sin paréntesis primero se multiplica (3 + 8 = 11); con paréntesis primero se suma (7 * 2 = 14).', requiereBinaria('+', '*')),

    /* ---- Mundo 3 · Cajas de memoria (voz) ---- */
    micro(58, 'voz', 'Primera variable', 'x = ...', 40, 'Guarda el texto "Hola" en una variable llamada mensaje y muéstrala.', ['Hola'], 'mensaje = "Hola"\nprint(mensaje)', 'Una variable guarda un valor con nombre: mensaje = "Hola". Después print(mensaje) muestra lo guardado.', requiereNodo('Asignar', 'Usa una variable con = para guardar el texto.')),
    micro(59, 'voz', 'Guarda un número', 'x = 42', 40, 'Guarda el número 42 en una variable llamada numero y muéstralo.', ['42'], 'numero = 42\nprint(numero)', 'Las variables también guardan números, sin comillas: numero = 42.', requiereEnv({ numero: 42 })),
    micro(60, 'voz', 'Dos variables, un saludo', 'a + b', 70, 'Guarda "Hola" en saludo y "Ada" en nombre; muestra saludo + ", " + nombre.', ['Hola, Ada'], 'saludo = "Hola"\nnombre = "Ada"\nprint(saludo + ", " + nombre)', 'Dos variables de texto se unen con + como si fueran textos normales.', combinacion(requiereBinaria('+'), requiereEnv({ saludo: 'Hola', nombre: 'Ada' }))),
    micro(61, 'voz', 'Cambia el valor', 'reasignar', 70, 'Empieza con puntos = 10, cámbialo a 25 y muestra puntos.', ['25'], 'puntos = 10\npuntos = 25\nprint(puntos)', 'Una variable puede cambiar de valor: la última asignación es la que queda.', requiereEnv({ puntos: 25 })),
    micro(62, 'voz', 'Suma de variables', 'a + b', 70, 'Guarda a = 6 y b = 7, y muestra a + b.', ['13'], 'a = 6\nb = 7\nprint(a + b)', 'Puedes operar con variables igual que con números: a + b = 13.', combinacion(requiereBinaria('+'), requiereEnv({ a: 6, b: 7 }))),
    micro(63, 'voz', 'El doble guardado', 'base * 2', 70, 'Guarda base = 9, guarda en doble el resultado de base * 2 y muestra doble.', ['18'], 'base = 9\ndoble = base * 2\nprint(doble)', 'Una variable puede guardar el resultado de una operación con otra variable.', combinacion(requiereBinaria('*'), requiereEnv({ base: 9, doble: 18 }))),
    micro(64, 'voz', 'Nombre completo', 'a + " " + b', 70, 'Guarda nombre = "Ada" y apellido = "Lovelace"; muestra los dos unidos con un espacio.', ['Ada Lovelace'], 'nombre = "Ada"\napellido = "Lovelace"\nprint(nombre + " " + apellido)', 'Para unir con un espacio, concatena el texto " " entre las dos variables.', requiereBinaria('+')),
    micro(65, 'voz', 'Texto y número (str)', 'str()', 110, 'Guarda nivel = 4 y muestra "Nivel 4" uniendo texto y número con str().', ['Nivel 4'], 'nivel = 4\nprint("Nivel " + str(nivel))', 'str(nivel) convierte el número en texto para poder unirlo con +.', combinacion(requiereLlamada('str'), requiereEnv({ nivel: 4 }))),
    micro(66, 'voz', 'De texto a número (int)', 'int()', 110, 'Guarda texto = "12" y muestra int(texto) + 3.', ['15'], 'texto = "12"\nprint(int(texto) + 3)', 'int("12") convierte el texto en el número 12; 12 + 3 = 15.', combinacion(requiereLlamada('int'), requiereEnv({ texto: '12' }))),
    micro(67, 'voz', 'Intercambio de cajas', 'a = b', 110, 'Empieza con a = 3 y b = 8. Intercámbialos (a debe quedar 8 y b 3) y muéstralos en dos líneas.', ['8', '3'], 'a = 3\nb = 8\nc = a\na = b\nb = c\nprint(a)\nprint(b)', 'Con una variable auxiliar c guardas a, mueves b a a y c a b.', requiereEnv({ a: 8, b: 3 })),

    /* ---- Mundo 4 · El arte de decidir (mente) ---- */
    micro(68, 'mente', 'Si es mayor', 'if', 40, 'Declara edad = 20. Si edad >= 18, muestra "mayor".', ['mayor'], 'edad = 20\nif edad >= 18:\n    print("mayor")', 'El if ejecuta su bloque solo si la condición es verdadera. No olvides los dos puntos y la sangría.', combinacion(requiereNodo('Si', 'Usa un if para decidir.'), requiereEnv({ edad: 20 }))),
    micro(69, 'mente', 'Si no...', 'if / else', 40, 'Declara vida = 0. Si vida > 0 muestra "vivo"; si no, "caido".', ['caido'], 'vida = 0\nif vida > 0:\n    print("vivo")\nelse:\n    print("caido")', 'else es el camino alternativo cuando la condición del if es falsa.', requiereEnv({ vida: 0 }, requiereNodo('Si', 'Usa un if con else.'))),
    micro(70, 'mente', 'Igual o distinto', '==', 40, 'Declara clave = "sol". Si clave == "sol", muestra "abre".', ['abre'], 'clave = "sol"\nif clave == "sol":\n    print("abre")', 'Para comparar si dos valores son iguales se usan dos iguales: ==.', requiereNodo('Si', 'Usa un if con la comparación ==.')),
    micro(71, 'mente', 'Dos caminos', 'if / else', 70, 'Declara oro = 15. Si oro >= 10 muestra "compra"; si no, "espera".', ['compra'], 'oro = 15\nif oro >= 10:\n    print("compra")\nelse:\n    print("espera")', 'Con dos caminos (if y else) el programa hace una cosa u otra según la condición.', requiereEnv({ oro: 15 })),
    micro(72, 'mente', 'El semáforo', 'elif', 70, 'Declara luz = "amarillo". Verde → "pasa", amarillo → "espera", si no → "para".', ['espera'], 'luz = "amarillo"\nif luz == "verde":\n    print("pasa")\nelif luz == "amarillo":\n    print("espera")\nelse:\n    print("para")', 'elif añade una segunda condición; else cubre el resto de casos.', requiereEnv({ luz: 'amarillo' })),
    micro(73, 'mente', 'Compara números', '<', 70, 'Declara a = 7 y b = 12. Si a < b, muestra "menor".', ['menor'], 'a = 7\nb = 12\nif a < b:\n    print("menor")', 'El operador < significa «menor que».', requiereNodo('Si', 'Usa un if con una comparación.')),
    micro(74, 'mente', 'Dos llaves (and)', 'and', 70, 'Declara tiene_llave = True y puerta_abierta = False. Si tiene_llave and not puerta_abierta, muestra "abre".', ['abre'], 'tiene_llave = True\npuerta_abierta = False\nif tiene_llave and not puerta_abierta:\n    print("abre")', 'and exige que las dos condiciones sean verdaderas; not invierte una.', combinacion(requiereNodo('Si', 'Usa un if.'), requiereLogico('and'))),
    micro(75, 'mente', 'Caminos alternos (or)', 'or', 70, 'Declara dia = "domingo". Si dia == "sábado" or dia == "domingo" muestra "descanso"; si no, "trabajo".', ['descanso'], 'dia = "domingo"\nif dia == "sábado" or dia == "domingo":\n    print("descanso")\nelse:\n    print("trabajo")', 'or es verdadero si se cumple al menos una de las dos condiciones.', combinacion(requiereNodo('Si', 'Usa un if.'), requiereLogico('or'))),
    micro(76, 'mente', 'La mazmorra (anidado)', 'if anidado', 110, 'Declara llave = True y vida = 50. Si hay llave: si vida > 0 muestra "avanza", si no "descansa"; si no hay llave, "vuelve".', ['avanza'], 'llave = True\nvida = 50\nif llave:\n    if vida > 0:\n        print("avanza")\n    else:\n        print("descansa")\nelse:\n    print("vuelve")', 'Puedes colocar un if dentro de otro if; cada nivel añade 4 espacios de sangría.', requiereEnv({ llave: true, vida: 50 })),
    micro(77, 'mente', 'Clasifica el número', 'if / elif / else', 110, 'Declara numero = 0. Positivo → "positivo", negativo → "negativo", cero → "cero".', ['cero'], 'numero = 0\nif numero > 0:\n    print("positivo")\nelif numero < 0:\n    print("negativo")\nelse:\n    print("cero")', 'Solo se ejecuta el primer bloque cuya condición sea verdadera; si ninguna lo es, entra el else.', requiereEnv({ numero: 0 })),
    micro(78, 'mente', 'Doble condición', 'and', 110, 'Declara edad = 25. Si edad >= 18 and edad < 65, muestra "adulto"; si no, "otro".', ['adulto'], 'edad = 25\nif edad >= 18 and edad < 65:\n    print("adulto")\nelse:\n    print("otro")', 'Con and unes dos comparaciones dentro de un mismo if.', combinacion(requiereNodo('Si', 'Usa un if.'), requiereLogico('and'))),
    micro(79, 'mente', 'Guardián seguro (not)', 'not', 110, 'Declara atacado = False. Si not atacado, muestra "seguro".', ['seguro'], 'atacado = False\nif not atacado:\n    print("seguro")', 'not invierte el valor: not False es True, así que el bloque se ejecuta.', combinacion(requiereNodo('Si', 'Usa un if.'), requiereNo)),

    /* ---- Mundo 5 · Hechizos con nombre (voz) ---- */
    micro(80, 'voz', 'Tu primera función', 'def', 40, 'Define la función saludar() que muestre "Hola" y llámala.', ['Hola'], 'def saludar():\n    print("Hola")\n\nsaludar()', 'def crea una función; su cuerpo va con 4 espacios de sangría; se ejecuta al llamarla con saludar().', requiereFuncion('saludar', 0)),
    micro(81, 'voz', 'Llama dos veces', 'llamadas', 40, 'Define grito() que muestre "Hey" y llámala dos veces.', ['Hey', 'Hey'], 'def grito():\n    print("Hey")\n\ngrito()\ngrito()', 'Definir la función no la ejecuta: cada llamada grito() la ejecuta una vez.', requiereFuncion('grito', 0)),
    micro(82, 'voz', 'Función con parámetro', 'parámetro', 40, 'Define saluda(nombre) que muestre "Hola, " + nombre y llama a saluda("Ada").', ['Hola, Ada'], 'def saluda(nombre):\n    print("Hola, " + nombre)\n\nsaluda("Ada")', 'El parámetro nombre recibe el valor que pasas al llamar: en saluda("Ada"), nombre vale "Ada".', requiereFuncion('saluda', 1)),
    micro(83, 'voz', 'return básico', 'return', 70, 'Define cinco() que devuelva 5 con return y muestra cinco().', ['5'], 'def cinco():\n    return 5\n\nprint(cinco())', 'return devuelve un valor a quien llamó a la función; puedes mostrarlo con print.', combinacion(requiereFuncion('cinco', 0), requiereNodo('Return', 'Usa return para devolver 5.'))),
    micro(84, 'voz', 'Devuelve el triple', 'return *', 70, 'Define triple(n) que devuelva n * 3 y muestra triple(4).', ['12'], 'def triple(n):\n    return n * 3\n\nprint(triple(4))', 'La función debe servir para cualquier número: devuelve n * 3, no un resultado fijo.', requiereFuncion('triple', 1, [{ args: [0], esperado: 0 }, { args: [2], esperado: 6 }, { args: [7], esperado: 21 }])),
    micro(85, 'voz', 'Dos parámetros, suma', 'def (a, b)', 70, 'Define sumar(a, b) que devuelva a + b y muestra sumar(4, 9).', ['13'], 'def sumar(a, b):\n    return a + b\n\nprint(sumar(4, 9))', 'Varios parámetros van separados por coma y se usan como variables dentro de la función.', requiereFuncion('sumar', 2, [{ args: [0, 0], esperado: 0 }, { args: [2, 5], esperado: 7 }, { args: [10, 10], esperado: 20 }])),
    micro(86, 'voz', 'Resta de parámetros', 'def (a, b)', 70, 'Define restar(a, b) que devuelva a - b y muestra restar(10, 3).', ['7'], 'def restar(a, b):\n    return a - b\n\nprint(restar(10, 3))', 'El orden de los parámetros importa: restar(10, 3) es 10 - 3.', requiereFuncion('restar', 2, [{ args: [5, 2], esperado: 3 }, { args: [0, 4], esperado: -4 }])),
    micro(87, 'voz', 'Texto en función', 'return texto', 110, 'Define presentar(nombre) que devuelva "Soy " + nombre y muestra presentar("Ada").', ['Soy Ada'], 'def presentar(nombre):\n    return "Soy " + nombre\n\nprint(presentar("Ada"))', 'La función puede devolver un texto construido con +.', requiereFuncion('presentar', 1, [{ args: ['Alan'], esperado: 'Soy Alan' }])),
    micro(88, 'voz', 'Función que usa otra', 'composición', 110, 'Define doble(n) que devuelva n * 2 y diez(n) que devuelva doble(n) + 1; muestra diez(4).', ['9'], 'def doble(n):\n    return n * 2\n\ndef diez(n):\n    return doble(n) + 1\n\nprint(diez(4))', 'Una función puede llamar a otra ya definida y usar su resultado.', combinacion(requiereFuncion('doble', 1), requiereFuncion('diez', 1, [{ args: [0], esperado: 1 }, { args: [5], esperado: 11 }]))),
    micro(89, 'voz', 'Varias operaciones', 'perímetro', 110, 'Define perimetro(lado) que devuelva lado * 4 y muestra perimetro(6).', ['24'], 'def perimetro(lado):\n    return lado * 4\n\nprint(perimetro(6))', 'Un cuadrado tiene 4 lados iguales: el perímetro es lado * 4.', requiereFuncion('perimetro', 1, [{ args: [1], esperado: 4 }, { args: [10], esperado: 40 }])),
    micro(90, 'voz', 'Ficha con texto y número', 'str()', 110, 'Define ficha(nombre, nivel) que devuelva nombre + ": " + str(nivel) y muestra ficha("Ada", 3).', ['Ada: 3'], 'def ficha(nombre, nivel):\n    return nombre + ": " + str(nivel)\n\nprint(ficha("Ada", 3))', 'str(nivel) convierte el número a texto para unirlo con +.', requiereFuncion('ficha', 2, [{ args: ['Alan', 5], esperado: 'Alan: 5' }])),

    /* ---- Mundo 6 · El poder de repetir (ritmo) ---- */
    micro(91, 'ritmo', 'Repite con range', 'for', 40, 'Muestra "Hola" tres veces usando un bucle for con range(3).', ['Hola', 'Hola', 'Hola'], 'for i in range(3):\n    print("Hola")', 'range(3) genera 0, 1 y 2: el bloque del for se ejecuta 3 veces.', requiereNodo('Para', 'Usa un bucle for con range.')),
    micro(92, 'ritmo', 'Cuenta del 0 al 2', 'range(3)', 40, 'Muestra los números 0, 1 y 2, uno por línea, con un for.', ['0', '1', '2'], 'for i in range(3):\n    print(i)', 'La variable i del bucle toma cada valor del range en cada vuelta.', requiereNodo('Para', 'Usa un bucle for.')),
    micro(93, 'ritmo', 'Cuenta del 1 al 4', 'range(1, 5)', 70, 'Muestra los números del 1 al 4 con range(1, 5).', ['1', '2', '3', '4'], 'for i in range(1, 5):\n    print(i)', 'range(1, 5) empieza en 1 y se detiene antes de 5.', requiereNodo('Para', 'Usa un bucle for.')),
    micro(94, 'ritmo', 'Suma con range', 'acumulador', 70, 'Suma 1 + 2 + 3 con un for y un acumulador total que empieza en 0; muestra el total.', ['6'], 'total = 0\nfor i in range(1, 4):\n    total += i\nprint(total)', 'total += i suma i al total en cada vuelta: 1 + 2 + 3 = 6.', combinacion(requiereNodo('Para', 'Usa un bucle for.'), requiereAsignarCompuesto('+='), requiereEnv({ total: 6 }))),
    micro(95, 'ritmo', 'Muestra la lista', 'for lista', 70, 'Crea colores = ["rojo", "verde", "azul"] y recórrela con for mostrando cada color.', ['rojo', 'verde', 'azul'], 'colores = ["rojo", "verde", "azul"]\nfor color in colores:\n    print(color)', 'for color in colores recorre la lista: en cada vuelta color es el siguiente elemento.', requiereNodo('Para', 'Recorre la lista con un for.')),
    micro(96, 'ritmo', 'Primer y último', 'índices', 70, 'Crea numeros = [4, 8, 15] y muestra el primero y el último con índices 0 y -1.', ['4', '15'], 'numeros = [4, 8, 15]\nprint(numeros[0])\nprint(numeros[-1])', 'El índice 0 es el primero; el índice -1 es el último.', requiereNodo('Indice', 'Accede con índices: numeros[0] y numeros[-1].')),
    micro(97, 'ritmo', 'Cuenta atrás con while', 'while', 110, 'Declara n = 3 y muestra 3, 2, 1 con un bucle while.', ['3', '2', '1'], 'n = 3\nwhile n >= 1:\n    print(n)\n    n -= 1', 'Mientras n >= 1 se repite el bloque; n -= 1 acerca el final del bucle.', requiereNodo('Mientras', 'Usa un bucle while.')),
    micro(98, 'ritmo', 'Solo los pares', 'for + if', 110, 'Muestra los números pares del 1 al 6 usando for, if y el operador %.', ['2', '4', '6'], 'for i in range(1, 7):\n    if i % 2 == 0:\n        print(i)', 'i % 2 == 0 es verdadero cuando i es par; el if imprime solo esos.', combinacion(requiereNodo('Para', 'Usa un for.'), requiereNodo('Si', 'Filtra con un if.'), requiereBinaria('%'))),
    micro(99, 'ritmo', 'Longitud de lista', 'len()', 110, 'Crea frutas = ["pera", "uva", "kiwi", "higo"] y muestra cuántas hay con len().', ['4'], 'frutas = ["pera", "uva", "kiwi", "higo"]\nprint(len(frutas))', 'len(frutas) devuelve el número de elementos de la lista.', combinacion(requiereLlamada('len'), (ctx) => {
      const frutas = ctx.entorno.obtener('frutas');
      return Array.isArray(frutas) && frutas.length === 4 ? { ok: true } : { ok: false, detalle: 'Crea la lista frutas con 4 elementos.' };
    })),

    /* ---- Mundo 7 · Retos del oráculo (ritmo) ---- */
    micro(100, 'ritmo', 'Operaciones combinadas', '( )', 70, 'Muestra 10 + 2 * 5 y después (10 + 2) * 5.', ['20', '60'], 'print(10 + 2 * 5)\nprint((10 + 2) * 5)', 'Sin paréntesis primero se multiplica (10 + 10 = 20); con paréntesis primero se suma (12 * 5 = 60).', requiereBinaria('+', '*')),
    micro(101, 'ritmo', 'Variables y operaciones', 'precio * cantidad', 70, 'Declara precio = 12 y cantidad = 4; guarda total = precio * cantidad y muéstralo.', ['48'], 'precio = 12\ncantidad = 4\ntotal = precio * cantidad\nprint(total)', 'Las variables se combinan en una expresión: total = precio * cantidad.', combinacion(requiereBinaria('*'), requiereEnv({ precio: 12, cantidad: 4, total: 48 }))),
    micro(102, 'ritmo', 'Condición y variable', 'if', 70, 'Declara vida = 30. Si vida > 0 muestra "sigue"; si no, "fin".', ['sigue'], 'vida = 30\nif vida > 0:\n    print("sigue")\nelse:\n    print("fin")', 'La condición usa una variable y decide qué mensaje mostrar.', combinacion(requiereNodo('Si', 'Usa un if.'), requiereEnv({ vida: 30 }))),
    micro(103, 'ritmo', 'Función y condición', 'def + %', 70, 'Define es_par(n) que devuelva n % 2 == 0; muestra es_par(6) y es_par(7).', ['True', 'False'], 'def es_par(n):\n    return n % 2 == 0\n\nprint(es_par(6))\nprint(es_par(7))', 'Una comparación devuelve True o False, y return lo entrega a quien llamó.', requiereFuncion('es_par', 1, [{ args: [0], esperado: true }, { args: [3], esperado: false }])),
    micro(104, 'ritmo', 'Bucle y condición', 'for + if', 110, 'Muestra los números impares del 1 al 5 usando for, if y %.', ['1', '3', '5'], 'for i in range(1, 6):\n    if i % 2 == 1:\n        print(i)', 'i % 2 == 1 es verdadero cuando i es impar.', combinacion(requiereNodo('Para', 'Usa un for.'), requiereNodo('Si', 'Usa un if.'), requiereBinaria('%'))),
    micro(105, 'ritmo', 'Función con bucle', 'def + for + return', 110, 'Define contar_hasta(n) que sume de 1 a n con un for y lo devuelva; muestra contar_hasta(4).', ['10'], 'def contar_hasta(n):\n    total = 0\n    for i in range(1, n + 1):\n        total += i\n    return total\n\nprint(contar_hasta(4))', 'Dentro de la función: acumula con += y devuelve el total con return; debe servir para cualquier n.', combinacion(requiereFuncion('contar_hasta', 1, [{ args: [1], esperado: 1 }, { args: [5], esperado: 15 }, { args: [0], esperado: 0 }]), requiereNodo('Para', 'Usa un bucle for.'))),
    micro(106, 'ritmo', 'Lista filtrada', 'for + if + lista', 110, 'Crea numeros = [2, 5, 8, 11, 14] y muestra solo los mayores que 6.', ['8', '11', '14'], 'numeros = [2, 5, 8, 11, 14]\nfor n in numeros:\n    if n > 6:\n        print(n)', 'Recorre la lista y usa un if para imprimir solo los que cumplen la condición.', combinacion(requiereNodo('Para', 'Usa un for.'), requiereNodo('Si', 'Usa un if.'), requiereComparacion('>'))),
    micro(107, 'ritmo', 'While y suma', 'while + +=', 110, 'Declara n = 4 y total = 0; con while suma n a total y baja n hasta 0; muestra total.', ['10'], 'n = 4\ntotal = 0\nwhile n > 0:\n    total += n\n    n -= 1\nprint(total)', 'El while repite mientras n > 0: acumula con += y decrementa n para terminar.', combinacion(requiereNodo('Mientras', 'Usa while.'), requiereAsignarCompuesto('+='), requiereEnv({ total: 10 }))),
    micro(108, 'ritmo', 'Construir texto con bucle', '+= texto', 110, 'Empieza con resultado = "" y añade "x" tres veces con un for y +=; muestra resultado.', ['xxx'], 'resultado = ""\nfor i in range(3):\n    resultado += "x"\nprint(resultado)', 'El operador += también funciona con textos: resultado += "x" añade una x al final.', combinacion(requiereNodo('Para', 'Usa un for.'), requiereAsignarCompuesto('+='), requiereEnv({ resultado: 'xxx' }))),
    micro(109, 'ritmo', 'Función y texto repetido', 'def + for', 110, 'Define repetir_texto(texto, veces) que devuelva texto repetido veces (con un for y +=) y muestra repetir_texto("ab", 3).', ['ababab'], 'def repetir_texto(texto, veces):\n    resultado = ""\n    for i in range(veces):\n        resultado += texto\n    return resultado\n\nprint(repetir_texto("ab", 3))', 'Recorre range(veces), acumula el texto con += y devuelve el resultado; debe servir para cualquier texto y cantidad.', requiereFuncion('repetir_texto', 2, [{ args: ['x', 0], esperado: '' }, { args: ['-', 2], esperado: '--' }])),
    micro(110, 'ritmo', 'Diferencia absoluta', 'if + parámetros', 110, 'Define calcular(a, b) que devuelva la diferencia sin signo (el mayor menos el menor); muestra calcular(10, 4) y calcular(3, 9).', ['6', '6'], 'def calcular(a, b):\n    if a > b:\n        return a - b\n    return b - a\n\nprint(calcular(10, 4))\nprint(calcular(3, 9))', 'Con un if eliges qué resta hacer: si a > b, a - b; si no, b - a.', requiereFuncion('calcular', 2, [{ args: [5, 5], esperado: 0 }, { args: [0, 7], esperado: 7 }])),
    micro(111, 'ritmo', 'Corte con break', 'break', 110, 'Muestra los números del 1 al 9 pero detente al llegar al 4 (sin mostrarlo).', ['1', '2', '3'], 'for i in range(1, 10):\n    if i == 4:\n        break\n    print(i)', 'break sale del bucle por completo en cuanto se ejecuta.', combinacion(requiereNodo('Para', 'Usa un for.'), requiereNodo('Break', 'Usa break para cortar el bucle.'))),
  ];

  for (const mision of MICRO_MISIONES) NIVELES.push(mision);

  global.NIVELES = NIVELES;
})(typeof window !== 'undefined' ? window : globalThis);
