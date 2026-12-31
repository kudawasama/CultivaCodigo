/*
 * CultivaCódigo — Mundos (capítulos RPG) que agrupan las misiones de Fundamentos.
 *
 * Cada mundo tiene: id, nombre, descripcion, historia, nivelRequerido (nivel de jugador
 * mínimo para entrar) y una lista de misiones { id, dificultad, opcional? }.
 * Las misiones obligatorias se desbloquean en orden dentro del mundo; las opcionales
 * (práctica independiente, únicas) se abren al desbloquear el mundo.
 *
 * API: window.CultivaMundos = { MUNDOS, ETIQUETAS, mundoDeMision, entradaDeMision,
 *   mundoDesbloqueado, misionDesbloqueada, misionesDeMundo, siguienteMision }
 */
(function (global) {
  'use strict';

  const ETIQUETAS = { facil: 'Fácil', media: 'Media', dificil: 'Difícil', prueba: 'Prueba final' };

  const MUNDOS = [
    {
      id: 'guerrero',
      nombre: 'Nace un guerrero',
      descripcion: 'Aprende a hablar: print, textos, comillas y +',
      historia: 'Despiertas en el Valle del Alba sin voz. El oráculo te enseña el hechizo de la palabra: print.',
      nivelRequerido: 1,
      misiones: [
        { id: 25, dificultad: 'facil' },
        { id: 26, dificultad: 'facil' },
        { id: 27, dificultad: 'facil' },
        { id: 28, dificultad: 'facil' },
        { id: 29, dificultad: 'media' },
        { id: 30, dificultad: 'media' },
        { id: 31, dificultad: 'media' },
        { id: 32, dificultad: 'media' },
        { id: 33, dificultad: 'media' },
        { id: 34, dificultad: 'dificil' },
        { id: 35, dificultad: 'dificil' },
        { id: 36, dificultad: 'dificil' },
        { id: 37, dificultad: 'dificil' },
        { id: 38, dificultad: 'dificil' },
        { id: 39, dificultad: 'prueba' },
        { id: 42, dificultad: 'facil', opcional: true },
      ],
    },
    {
      id: 'numeros',
      nombre: 'El oráculo y los números',
      descripcion: 'Operaciones, orden, //, % y potencias',
      historia: 'El oráculo pesa las monedas del valle y te reta a calcular sin equivocarte.',
      nivelRequerido: 3,
      misiones: [
        { id: 1, dificultad: 'facil' },
        { id: 2, dificultad: 'facil' },
        { id: 48, dificultad: 'facil' },
        { id: 49, dificultad: 'facil' },
        { id: 50, dificultad: 'facil' },
        { id: 51, dificultad: 'facil' },
        { id: 52, dificultad: 'media' },
        { id: 53, dificultad: 'media' },
        { id: 54, dificultad: 'media' },
        { id: 55, dificultad: 'dificil' },
        { id: 56, dificultad: 'dificil' },
        { id: 57, dificultad: 'dificil' },
        { id: 9, dificultad: 'media' },
        { id: 10, dificultad: 'media' },
        { id: 12, dificultad: 'prueba' },
        { id: 43, dificultad: 'media', opcional: true }
      ],
    },
    {
      id: 'memoria',
      nombre: 'Cajas de memoria',
      descripcion: 'Variables, expresiones, str() e int()',
      historia: 'Para recordar lo aprendido necesitas cajas con nombre: las variables.',
      nivelRequerido: 4,
      misiones: [
        { id: 58, dificultad: 'facil' },
        { id: 59, dificultad: 'facil' },
        { id: 60, dificultad: 'media' },
        { id: 61, dificultad: 'media' },
        { id: 62, dificultad: 'media' },
        { id: 63, dificultad: 'media' },
        { id: 64, dificultad: 'media' },
        { id: 3, dificultad: 'facil' },
        { id: 4, dificultad: 'media' },
        { id: 5, dificultad: 'media' },
        { id: 65, dificultad: 'dificil' },
        { id: 66, dificultad: 'dificil' },
        { id: 67, dificultad: 'dificil' },
        { id: 20, dificultad: 'dificil' },
        { id: 40, dificultad: 'prueba' },
        { id: 44, dificultad: 'media', opcional: true }
      ],
    },
    {
      id: 'decisiones',
      nombre: 'El arte de decidir',
      descripcion: 'if/elif/else, comparaciones y lógica',
      historia: 'En los caminos del reino cada puerta pide una condición distinta. Aprende a elegir.',
      nivelRequerido: 5,
      misiones: [
        { id: 68, dificultad: 'facil' },
        { id: 69, dificultad: 'facil' },
        { id: 70, dificultad: 'facil' },
        { id: 71, dificultad: 'media' },
        { id: 73, dificultad: 'media' },
        { id: 72, dificultad: 'media' },
        { id: 74, dificultad: 'media' },
        { id: 75, dificultad: 'media' },
        { id: 79, dificultad: 'dificil' },
        { id: 76, dificultad: 'dificil' },
        { id: 77, dificultad: 'dificil' },
        { id: 78, dificultad: 'dificil' },
        { id: 6, dificultad: 'dificil' },
        { id: 11, dificultad: 'dificil' },
        { id: 41, dificultad: 'prueba' },
        { id: 45, dificultad: 'media', opcional: true }
      ],
    },
    {
      id: 'funciones',
      nombre: 'Hechizos con nombre',
      descripcion: 'def, parámetros, return y composición',
      historia: 'Los grandes magos no repiten fórmulas: las guardan en funciones y las invocan.',
      nivelRequerido: 6,
      misiones: [
        { id: 80, dificultad: 'facil' },
        { id: 81, dificultad: 'facil' },
        { id: 82, dificultad: 'facil' },
        { id: 83, dificultad: 'media' },
        { id: 84, dificultad: 'media' },
        { id: 85, dificultad: 'media' },
        { id: 86, dificultad: 'media' },
        { id: 87, dificultad: 'dificil' },
        { id: 88, dificultad: 'dificil' },
        { id: 89, dificultad: 'dificil' },
        { id: 90, dificultad: 'dificil' },
        { id: 7, dificultad: 'media' },
        { id: 18, dificultad: 'dificil' },
        { id: 19, dificultad: 'dificil' },
        { id: 21, dificultad: 'prueba' }
      ],
    },
    {
      id: 'bucles',
      nombre: 'El poder de repetir',
      descripcion: 'for, while, listas y break/continue',
      historia: 'El ejército necesita automatizar la cosecha y la vigilancia. Un bucle lo hace por ti.',
      nivelRequerido: 7,
      misiones: [
        { id: 91, dificultad: 'facil' },
        { id: 92, dificultad: 'facil' },
        { id: 93, dificultad: 'media' },
        { id: 94, dificultad: 'media' },
        { id: 95, dificultad: 'media' },
        { id: 96, dificultad: 'media' },
        { id: 97, dificultad: 'dificil' },
        { id: 98, dificultad: 'dificil' },
        { id: 99, dificultad: 'dificil' },
        { id: 8, dificultad: 'media' },
        { id: 13, dificultad: 'media' },
        { id: 14, dificultad: 'media' },
        { id: 15, dificultad: 'media' },
        { id: 16, dificultad: 'media' },
        { id: 17, dificultad: 'prueba' },
        { id: 46, dificultad: 'dificil', opcional: true },
        { id: 47, dificultad: 'dificil', opcional: true }
      ],
    },
    {
      id: 'oraculo',
      nombre: 'Retos del oráculo',
      descripcion: 'Retos mixtos y jefe final',
      historia: 'El oráculo te desafía a juntar todo lo aprendido. Solo un verdadero hechicero llega al final.',
      nivelRequerido: 8,
      misiones: [
        { id: 100, dificultad: 'media' },
        { id: 101, dificultad: 'media' },
        { id: 102, dificultad: 'media' },
        { id: 103, dificultad: 'media' },
        { id: 104, dificultad: 'dificil' },
        { id: 105, dificultad: 'dificil' },
        { id: 106, dificultad: 'dificil' },
        { id: 107, dificultad: 'dificil' },
        { id: 108, dificultad: 'dificil' },
        { id: 109, dificultad: 'dificil' },
        { id: 110, dificultad: 'dificil' },
        { id: 111, dificultad: 'dificil' },
        { id: 22, dificultad: 'dificil' },
        { id: 23, dificultad: 'dificil' },
        { id: 24, dificultad: 'prueba' }
      ],
    },
  ];

  function mundoDeMision(id) {
    return MUNDOS.find((mundo) => mundo.misiones.some((m) => m.id === id)) || null;
  }

  function entradaDeMision(id) {
    for (const mundo of MUNDOS) {
      const indice = mundo.misiones.findIndex((m) => m.id === id);
      if (indice >= 0) return { mundo, indice, entrada: mundo.misiones[indice] };
    }
    return null;
  }

  function nivelJugadorDe(xp) {
    return global.Progresion ? global.Progresion.nivelPorXP(xp || 0) : 1;
  }

  function mundoDesbloqueado(mundo, estado) {
    const nivel = nivelJugadorDe(estado.xp);
    if (nivel < mundo.nivelRequerido) {
      return { ok: false, motivo: `«${mundo.nombre}» requiere Nivel ${mundo.nivelRequerido} de jugador (tienes ${nivel}). Practica misiones opcionales o repite retos para subir.` };
    }
    const indice = MUNDOS.indexOf(mundo);
    if (indice > 0) {
      const anterior = MUNDOS[indice - 1];
      const prueba = anterior.misiones.find((m) => m.dificultad === 'prueba');
      if (prueba && !estado.completados.includes(prueba.id)) {
        return { ok: false, motivo: `Completa primero la prueba final de «${anterior.nombre}».` };
      }
    }
    return { ok: true };
  }

  function misionDesbloqueada(id, estado) {
    const info = entradaDeMision(id);
    if (!info) return { ok: false, motivo: 'Misión desconocida.' };
    const mundo = mundoDesbloqueado(info.mundo, estado);
    if (!mundo.ok) return mundo;
    if (info.entrada.opcional) return { ok: true };
    for (let i = info.indice - 1; i >= 0; i--) {
      const previa = info.mundo.misiones[i];
      if (previa.opcional) continue;
      if (!estado.completados.includes(previa.id)) {
        return { ok: false, motivo: `Completa la misión anterior de «${info.mundo.nombre}».` };
      }
      break;
    }
    return { ok: true };
  }

  function misionesDeMundo(mundo, niveles) {
    return mundo.misiones.map((entrada) => ({
      ...entrada,
      mision: (niveles || global.NIVELES || []).find((n) => n.id === entrada.id) || null,
    })).filter((m) => m.mision);
  }

  /** Siguiente misión obligatoria tras `id` (mismo mundo o primer mundo siguiente). */
  function siguienteMision(id) {
    const info = entradaDeMision(id);
    if (!info) return null;
    for (let i = info.indice + 1; i < info.mundo.misiones.length; i++) {
      const candidata = info.mundo.misiones[i];
      if (!candidata.opcional) return candidata.id;
    }
    const indiceMundo = MUNDOS.indexOf(info.mundo);
    for (let m = indiceMundo + 1; m < MUNDOS.length; m++) {
      const primera = MUNDOS[m].misiones.find((x) => !x.opcional);
      if (primera) return primera.id;
    }
    return null;
  }

  global.MUNDOS = MUNDOS;
  global.CultivaMundos = {
    MUNDOS,
    ETIQUETAS,
    mundoDeMision,
    entradaDeMision,
    mundoDesbloqueado,
    misionDesbloqueada,
    misionesDeMundo,
    siguienteMision,
  };
})(typeof window !== 'undefined' ? window : globalThis);
