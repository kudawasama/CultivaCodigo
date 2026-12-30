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
    { xp: 900, nombre: 'Arquitecto del Código' },
    { xp: 1200, nombre: 'Sabio de Operadores' },
    { xp: 1700, nombre: 'Maestro del Código' },
    { xp: 2300, nombre: 'Leyenda del Código' },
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
        const codigo = sinComentarios(ctx.codigo);
        if (!codigo.includes('//')) {
          return { ok: false, detalle: 'Debes usar el operador // (división entera) para saber cuántas monedas van en cada cofre.' };
        }
        if (!codigo.includes('%')) {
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
        const codigo = sinComentarios(ctx.codigo);
        if (!codigo.includes('**')) {
          return { ok: false, detalle: 'Debes usar el operador ** (potencia) para calcular 2 ** 6.' };
        }
        if (!codigo.includes('//')) {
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
        const codigo = sinComentarios(ctx.codigo);
        if (!/\band\b/.test(codigo)) {
          return { ok: false, detalle: 'Este reto pide combinar condiciones con el operador and.' };
        }
        if (!/\bnot\b/.test(codigo)) {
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
        const codigo = sinComentarios(ctx.codigo);
        const faltan = [];
        if (!codigo.includes('**')) faltan.push('** (potencia)');
        if (!codigo.includes('//')) faltan.push('// (división entera)');
        if (!codigo.includes('%')) faltan.push('% (resto)');
        if (!codigo.includes('>')) faltan.push('> (comparación)');
        if (faltan.length) {
          return { ok: false, detalle: `Al Autómata le faltan operadores en tu código: ${faltan.join(', ')}.` };
        }
        return compararSalida(ctx.lineas, ['32', '7', '5', 'True']);
      },
    },
  ];

  global.NIVELES = NIVELES;
  global.RANGOS = RANGOS;
})(typeof window !== 'undefined' ? window : globalThis);
