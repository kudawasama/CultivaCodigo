'use strict';

const fsp = require('fs').promises;
const path = require('path');

/**
 * Almacén JSON con escritura atómica y mutaciones en serie.
 * Estructura: { usuarios: [], sesiones: [], progresos: { [usuarioId]: progreso } }
 */
class JsonStore {
  constructor(ruta) {
    this.ruta = ruta;
    this.datos = { usuarios: [], sesiones: [], progresos: {} };
    this.cola = Promise.resolve();
  }

  async cargar() {
    try {
      const texto = await fsp.readFile(this.ruta, 'utf8');
      const datos = JSON.parse(texto);
      this.datos = {
        usuarios: Array.isArray(datos.usuarios) ? datos.usuarios : [],
        sesiones: Array.isArray(datos.sesiones) ? datos.sesiones : [],
        progresos: datos.progresos && typeof datos.progresos === 'object' ? datos.progresos : {},
      };
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
      this.datos = { usuarios: [], sesiones: [], progresos: {} };
    }
    return this;
  }

  /** Ejecuta una mutación y persiste; las mutaciones se encadenan en serie. */
  mutar(fn) {
    const ejecucion = this.cola
      .catch(() => {})
      .then(async () => {
        const resultado = await fn(this.datos);
        await this._persistir();
        return resultado;
      });
    this.cola = ejecucion.catch(() => {});
    return ejecucion;
  }

  async _persistir() {
    await fsp.mkdir(path.dirname(this.ruta), { recursive: true });
    const temporal = `${this.ruta}.tmp`;
    await fsp.writeFile(temporal, JSON.stringify(this.datos, null, 2), 'utf8');
    await fsp.rename(temporal, this.ruta);
  }
}

module.exports = { JsonStore };
