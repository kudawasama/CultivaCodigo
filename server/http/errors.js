'use strict';

/** Error con código HTTP para respuestas de la API. */
class ErrorHttp extends Error {
  constructor(estado, mensaje) {
    super(mensaje);
    this.name = 'ErrorHttp';
    this.estado = estado;
  }
}

module.exports = { ErrorHttp };
