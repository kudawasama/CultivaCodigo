/*
 * CultivaCódigo — Persistencia del progreso.
 * En la pre-alfa se guarda en localStorage; la capa está aislada para conectar un backend
 * (cuentas de usuario) más adelante sin tocar el resto del juego.
 *
 * v3: progresión por XP con talentos por puntos (la v2 era el currículo de
 * fundamentos sin talentos comprables; se descarta al cambiar de versión).
 */
(function (global) {
  'use strict';

  const CLAVE = 'cultivacodigo.progreso.v3';
  const VERSION = 3;

  function estadoInicial() {
    return {
      version: VERSION,
      xp: 0,
      nivelActual: 1,
      completados: [],
      talentosComprados: [],
      codigos: {},
      autoSangria: true,
      mejorXP: {},
    };
  }

  function normalizar(datos) {
    const base = estadoInicial();
    if (!datos || typeof datos !== 'object' || datos.version !== VERSION) return base;

    const xp = Number.isFinite(datos.xp) && datos.xp >= 0 ? Math.floor(datos.xp) : 0;
    const nivelActual = Number.isInteger(datos.nivelActual) && datos.nivelActual >= 1 ? datos.nivelActual : 1;
    const completados = Array.isArray(datos.completados)
      ? datos.completados.filter((id) => Number.isInteger(id))
      : [];
    const talentosComprados = Array.isArray(datos.talentosComprados)
      ? Array.from(new Set(datos.talentosComprados.filter((t) => typeof t === 'string')))
      : [];

    const codigos = {};
    if (datos.codigos && typeof datos.codigos === 'object') {
      for (const clave of Object.keys(datos.codigos)) {
        if (typeof datos.codigos[clave] === 'string') {
          codigos[clave] = datos.codigos[clave];
        }
      }
    }

    const mejorXP = {};
    if (datos.mejorXP && typeof datos.mejorXP === 'object') {
      for (const clave of Object.keys(datos.mejorXP)) {
        const valor = datos.mejorXP[clave];
        if (Number.isInteger(Number(clave)) && Number.isFinite(valor) && valor >= 0) {
          mejorXP[clave] = Math.floor(valor);
        }
      }
    }

    const autoSangria = typeof datos.autoSangria === 'boolean' ? datos.autoSangria : true;

    return {
      version: VERSION,
      xp,
      nivelActual,
      completados,
      talentosComprados,
      codigos,
      autoSangria,
      mejorXP,
    };
  }

  const Progreso = {
    CLAVE,
    VERSION,
    estadoInicial,

    cargar() {
      try {
        const texto = global.localStorage.getItem(CLAVE);
        if (!texto) return estadoInicial();
        return normalizar(JSON.parse(texto));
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
