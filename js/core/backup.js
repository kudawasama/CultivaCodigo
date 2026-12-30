/*
 * CultivaCódigo — Respaldo de progreso (exportar / importar JSON).
 * Módulo puro y testeable: crearPaquete(estado) y leerPaquete(texto).
 * Expone window.CultivaBackup. Requiere window.Progreso cargado antes.
 */
(function (global) {
  'use strict';

  const FORMATO = 'cultivacodigo-progreso';

  /** Envuelve el estado en un paquete exportable con metadatos. */
  function crearPaquete(estado, fecha) {
    const progreso = global.Progreso ? global.Progreso.normalizar(estado) : estado;
    return {
      formato: FORMATO,
      version: progreso.version,
      exportado: fecha || new Date().toISOString(),
      progreso,
    };
  }

  /**
   * Lee un archivo exportado (paquete o progreso suelto) y devuelve el progreso normalizado.
   * @returns {{ok:true, progreso:object, versionOriginal:number}|{ok:false, error:string}}
   */
  function leerPaquete(texto) {
    let datos;
    try {
      datos = JSON.parse(texto);
    } catch (error) {
      return { ok: false, error: 'El archivo no es JSON válido.' };
    }
    if (!datos || typeof datos !== 'object' || Array.isArray(datos)) {
      return { ok: false, error: 'El archivo no contiene un progreso válido.' };
    }
    const bruto = datos.formato === FORMATO ? datos.progreso : datos;
    if (!bruto || typeof bruto !== 'object' || Array.isArray(bruto)) {
      return { ok: false, error: 'El archivo no contiene un progreso válido.' };
    }
    const version = Number(bruto.version);
    if (![3, 4, 5].includes(version)) {
      return { ok: false, error: `Versión de progreso no reconocida (${bruto.version}). Se esperaban 3, 4 o 5.` };
    }
    if (!global.Progreso || typeof global.Progreso.normalizar !== 'function') {
      return { ok: false, error: 'No se pudo cargar el validador de progreso.' };
    }
    return { ok: true, progreso: global.Progreso.normalizar(bruto), versionOriginal: version };
  }

  global.CultivaBackup = { FORMATO, crearPaquete, leerPaquete };
})(typeof window !== 'undefined' ? window : globalThis);
