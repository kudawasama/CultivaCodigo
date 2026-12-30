'use strict';

class SesionRepository {
  constructor(store, duracionMs) {
    this.store = store;
    this.duracionMs = duracionMs;
  }

  crear(usuarioId, tokenHash) {
    return this.store.mutar((datos) => {
      const ahora = Date.now();
      // Limpia sesiones caducadas de paso.
      datos.sesiones = datos.sesiones.filter((s) => s.expira > ahora);
      const sesion = { tokenHash, usuarioId, expira: ahora + this.duracionMs };
      datos.sesiones.push(sesion);
      return sesion;
    });
  }

  buscar(tokenHash) {
    const ahora = Date.now();
    return this.store.datos.sesiones.find((s) => s.tokenHash === tokenHash && s.expira > ahora) || null;
  }

  eliminar(tokenHash) {
    return this.store.mutar((datos) => {
      datos.sesiones = datos.sesiones.filter((s) => s.tokenHash !== tokenHash);
    });
  }
}

module.exports = { SesionRepository };
