'use strict';

const { randomUUID } = require('crypto');
const { ErrorHttp } = require('../http/errors');

function normalizarNombre(nombre) {
  return String(nombre || '').trim().toLowerCase();
}

class UsuarioRepository {
  constructor(store) {
    this.store = store;
  }

  buscarPorNombre(nombre) {
    const norm = normalizarNombre(nombre);
    return this.store.datos.usuarios.find((u) => u.nombreNormalizado === norm) || null;
  }

  buscarPorId(id) {
    return this.store.datos.usuarios.find((u) => u.id === id) || null;
  }

  crear({ nombre, passwordHash }) {
    return this.store.mutar((datos) => {
      const norm = normalizarNombre(nombre);
      if (datos.usuarios.some((u) => u.nombreNormalizado === norm)) {
        throw new ErrorHttp(409, 'Ese nombre de usuario ya está ocupado.');
      }
      const usuario = {
        id: randomUUID(),
        nombre: String(nombre).trim(),
        nombreNormalizado: norm,
        passwordHash,
        creado: new Date().toISOString(),
      };
      datos.usuarios.push(usuario);
      return usuario;
    });
  }
}

module.exports = { UsuarioRepository, normalizarNombre };
