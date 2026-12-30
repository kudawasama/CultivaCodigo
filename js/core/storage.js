/*
 * CultivaCódigo — Persistencia del progreso.
 * En la pre-alfa se guarda en localStorage; la capa está aislada para conectar un backend
 * (cuentas de usuario) más adelante sin tocar el resto del juego.
 *
 * v4: ejercicios aleatorios por nivel (variantes) y registro por ejercicio
 * (mejor marca + último código que dio XP). Migra desde v3 conservando XP,
 * niveles completados, talentos y códigos.
 */
(function (global) {
  'use strict';

  const CLAVE = 'cultivacodigo.progreso.v4';
  const CLAVE_ANTERIOR = 'cultivacodigo.progreso.v3';
  const VERSION = 4;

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

  function normalizar(datos) {
    const base = estadoInicial();
    if (!datos || typeof datos !== 'object') return base;

    // Migración desde v3 (se conserva la parte de RPG y se vacían los ejercicios).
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

    if (datos.version !== VERSION) return base;

    const variantes = {};
    if (datos.variantes && typeof datos.variantes === 'object') {
      for (const clave of Object.keys(datos.variantes)) {
        const semilla = Number(datos.variantes[clave]);
        if (Number.isInteger(Number(clave)) && Number.isInteger(semilla) && semilla > 0) {
          variantes[clave] = semilla;
        }
      }
    }

    const ejercicios = {};
    if (datos.ejercicios && typeof datos.ejercicios === 'object') {
      for (const clave of Object.keys(datos.ejercicios)) {
        const registro = datos.ejercicios[clave];
        if (!/^\d+:\d+$/.test(clave) || !registro || typeof registro !== 'object') continue;
        const mejorXP = Number(registro.mejorXP);
        if (!Number.isFinite(mejorXP) || mejorXP < 0 || typeof registro.codigo !== 'string') continue;
        ejercicios[clave] = { mejorXP: Math.floor(mejorXP), codigo: registro.codigo };
      }
    }

    return {
      version: VERSION,
      xp: Number.isFinite(datos.xp) && datos.xp >= 0 ? Math.floor(datos.xp) : 0,
      nivelActual: Number.isInteger(datos.nivelActual) && datos.nivelActual >= 1 ? datos.nivelActual : 1,
      completados: limpiarCompletados(datos),
      talentosComprados: limpiarTalentos(datos),
      codigos: limpiarCodigos(datos),
      autoSangria: typeof datos.autoSangria === 'boolean' ? datos.autoSangria : true,
      variantes,
      ejercicios,
    };
  }

  const Progreso = {
    CLAVE,
    VERSION,
    estadoInicial,
    normalizar,

    cargar() {
      try {
        const texto = global.localStorage.getItem(CLAVE);
        if (texto) return normalizar(JSON.parse(texto));
        const anterior = global.localStorage.getItem(CLAVE_ANTERIOR);
        if (anterior) return normalizar(JSON.parse(anterior));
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
     * Punto de integración futuro para cuentas en servidor:
     *
     * async sincronizar(estado) {
     *   const respuesta = await fetch('/api/progreso', {
     *     method: 'PUT',
     *     headers: { 'Content-Type': 'application/json' },
     *     body: JSON.stringify(estado),
     *   });
     *   if (!respuesta.ok) throw new Error('No se pudo guardar el progreso');
     *   return respuesta.json();
     * }
     */
  };

  global.Progreso = Progreso;
})(typeof window !== 'undefined' ? window : globalThis);
