'use strict';

const fs = require('fs');
const path = require('path');
const { ErrorHttp } = require('./errors');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

function aplicarCors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, OPTIONS');
}

function enviarJSON(res, estado, datos) {
  const cuerpo = JSON.stringify(datos);
  res.writeHead(estado, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(cuerpo),
    'Cache-Control': 'no-store',
  });
  res.end(cuerpo);
}

function leerCuerpoJSON(req, limite) {
  return new Promise((resolve, reject) => {
    let total = 0;
    let excedido = false;
    const trozos = [];
    req.on('data', (trozo) => {
      if (excedido) return; // se ignora el resto para poder responder 413
      total += trozo.length;
      if (total > limite) {
        excedido = true;
        trozos.length = 0;
        reject(new ErrorHttp(413, 'El cuerpo de la petición es demasiado grande.'));
        return;
      }
      trozos.push(trozo);
    });
    req.on('end', () => {
      if (excedido) return;
      if (trozos.length === 0) return resolve({});
      try {
        resolve(JSON.parse(Buffer.concat(trozos).toString('utf8')));
      } catch (error) {
        reject(new ErrorHttp(400, 'El cuerpo no es JSON válido.'));
      }
    });
    req.on('error', () => {
      if (!excedido) reject(new ErrorHttp(400, 'No se pudo leer el cuerpo de la petición.'));
    });
  });
}

/** Devuelve la ruta de archivo a servir o null si no está permitida. */
function resolverEstatico(rutaUrl, config) {
  let relativa;
  try {
    relativa = decodeURIComponent(rutaUrl);
  } catch (error) {
    return null;
  }
  if (relativa === '/' || relativa === '') relativa = '/index.html';
  if (relativa.includes('\0') || relativa.includes('..')) return null;

  const limpia = relativa.replace(/^\/+/, '');
  const primeraParte = limpia.split('/')[0];
  const permitido = config.PUBLICO.archivos.includes(limpia)
    || config.PUBLICO.carpetas.includes(primeraParte);
  if (!permitido) return null;

  const absoluta = path.resolve(config.RAIZ, limpia);
  const raiz = path.resolve(config.RAIZ) + path.sep;
  if (!absoluta.startsWith(raiz)) return null;
  return absoluta;
}

function servirArchivo(res, absoluta) {
  let stats;
  try {
    stats = fs.statSync(absoluta);
  } catch (error) {
    return false;
  }
  if (!stats.isFile()) return false;
  const extension = path.extname(absoluta).toLowerCase();
  res.writeHead(200, {
    'Content-Type': MIME[extension] || 'application/octet-stream',
    'Content-Length': stats.size,
    'Cache-Control': 'no-cache',
  });
  fs.createReadStream(absoluta).pipe(res);
  return true;
}

module.exports = { MIME, aplicarCors, enviarJSON, leerCuerpoJSON, resolverEstatico, servirArchivo };
