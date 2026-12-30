'use strict';

const http = require('http');
const configBase = require('./config');
const { JsonStore } = require('./repositories/jsonStore');
const { UsuarioRepository } = require('./repositories/usuarioRepository');
const { SesionRepository } = require('./repositories/sesionRepository');
const { ProgresoRepository } = require('./repositories/progresoRepository');
const { AuthService } = require('./services/authService');
const { ProgresoService, normalizarProgreso } = require('./services/progresoService');
const { Router } = require('./http/router');
const { ErrorHttp } = require('./http/errors');
const { aplicarCors, enviarJSON, leerCuerpoJSON, resolverEstatico, servirArchivo } = require('./http/httpUtils');

function leerToken(req) {
  const cabecera = req.headers.authorization || '';
  const coincidencia = cabecera.match(/^Bearer\s+(.+)$/i);
  return coincidencia ? coincidencia[1].trim() : null;
}

/**
 * Crea la aplicación (servidor HTTP + API de cuentas + web estática).
 * @param {object} opciones { DATOS, PUERTO, RAIZ, ... } (por defecto server/config.js)
 */
function crearApp(opciones) {
  const config = { ...configBase, ...(opciones || {}) };
  const store = new JsonStore(config.DATOS);
  const usuarios = new UsuarioRepository(store);
  const sesiones = new SesionRepository(store, config.SESION_MS);
  const progresos = new ProgresoRepository(store);
  const auth = new AuthService({ usuarios, sesiones, progresos });
  const progresoService = new ProgresoService(progresos);

  const intentos = new Map(); // rate limit simple en memoria por IP
  function permitido(ip) {
    const ahora = Date.now();
    const registro = intentos.get(ip);
    if (!registro || ahora > registro.reset) {
      intentos.set(ip, { cuenta: 1, reset: ahora + config.RATE_VENTANA_MS });
      return true;
    }
    registro.cuenta++;
    return registro.cuenta <= config.RATE_LIMITE;
  }

  const router = new Router();

  router.agregar('GET', '/api/health', async (req, res) => {
    enviarJSON(res, 200, { ok: true, servicio: 'cultivacodigo', version: 1 });
  });

  router.agregar('POST', '/api/register', async (req, res) => {
    const cuerpo = await leerCuerpoJSON(req, config.LIMITE_CUERPO);
    const resultado = await auth.registrar(cuerpo);
    enviarJSON(res, 201, resultado);
  });

  router.agregar('POST', '/api/login', async (req, res) => {
    const cuerpo = await leerCuerpoJSON(req, config.LIMITE_CUERPO);
    const resultado = await auth.iniciarSesion(cuerpo);
    enviarJSON(res, 200, resultado);
  });

  router.agregar('POST', '/api/logout', async (req, res) => {
    const token = leerToken(req);
    if (!token) throw new ErrorHttp(401, 'Falta iniciar sesión.');
    await auth.cerrarSesion(token);
    res.writeHead(204);
    res.end();
  });

  router.agregar('GET', '/api/me', async (req, res) => {
    const usuario = auth.autenticar(leerToken(req));
    enviarJSON(res, 200, { usuario: { nombre: usuario.nombre }, progreso: progresoService.obtener(usuario.id) });
  });

  router.agregar('PUT', '/api/progress', async (req, res) => {
    const usuario = auth.autenticar(leerToken(req));
    const cuerpo = await leerCuerpoJSON(req, config.LIMITE_CUERPO);
    const progreso = normalizarProgreso(cuerpo && cuerpo.progreso);
    const guardado = await progresoService.guardar(usuario.id, progreso);
    enviarJSON(res, 200, { ok: true, progreso: guardado });
  });

  async function manejar(req, res) {
    aplicarCors(res);
    const url = new URL(req.url, 'http://localhost');
    const ruta = url.pathname;

    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }

    if (ruta.startsWith('/api/')) {
      const coincidencia = router.buscar(req.method, ruta);
      if (!coincidencia) {
        enviarJSON(res, 404, { error: 'Ruta de la API no encontrada.' });
        return;
      }
      if ((ruta === '/api/register' || ruta === '/api/login') && !permitido(req.socket.remoteAddress || 'desconocida')) {
        enviarJSON(res, 429, { error: 'Demasiados intentos. Espera unos minutos.' });
        return;
      }
      await coincidencia.handler(req, res);
      return;
    }

    if (req.method !== 'GET' && req.method !== 'HEAD') {
      enviarJSON(res, 405, { error: 'Método no permitido.' });
      return;
    }
    const absoluta = resolverEstatico(ruta, config);
    if (!absoluta || !servirArchivo(res, absoluta)) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('No encontrado');
    }
  }

  const servidor = http.createServer((req, res) => {
    manejar(req, res).catch((error) => {
      const estado = error instanceof ErrorHttp ? error.estado : 500;
      const mensaje = error instanceof ErrorHttp ? error.message : 'Error interno del servidor.';
      if (!res.headersSent) enviarJSON(res, estado, { error: mensaje });
      else res.end();
    });
  });

  return { servidor, config, store, listo: store.cargar() };
}

module.exports = { crearApp };
