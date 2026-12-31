/*
 * CultivaCódigo — Modo Granja (retos con mundo 2D en canvas).
 * Cada reto representa un concepto y genera EJERCICIOS ALEATORIOS (variantes):
 *   `reto.generar(semilla)` -> { semilla, datos, historia, objetivoTexto, pistas,
 *                                 codigoInicial, ejemplo, bloques, resaltar, verificar }
 *
 * API de la granja (inyectada solo en este modo):
 *   poner(x, y, tipo), estado(x, y), pasar_turno(), cosechar(x, y)
 *
 * Contrato de verificación: verificar({ mundo, lineas, salida, entorno, codigo, ast })
 */
(function (global) {
  'use strict';

  const TIPOS_PONIBLES = ['tierra', 'agua', 'semilla'];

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
      generar(semilla) {
        const rng = crearRng(semilla);
        const fila = rng.entero(0, 4);
        const celdas = [[0, fila], [1, fila], [2, fila]];
        const codigo = `def tierra(x, y):\n    poner(x, y, "tierra")\n\ntierra(0, ${fila})\ntierra(1, ${fila})\ntierra(2, ${fila})`;
        return {
          semilla,
          datos: { fila, celdas },
          historia: `Bienvenido a tu granja. El oráculo te presta los hechizos de la tierra. Coloca tierra en las tres celdas marcadas: ${listarCeldas(celdas)}.`,
          objetivoTexto: `Las celdas ${listarCeldas(celdas)} deben tener tierra.`,
          pistas: [
            {
              texto: 'Puedes envolver poner(...) en una función y llamarla en cada celda marcada (igual que en Fundamentos).',
              codigo,
            },
            {
              texto: 'Recuerda: x crece hacia la derecha e y hacia abajo, desde 0. Cada llamada a poner(...) coloca un bloque en la celda indicada.',
            },
          ],
          codigoInicial: `# Prepara la tierra en las celdas marcadas.\n# Hechizo base: poner(x, y, "tierra")\n`,
          ejemplo: codigo,
          bloques: [],
          resaltar: celdas,
          verificar(ctx) {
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
        };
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
      generar(semilla) {
        const rng = crearRng(semilla);
        const x = rng.entero(0, 4);
        const y = rng.entero(0, 5);
        const parcela = [x, y];
        const agua = [x + 1, y];
        const codigo = `poner(${x}, ${y}, "tierra")\nponer(${x + 1}, ${y}, "agua")\nponer(${x}, ${y}, "semilla")`;
        return {
          semilla,
          datos: { parcela, agua },
          historia: `Prepara la parcela (${x}, ${y}) con tierra, pon agua en (${x + 1}, ${y}) (la necesitará la planta) y planta una semilla sobre la tierra de (${x}, ${y}).`,
          objetivoTexto: `(${x}, ${y}) debe tener una semilla y (${x + 1}, ${y}) debe tener agua.`,
          pistas: [
            {
              texto: 'Solución: primero la tierra en la parcela, el agua al lado y por último la semilla sobre la tierra.',
              codigo,
            },
            {
              texto: 'El agua no se gasta: queda en su celda y sirve para que la semilla de al lado pueda crecer en los próximos turnos.',
            },
          ],
          codigoInicial: '# Prepara la tierra, el agua y la semilla en las celdas marcadas.\n# poner(x, y, "tierra" | "agua" | "semilla")\n',
          ejemplo: codigo,
          bloques: [],
          resaltar: [parcela, agua],
          verificar(ctx) {
            if (ctx.mundo.estado(x, y) !== 'semilla') {
              return { ok: false, detalle: `La celda (${x}, ${y}) debe tener una semilla plantada sobre tierra.` };
            }
            if (ctx.mundo.estado(x + 1, y) !== 'agua') {
              return { ok: false, detalle: `La celda (${x + 1}, ${y}) debe tener agua.` };
            }
            const fuera = bloquesFuera(ctx.mundo, [parcela, agua]);
            if (fuera.length) {
              return { ok: false, detalle: `Hay bloques fuera de las celdas marcadas: ${listarCeldas(fuera)}.` };
            }
            return { ok: true };
          },
        };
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
        'La semilla ya está plantada y tiene agua al lado. Para que crezca hay que avanzar turnos con pasar_turno().',
        'Cada pasar_turno() hace crecer todas las plantas una etapa si tienen agua en una celda vecina: semilla → brote → planta → fruto. Desde semilla hasta fruto hacen falta 3 turnos.',
        'Cuando la planta tiene fruto, cosechar(x, y) lo recoge, deja la celda como tierra y devuelve True (si no hay fruto, devuelve False).',
        'Un bucle for i in range(3): pasar_turno() avanza los 3 turnos de una vez. Después llama a cosechar en la celda de la semilla.',
      ],
      generar(semilla) {
        const rng = crearRng(semilla);
        const x = rng.entero(0, 4);
        const y = rng.entero(0, 5);
        const parcela = [x, y];
        const agua = [x + 1, y];
        const codigo = `for i in range(3):\n    pasar_turno()\n\ncosechar(${x}, ${y})`;
        return {
          semilla,
          datos: { parcela, agua },
          historia: `La semilla de (${x}, ${y}) ya está plantada y tiene agua al lado en (${x + 1}, ${y}). Hazla crecer hasta fruto con pasar_turno() y recógela con cosechar(${x}, ${y}).`,
          objetivoTexto: `Cosecha al menos 1 fruto con cosechar(${x}, ${y}).`,
          pistas: [
            { texto: 'Solución: avanza 3 turnos con un bucle y cosecha el fruto.', codigo },
            {
              texto: 'Si cosechas antes de tiempo, cosechar devuelve False y la celda sigue igual: la planta todavía no tiene fruto. Prueba a avanzar 2 turnos y verás que aún es una planta.',
            },
          ],
          codigoInicial: `# La semilla de (${x}, ${y}) ya está plantada y regada.\n# Avanza turnos con pasar_turno() y cosecha con cosechar(${x}, ${y}).\n`,
          ejemplo: codigo,
          bloques: [[x, y, 'semilla'], [x + 1, y, 'agua']],
          resaltar: [parcela, agua],
          verificar(ctx) {
            if (ctx.mundo.cosechados < 1) {
              return { ok: false, detalle: `Todavía no has cosechado ningún fruto. Recuerda: 3 turnos con pasar_turno() y luego cosechar(${x}, ${y}).` };
            }
            if (ctx.mundo.estado(x, y) !== 'tierra') {
              return { ok: false, detalle: `Después de cosechar, la celda (${x}, ${y}) debe quedar como tierra.` };
            }
            if (ctx.mundo.estado(x + 1, y) !== 'agua') {
              return { ok: false, detalle: `El agua de (${x + 1}, ${y}) debe seguir en su sitio.` };
            }
            const fuera = bloquesFuera(ctx.mundo, [parcela, agua]);
            if (fuera.length) {
              return { ok: false, detalle: `Hay bloques fuera de las celdas esperadas: ${listarCeldas(fuera)}.` };
            }
            return { ok: true };
          },
        };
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
        'Para varias parcelas en una fila y: en cada x de la fila coloca tierra en (x, y), agua en (x, y + 1) (justo debajo, así cada semilla tiene agua vecina) y planta una semilla en (x, y).',
        'Avanza 3 turnos con pasar_turno() para que las semillas crezcan hasta fruto: todas crecen a la vez.',
        'Por último, recorre de nuevo x y llama a cosechar(x, y) en cada celda. Al terminar habrás cosechado todos los frutos.',
      ],
      generar(semilla) {
        const rng = crearRng(semilla);
        const fila = rng.entero(0, 4);
        const cantidad = rng.entero(3, 4);
        const parcelas = [];
        const aguas = [];
        const resaltar = [];
        for (let x = 0; x < cantidad; x++) {
          parcelas.push([x, fila]);
          aguas.push([x, fila + 1]);
          resaltar.push([x, fila], [x, fila + 1]);
        }
        const permitidas = parcelas.concat(aguas);
        const codigo = [
          `for x in range(${cantidad}):`,
          `    poner(x, ${fila}, "tierra")`,
          `    poner(x, ${fila + 1}, "agua")`,
          `    poner(x, ${fila}, "semilla")`,
          '',
          'for i in range(3):',
          '    pasar_turno()',
          '',
          `for x in range(${cantidad}):`,
          `    cosechar(x, ${fila})`,
        ].join('\n');
        return {
          semilla,
          datos: { fila, cantidad, parcelas, aguas },
          historia: `Prepara ${cantidad} parcelas en la fila y = ${fila}: para cada x de 0 a ${cantidad - 1}, tierra en (x, ${fila}), agua en (x, ${fila + 1}) y una semilla sobre la tierra. Avanza 3 turnos y cosecha los ${cantidad} frutos.`,
          objetivoTexto: `Cosecha al menos ${cantidad} frutos.`,
          pistas: [
            {
              texto: 'Solución: tres bucles for seguidos (preparar, avanzar turnos y cosechar) sobre x en range(cantidad).',
              codigo,
            },
            {
              texto: `El agua de (x, ${fila + 1}) queda justo debajo (vecina) de la semilla de (x, ${fila}): por eso todas crecen a la vez. Fíjate en que el orden importa: primero se prepara todo, luego los turnos y al final la cosecha.`,
            },
          ],
          codigoInicial: `# Prepara ${cantidad} parcelas en la fila ${fila}; hazlas crecer y cosecha los ${cantidad} frutos.\n# Usa bucles for para no repetir instrucciones.\n`,
          ejemplo: codigo,
          bloques: [],
          resaltar,
          verificar(ctx) {
            if (ctx.mundo.cosechados < cantidad) {
              return { ok: false, detalle: `Has cosechado ${ctx.mundo.cosechados} fruto(s); el objetivo es al menos ${cantidad}.` };
            }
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
            const fuera = bloquesFuera(ctx.mundo, permitidas);
            if (fuera.length) {
              return { ok: false, detalle: `Hay bloques fuera de las parcelas: ${listarCeldas(fuera)}.` };
            }
            return { ok: true };
          },
        };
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
        'Cada agua queda al lado de dos parcelas, así que las cuatro plantas pueden crecer. Recorre las parcelas con un for dentro de otro for: en cada una coloca tierra y encima una semilla.',
        'Después pon los dos bloques de agua, avanza 3 turnos y cosecha las cuatro parcelas.',
        'Ordena los pasos: primero preparar todas las parcelas, luego los turnos y al final la cosecha. Si cosechas antes de tiempo no habrá fruto que recoger.',
      ],
      generar(semilla) {
        const rng = crearRng(semilla);
        const ox = rng.entero(0, 1);
        const oy = rng.entero(0, 1);
        const xs = [ox, ox + 2];
        const ys = [oy, oy + 2];
        const parcelas = [];
        for (const x of xs) for (const y of ys) parcelas.push([x, y]);
        const aguas = [[ox + 1, oy], [ox + 1, oy + 2]];
        const permitidas = parcelas.concat(aguas);
        const codigo = [
          `parcelas_x = [${xs.join(', ')}]`,
          `parcelas_y = [${ys.join(', ')}]`,
          'for x in parcelas_x:',
          '    for y in parcelas_y:',
          '        poner(x, y, "tierra")',
          '        poner(x, y, "semilla")',
          '',
          `poner(${ox + 1}, ${oy}, "agua")`,
          `poner(${ox + 1}, ${oy + 2}, "agua")`,
          '',
          'for i in range(3):',
          '    pasar_turno()',
          '',
          'for x in parcelas_x:',
          '    for y in parcelas_y:',
          '        cosechar(x, y)',
        ].join('\n');
        return {
          semilla,
          datos: { xs, ys, parcelas, aguas },
          historia: `JEFE DE LA GRANJA: el oráculo quiere una cosecha de al menos 4 frutos. Prepara tierra y semilla en ${listarCeldas(parcelas)}, pon agua en ${listarCeldas(aguas)}, avanza 3 turnos y cosecha las cuatro parcelas.`,
          objetivoTexto: 'Cosecha al menos 4 frutos.',
          pistas: [
            {
              texto: 'Solución: recorre x e y en las listas de parcelas para preparar y cosechar; el agua va en las dos celdas indicadas.',
              codigo,
            },
            {
              texto: `Comprueba la vecindad: (${ox + 1}, ${oy}) toca (${ox}, ${oy}) y (${ox + 2}, ${oy}); (${ox + 1}, ${oy + 2}) toca (${ox}, ${oy + 2}) y (${ox + 2}, ${oy + 2}). Cada una de las 4 semillas tiene agua al lado, por eso todas llegan a fruto en 3 turnos.`,
            },
          ],
          codigoInicial: `# JEFE DE LA GRANJA\n# 4 parcelas: ${listarCeldas(parcelas)}; agua en ${listarCeldas(aguas)}.\n# Prepara, avanza 3 turnos y cosecha los 4 frutos.\n`,
          ejemplo: codigo,
          bloques: [],
          resaltar: permitidas,
          verificar(ctx) {
            if (ctx.mundo.cosechados < 4) {
              return { ok: false, detalle: `Has cosechado ${ctx.mundo.cosechados} fruto(s); el oráculo pide al menos 4.` };
            }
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
            const fuera = bloquesFuera(ctx.mundo, permitidas);
            if (fuera.length) {
              return { ok: false, detalle: `Hay bloques fuera de las parcelas y el agua: ${listarCeldas(fuera)}.` };
            }
            return { ok: true };
          },
        };
      },
    },
  ];

  global.GRANJA_NIVELES = GRANJA_NIVELES;
  global.TIPOS_GRANJA = TIPOS_PONIBLES;
})(typeof window !== 'undefined' ? window : globalThis);
