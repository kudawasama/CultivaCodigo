'use strict';

class ProgresoRepository {
  constructor(store) {
    this.store = store;
  }

  obtener(usuarioId) {
    return this.store.datos.progresos[usuarioId] || null;
  }

  guardar(usuarioId, progreso) {
    return this.store.mutar((datos) => {
      datos.progresos[usuarioId] = progreso;
      return progreso;
    });
  }
}

module.exports = { ProgresoRepository };
