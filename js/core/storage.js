/*
 * CultivaCódigo — Persistencia del progreso.
 * En la pre-alfa se guarda en localStorage; la capa está aislada para conectar un backend
 * (cuentas de usuario) más adelante sin tocar el resto del juego.
 *
 * v5: añade modo activo ('fundamentos' | 'granja') y progreso del modo granja.
 * Migra desde v4 (y v3) conservando XP, completados, talentos, códigos y ejercicios.
 */
(function (global) {
  'use strict';

  const CLAVE = 'cultivacodigo.progreso.v5';
  const CLAVES_ANTERIORES = ['cultivacodigo.progreso.v4', 'cultivacodigo.progreso.v3'];
  const VERSION = 5;

  function estadoInicial() {
    return {
      version: VERSION,
      xp: 0,
      nivelActual: 1,
      completados: [],
      talentosComprados: [],
      codigos: {},
      autoSangria: true,
      variantes: {},   // { [nivelId]: semilla }
      ejercicios: {},  // { 'nivelId:semilla': { mejorXP, codigo } }
      modo: 'fundamentos',
      granja: { actualId: 101, completados: [] },
      sonido: true,
      tema: 'oscuro',
      insignias: [],
    };
  }

  function limpiarCodigos(datos) {
    const codigos = {};
    if (datos && datos.codigos && typeof datos.codigos === 'object') {
      for (const clave of Object.keys(datos.codigos)) {
        if (typeof datos.codigos[clave] === 'string') codigos[clave] = datos.codigos[clave];
      }
    }
    return codigos;
  }

  function limpiarTalentos(datos) {
    return Array.isArray(datos && datos.talentosComprados)
      ? Array.from(new Set(datos.talentosComprados.filter((t) => typeof t === 'string')))
      : [];
  }

  function limpiarCompletados(datos) {
    return Array.isArray(datos && datos.completados)
      ? datos.completados.filter((id) => Number.isInteger(id))
      : [];
  }

  function limpiarVariantes(datos) {
    const variantes = {};
    if (datos && datos.variantes && typeof datos.variantes === 'object') {
      for (const clave of Object.keys(datos.variantes)) {
        const semilla = Number(datos.variantes[clave]);
        if (Number.isInteger(Number(clave)) && Number.isInteger(semilla) && semilla > 0) {
          variantes[clave] = semilla;
        }
      }
    }
    return variantes;
  }

  function limpiarEjercicios(datos) {
    const ejercicios = {};
    if (datos && datos.ejercicios && typeof datos.ejercicios === 'object') {
      for (const clave of Object.keys(datos.ejercicios)) {
        const registro = datos.ejercicios[clave];
        if (!/^\d+:\d+$/.test(clave) || !registro || typeof registro !== 'object') continue;
        const mejorXP = Number(registro.mejorXP);
        if (!Number.isFinite(mejorXP) || mejorXP < 0 || typeof registro.codigo !== 'string') continue;
        ejercicios[clave] = { mejorXP: Math.floor(mejorXP), codigo: registro.codigo };
      }
    }
    return ejercicios;
  }

  function limpiarGranja(datos) {
    const granja = { actualId: 101, completados: [] };
    if (datos && datos.granja && typeof datos.granja === 'object') {
      if (Number.isInteger(datos.granja.actualId) && datos.granja.actualId >= 101 && datos.granja.actualId <= 200) {
        granja.actualId = datos.granja.actualId;
      }
      if (Array.isArray(datos.granja.completados)) {
        granja.completados = Array.from(new Set(
          datos.granja.completados.filter((id) => Number.isInteger(id) && id >= 101 && id <= 200)
        ));
      }
    }
    return granja;
  }

  function normalizar(datos) {
    const base = estadoInicial();
    if (!datos || typeof datos !== 'object') return base;

    // v3: solo se conserva la parte de RPG (Fundamentos).
    if (datos.version === 3) {
      return {
        ...base,
        xp: Number.isFinite(datos.xp) && datos.xp >= 0 ? Math.floor(datos.xp) : 0,
        nivelActual: Number.isInteger(datos.nivelActual) && datos.nivelActual >= 1 ? datos.nivelActual : 1,
        completados: limpiarCompletados(datos),
        talentosComprados: limpiarTalentos(datos),
        codigos: limpiarCodigos(datos),
        autoSangria: typeof datos.autoSangria === 'boolean' ? datos.autoSangria : true,
      };
    }

    // v4: se conserva todo y se añade modo/granja.
    if (datos.version === 4 || datos.version === VERSION) {
      return {
        version: VERSION,
        xp: Number.isFinite(datos.xp) && datos.xp >= 0 ? Math.floor(datos.xp) : 0,
        nivelActual: Number.isInteger(datos.nivelActual) && datos.nivelActual >= 1 ? datos.nivelActual : 1,
        completados: limpiarCompletados(datos),
        talentosComprados: limpiarTalentos(datos),
        codigos: limpiarCodigos(datos),
        autoSangria: typeof datos.autoSangria === 'boolean' ? datos.autoSangria : true,
        variantes: limpiarVariantes(datos),
        ejercicios: limpiarEjercicios(datos),
        modo: datos.modo === 'granja' ? 'granja' : 'fundamentos',
        granja: limpiarGranja(datos),
        sonido: typeof datos.sonido === 'boolean' ? datos.sonido : true,
        tema: datos.tema === 'claro' ? 'claro' : 'oscuro',
        insignias: Array.isArray(datos.insignias)
          ? Array.from(new Set(datos.insignias.filter((i) => typeof i === 'string' && i.length <= 40)))
          : [],
      };
    }

    return base;
  }

  const Progreso = {
    CLAVE,
    VERSION,
    estadoInicial,
    normalizar,

    cargar() {
      try {
        for (const clave of [CLAVE, ...CLAVES_ANTERIORES]) {
          const texto = global.localStorage.getItem(clave);
          if (texto) return normalizar(JSON.parse(texto));
        }
        return estadoInicial();
      } catch (error) {
        return estadoInicial();
      }
    },

    guardar(estado) {
      try {
        global.localStorage.setItem(CLAVE, JSON.stringify(estado));
        return true;
      } catch (error) {
        // Modo privado o cuota llena: el juego sigue funcionando en memoria.
        return false;
      }
    },

    /*
     * Punto de integración para cuentas en servidor: la sincronización real vive en
     * js/core/api.js y js/ui/auth.js (sube el progreso con PUT /api/progress).
     */
  };

  global.Progreso = Progreso;
})(typeof window !== 'undefined' ? window : globalThis);
