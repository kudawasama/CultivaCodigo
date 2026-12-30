'use strict';

/** Router mínimo: coincidencia exacta por método y ruta. */
class Router {
  constructor() {
    this.rutas = [];
  }

  agregar(metodo, ruta, handler) {
    this.rutas.push({ metodo, ruta, handler });
    return this;
  }

  buscar(metodo, ruta) {
    return this.rutas.find((r) => r.metodo === metodo && r.ruta === ruta) || null;
  }
}

module.exports = { Router };
