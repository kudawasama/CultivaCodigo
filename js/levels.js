/*
 * CultivaCódigo — Niveles de la pre-alfa (fundamentos de programación).
 * Progresión: operaciones → textos → variables → condicionales → funciones → bucles.
 * El objetivo de cada nivel se comprueba contra lo que el programa muestra en pantalla
 * (y, en algunos retos, contra las variables o funciones definidas).
 */
(function (global) {
  'use strict';

  const RANGOS = [
    { xp: 0, nombre: 'Aprendiz' },
    { xp: 150, nombre: 'Iniciado' },
    { xp: 350, nombre: 'Conjurador' },
    { xp: 600, nombre: 'Tejedor de Lógica' },
    { xp: 850, nombre: 'Arquitecto del Código' },
    { xp: 1125, nombre: 'Maestro del Código' },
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

  function sinComentarios(codigo) {
    return String(codigo || '').replace(/#.*$/gm, '');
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
      nota: 'Los números se escriben tal cual, sin comillas. print(...) muestra en pantalla el resultado de lo que pongas dentro de los paréntesis. Los operadores básicos son + (suma), - (resta), * (multiplicación) y / (división).',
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
        return compararSalida(ctx.lineas, ['12', '7']);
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
      nota: 'La multiplicación se hace antes que la suma. Los paréntesis cambian el orden: lo que está dentro de ( ) se calcula primero.',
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
        return compararSalida(ctx.lineas, ['14', '20']);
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
      nota: 'Los textos (strings) van entre comillas: "Hola". El operador + también une dos textos en uno.',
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
        return compararSalida(ctx.lineas, ['Hola, mundo']);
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
      nota: 'Una variable es un nombre que guarda un valor: nombre = "Ada". Después puedes usar nombre en cualquier sitio en vez del valor. El signo = significa «guarda esto en».',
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
        if (contarVariables(ctx.entorno) < 1) {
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
      nota: 'Las variables también guardan números. Puedes combinar variables y operaciones en una expresión: total = precio * cantidad.',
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
      nota: 'Con if ejecutas un bloque solo cuando se cumple una condición. elif añade otra condición y else es el caso final. Cada bloque va en las líneas siguientes, con 4 espacios de sangría, y la condición termina en «:».',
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
        if (!/\bif\b/.test(sinComentarios(ctx.codigo))) {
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
      nota: 'Una función es un hechizo con nombre: se define con def, recibe datos entre paréntesis (parámetros) y devuelve un resultado con return. No se ejecuta hasta que la llamas.',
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
      nota: 'Un bucle for repite el bloque para cada valor de la secuencia. range(1, 6) genera 1, 2, 3, 4 y 5 (el final no se incluye). No olvides los dos puntos «:» y la sangría de 4 espacios.',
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
        if (!/\bfor\b/.test(sinComentarios(ctx.codigo))) {
          return { ok: false, detalle: 'Debes usar un bucle for con range(...) para mostrar los números.' };
        }
        return compararSalida(ctx.lineas, ['1', '2', '3', '4', '5']);
      },
    },
  ];

  global.NIVELES = NIVELES;
  global.RANGOS = RANGOS;
})(typeof window !== 'undefined' ? window : globalThis);
