/*
 * CultivaCódigo — Modo Granja (retos con mundo 2D en canvas).
 * Cada reto usa la API de la granja: poner(x, y, tipo), estado(x, y),
 * pasar_turno() y cosechar(x, y).
 *
 * Contrato de verificación: verificar({ mundo, lineas, salida, entorno, codigo, ast })
 */
(function (global) {
  'use strict';

  const TIPOS_PONIBLES = ['tierra', 'agua', 'semilla'];

  function listarCeldas(celdas) {
    return celdas.map(([x, y]) => `(${x}, ${y})`).join(', ');
  }

  /** Bloques colocados fuera de las celdas permitidas. */
  function bloquesFuera(mundo, permitidas) {
    const set = new Set(permitidas.map(([x, y]) => `${x},${y}`));
    const fuera = [];
    for (let y = 0; y < mundo.rows; y++) {
      for (let x = 0; x < mundo.cols; x++) {
        if (mundo.grid[y][x] !== 'vacio' && !set.has(`${x},${y}`)) fuera.push([x, y]);
      }
    }
    return fuera;
  }

  function apiGranja() {
    return [
      'La granja es una cuadrícula de 6×6. Las coordenadas empiezan en (0, 0) arriba a la izquierda: x crece hacia la derecha e y hacia abajo.',
      'poner(x, y, tipo) coloca un bloque en la celda (x, y). Los tipos son "tierra", "agua" y "semilla"; la semilla solo se puede plantar sobre tierra.',
      'estado(x, y) te dice qué hay en una celda ("vacio", "tierra", "agua", "semilla", "brote", "planta" o "fruto").',
      'pasar_turno() avanza un turno: cada semilla, brote o planta con agua en una celda vecina (arriba, abajo, izquierda o derecha) crece una etapa: semilla → brote → planta → fruto.',
      'cosechar(x, y) recoge un "fruto" (la celda queda como tierra) y devuelve True; si no hay fruto, devuelve False.',
    ];
  }

  const GRANJA_NIVELES = [
    {
      id: 101,
      titulo: 'Tierra fértil',
      concepto: 'La granja y poner(x, y, tipo)',
      etiqueta: 'poner(x, y, "tierra")',
      xp: 100,
      rama: 'manos',
      explicacion: apiGranja(),
      historia: 'Bienvenido a tu granja. El oráculo te presta los hechizos de la tierra. Coloca tierra en las tres celdas marcadas: (0, 0), (1, 0) y (2, 0).',
      objetivoTexto: 'Las celdas (0, 0), (1, 0) y (2, 0) deben tener tierra.',
      pistas: [
        {
          texto: 'Puedes envolver poner(...) en una función y llamarla en cada celda marcada (igual que en Fundamentos).',
          codigo: 'def tierra(x, y):\n    poner(x, y, "tierra")\n\ntierra(0, 0)\ntierra(1, 0)\ntierra(2, 0)',
        },
        {
          texto: 'Recuerda: x crece hacia la derecha e y hacia abajo, desde 0. Cada llamada a poner(...) coloca un bloque en la celda indicada.',
        },
      ],
      codigoInicial: '# Prepara la tierra en las celdas marcadas.\n# Hechizo base: poner(x, y, "tierra")\n',
      ejemplo: 'def tierra(x, y):\n    poner(x, y, "tierra")\n\ntierra(0, 0)\ntierra(1, 0)\ntierra(2, 0)',
      bloques: [],
      resaltar: [[0, 0], [1, 0], [2, 0]],
      verificar(ctx) {
        const celdas = [[0, 0], [1, 0], [2, 0]];
        for (const [x, y] of celdas) {
          if (ctx.mundo.estado(x, y) !== 'tierra') {
            return { ok: false, detalle: `Falta tierra en (${x}, ${y}).` };
          }
        }
        const fuera = bloquesFuera(ctx.mundo, celdas);
        if (fuera.length) {
          return { ok: false, detalle: `Hay bloques fuera de las celdas marcadas: ${listarCeldas(fuera)}. Deja el resto de la granja vacío.` };
        }
        return { ok: true };
      },
    },
    {
      id: 102,
      titulo: 'Siembra y riego',
      concepto: 'Semilla y agua',
      etiqueta: 'tierra + agua + semilla',
      xp: 125,
      rama: 'voz',
      explicacion: [
        ...apiGranja(),
        'Cuidado con el orden: la semilla solo puede plantarse sobre tierra. Si primero pones la semilla en una celda vacía, el juego te avisa con un error; pon la tierra antes y luego la semilla encima.',
      ],
      historia: 'Prepara la parcela (0, 0) con tierra, pone agua en (1, 0) (la necesitará la planta) y planta una semilla sobre la tierra de (0, 0).',
      objetivoTexto: '(0, 0) debe tener una semilla y (1, 0) debe tener agua.',
      pistas: [
        {
          texto: 'Solución: primero la tierra en (0, 0), el agua en (1, 0) y por último la semilla sobre la tierra.',
          codigo: 'poner(0, 0, "tierra")\nponer(1, 0, "agua")\nponer(0, 0, "semilla")',
        },
        {
          texto: 'El agua no se gasta: queda en (1, 0) y sirve para que la semilla de al lado pueda crecer en los próximos turnos.',
        },
      ],
      codigoInicial: '# Prepara la tierra, el agua y la semilla en las celdas marcadas.\n# poner(x, y, "tierra" | "agua" | "semilla")\n',
      ejemplo: 'poner(0, 0, "tierra")\nponer(1, 0, "agua")\nponer(0, 0, "semilla")',
      bloques: [],
      resaltar: [[0, 0], [1, 0]],
      verificar(ctx) {
        if (ctx.mundo.estado(0, 0) !== 'semilla') {
          return { ok: false, detalle: 'La celda (0, 0) debe tener una semilla plantada sobre tierra.' };
        }
        if (ctx.mundo.estado(1, 0) !== 'agua') {
          return { ok: false, detalle: 'La celda (1, 0) debe tener agua.' };
        }
        const fuera = bloquesFuera(ctx.mundo, [[0, 0], [1, 0]]);
        if (fuera.length) {
          return { ok: false, detalle: `Hay bloques fuera de las celdas marcadas: ${listarCeldas(fuera)}.` };
        }
        return { ok: true };
      },
    },
    {
      id: 103,
      titulo: 'Que crezca',
      concepto: 'Turnos y cosecha',
      etiqueta: 'pasar_turno() · cosechar()',
      xp: 150,
      rama: 'ritmo',
      explicacion: [
        'La semilla de (0, 0) ya está plantada y tiene agua al lado, en (1, 0). Para que crezca hay que avanzar turnos con pasar_turno().',
        'Cada pasar_turno() hace crecer todas las plantas una etapa si tienen agua en una celda vecina: semilla → brote → planta → fruto. Desde semilla hasta fruto hacen falta 3 turnos.',
        'Cuando la planta tiene fruto, cosechar(x, y) lo recoge, deja la celda como tierra y devuelve True (si no hay fruto, devuelve False).',
        'Un bucle for i in range(3): pasar_turno() avanza los 3 turnos de una vez. Después llama a cosechar(0, 0).',
      ],
      historia: 'La semilla de (0, 0) ya está plantada y tiene agua al lado en (1, 0). Hazla crecer hasta fruto con pasar_turno() y recógela con cosechar(0, 0).',
      objetivoTexto: 'Cosecha al menos 1 fruto con cosechar(0, 0).',
      pistas: [
        {
          texto: 'Solución: avanza 3 turnos con un bucle y cosecha el fruto de (0, 0).',
          codigo: 'for i in range(3):\n    pasar_turno()\n\ncosechar(0, 0)',
        },
        {
          texto: 'Si cosechas antes de tiempo, cosechar devuelve False y la celda sigue igual: la planta todavía no tiene fruto. Prueba a avanzar 2 turnos y verás que aún es una planta.',
        },
      ],
      codigoInicial: '# La semilla de (0, 0) ya está plantada y regada.\n# Avanza turnos con pasar_turno() y cosecha con cosechar(0, 0).\n',
      ejemplo: 'for i in range(3):\n    pasar_turno()\n\ncosechar(0, 0)',
      bloques: [[0, 0, 'semilla'], [1, 0, 'agua']],
      resaltar: [[0, 0], [1, 0]],
      verificar(ctx) {
        if (ctx.mundo.cosechados < 1) {
          return { ok: false, detalle: 'Todavía no has cosechado ningún fruto. Recuerda: 3 turnos con pasar_turno() y luego cosechar(0, 0).' };
        }
        if (ctx.mundo.estado(0, 0) !== 'tierra') {
          return { ok: false, detalle: 'Después de cosechar, la celda (0, 0) debe quedar como tierra.' };
        }
        const fuera = bloquesFuera(ctx.mundo, [[0, 0], [1, 0]]);
        if (fuera.length) {
          return { ok: false, detalle: `Hay bloques fuera de las celdas esperadas: ${listarCeldas(fuera)}.` };
        }
        return { ok: true };
      },
    },
    {
      id: 104,
      titulo: 'Granja automática',
      concepto: 'Bucles en la granja',
      etiqueta: 'for + granja',
      xp: 175,
      rama: 'ritmo',
      explicacion: [
        'La granja es el lugar perfecto para los bucles: repetir lo mismo en varias celdas se hace con un for en lugar de copiar y pegar.',
        'Para tres parcelas en la fila y = 0: en cada x de 0 a 2 coloca tierra en (x, 0), agua en (x, 1) (justo debajo, así cada semilla tiene agua vecina) y planta una semilla en (x, 0).',
        'Avanza 3 turnos con pasar_turno() para que las tres semillas crezcan hasta fruto: todas crecen a la vez.',
        'Por último, recorre de nuevo x de 0 a 2 y llama a cosechar(x, 0) en cada celda. Al terminar habrás cosechado 3 frutos.',
      ],
      historia: 'Prepara tres parcelas en fila: para cada x de 0 a 2, tierra en (x, 0), agua en (x, 1) y una semilla sobre la tierra. Avanza 3 turnos y cosecha los tres frutos.',
      objetivoTexto: 'Cosecha al menos 3 frutos.',
      pistas: [
        {
          texto: 'Solución: tres bucles for seguidos (preparar, avanzar turnos y cosechar) sobre x en range(3).',
          codigo: 'for x in range(3):\n    poner(x, 0, "tierra")\n    poner(x, 1, "agua")\n    poner(x, 0, "semilla")\n\nfor i in range(3):\n    pasar_turno()\n\nfor x in range(3):\n    cosechar(x, 0)',
        },
        {
          texto: 'El agua de (x, 1) queda justo debajo (vecina) de la semilla de (x, 0): por eso las tres crecen a la vez. Fíjate también en que el orden importa: primero se prepara todo, luego los turnos y al final la cosecha.',
        },
      ],
      codigoInicial: '# Prepara 3 parcelas en x = 0, 1, 2; hazlas crecer y cosecha los 3 frutos.\n# Usa bucles for para no repetir instrucciones.\n',
      ejemplo: 'for x in range(3):\n    poner(x, 0, "tierra")\n    poner(x, 1, "agua")\n    poner(x, 0, "semilla")\n\nfor i in range(3):\n    pasar_turno()\n\nfor x in range(3):\n    cosechar(x, 0)',
      bloques: [],
      resaltar: [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]],
      verificar(ctx) {
        if (ctx.mundo.cosechados < 3) {
          return { ok: false, detalle: `Has cosechado ${ctx.mundo.cosechados} fruto(s); el objetivo es al menos 3.` };
        }
        const permitidas = [];
        for (let x = 0; x < 3; x++) {
          permitidas.push([x, 0], [x, 1]);
          if (ctx.mundo.estado(x, 0) !== 'tierra') {
            return { ok: false, detalle: `La parcela (${x}, 0) debe quedar como tierra tras cosecharla.` };
          }
          if (ctx.mundo.estado(x, 1) !== 'agua') {
            return { ok: false, detalle: `El agua de (${x}, 1) debe seguir en su sitio.` };
          }
        }
        const fuera = bloquesFuera(ctx.mundo, permitidas);
        if (fuera.length) {
          return { ok: false, detalle: `Hay bloques fuera de las tres parcelas: ${listarCeldas(fuera)}.` };
        }
        return { ok: true };
      },
    },
    {
      id: 105,
      titulo: 'Jefe: La cosecha del oráculo',
      concepto: 'Jefe de la granja',
      etiqueta: '¡JEFE!',
      xp: 250,
      rama: 'ritmo',
      explicacion: [
        'Último reto de la granja: mezcla bucles anidados, coordenadas, agua y turnos. No hay prisa; puedes ejecutar tantas veces como quieras.',
        'Las parcelas son (0, 0), (2, 0), (0, 2) y (2, 2). El agua va en (1, 0) y (1, 2): cada agua queda al lado de dos parcelas, así que las cuatro plantas pueden crecer.',
        'Recorre las parcelas con un for dentro de otro for: en cada una coloca tierra y encima una semilla. Después pon el agua en (1, 0) y (1, 2), avanza 3 turnos y cosecha las cuatro parcelas.',
        'Ordena los pasos: primero preparar todas las parcelas, luego los turnos y al final la cosecha. Si cosechas antes de tiempo no habrá fruto que recoger.',
      ],
      historia: 'JEFE DE LA GRANJA: el oráculo quiere una cosecha de al menos 4 frutos. Prepara tierra y semilla en (0, 0), (2, 0), (0, 2) y (2, 2), pon agua en (1, 0) y (1, 2), avanza 3 turnos y cosecha las cuatro parcelas.',
      objetivoTexto: 'Cosecha al menos 4 frutos.',
      pistas: [
        {
          texto: 'Solución: recorre x e y en [0, 2] para preparar y cosechar las cuatro parcelas; el agua va en (1, 0) y (1, 2).',
          codigo: 'parcelas = [0, 2]\nfor x in parcelas:\n    for y in parcelas:\n        poner(x, y, "tierra")\n        poner(x, y, "semilla")\n\nponer(1, 0, "agua")\nponer(1, 2, "agua")\n\nfor i in range(3):\n    pasar_turno()\n\nfor x in parcelas:\n    for y in parcelas:\n        cosechar(x, y)',
        },
        {
          texto: 'Comprueba la vecindad: (1, 0) toca (0, 0) y (2, 0); (1, 2) toca (0, 2) y (2, 2). Cada una de las 4 semillas tiene agua al lado, por eso todas llegan a fruto en 3 turnos.',
        },
      ],
      codigoInicial: '# JEFE DE LA GRANJA\n# 4 parcelas: (0, 0), (2, 0), (0, 2) y (2, 2); agua en (1, 0) y (1, 2).\n# Prepara, avanza 3 turnos y cosecha los 4 frutos.\n',
      ejemplo: 'parcelas = [0, 2]\nfor x in parcelas:\n    for y in parcelas:\n        poner(x, y, "tierra")\n        poner(x, y, "semilla")\n\nponer(1, 0, "agua")\nponer(1, 2, "agua")\n\nfor i in range(3):\n    pasar_turno()\n\nfor x in parcelas:\n    for y in parcelas:\n        cosechar(x, y)',
      bloques: [],
      resaltar: [[0, 0], [2, 0], [0, 2], [2, 2], [1, 0], [1, 2]],
      verificar(ctx) {
        if (ctx.mundo.cosechados < 4) {
          return { ok: false, detalle: `Has cosechado ${ctx.mundo.cosechados} fruto(s); el oráculo pide al menos 4.` };
        }
        const parcelas = [[0, 0], [2, 0], [0, 2], [2, 2]];
        const aguas = [[1, 0], [1, 2]];
        for (const [x, y] of parcelas) {
          if (ctx.mundo.estado(x, y) !== 'tierra') {
            return { ok: false, detalle: `La parcela (${x}, ${y}) debe quedar como tierra tras cosecharla.` };
          }
        }
        for (const [x, y] of aguas) {
          if (ctx.mundo.estado(x, y) !== 'agua') {
            return { ok: false, detalle: `El agua de (${x}, ${y}) debe seguir en su sitio.` };
          }
        }
        const fuera = bloquesFuera(ctx.mundo, parcelas.concat(aguas));
        if (fuera.length) {
          return { ok: false, detalle: `Hay bloques fuera de las parcelas y el agua: ${listarCeldas(fuera)}.` };
        }
        return { ok: true };
      },
    },
  ];

  global.GRANJA_NIVELES = GRANJA_NIVELES;
  global.TIPOS_GRANJA = TIPOS_PONIBLES;
})(typeof window !== 'undefined' ? window : globalThis);
