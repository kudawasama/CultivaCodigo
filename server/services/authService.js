'use strict';

const { ErrorHttp } = require('../http/errors');
const { hashPassword, verificarPassword } = require('../auth/passwords');
const { generarToken, hashToken } = require('../auth/tokens');
const { normalizarProgreso, progresoVacio } = require('./progresoService');

const NOMBRE_RE = /^[\p{L}\p{N}_-]{3,20}$/u;

function validarCredenciales({ nombre, password }) {
  if (typeof nombre !== 'string' || !NOMBRE_RE.test(nombre.trim())) {
    throw new ErrorHttp(400, 'El nombre debe tener entre 3 y 20 caracteres: letras, números, guion o guion bajo.');
  }
  if (typeof password !== 'string' || password.length < 6 || password.length > 200) {
    throw new ErrorHttp(400, 'La contraseña debe tener entre 6 y 200 caracteres.');
  }
  return { nombre: nombre.trim(), password };
}

function usuarioPublico(usuario) {
  return { nombre: usuario.nombre };
}

class AuthService {
  constructor({ usuarios, sesiones, progresos }) {
    this.usuarios = usuarios;
    this.sesiones = sesiones;
    this.progresos = progresos;
  }

  async crearSesion(usuarioId) {
    const token = generarToken();
    await this.sesiones.crear(usuarioId, hashToken(token));
    return token;
  }

  async registrar(datos) {
    const { nombre, password } = validarCredenciales(datos || {});
    const passwordHash = await hashPassword(password);
    const usuario = await this.usuarios.crear({ nombre, passwordHash });

    let progreso = progresoVacio();
    if (datos && datos.progreso !== undefined && datos.progreso !== null) {
      progreso = normalizarProgreso(datos.progreso);
    }
    await this.progresos.guardar(usuario.id, progreso);

    const token = await this.crearSesion(usuario.id);
    return { token, usuario: usuarioPublico(usuario), progreso };
  }

  async iniciarSesion(datos) {
    if (!datos || typeof datos.nombre !== 'string' || typeof datos.password !== 'string') {
      throw new ErrorHttp(400, 'Escribe tu nombre y tu contraseña.');
    }
    const usuario = this.usuarios.buscarPorNombre(datos.nombre);
    const correcta = usuario ? await verificarPassword(datos.password, usuario.passwordHash) : false;
    if (!usuario || !correcta) {
      throw new ErrorHttp(401, 'Usuario o contraseña incorrectos.');
    }
    const token = await this.crearSesion(usuario.id);
    const progreso = this.progresos.obtener(usuario.id) || progresoVacio();
    return { token, usuario: usuarioPublico(usuario), progreso };
  }

  autenticar(token) {
    if (!token || typeof token !== 'string') {
      throw new ErrorHttp(401, 'Falta iniciar sesión.');
    }
    const sesion = this.sesiones.buscar(hashToken(token));
    if (!sesion) throw new ErrorHttp(401, 'Sesión caducada o inválida.');
    const usuario = this.usuarios.buscarPorId(sesion.usuarioId);
    if (!usuario) throw new ErrorHttp(401, 'Sesión caducada o inválida.');
    return usuario;
  }

  async cerrarSesion(token) {
    if (!token) return;
    await this.sesiones.eliminar(hashToken(token));
  }
}

module.exports = { AuthService };
