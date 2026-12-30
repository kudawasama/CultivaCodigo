'use strict';

const crypto = require('crypto');

/** Token aleatorio que se entrega al cliente (solo se guarda su hash). */
function generarToken() {
  return crypto.randomBytes(32).toString('hex');
}

function hashToken(token) {
  return crypto.createHash('sha256').update(String(token || '')).digest('hex');
}

module.exports = { generarToken, hashToken };
