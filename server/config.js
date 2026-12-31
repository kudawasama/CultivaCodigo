'use strict';

const path = require('path');

const RAIZ = path.resolve(__dirname, '..');

module.exports = {
  RAIZ,
  // Solo estos archivos/carpetas del proyecto se sirven como web estática.
  PUBLICO: {
    archivos: ['index.html', 'README.md', 'ROADMAP.md', 'LICENSE', 'CONTRIBUTING.md', 'manifest.webmanifest', 'sw.js'],
    carpetas: ['css', 'js', 'icons'],
  },
  PUERTO: Number(process.env.PORT) || 3000,
  DATOS: process.env.CULTIVA_DATOS || path.join(__dirname, 'data', 'db.json'),
  SESION_MS: 1000 * 60 * 60 * 24 * 30, // 30 días
  LIMITE_CUERPO: 1024 * 1024, // 1 MB
  MAX_CODIGO: 20000,
  MAX_NIVELES: 200,
  RATE_LIMITE: 30,
  RATE_VENTANA_MS: 1000 * 60 * 5,
};
