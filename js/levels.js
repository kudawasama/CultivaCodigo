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
