/*
 * CultivaCódigo — Niveles de la pre-alfa (fundamentos de programación).
 * Progresión: operaciones → textos → variables → condicionales → funciones → bucles → listas.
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

  const RANGOS = [
    { xp: 0, nombre: 'Aprendiz' },
    { xp: 150, nombre: 'Iniciado' },
    { xp: 350, nombre: 'Conjurador' },
    { xp: 600, nombre: 'Tejedor de Lógica' },
    { xp: 900, nombre: 'Arquitecto del Código' },
    { xp: 1200, nombre: 'Sabio de Operadores' },
    { xp: 1700, nombre: 'Maestro del Código' },
    { xp: 2300, nombre: 'Leyenda del Código' },
    { xp: 2900, nombre: 'Gran Maestro del Código' },
    { xp: 4025, nombre: 'Eterno del Código' },
  ];

  const NOMBRES_BASE = new Set(['print', 'range', 'len', 'str', 'int']);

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

  const NIVELES = [
    {
      id: 1,
      titulo: 'Operaciones básicas',
      concepto: 'Operaciones',
      etiqueta: 'print(7 + 5)',
      xp: 50,
      historia: 'Bienvenido, aprendiz. Tu primer hechizo es ordenar al oráculo que calcule. Escribe un programa que muestre en pantalla el resultado de 7 + 5 y el de 10 - 3.',
      objetivoTexto: 'La pantalla debe mostrar 12 y 7, cada número en una línea.',
      explicacion: [
        'Un programa es una lista de órdenes que la computadora ejecuta en orden: primero la línea 1, luego la 2, y así hacia abajo.',
        'print(...) significa «imprime»: muestra en la pantalla lo que pongas dentro de los paréntesis. Es la forma de ver lo que tu programa calcula. Por ejemplo, print(2 + 2) muestra 4.',
        'Los números se escriben tal cual: 7, 5, 10. No llevan comillas, porque las comillas son solo para los textos.',
        'Las operaciones funcionan como en matemáticas: + suma, - resta, * multiplica (con asterisco, no con la letra equis) y / divide.',
        'Para este reto escribes dos líneas, una con print(7 + 5) y otra con print(10 - 3). Cada print(...) muestra su resultado en una línea nueva de la pantalla.',
      ],
      ejemplo: 'print(7 + 5)\nprint(10 - 3)',
      pistas: [
        {
          texto: 'Así se resuelve: cada print(...) muestra una línea con el resultado de su operación.',
          codigo: 'print(7 + 5)\nprint(10 - 3)',
        },
        {
          texto: 'Prueba a cambiar los números y ejecutar: la pantalla mostrará el resultado nuevo. La coma de los decimales en programación se escribe con punto (3.5), no con coma.',
        },
      ],
      codigoInicial: [
        '# Muestra el resultado de 7 + 5 y el de 10 - 3, uno por línea.',
        '# Usa print(...), por ejemplo: print(2 + 2)',
        '',
      ].join('\n'),
      esperado: ['12', '7'],
      talentos: [
        {
          id: 'operaciones',
          nombre: 'Operaciones',
          concepto: 'Operaciones',
          runa: '+ - * /',
          descripcion: 'Sabes calcular con números y mostrar resultados con print().',
        },
      ],
      verificar(ctx) {
        const salida = compararSalida(ctx.lineas, ['12', '7']);
        if (!salida.ok) return salida;
        if (!astTieneBinaria(ctx.ast, '+') || !astTieneBinaria(ctx.ast, '-')) {
          return { ok: false, detalle: 'La salida es correcta, pero este reto pide calcular las operaciones: usa + y - dentro de print(...), no escribas el resultado a mano.' };
        }
        return { ok: true };
      },
    },

    {
      id: 2,
      titulo: 'El orden de las operaciones',
      concepto: 'Operaciones y paréntesis',
      etiqueta: '2 + 3 * 4',
      xp: 75,
      historia: 'El oráculo mezcla operaciones. Demuestra que controlas el orden: primero muestra el resultado de 2 + 3 * 4 y después el de (2 + 3) * 4.',
      objetivoTexto: 'La pantalla debe mostrar 14 y 20, en ese orden.',
      explicacion: [
        'Cuando una operación tiene varias partes, la computadora sigue el mismo orden que aprendiste en matemáticas: primero multiplicaciones y divisiones, después sumas y restas, y siempre de izquierda a derecha.',
        'Por eso 2 + 3 * 4 da 14 y no 20: primero se hace 3 * 4 (que es 12) y luego 2 + 12.',
        'Si quieres cambiar ese orden, usa paréntesis ( y ). Lo que está dentro de los paréntesis se calcula antes que todo lo demás: (2 + 3) * 4 da 20 porque primero 2 + 3 = 5 y después 5 * 4 = 20.',
        'Cuidado con no confundir dos cosas: los paréntesis de print(...) son los de la función, y los que van dentro de la operación son los que agrupan. En print((2 + 3) * 4) hay dos pares, uno dentro del otro.',
      ],
      ejemplo: 'print(2 + 3 * 4)\nprint((2 + 3) * 4)',
      pistas: [
        {
          texto: 'Solución: la primera línea calcula primero la multiplicación; la segunda usa paréntesis para sumar antes.',
          codigo: 'print(2 + 3 * 4)\nprint((2 + 3) * 4)',
        },
        {
          texto: 'Sin paréntesis: 2 + 3 * 4 = 2 + 12 = 14. Con paréntesis: (2 + 3) * 4 = 5 * 4 = 20.',
        },
      ],
      codigoInicial: [
        '# Muestra primero 2 + 3 * 4 y después (2 + 3) * 4.',
        '',
      ].join('\n'),
      esperado: ['14', '20'],
      talentos: [
        {
          id: 'precedencia',
          nombre: 'Precedencia',
          concepto: 'Operaciones',
          runa: '( )',
          descripcion: 'Sabes cómo se ordenan las operaciones y cómo cambiar el orden con paréntesis.',
        },
      ],
      verificar(ctx) {
        const salida = compararSalida(ctx.lineas, ['14', '20']);
        if (!salida.ok) return salida;
        if (!astTieneBinaria(ctx.ast, '*')) {
          return { ok: false, detalle: 'Debes usar la multiplicación * para el primer cálculo.' };
        }
        const agrupado = astTiene(ctx.ast, (nodo) => nodo.tipo === 'Binaria' && nodo.op === '*'
          && nodo.izq && nodo.izq.tipo === 'Binaria' && nodo.izq.op === '+');
        if (!agrupado) {
          return { ok: false, detalle: 'El segundo cálculo debe sumar primero dentro de paréntesis: (2 + 3) * 4.' };
        }
        return { ok: true };
      },
    },

    {
      id: 3,
      titulo: 'Hola, mundo',
      concepto: 'Textos (strings)',
      etiqueta: '" "',
      xp: 100,
      historia: 'Todo RPG empieza con un saludo. Haz que la pantalla muestre exactamente: Hola, mundo',
      objetivoTexto: 'La pantalla debe mostrar «Hola, mundo», con la coma y el espacio.',
      explicacion: [
        'Un texto (también llamado string o cadena) es cualquier secuencia de letras, espacios y signos. Para que la computadora sepa que es un texto y no un nombre de variable, se escribe entre comillas: "Hola".',
        'Las comillas pueden ser dobles (" ") o simples (\' \'), pero deben abrir y cerrar el texto. Las comillas no se ven en la pantalla: solo marcan dónde empieza y termina el texto.',
        'El signo + sirve para dos cosas: sumar números y unir textos. Si juntas dos textos con +, los pega uno detrás del otro: "Hola, " + "mundo" produce "Hola, mundo".',
        'A este primer programa se le llama «Hola, mundo» y es tradición en la programación. Fíjate en el espacio después de la coma dentro de las comillas: si lo olvidas, todo queda pegado.',
      ],
      ejemplo: 'print("Hola, " + "mundo")',
      pistas: [
        {
          texto: 'Solución: une dos textos con +. También funcionaría print("Hola, mundo") en una sola pieza.',
          codigo: 'print("Hola, " + "mundo")',
        },
        {
          texto: 'Las comillas no se muestran en pantalla: solo sirven para que el programa sepa que es un texto. Puedes usar comillas dobles o simples, pero deben cerrar la pareja.',
        },
      ],
      codigoInicial: [
        '# Haz que la pantalla muestre: Hola, mundo',
        '# Recuerda: los textos van entre comillas.',
        '',
      ].join('\n'),
      esperado: ['Hola, mundo'],
      talentos: [
        {
          id: 'textos',
          nombre: 'Textos',
          concepto: 'Textos (strings)',
          runa: '" "',
          descripcion: 'Sabes crear textos entre comillas y unirlos con +.',
        },
      ],
      verificar(ctx) {
        const salida = compararSalida(ctx.lineas, ['Hola, mundo']);
        if (!salida.ok) return salida;
        if (!astTiene(ctx.ast, (nodo) => nodo.tipo === 'Literal' && typeof nodo.valor === 'string')) {
          return { ok: false, detalle: 'Debes crear el texto entre comillas (un string) dentro de print(...).' };
        }
        return { ok: true };
      },
    },

    {
      id: 4,
      titulo: 'Variables',
      concepto: 'Variables',
      etiqueta: 'nombre = "Ada"',
      xp: 125,
      historia: 'Un buen hechicero guarda sus datos. Crea una variable, guárdale un nombre y muestra el saludo «Hola, Ada» en la pantalla.',
      objetivoTexto: 'La pantalla debe mostrar «Hola, Ada», usando al menos una variable propia.',
      explicacion: [
        'Una variable es como una caja con nombre en la memoria de la computadora: dentro guardas un valor (un texto, un número...) para usarlo más tarde cuando lo necesites.',
        'Se crea con el signo =: nombre = "Ada" se lee «guarda el texto "Ada" en la caja llamada nombre». El signo = no significa «igual que» como en matemáticas; es una orden: «guarda esto en».',
        'Las comillas van solo en el valor. El nombre de la variable nunca lleva comillas. Cada vez que escribes nombre, la computadora lo sustituye por lo que hay dentro de la caja.',
        'Para este reto: guarda un nombre en una variable y luego arma el saludo uniendo el texto "Hola, " con tu variable.',
      ],
      ejemplo: 'nombre = "Ada"\nprint("Hola, " + nombre)',
      pistas: [
        {
          texto: 'Solución: guarda el texto en una variable y luego úsala dentro de print(...).',
          codigo: 'nombre = "Ada"\nprint("Hola, " + nombre)',
        },
        {
          texto: 'Cambia el valor de la variable y vuelve a ejecutar: el saludo cambia solo. Eso es lo útil de las variables.',
        },
      ],
      codigoInicial: [
        '# Guarda un nombre en una variable y muestra: Hola, Ada',
        '',
      ].join('\n'),
      esperado: ['Hola, Ada'],
      talentos: [
        {
          id: 'variables',
          nombre: 'Variables',
          concepto: 'Variables',
          runa: 'x = 1',
          descripcion: 'Sabes guardar datos con nombre y reutilizarlos en tu código.',
        },
      ],
      verificar(ctx) {
        const salida = compararSalida(ctx.lineas, ['Hola, Ada']);
        if (!salida.ok) return salida;
        if (!astTiene(ctx.ast, (nodo) => nodo.tipo === 'Asignar') || contarVariables(ctx.entorno) < 1) {
          return { ok: false, detalle: 'La salida es correcta, pero debes usar al menos una variable propia (por ejemplo: nombre = "Ada" y luego print("Hola, " + nombre)).' };
        }
        return { ok: true };
      },
    },

    {
      id: 5,
      titulo: 'Variables en acción',
      concepto: 'Variables y expresiones',
      etiqueta: 'total = a * b',
      xp: 150,
      historia: 'El mercado del pueblo necesita una calculadora. Crea dos variables numéricas, multiplícalas y muestra el resultado: debe ser 15.',
      objetivoTexto: 'La pantalla debe mostrar 15, usando al menos dos variables propias.',
      explicacion: [
        'Las variables también guardan números: precio = 5 guarda el número 5 en la caja llamada precio.',
        'Puedes usar variables dentro de operaciones como si fueran números normales: total = precio * cantidad multiplica lo que hay en las dos cajas y guarda el resultado en una tercera variable llamada total.',
        'En este reto debes usar al menos dos variables propias. El objetivo no es solo mostrar 15, sino lograrlo calculando con las variables, para que si cambias precio o cantidad el resultado se actualice solo.',
        'Puedes llamar a tus variables como quieras (por ejemplo a y b), pero nombres con significado como precio y cantidad hacen el código más fácil de leer.',
      ],
      ejemplo: 'precio = 5\ncantidad = 3\ntotal = precio * cantidad\nprint(total)',
      pistas: [
        {
          texto: 'Solución: dos variables numéricas, una tercera con su producto y print(total).',
          codigo: 'precio = 5\ncantidad = 3\ntotal = precio * cantidad\nprint(total)',
        },
        {
          texto: 'El nombre de las variables lo eliges tú. Lo importante es usarlas: print(5 * 3) daría el mismo resultado, pero sin usar variables.',
        },
      ],
      codigoInicial: [
        '# Crea dos variables numéricas, multiplícalas y muestra el resultado: 15',
        '',
      ].join('\n'),
      esperado: ['15'],
      talentos: [
        {
          id: 'expresiones',
          nombre: 'Expresiones',
          concepto: 'Variables',
          runa: 'total',
          descripcion: 'Sabes combinar variables y operaciones en una expresión.',
        },
      ],
      verificar(ctx) {
        const salida = compararSalida(ctx.lineas, ['15']);
        if (!salida.ok) return salida;
        if (contarVariables(ctx.entorno) < 2) {
          return { ok: false, detalle: 'La salida es correcta, pero debes usar al menos dos variables propias (por ejemplo: precio = 5 y cantidad = 3).' };
        }
        const multiplicaVariables = astTiene(ctx.ast, (nodo) => nodo.tipo === 'Binaria' && nodo.op === '*'
          && nodo.izq && nodo.der && nodo.izq.tipo === 'Nombre' && nodo.der.tipo === 'Nombre');
        if (!multiplicaVariables) {
          return { ok: false, detalle: 'Multiplica dos variables entre sí con * (por ejemplo: total = precio * cantidad).' };
        }
        return { ok: true };
      },
    },

    {
      id: 6,
      titulo: 'Decisiones',
      concepto: 'Condicionales',
      etiqueta: 'if / elif / else',
      xp: 175,
      historia: 'El oráculo solo saluda según la hora. Declara hora = 14 y haz que el programa muestre «Buenos días» si hora < 12, «Buenas tardes» si hora < 20 y «Buenas noches» en otro caso.',
      objetivoTexto: 'La pantalla debe mostrar «Buenas tardes» usando if/elif/else, con la variable hora = 14.',
      explicacion: [
        'Hasta ahora tu programa hace siempre lo mismo. Con un if (que significa «si») le enseñas a elegir: un bloque de código solo se ejecuta cuando una condición es verdadera.',
        'Una condición es una comparación entre dos valores: hora < 12 se lee «hora es menor que 12». Otras comparaciones: > (mayor), <= (menor o igual), >= (mayor o igual), == (igual) y != (distinto). Ojo: para comparar se usan dos iguales (==), no uno.',
        'La línea del if termina con dos puntos (:). Las instrucciones que van dentro se escriben en las líneas siguientes, con 4 espacios al principio: esa sangría (el margen) es lo que le dice a la computadora qué instrucciones pertenecen al if.',
        'elif significa «si no se cumplió lo anterior, comprueba esto otro». else significa «en cualquier otro caso». Solo se ejecuta el primer bloque que coincida: con hora = 14, la condición 14 < 12 es falsa y la siguiente, 14 < 20, es verdadera.',
        'Al superar este nivel desbloqueas la «Auto-sangría»: un botón en el editor que colocará esos 4 espacios por ti al pulsar Enter después de «:».',
      ],
      ejemplo: 'hora = 14\n\nif hora < 12:\n    print("Buenos días")\nelif hora < 20:\n    print("Buenas tardes")\nelse:\n    print("Buenas noches")',
      pistas: [
        {
          texto: 'Solución: una cadena if/elif/else. Fíjate en los 4 espacios de sangría dentro de cada bloque (puedes pulsar Tab para ponerlos).',
          codigo: [
            'hora = 14',
            '',
            'if hora < 12:',
            '    print("Buenos días")',
            'elif hora < 20:',
            '    print("Buenas tardes")',
            'else:',
            '    print("Buenas noches")',
          ].join('\n'),
        },
        {
          texto: 'Solo se ejecuta el primer bloque cuya condición sea verdadera: con hora = 14, hora < 12 es falso, pero hora < 20 es verdadero. Prueba a cambiar hora por 9 o por 22 y ejecuta.',
        },
      ],
      codigoInicial: [
        '# Declara hora = 14 y saluda según la hora con if / elif / else.',
        '# Buenos días si hora < 12, Buenas tardes si hora < 20, Buenas noches si no.',
        '',
      ].join('\n'),
      esperado: ['Buenas tardes'],
      talentos: [
        {
          id: 'condicionales',
          nombre: 'Condicionales',
          concepto: 'Condicionales',
          runa: 'if',
          descripcion: 'Sabes tomar decisiones en el código con if, elif y else.',
        },
        {
          id: 'sangria',
          nombre: 'Sangría automática',
          concepto: 'Herramienta del editor',
          runa: '␣␣␣␣',
          descripcion: 'Al pulsar Enter después de «:», el editor coloca los 4 espacios de sangría por ti. Actívala o desactívala en la barra del editor.',
        },
      ],
      verificar(ctx) {
        if (!ctx.entorno.tiene('hora')) {
          return { ok: false, detalle: 'Declara la variable hora = 14 al principio del programa.' };
        }
        if (ctx.entorno.obtener('hora') !== 14) {
          return { ok: false, detalle: 'Deja hora = 14 para este reto (así la pantalla debe mostrar «Buenas tardes»).' };
        }
        if (!astTiene(ctx.ast, (nodo) => nodo.tipo === 'Si')) {
          return { ok: false, detalle: 'Este reto pide usar un if: el saludo debe depender de la variable hora.' };
        }
        return compararSalida(ctx.lineas, ['Buenas tardes']);
      },
    },

    {
      id: 7,
      titulo: 'Tu primer hechizo',
      concepto: 'Funciones',
      etiqueta: 'def / return',
      xp: 200,
      historia: 'Es hora de crear tu propia habilidad. Define una función doble(n) que devuelva el doble de n, y muestra doble(8) en pantalla: debe salir 16.',
      objetivoTexto: 'La pantalla debe mostrar 16, usando una función llamada doble con return.',
      explicacion: [
        'Una función es un bloque de código con nombre que puedes reutilizar todas las veces que quieras. Es como un hechizo que preparas una vez y luego invocas cuando lo necesitas.',
        'Se define con def: def doble(n):. El nombre es doble y entre paréntesis va el parámetro n, un valor que la función recibe cada vez que la llamas.',
        'La línea del def termina en «:» y el cuerpo de la función va debajo con 4 espacios de sangría. return (devolver) entrega el resultado a quien llamó a la función: return n * 2 devuelve el doble de n.',
        'Definir la función no la ejecuta. Se ejecuta cuando la llamas: doble(8) le pasa el número 8 como n, y el resultado (16) se puede usar dentro de print(...) para que aparezca en la pantalla.',
      ],
      ejemplo: 'def doble(n):\n    return n * 2\n\nprint(doble(8))',
      pistas: [
        {
          texto: 'Solución: define doble con el parámetro n, devuelve n * 2 y llámala dentro de print(...).',
          codigo: 'def doble(n):\n    return n * 2\n\nprint(doble(8))',
        },
        {
          texto: 'Definir la función no la ejecuta: se ejecuta cuando escribes doble(8). Fíjate en los 4 espacios de la línea de return, que van dentro de la función.',
        },
      ],
      codigoInicial: [
        '# Define doble(n) con def y return, y muestra doble(8) en pantalla.',
        '',
      ].join('\n'),
      esperado: ['16'],
      talentos: [
        {
          id: 'funciones',
          nombre: 'Funciones',
          concepto: 'Funciones',
          runa: 'def',
          descripcion: 'Sabes definir funciones con parámetros y devolver resultados con return.',
        },
      ],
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
        return compararSalida(ctx.lineas, ['16']);
      },
    },

    {
      id: 8,
      titulo: 'Bucles',
      concepto: 'Bucles',
      etiqueta: 'for / range',
      xp: 250,
      historia: 'El oráculo quiere contar hasta cinco: muestra los números del 1 al 5, uno por línea. Un bucle for lo hace en dos líneas.',
      objetivoTexto: 'La pantalla debe mostrar 1, 2, 3, 4 y 5, cada número en una línea, usando un bucle for.',
      explicacion: [
        'Un bucle repite un bloque de código varias veces. En lugar de copiar y pegar la misma instrucción, la escribes una vez y le dices al programa cuántas veces repetirla.',
        'for i in range(1, 6): se lee «para cada valor de i en la secuencia que genera range(1, 6), haz lo siguiente». i es una variable que va tomando cada número de la secuencia, un valor por vuelta.',
        'range(1, 6) genera los números 1, 2, 3, 4 y 5: empieza en 1 y se detiene justo antes del segundo número (el 6 no se incluye).',
        'Otra vez, la línea del for termina en «:» y lo que se repite va debajo con 4 espacios de sangría. En este reto, print(i) se ejecuta cinco veces y muestra un número por línea.',
      ],
      ejemplo: 'for i in range(1, 6):\n    print(i)',
      pistas: [
        {
          texto: 'Solución: recorre la variable i de 1 a 5 con range(1, 6) e imprime i en cada vuelta.',
          codigo: 'for i in range(1, 6):\n    print(i)',
        },
        {
          texto: 'range(1, 6) empieza en 1 y se detiene antes de 6. Si escribieras range(6), obtendrías del 0 al 5.',
        },
      ],
      codigoInicial: [
        '# Muestra los números del 1 al 5, uno por línea, con un bucle for.',
        '',
      ].join('\n'),
      esperado: ['1', '2', '3', '4', '5'],
      talentos: [
        {
          id: 'bucles',
          nombre: 'Bucles',
          concepto: 'Bucles',
          runa: 'for',
          descripcion: 'Sabes repetir instrucciones con for y range sin escribir de más.',
        },
      ],
      verificar(ctx) {
        if (!astTiene(ctx.ast, (nodo) => nodo.tipo === 'Para')) {
          return { ok: false, detalle: 'Debes usar un bucle for con range(...) para mostrar los números.' };
        }
        return compararSalida(ctx.lineas, ['1', '2', '3', '4', '5']);
      },
    },

    {
      id: 9,
      titulo: 'Reparto justo',
      concepto: 'División entera y resto',
      etiqueta: '//  %',
      xp: 250,
      historia: 'El oráculo tiene 17 monedas y las reparte entre 5 cofres por igual. Muestra primero cuántas monedas van en cada cofre y después cuántas monedas sobran.',
      objetivoTexto: 'La pantalla debe mostrar 3 y 2, en ese orden (17 // 5 y 17 % 5).',
      explicacion: [
        'La división normal / da un resultado con decimales: 17 / 5 da 3.4. Pero muchas veces no quieres decimales, sino saber cuántas unidades enteras caben y cuánto sobra.',
        'La división entera // responde «cuántas veces cabe el segundo número en el primero, sin decimales»: 17 // 5 = 3, porque 5 cabe 3 veces enteras en 17 (5 + 5 + 5 = 15).',
        'El operador % (el resto o módulo) responde «cuánto sobra después de repartir»: 17 % 5 = 2, porque 17 menos 15 deja 2.',
        'Truco para recordarlo: el resultado de // y el de % se reparten el mismo número. 17 = (5 * 3) + 2. Y si el reparto es exacto, el resto es 0 (por ejemplo 20 % 5 = 0).',
        'Para este reto escribe dos líneas: una con print(17 // 5) y otra con print(17 % 5).',
      ],
      ejemplo: 'print(17 // 5)\nprint(17 % 5)',
      pistas: [
        {
          texto: 'Solución: la primera línea muestra la división entera (cuántas caben) y la segunda el resto (cuánto sobra).',
          codigo: 'print(17 // 5)\nprint(17 % 5)',
        },
        {
          texto: 'Prueba a cambiar los números: 17 // 3 = 5 y 17 % 3 = 2. Fíjate en que 3 * 5 + 2 = 17: siempre se cumple.',
        },
      ],
      codigoInicial: [
        '# Reparte 17 monedas entre 5 cofres.',
        '# Muestra cuántas van en cada cofre (//) y cuántas sobran (%).',
        '',
      ].join('\n'),
      esperado: ['3', '2'],
      talentos: [
        {
          id: 'division-resto',
          nombre: 'División y resto',
          concepto: 'Operaciones',
          runa: '// %',
          descripcion: 'Sabes repartir en partes enteras con // y calcular lo que sobra con %.',
        },
      ],
      verificar(ctx) {
        if (!astTieneBinaria(ctx.ast, '//')) {
          return { ok: false, detalle: 'Debes usar el operador // (división entera) para saber cuántas monedas van en cada cofre.' };
        }
        if (!astTieneBinaria(ctx.ast, '%')) {
          return { ok: false, detalle: 'Debes usar el operador % (resto) para saber cuántas monedas sobran.' };
        }
        return compararSalida(ctx.lineas, ['3', '2']);
      },
    },

    {
      id: 10,
      titulo: 'Potencias',
      concepto: 'Operador de potencia',
      etiqueta: '**',
      xp: 275,
      historia: 'Una vieja leyenda habla de un tablero con 2 elevado a 6 casillas y de 46 monedas repartidas entre 4 cofres. Muestra la potencia 2 ** 6 y la división entera 46 // 4.',
      objetivoTexto: 'La pantalla debe mostrar 64 y 11, en ese orden (2 ** 6 y 46 // 4).',
      explicacion: [
        'El operador ** (dos asteriscos juntos) sirve para calcular potencias: 2 ** 6 significa «2 multiplicado por sí mismo 6 veces».',
        '2 ** 6 = 2 * 2 * 2 * 2 * 2 * 2 = 64. Fíjate en la serie: 2 ** 2 es 4, 2 ** 3 es 8 y 2 ** 4 es 16; cada vez que subes el exponente, el resultado se multiplica por 2.',
        'La potencia se calcula antes que la multiplicación, la suma y la división, igual que en matemáticas. Si quieres cambiar el orden, usa paréntesis: (1 + 1) ** 6 también da 64.',
        'Recuerda que // es la división entera: 46 // 4 = 11 porque 4 cabe 11 veces enteras en 46 (4 * 11 = 44 y sobran 2).',
        'Para el reto escribe dos líneas: print(2 ** 6) y print(46 // 4).',
      ],
      ejemplo: 'print(2 ** 6)\nprint(46 // 4)',
      pistas: [
        {
          texto: 'Solución: la primera línea usa la potencia y la segunda la división entera.',
          codigo: 'print(2 ** 6)\nprint(46 // 4)',
        },
        {
          texto: 'Cuidado con los asteriscos: un solo asterisco multiplica (2 * 6 = 12); dos asteriscos calculan la potencia (2 ** 6 = 64).',
        },
      ],
      codigoInicial: [
        '# Muestra primero la potencia 2 ** 6 y después la división entera 46 // 4.',
        '',
      ].join('\n'),
      esperado: ['64', '11'],
      talentos: [
        {
          id: 'potencias',
          nombre: 'Potencias',
          concepto: 'Operaciones',
          runa: '**',
          descripcion: 'Sabes calcular potencias con ** y respetar el orden de las operaciones.',
        },
      ],
      verificar(ctx) {
        if (!astTieneBinaria(ctx.ast, '**')) {
          return { ok: false, detalle: 'Debes usar el operador ** (potencia) para calcular 2 ** 6.' };
        }
        if (!astTieneBinaria(ctx.ast, '//')) {
          return { ok: false, detalle: 'Debes usar el operador // (división entera) para calcular 46 // 4.' };
        }
        return compararSalida(ctx.lineas, ['64', '11']);
      },
    },

    {
      id: 11,
      titulo: 'Decisiones compuestas',
      concepto: 'Lógica: and, or, not',
      etiqueta: 'and / or / not',
      xp: 300,
      historia: 'El guardia de la ciudad necesita tu ayuda con las condiciones. Declara edad = 20 y carnet = True y muestra: «Puede conducir» si la edad es 18 o más y tiene carnet (si no, «No puede conducir»); y «Revisión pendiente» si no tiene carnet (si no, «Todo en regla»).',
      objetivoTexto: 'La pantalla debe mostrar «Puede conducir» y «Todo en regla», en ese orden, usando and y not.',
      explicacion: [
        'Hasta ahora cada if tenía una sola condición. Con los operadores lógicos puedes combinar varias condiciones en una sola.',
        'and significa «y»: una expresión con and solo es verdadera si las DOS partes son verdaderas. Por ejemplo, edad >= 18 and carnet solo se cumple si la edad es 18 o más Y además hay carnet.',
        'or significa «o»: es verdadera si al menos una de las dos partes es verdadera. Por ejemplo, dia == "sábado" or dia == "domingo" se cumple en cualquiera de esos dos días.',
        'not significa «no»: invierte un valor verdadero en falso y al revés. not carnet es verdadero cuando carnet es False. True y False (con mayúscula inicial) son los dos valores de verdad.',
        'Las comparaciones (==, !=, <, >, <=, >=) producen True o False y se pueden combinar con and, or y not. Ejemplo: not (edad < 18) es lo mismo que edad >= 18.',
        'En este reto: si edad >= 18 and carnet, muestra «Puede conducir»; si no, «No puede conducir». Y aparte: si not carnet, muestra «Revisión pendiente»; si no, «Todo en regla».',
      ],
      ejemplo: [
        'edad = 20',
        'carnet = True',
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
      ].join('\n'),
      pistas: [
        {
          texto: 'Solución: dos estructuras if/else seguidas, una con and y otra con not.',
          codigo: [
            'edad = 20',
            'carnet = True',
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
          ].join('\n'),
        },
        {
          texto: 'Prueba a cambiar carnet a False y ejecutar: la primera salida pasará a «No puede conducir» y la segunda a «Revisión pendiente». Así ves cómo las condiciones deciden qué bloque se ejecuta.',
        },
      ],
      codigoInicial: [
        '# Declara edad = 20 y carnet = True.',
        '# Muestra "Puede conducir" si edad >= 18 and carnet; si no, "No puede conducir".',
        '# Muestra "Revisión pendiente" si not carnet; si no, "Todo en regla".',
        '',
      ].join('\n'),
      esperado: ['Puede conducir', 'Todo en regla'],
      talentos: [
        {
          id: 'logica',
          nombre: 'Lógica',
          concepto: 'Lógica y comparaciones',
          runa: 'and',
          descripcion: 'Sabes combinar condiciones con and, or y not y usar comparaciones que devuelven True o False.',
        },
      ],
      verificar(ctx) {
        if (!ctx.entorno.tiene('edad')) {
          return { ok: false, detalle: 'Declara la variable edad = 20 al principio del programa.' };
        }
        if (!ctx.entorno.tiene('carnet')) {
          return { ok: false, detalle: 'Declara la variable carnet = True al principio del programa.' };
        }
        if (ctx.entorno.obtener('edad') !== 20) {
          return { ok: false, detalle: 'Deja edad = 20 para este reto.' };
        }
        if (ctx.entorno.obtener('carnet') !== true) {
          return { ok: false, detalle: 'Deja carnet = True para este reto (así debe mostrarse «Puede conducir» y «Todo en regla»).' };
        }
        if (!astTiene(ctx.ast, (nodo) => nodo.tipo === 'Logico' && nodo.op === 'and')) {
          return { ok: false, detalle: 'Este reto pide combinar condiciones con el operador and.' };
        }
        if (!astTiene(ctx.ast, (nodo) => nodo.tipo === 'Unario' && nodo.op === 'not')) {
          return { ok: false, detalle: 'Este reto pide usar también el operador not (para la segunda salida).' };
        }
        return compararSalida(ctx.lineas, ['Puede conducir', 'Todo en regla']);
      },
    },

    {
      id: 12,
      titulo: 'Jefe: El Autómata de las Operaciones',
      concepto: 'Jefe de bloque · Operaciones y lógica',
      etiqueta: '¡JEFE!',
      xp: 350,
      historia: 'JEFE DE BLOQUE: el Autómata de las Operaciones te desafía. Para vencerlo muestra en pantalla, en este orden: la potencia 2 ** 5, la división entera 47 // 6, el resto 47 % 6 y el resultado de la comparación (3 + 4) * 2 > 10.',
      objetivoTexto: 'La pantalla debe mostrar 32, 7, 5 y True, cada valor en una línea.',
      explicacion: [
        'Este es el primer jefe de bloque: un reto que mezcla todo lo aprendido sobre operaciones. No hay tiempo límite; puedes ejecutar tantas veces como quieras.',
        '2 ** 5 es una potencia: 2 * 2 * 2 * 2 * 2 = 32.',
        '47 // 6 es una división entera: 6 cabe 7 veces enteras en 47 (6 * 7 = 42), así que da 7. Y 47 % 6 es lo que sobra: 47 - 42 = 5. Observa que 6 * 7 + 5 = 47.',
        'Las comparaciones, como (3 + 4) * 2 > 10, devuelven True o False. Primero se calcula lo de dentro del paréntesis: 3 + 4 = 7; luego 7 * 2 = 14; y por último 14 > 10 es verdadero, o sea True.',
        'Repasa el orden de las operaciones: primero paréntesis, luego potencias, después multiplicaciones y divisiones, luego sumas y restas, y al final las comparaciones. Con paréntesis puedes forzar cualquier orden.',
      ],
      ejemplo: 'print(2 ** 5)\nprint(47 // 6)\nprint(47 % 6)\nprint((3 + 4) * 2 > 10)',
      pistas: [
        {
          texto: 'Solución del jefe: una línea por cálculo, en el mismo orden que pide el enunciado.',
          codigo: 'print(2 ** 5)\nprint(47 // 6)\nprint(47 % 6)\nprint((3 + 4) * 2 > 10)',
        },
        {
          texto: 'Repaso rápido: ** potencia, // división entera, % resto y > comparación (devuelve True o False). Si te equivocas en un número, cambia solo esa línea y vuelve a ejecutar.',
        },
      ],
      codigoInicial: [
        '# JEFE DE BLOQUE: muestra en este orden:',
        '# 2 ** 5, 47 // 6, 47 % 6 y (3 + 4) * 2 > 10',
        '',
      ].join('\n'),
      esperado: ['32', '7', '5', 'True'],
      talentos: [
        {
          id: 'maestro-operaciones',
          nombre: 'Maestro de operaciones',
          concepto: 'Jefe de bloque · Operaciones',
          runa: '★',
          descripcion: 'Has vencido al Autómata: combinas potencias, divisiones enteras, restos, paréntesis y comparaciones.',
        },
      ],
      verificar(ctx) {
        const faltan = [];
        if (!astTieneBinaria(ctx.ast, '**')) faltan.push('** (potencia)');
        if (!astTieneBinaria(ctx.ast, '//')) faltan.push('// (división entera)');
        if (!astTieneBinaria(ctx.ast, '%')) faltan.push('% (resto)');
        if (!astTieneComparacion(ctx.ast, '>')) faltan.push('> (comparación)');
        if (faltan.length) {
          return { ok: false, detalle: `Al Autómata le faltan operadores en tu código: ${faltan.join(', ')}.` };
        }
        return compararSalida(ctx.lineas, ['32', '7', '5', 'True']);
      },
    },

    {
      id: 13,
      titulo: 'Cuenta atrás',
      concepto: 'Bucle while',
      etiqueta: 'while',
      xp: 300,
      historia: 'El oráculo necesita una cuenta atrás para cerrar el portal: muestra los números del 5 al 1, uno por línea, usando un bucle while.',
      objetivoTexto: 'La pantalla debe mostrar 5, 4, 3, 2 y 1, cada número en una línea, usando while.',
      explicacion: [
        'Un bucle while («mientras») repite un bloque de código mientras su condición siga siendo verdadera. Es distinto de for: aquí no hay una lista ni un range, sino una condición que se comprueba antes de cada vuelta.',
        'La estructura es: while condición: y debajo, con 4 espacios de sangría, las instrucciones que se repiten. Si la condición es falsa desde el principio, el bloque no se ejecuta ninguna vez.',
        'El peligro del while es olvidar cambiar algo dentro del bucle para que la condición llegue a ser falsa. Si mientras n >= 1 nunca modificas n, la condición siempre será verdadera y el bucle no terminará nunca: eso es un bucle infinito. (En este juego se corta a las 30 000 instrucciones y te avisa.)',
        'Para hacer una cuenta atrás: empieza con n = 5, muestra n dentro del while y resta 1 a n en cada vuelta con n = n - 1. Cuando n llegue a 0, la condición n >= 1 será falsa y el bucle se detendrá.',
        'Fíjate en n = n - 1: se lee «guarda en n el valor de n menos 1». No es una comparación; es una asignación que actualiza la variable.',
      ],
      ejemplo: 'n = 5\n\nwhile n >= 1:\n    print(n)\n    n = n - 1',
      pistas: [
        {
          texto: 'Solución: una variable n que empieza en 5 y va bajando dentro del while.',
          codigo: 'n = 5\n\nwhile n >= 1:\n    print(n)\n    n = n - 1',
        },
        {
          texto: 'Si te olvidas de la línea n = n - 1, la condición nunca deja de ser verdadera y verás el aviso de «demasiadas instrucciones». Prueba también a cambiar n >= 1 por n > 3 para ver qué pasa.',
        },
      ],
      codigoInicial: [
        '# Muestra la cuenta atrás del 5 al 1 con un bucle while.',
        '',
      ].join('\n'),
      esperado: ['5', '4', '3', '2', '1'],
      talentos: [
        {
          id: 'while',
          nombre: 'Bucle while',
          concepto: 'Bucles',
          runa: 'while',
          descripcion: 'Sabes repetir instrucciones mientras se cumpla una condición y evitar bucles infinitos.',
        },
      ],
      verificar(ctx) {
        if (!astTiene(ctx.ast, (nodo) => nodo.tipo === 'Mientras')) {
          return { ok: false, detalle: 'Debes usar un bucle while para la cuenta atrás.' };
        }
        return compararSalida(ctx.lineas, ['5', '4', '3', '2', '1']);
      },
    },

    {
      id: 14,
      titulo: 'Saltos de bucle',
      concepto: 'break y continue',
      etiqueta: 'break / continue',
      xp: 325,
      historia: 'El oráculo recita los números del 1 al 10, pero el 4 le da mala suerte y el 8 abre la puerta prohibida. Muestra del 1 al 10 saltándote el 4 y deteniéndote justo antes del 8.',
      objetivoTexto: 'La pantalla debe mostrar 1, 2, 3, 5, 6 y 7, uno por línea, usando break y continue.',
      explicacion: [
        'Dentro de un bucle (for o while) puedes decidir cuándo saltarte una vuelta o cuándo salir del bucle antes de tiempo.',
        'continue salta el resto del bloque en ESA vuelta y pasa directamente a la siguiente. Si dentro de un for recorres números del 1 al 10 con if i == 4: continue, la vuelta del 4 se salta: no se ejecuta el print(i) de ese valor.',
        'break sale del bucle por completo, como si el bucle hubiera terminado. Si con if i == 8: break, en cuanto i llega a 8 se corta el for: ni el 8 ni el 9 ni el 10 se muestran.',
        'Fíjate en la diferencia: continue «se salta uno»; break «se acabó el bucle». Ambos funcionan dentro de for y de while, y van dentro de un if para decidir cuándo se aplican.',
        'Ordena el código con cuidado: primero comprueba si toca saltar, luego si toca parar y al final imprime. Si imprimes antes de las comprobaciones, se colará algún número.',
      ],
      ejemplo: 'for i in range(1, 11):\n    if i == 4:\n        continue\n    if i == 8:\n        break\n    print(i)',
      pistas: [
        {
          texto: 'Solución: un for del 1 al 10 con dos if: uno con continue para saltar el 4 y otro con break para cortar en el 8.',
          codigo: 'for i in range(1, 11):\n    if i == 4:\n        continue\n    if i == 8:\n        break\n    print(i)',
        },
        {
          texto: 'Prueba a quitar el continue y ejecutar: verás aparecer el 4. Prueba a quitar el break: se seguirán mostrando números hasta el 10.',
        },
      ],
      codigoInicial: [
        '# Muestra del 1 al 10, saltando el 4 y deteniéndote antes del 8.',
        '# Usa continue para saltar y break para detener.',
        '',
      ].join('\n'),
      esperado: ['1', '2', '3', '5', '6', '7'],
      talentos: [
        {
          id: 'break-continue',
          nombre: 'Saltos de bucle',
          concepto: 'Bucles',
          runa: 'break',
          descripcion: 'Sabes saltar una vuelta con continue y salir de un bucle antes de tiempo con break.',
        },
      ],
      verificar(ctx) {
        if (!astTiene(ctx.ast, (nodo) => nodo.tipo === 'Continue')) {
          return { ok: false, detalle: 'Debes usar continue para saltarte el número 4.' };
        }
        if (!astTiene(ctx.ast, (nodo) => nodo.tipo === 'Break')) {
          return { ok: false, detalle: 'Debes usar break para detener el bucle antes de llegar al 8.' };
        }
        return compararSalida(ctx.lineas, ['1', '2', '3', '5', '6', '7']);
      },
    },

    {
      id: 15,
      titulo: 'Listas e índices',
      concepto: 'Listas',
      etiqueta: '[ ] · len()',
      xp: 350,
      historia: 'El guardián te entrega una cesta: crea una lista llamada frutas con exactamente estos textos: "manzana", "pera" y "uva". Muestra cuántas frutas hay con len(frutas), y después la primera y la última.',
      objetivoTexto: 'La pantalla debe mostrar 3, manzana y uva, en ese orden, usando una lista llamada frutas, len() y sus índices.',
      explicacion: [
        'Una lista es una colección ordenada de valores. Se escribe entre corchetes y separando los elementos con comas: frutas = ["manzana", "pera", "uva"].',
        'Cada elemento tiene una posición, llamada índice. Los índices empiezan a contar en 0: frutas[0] es "manzana", frutas[1] es "pera" y frutas[2] es "uva". ¡El último elemento NO es el del número de elementos, sino uno menos!',
        'Existe un atajo para el último: el índice -1 cuenta desde el final. frutas[-1] es "uva" y frutas[-2] es "pera".',
        'len(...) significa «longitud»: len(frutas) devuelve cuántos elementos tiene la lista, en este caso 3. También funciona con textos: len("hola") es 4.',
        'Si pides un índice que no existe (por ejemplo frutas[5] en una lista de 3), el programa da error. Cuenta con cuidado: en una lista de 3 elementos, los índices válidos son 0, 1 y 2 (o -1, -2 y -3).',
      ],
      ejemplo: 'frutas = ["manzana", "pera", "uva"]\n\nprint(len(frutas))\nprint(frutas[0])\nprint(frutas[-1])',
      pistas: [
        {
          texto: 'Solución: crea la lista con los tres textos, imprime len(frutas), luego frutas[0] y por último frutas[-1].',
          codigo: 'frutas = ["manzana", "pera", "uva"]\n\nprint(len(frutas))\nprint(frutas[0])\nprint(frutas[-1])',
        },
        {
          texto: 'Prueba frutas[1] para ver "pera" y frutas[-2] para verla también desde el final. Si añades otra fruta a la lista, len(frutas) pasará a 4 automáticamente.',
        },
      ],
      codigoInicial: [
        '# Crea la lista frutas con "manzana", "pera" y "uva".',
        '# Muestra cuántas frutas hay (len) y luego la primera y la última.',
        '',
      ].join('\n'),
      esperado: ['3', 'manzana', 'uva'],
      talentos: [
        {
          id: 'listas',
          nombre: 'Listas',
          concepto: 'Listas',
          runa: '[ ]',
          descripcion: 'Sabes crear listas, contar sus elementos con len() y acceder a ellos por índice (incluido el -1).',
        },
      ],
      verificar(ctx) {
        const frutas = ctx.entorno.obtener('frutas');
        if (!Array.isArray(frutas)) {
          return { ok: false, detalle: 'Crea una lista llamada frutas con los tres textos: ["manzana", "pera", "uva"].' };
        }
        if (frutas.length !== 3) {
          return { ok: false, detalle: `La lista frutas debe tener exactamente 3 elementos y tiene ${frutas.length}.` };
        }
        if (!astTiene(ctx.ast, (nodo) => nodo.tipo === 'Indice')) {
          return { ok: false, detalle: 'Accede a los elementos de la lista con índices, por ejemplo frutas[0] y frutas[-1].' };
        }
        return compararSalida(ctx.lineas, ['3', 'manzana', 'uva']);
      },
    },

    {
      id: 16,
      titulo: 'Recorrer listas',
      concepto: 'For sobre listas',
      etiqueta: 'for x in lista',
      xp: 350,
      historia: 'El equipo de héroes se presenta. Crea una lista llamada equipo con exactamente estos nombres: "Ada", "Alan" y "Grace". Recórrela con un bucle for y muestra un saludo por persona: «Hola, » seguido del nombre.',
      objetivoTexto: 'La pantalla debe mostrar «Hola, Ada», «Hola, Alan» y «Hola, Grace», uno por línea, recorriendo la lista equipo con for.',
      explicacion: [
        'Ya sabes recorrer una secuencia de números con for i in range(...). El for también puede recorrer directamente una lista: en cada vuelta, la variable del bucle toma el valor del siguiente elemento.',
        'Se escribe for nombre in equipo: y debajo, con 4 espacios de sangría, las instrucciones que se repiten. En la primera vuelta nombre vale "Ada"; en la segunda "Alan"; en la tercera "Grace".',
        'La variable del bucle (aquí nombre) la eliges tú; no hace falta que sea i. Lo importante es que dentro del bucle contiene el elemento actual, sea un texto o un número.',
        'Como nombre ya es un texto, puedes concatenarlo con +: "Hola, " + nombre produce "Hola, Ada" en la primera vuelta. El bucle termina solo cuando ya no quedan más elementos en la lista.',
        'Recorrer una lista es más cómodo que usar índices cuando quieres todos sus elementos: no necesitas len() ni range(), y funciona igual si la lista crece o se encoge.',
      ],
      ejemplo: 'equipo = ["Ada", "Alan", "Grace"]\n\nfor nombre in equipo:\n    print("Hola, " + nombre)',
      pistas: [
        {
          texto: 'Solución: crea la lista con los tres nombres y recórrela con for nombre in equipo, imprimiendo el saludo.',
          codigo: 'equipo = ["Ada", "Alan", "Grace"]\n\nfor nombre in equipo:\n    print("Hola, " + nombre)',
        },
        {
          texto: 'Prueba a añadir otro nombre a la lista y ejecutar: el bucle mostrará un saludo más automáticamente, sin escribir una línea nueva.',
        },
      ],
      codigoInicial: [
        '# Crea la lista equipo con "Ada", "Alan" y "Grace".',
        '# Recórrela con for y muestra "Hola, " + nombre en cada vuelta.',
        '',
      ].join('\n'),
      esperado: ['Hola, Ada', 'Hola, Alan', 'Hola, Grace'],
      talentos: [
        {
          id: 'recorrer-listas',
          nombre: 'Recorridos',
          concepto: 'Listas y bucles',
          runa: 'for in',
          descripcion: 'Sabes recorrer listas elemento a elemento con for variable in lista.',
        },
      ],
      verificar(ctx) {
        const equipo = ctx.entorno.obtener('equipo');
        if (!Array.isArray(equipo)) {
          return { ok: false, detalle: 'Crea una lista llamada equipo con los tres nombres: ["Ada", "Alan", "Grace"].' };
        }
        if (equipo.length !== 3) {
          return { ok: false, detalle: `La lista equipo debe tener exactamente 3 nombres y tiene ${equipo.length}.` };
        }
        if (!astTiene(ctx.ast, (nodo) => nodo.tipo === 'Para')) {
          return { ok: false, detalle: 'Recorre la lista con un bucle for: for nombre in equipo.' };
        }
        return compararSalida(ctx.lineas, ['Hola, Ada', 'Hola, Alan', 'Hola, Grace']);
      },
    },

    {
      id: 17,
      titulo: 'Jefe: El Guardián de las Listas',
      concepto: 'Jefe de bloque · Control y listas',
      etiqueta: '¡JEFE!',
      xp: 400,
      historia: 'JEFE DE BLOQUE: el Guardián te desafía. Crea una lista llamada numeros con exactamente [4, 8, 15, 16, 23, 42]. Recórrela con for y muestra solo los números pares (los que tienen resto 0 al dividirlos entre 2). Al terminar, muestra una cuenta atrás del 3 al 1 con un bucle while.',
      objetivoTexto: 'La pantalla debe mostrar 4, 8, 16, 42, 3, 2 y 1, uno por línea.',
      explicacion: [
        'Este es el segundo jefe de bloque. Mezcla listas, bucle for, condición, resto (%) y bucle while: si te atascas, repasa los niveles 9, 13, 14 y 15.',
        'Recuerda cómo se comprueba si un número es par: numero % 2 == 0. El operador % devuelve lo que sobra al dividir entre 2; si sobra 0, el número es par.',
        'Para recorrer la lista y filtrar: for numero in numeros: y dentro un if numero % 2 == 0: que imprime solo los pares. Los impares (15 y 23) simplemente no entran en el if.',
        'Después, la cuenta atrás: una variable n = 3, while n >= 1:, muestra n y resta 1. Al llegar n a 0 la condición es falsa y el bucle acaba.',
        'Puedes combinar varios bloques en un mismo programa: primero el for, luego el while, en el orden del enunciado. Ejecuta y comprueba la salida línea a línea.',
      ],
      ejemplo: 'numeros = [4, 8, 15, 16, 23, 42]\n\nfor numero in numeros:\n    if numero % 2 == 0:\n        print(numero)\n\nn = 3\nwhile n >= 1:\n    print(n)\n    n = n - 1',
      pistas: [
        {
          texto: 'Solución del jefe: un for sobre la lista con un if que filtra los pares y, después, un while para la cuenta atrás.',
          codigo: 'numeros = [4, 8, 15, 16, 23, 42]\n\nfor numero in numeros:\n    if numero % 2 == 0:\n        print(numero)\n\nn = 3\nwhile n >= 1:\n    print(n)\n    n = n - 1',
        },
        {
          texto: 'Si te falta el 42 o te sobra el 15, revisa la condición del if: debe ser numero % 2 == 0. Si la cuenta atrás no termina, revisa que hayas restado 1 a n dentro del while.',
        },
      ],
      codigoInicial: [
        '# JEFE DE BLOQUE',
        '# Crea numeros = [4, 8, 15, 16, 23, 42] y muestra solo los pares con for.',
        '# Después muestra la cuenta atrás del 3 al 1 con while.',
        '',
      ].join('\n'),
      esperado: ['4', '8', '16', '42', '3', '2', '1'],
      talentos: [
        {
          id: 'jefe-control',
          nombre: 'Maestro de control',
          concepto: 'Jefe de bloque · Control y listas',
          runa: '★',
          descripcion: 'Has vencido al Guardián: combinas listas, bucles for y while, break/continue y condiciones.',
        },
      ],
      verificar(ctx) {
        const numeros = ctx.entorno.obtener('numeros');
        if (!Array.isArray(numeros) || numeros.length !== 6) {
          return { ok: false, detalle: 'Crea una lista llamada numeros con exactamente los 6 valores: [4, 8, 15, 16, 23, 42].' };
        }
        const faltan = [];
        if (!astTiene(ctx.ast, (nodo) => nodo.tipo === 'Para')) faltan.push('for');
        if (!astTiene(ctx.ast, (nodo) => nodo.tipo === 'Mientras')) faltan.push('while');
        if (!astTiene(ctx.ast, (nodo) => nodo.tipo === 'Si')) faltan.push('if');
        if (!astTieneBinaria(ctx.ast, '%')) faltan.push('% (resto)');
        if (faltan.length) {
          return { ok: false, detalle: `Al Guardián le faltan elementos en tu código: ${faltan.join(', ')}.` };
        }
        return compararSalida(ctx.lineas, ['4', '8', '16', '42', '3', '2', '1']);
      },
    },
  ];

  global.NIVELES = NIVELES;
  global.RANGOS = RANGOS;
})(typeof window !== 'undefined' ? window : globalThis);
