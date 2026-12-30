/*
 * CultivaCódigo — Progresión del jugador (independiente de la interfaz).
 *
 * - Nivel de jugador por XP acumulada, con curva propia:
 *   XP total para alcanzar el nivel N = 50 * (N - 1) * N  (100, 300, 600, 1000, 1500...).
 * - Cada nivel de jugador (a partir del 2) otorga 1 punto de talento.
 * - Talentos únicos por rama; no se repiten.
 * - Recompensa por reto: XP base × factor de chispas × bonos de desempeño y talentos.
 */
(function (global) {
  'use strict';

  const RAMAS = {
    manos: { nombre: 'Manos', tema: 'Operaciones' },
    mente: { nombre: 'Mente', tema: 'Condiciones y lógica' },
    ritmo: { nombre: 'Ritmo', tema: 'Bucles' },
    voz: { nombre: 'Voz', tema: 'Datos y funciones' },
  };

  const TALENTOS = [
    {
      id: 'calculo-mental',
      rama: 'manos',
      nombre: 'Cálculo mental',
      runa: '×1.1',
      coste: 1,
      descripcion: 'Ganas un 10 % más de XP en los retos de Operaciones (rama Manos).',
    },
    {
      id: 'revisor',
      rama: 'manos',
      nombre: 'Revisor',
      runa: 'chk',
      coste: 1,
      descripcion: 'Antes de ejecutar detecta despistes comunes (paréntesis sin cerrar, «:» olvidado, «=» en vez de «==», tabuladores) y no gasta chispa.',
    },
    {
      id: 'ojo-critico',
      rama: 'mente',
      nombre: 'Ojo crítico',
      runa: '×1.1',
      coste: 1,
      descripcion: 'Ganas un 10 % más de XP en los retos de Condiciones (rama Mente).',
    },
    {
      id: 'chispa-extra',
      rama: 'mente',
      nombre: 'Chispa extra',
      runa: '4/3',
      coste: 2,
      descripcion: 'Empiezas cada reto con 4 chispas en lugar de 3.',
    },
    {
      id: 'auto-sangria',
      rama: 'ritmo',
      nombre: 'Auto-sangría',
      runa: '␣␣␣␣',
      coste: 1,
      descripcion: 'Al pulsar Enter después de «:», el editor coloca los 4 espacios de sangría por ti (botón en la barra del editor).',
    },
    {
      id: 'ritmo-constante',
      rama: 'ritmo',
      nombre: 'Ritmo constante',
      runa: '×1.1',
      coste: 1,
      descripcion: 'Ganas un 10 % más de XP en los retos de Bucles (rama Ritmo).',
    },
    {
      id: 'cuaderno',
      rama: 'voz',
      nombre: 'Cuaderno',
      runa: 'nota',
      coste: 1,
      descripcion: 'Añade una pista extra en cada reto con un consejo y un ejemplo.',
    },
    {
      id: 'voz-clara',
      rama: 'voz',
      nombre: 'Voz clara',
      runa: '×1.1',
      coste: 1,
      descripcion: 'Ganas un 10 % más de XP en los retos de Datos y funciones (rama Voz).',
    },
    {
      id: 'mochila',
      rama: 'voz',
      nombre: 'Mochila',
      runa: '×1.1',
      coste: 2,
      descripcion: 'Ganas un 10 % más de XP en todos los retos (se suma a los demás bonus).',
    },
    {
      id: 'autocompletar',
      rama: 'voz',
      nombre: 'Autocompletado',
      runa: 'abc',
      coste: 2,
      descripcion: 'Muestra una barra con sugerencias simples mientras escribes (palabras clave, funciones del juego y tus propios nombres). Tab/Enter acepta, las flechas eligen y Esc la cierra. No resuelve el ejercicio: solo completa lo que estás escribiendo.',
    },
  ];

  /* Títulos según el nivel de jugador (no según el ejercicio). */
  const TITULOS = [
    { nivel: 1, nombre: 'Aprendiz' },
    { nivel: 2, nombre: 'Iniciado' },
    { nivel: 4, nombre: 'Conjurador' },
    { nivel: 6, nombre: 'Tejedor de Lógica' },
    { nivel: 8, nombre: 'Arquitecto del Código' },
    { nivel: 10, nombre: 'Sabio de Operadores' },
    { nivel: 11, nombre: 'Maestro del Código' },
    { nivel: 12, nombre: 'Leyenda del Código' },
  ];

  /* ===== Curva de experiencia ===== */

  /** XP total acumulada necesaria para alcanzar `nivel` (nivel 1 = 0 XP). */
  function xpParaNivel(nivel) {
    const n = Math.max(1, Math.floor(nivel));
    return 50 * (n - 1) * n;
  }

  /** Nivel de jugador que corresponde a una XP acumulada. */
  function nivelPorXP(xp) {
    const total = Math.max(0, Number(xp) || 0);
    let nivel = 1;
    while (total >= xpParaNivel(nivel + 1)) nivel++;
    return nivel;
  }

  function tituloDeNivel(nivel) {
    let actual = TITULOS[0];
    for (const titulo of TITULOS) {
      if (nivel >= titulo.nivel) actual = titulo;
    }
    return actual.nombre;
  }

  /* ===== Talentos ===== */

  function talentoPorId(id) {
    return TALENTOS.find((t) => t.id === id) || null;
  }

  function costeDeTalentos(ids) {
    let total = 0;
    for (const id of ids || []) {
      const talento = talentoPorId(id);
      if (talento) total += talento.coste;
    }
    return total;
  }

  function puntosTotales(xp) {
    return Math.max(0, nivelPorXP(xp) - 1);
  }

  function puntosDisponibles(xp, talentosComprados) {
    return Math.max(0, puntosTotales(xp) - costeDeTalentos(talentosComprados));
  }

  function chispasMaximas(talentosComprados) {
    return 3 + ((talentosComprados || []).includes('chispa-extra') ? 1 : 0);
  }

  /* ===== Recompensa de un reto ===== */

  const TALENTO_DE_RAMA = {
    manos: 'calculo-mental',
    mente: 'ojo-critico',
    ritmo: 'ritmo-constante',
    voz: 'voz-clara',
  };

  /**
   * @param {object} opciones
   * @param {number} opciones.base            XP base del nivel
   * @param {string} opciones.rama            rama del nivel (manos|mente|ritmo|voz)
   * @param {number} opciones.chispas         chispas restantes al ganar
   * @param {number} opciones.chispasMax      chispas máximas de la sesión
   * @param {number} opciones.pistasUsadas    pistas reveladas en la sesión
   * @param {boolean} opciones.solucionCargada si se usó «Usar este código»
   * @param {number} opciones.reintentos      veces que se pulsó «Reintentar»
   * @param {string[]} opciones.talentos      ids de talentos comprados
   * @returns {{xp:number, factorChispas:number, multiplicador:number, detalle:string}}
   */
  function calcularRecompensa(opciones) {
    const base = Math.max(0, opciones.base || 0);
    const chispas = Math.max(0, opciones.chispas || 0);
    const chispasMax = Math.max(1, opciones.chispasMax || 3);
    const talentos = opciones.talentos || [];
    const tiene = (id) => talentos.includes(id);

    const factorChispas = (opciones.reintentos || 0) > 0
      ? 0.5
      : 0.5 + 0.5 * (Math.min(chispas, chispasMax) / chispasMax);

    const bonos = [];
    let decimas = 0; // se acumula en décimas para evitar errores de coma flotante

    const talentoRama = TALENTO_DE_RAMA[opciones.rama];
    if (talentoRama && tiene(talentoRama)) {
      decimas += 1;
      bonos.push('bonus de rama +10 %');
    }
    if (tiene('mochila')) {
      decimas += 1;
      bonos.push('Mochila +10 %');
    }
    if ((opciones.pistasUsadas || 0) === 0) {
      decimas += 1;
      bonos.push('sin pistas +10 %');
    } else if (opciones.pistasUsadas === 1) {
      bonos.push('usaste 1 pista');
    } else {
      bonos.push(`usaste ${opciones.pistasUsadas} pistas`);
    }
    if (!opciones.solucionCargada) {
      decimas += 1;
      bonos.push('sin cargar solución +10 %');
    } else {
      bonos.push('solución cargada');
    }
    if ((opciones.reintentos || 0) > 0) {
      bonos.push('reintento: ×0.50');
    }

    const multiplicador = 1 + decimas / 10;

    const xp = Math.max(1, Math.round(base * factorChispas * multiplicador));
    const detalle = [
      `Base ${base}`,
      `chispas ${chispas}/${chispasMax} (×${factorChispas.toFixed(2)})`,
      ...bonos,
      `total ×${(factorChispas * multiplicador).toFixed(2)}`,
    ].join(' · ');

    return { xp, factorChispas, multiplicador, detalle };
  }

  /* ===== Ejercicios: mismo código no paga dos veces ===== */

  /** Normaliza el código para comparar: une espacios y quita líneas vacías. */
  function normalizarCodigo(codigo) {
    return String(codigo || '')
      .replace(/\r\n?/g, '\n')
      .split('\n')
      .map((linea) => linea.replace(/[ \t]+/g, ' ').trim())
      .filter((linea) => linea !== '')
      .join('\n');
  }

  /**
   * Decide cuánta XP acredita una solución.
   * Si el ejercicio ya se resolvió con el mismo código, no da XP.
   * Si el código cambia (y es correcto), acredita la recompensa de la ronda.
   *
   * @param {{mejorXP:number, codigo:string}|null} registro
   * @param {string} codigo
   * @param {number} recompensaXP
   * @returns {{xpGanada:number, mismoCodigo:boolean, mejorXP:number, nuevoRegistro:{mejorXP:number, codigo:string}}}
   */
  function registrarSolucion(registro, codigo, recompensaXP) {
    const codigoNorm = normalizarCodigo(codigo);
    const mismoCodigo = !!registro && registro.codigo === codigoNorm;
    if (mismoCodigo) {
      return {
        xpGanada: 0,
        mismoCodigo: true,
        mejorXP: registro.mejorXP,
        nuevoRegistro: registro,
      };
    }
    const mejorXP = Math.max(registro ? registro.mejorXP : 0, recompensaXP);
    return {
      xpGanada: recompensaXP,
      mismoCodigo: false,
      mejorXP,
      nuevoRegistro: { mejorXP, codigo: codigoNorm },
    };
  }

  global.Progresion = {
    RAMAS,
    TALENTOS,
    TITULOS,
    xpParaNivel,
    nivelPorXP,
    tituloDeNivel,
    talentoPorId,
    costeDeTalentos,
    puntosTotales,
    puntosDisponibles,
    chispasMaximas,
    calcularRecompensa,
    normalizarCodigo,
    registrarSolucion,
  };
})(typeof window !== 'undefined' ? window : globalThis);
