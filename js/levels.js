/*
 * CultivaCódigo — Niveles de la pre-alfa y rangos de jugador.
 * Cada nivel enseña un concepto, verifica el estado del mundo y desbloquea talentos.
 * Las pistas son objetos { texto, codigo? }: el código se muestra como bloque real
 * y se puede insertar en el editor con un botón.
 */
(function (global) {
  'use strict';

  const RANGOS = [
    { xp: 0, nombre: 'Aprendiz' },
    { xp: 150, nombre: 'Cultivador' },
    { xp: 400, nombre: 'Tejedor de Ciclos' },
    { xp: 700, nombre: 'Arquitecto del Código' },
    { xp: 1000, nombre: 'Maestro del Cultivo' },
  ];

  function validarTierra(entorno, aridad) {
    const valor = entorno.variables.get('tierra');
    if (!global.Interpreter.esFuncion(valor)) {
      return { ok: false, detalle: 'Debes definir la función tierra() con «def».' };
    }
    if (aridad !== undefined && global.Interpreter.parametrosDe(valor).length !== aridad) {
      return { ok: false, detalle: `La función tierra() debe recibir ${aridad} parámetros (x, y).` };
    }
    return { ok: true };
  }

  function listarCeldas(celdas) {
    return celdas.map(([x, y]) => `(${x}, ${y})`).join(', ');
  }

  const NIVELES = [
    {
      id: 1,
      titulo: 'El primer hechizo',
      concepto: 'Funciones',
      etiqueta: 'def',
      xp: 100,
      historia: 'El mundo está vacío y solo responde a tus hechizos. El mundo te presta un hechizo base llamado poner(x, y, "tierra"), que coloca tierra en la celda (x, y). Crea tu propia función tierra() que use ese hechizo y llámala para llenar la celda marcada.',
      objetivoTexto: 'La celda (0, 0) debe contener tierra, usando una función llamada tierra().',
      nota: 'Una función es un hechizo con nombre: defines las instrucciones una vez con «def» y las ejecutas cada vez que la llamas. Ojo: poner(...) no es una palabra de Python, es una función que este juego te da, como las de una librería.',
      pistas: [
        {
          texto: 'Así se ve una solución completa: primero se define la función (los 4 espacios de la segunda línea son la sangría) y al final se invoca con tierra(), sin espacios al principio.',
          codigo: 'def tierra():\n    poner(0, 0, "tierra")\n\ntierra()',
        },
        {
          texto: '¿Por qué no basta con definirla? Porque «def» solo crea el hechizo: el mundo no recibe ninguna orden hasta que escribes tierra(). Prueba a borrar esa última línea, ejecutar, y verás que la tierra no aparece.',
        },
      ],
      codigoInicial: [
        '# Crea la función tierra() y llámala para llenar la celda marcada.',
        '# Hechizo base del mundo: poner(x, y, "tierra")',
        '',
      ].join('\n'),
      bloques: [],
      resaltar: [[0, 0]],
      talentos: [
        {
          id: 'funciones',
          nombre: 'Funciones',
          concepto: 'Funciones',
          runa: 'def',
          descripcion: 'Sabes crear hechizos reutilizables con nombre y ejecutarlos cuando quieras.',
        },
        {
          id: 'sangria',
          nombre: 'Sangría automática',
          concepto: 'Herramienta del editor',
          runa: '␣␣␣␣',
          descripcion: 'Al pulsar Enter después de «:», el editor coloca los 4 espacios de sangría por ti. Actívala o desactívala en la barra del editor.',
        },
      ],
      verificar(mundo, entorno) {
        const funcion = validarTierra(entorno);
        if (!funcion.ok) return funcion;
        if (mundo.estado(0, 0) === 'tierra') return { ok: true };
        if (mundo.llamadasPoner === 0) {
          return {
            ok: false,
            detalle: 'Definiste la función tierra(), pero todavía no la has llamado: añade la línea tierra() al final (sin espacios al principio) y vuelve a ejecutar.',
          };
        }
        return {
          ok: false,
          detalle: 'La función se ejecutó, pero (0, 0) sigue vacía. Comprueba que dentro de tierra() esté poner(0, 0, "tierra").',
        };
      },
    },

    {
      id: 2,
      titulo: 'Un hechizo flexible',
      concepto: 'Parámetros',
      etiqueta: '(x, y)',
      xp: 150,
      historia: 'Tu tierra() solo sabe colocar bloques en (0, 0). Dale dos parámetros, x e y, para que sirva en cualquier celda y llena toda la fila marcada.',
      objetivoTexto: 'Las celdas (0, 0), (1, 0) y (2, 0) deben tener tierra, usando tierra(x, y).',
      nota: 'Los parámetros son datos que le pasas a la función al llamarla: «tierra(1, 0)» coloca tierra usando x = 1 e y = 0.',
      pistas: [
        {
          texto: 'Solución: dale a tierra dos parámetros, x e y, úsalos dentro de poner(...) y llama a la función en cada celda marcada.',
          codigo: 'def tierra(x, y):\n    poner(x, y, "tierra")\n\ntierra(0, 0)\ntierra(1, 0)\ntierra(2, 0)',
        },
        {
          texto: 'Antes, tierra() no recibía datos y siempre colocaba en (0, 0). Con parámetros, la misma función sirve para cualquier celda.',
        },
      ],
      codigoInicial: [
        'def tierra():',
        '    poner(0, 0, "tierra")',
        '',
        'tierra()',
        '',
      ].join('\n'),
      bloques: [],
      resaltar: [[0, 0], [1, 0], [2, 0]],
      talentos: [
        {
          id: 'parametros',
          nombre: 'Parámetros',
          concepto: 'Parámetros',
          runa: '(x, y)',
          descripcion: 'Sabes dar datos a tus funciones para que sirvan en cualquier situación.',
        },
      ],
      verificar(mundo, entorno) {
        const funcion = validarTierra(entorno, 2);
        if (!funcion.ok) return funcion;
        const faltan = [[0, 0], [1, 0], [2, 0]].filter(([x, y]) => mundo.estado(x, y) !== 'tierra');
        if (faltan.length) {
          return { ok: false, detalle: `Faltan celdas con tierra: ${listarCeldas(faltan)}.` };
        }
        return { ok: true };
      },
    },

    {
      id: 3,
      titulo: 'Solo si está libre',
      concepto: 'Condicionales',
      etiqueta: 'if / elif / else',
      xp: 200,
      historia: 'Apareció un estanque en (1, 0). Coloca tierra en las tres celdas marcadas sin tapar el agua: decide con «if».',
      objetivoTexto: '(0, 0) y (2, 0) deben tener tierra; el agua de (1, 0) debe seguir en su sitio.',
      nota: 'estado(x, y) es otro hechizo base del mundo: devuelve qué hay en una celda ("vacio", "tierra", "agua"...). Con «if» ejecutas código solo cuando se cumple una condición. También existen «elif» y «else».',
      pistas: [
        {
          texto: 'Solución: dentro de tierra(x, y), coloca la tierra solo si estado(x, y) == "vacio". Fíjate en las dos sangrías: el if va dentro de la función y poner(...) va dentro del if (8 espacios).',
          codigo: 'def tierra(x, y):\n    if estado(x, y) == "vacio":\n        poner(x, y, "tierra")\n\ntierra(0, 0)\ntierra(1, 0)\ntierra(2, 0)',
        },
        {
          texto: 'El estanque de (1, 0) no está vacío, así que el if impide taparlo. Ejecuta y comprueba que el agua sigue en su sitio.',
        },
      ],
      codigoInicial: [
        'def tierra(x, y):',
        '    poner(x, y, "tierra")',
        '',
        'tierra(0, 0)',
        'tierra(1, 0)',
        'tierra(2, 0)',
        '',
      ].join('\n'),
      bloques: [[1, 0, 'agua']],
      resaltar: [[0, 0], [1, 0], [2, 0]],
      talentos: [
        {
          id: 'condicionales',
          nombre: 'Condicionales',
          concepto: 'Condicionales',
          runa: 'if',
          descripcion: 'Sabes tomar decisiones en el código con if, elif y else.',
        },
      ],
      verificar(mundo) {
        if (mundo.estado(1, 0) !== 'agua') {
          return { ok: false, detalle: 'El estanque de (1, 0) ya no está: no tapes el agua.' };
        }
        const faltan = [[0, 0], [2, 0]].filter(([x, y]) => mundo.estado(x, y) !== 'tierra');
        if (faltan.length) {
          return { ok: false, detalle: `Faltan celdas con tierra: ${listarCeldas(faltan)}.` };
        }
        return { ok: true };
      },
    },

    {
      id: 4,
      titulo: 'El poder de repetir',
      concepto: 'Bucles',
      etiqueta: 'for / range',
      xp: 250,
      historia: 'Ahora llena toda la fila: las 6 celdas de abajo. Escribir seis llamadas funciona, pero un bucle «for» lo hace en dos líneas.',
      objetivoTexto: 'Las 6 celdas de la fila y = 0 deben tener tierra.',
      nota: 'Un bucle repite instrucciones. «for x in range(6):» ejecuta el bloque con x = 0, 1, 2, 3, 4 y 5.',
      pistas: [
        {
          texto: 'Solución: usa un bucle for para recorrer x de 0 a 5 y llamar a tierra(x, 0) en cada vuelta.',
          codigo: 'def tierra(x, y):\n    if estado(x, y) == "vacio":\n        poner(x, y, "tierra")\n\nfor x in range(6):\n    tierra(x, 0)',
        },
        {
          texto: 'range(6) genera los números 0, 1, 2, 3, 4 y 5: seis valores, uno por cada celda de la fila.',
        },
      ],
      codigoInicial: [
        'def tierra(x, y):',
        '    if estado(x, y) == "vacio":',
        '        poner(x, y, "tierra")',
        '',
        'tierra(0, 0)',
        'tierra(1, 0)',
        'tierra(2, 0)',
        '',
      ].join('\n'),
      bloques: [],
      resaltar: [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [5, 0]],
      talentos: [
        {
          id: 'bucles',
          nombre: 'Bucles',
          concepto: 'Bucles',
          runa: 'for',
          descripcion: 'Sabes repetir tareas con for, range y while sin escribir de más.',
        },
      ],
      verificar(mundo) {
        const faltan = [];
        for (let x = 0; x < 6; x++) {
          if (mundo.estado(x, 0) !== 'tierra') faltan.push([x, 0]);
        }
        if (faltan.length) {
          return { ok: false, detalle: `Faltan celdas con tierra: ${listarCeldas(faltan)}.` };
        }
        return { ok: true };
      },
    },

    {
      id: 5,
      titulo: 'Cultivar',
      concepto: 'Estado, turnos y cosecha',
      etiqueta: 'for + estado',
      xp: 300,
      historia: 'Es hora de cultivar. Prepara tierra con agua al lado, planta una semilla, deja que crezca durante turnos y recoge el fruto.',
      objetivoTexto: 'Cosecha al menos 1 fruto con cosechar(x, y).',
      nota: 'La planta crece una etapa por cada pasar_turno() si hay agua en una celda vecina: semilla → brote → planta → fruto. cosechar(x, y) recoge el fruto (devuelve True) y deja la tierra.',
      pistas: [
        {
          texto: 'Solución: prepara tierra y agua, planta la semilla sobre la tierra, avanza 3 turnos y cosecha el fruto.',
          codigo: 'poner(0, 0, "tierra")\nponer(1, 0, "agua")\nponer(0, 0, "semilla")\n\nfor i in range(3):\n    pasar_turno()\n\ncosechar(0, 0)',
        },
        {
          texto: 'Cada pasar_turno() hace crecer la planta una etapa porque tiene agua al lado: semilla → brote → planta → fruto.',
        },
      ],
      codigoInicial: [
        '# Pista: necesitas tierra, agua al lado y una semilla.',
        '# Luego 3 turnos para que crezca y recoger el fruto.',
        '',
      ].join('\n'),
      bloques: [],
      resaltar: [],
      talentos: [
        {
          id: 'estado',
          nombre: 'Estado y ciclos',
          concepto: 'Estado y ciclos',
          runa: 'turno',
          descripcion: 'Entiendes cómo el estado del mundo cambia con el tiempo y cómo actuar sobre él.',
        },
      ],
      verificar(mundo) {
        if (mundo.cosechados < 1) {
          return {
            ok: false,
            detalle: 'Todavía no has cosechado ningún fruto. Recuerda: semilla + agua al lado + 3 turnos, luego cosechar(x, y).',
          };
        }
        return { ok: true };
      },
    },
  ];

  global.NIVELES = NIVELES;
  global.RANGOS = RANGOS;
})(typeof window !== 'undefined' ? window : globalThis);
