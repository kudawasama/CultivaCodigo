'use strict';

const config = require('./config');
const { crearApp } = require('./app');

(async () => {
  const app = crearApp();
  await app.listo;
  app.servidor.listen(config.PUERTO, () => {
    console.log(`CultivaCódigo listo en http://localhost:${config.PUERTO}`);
    console.log('Web + API de cuentas (/api/health, /api/register, /api/login, /api/me, /api/progress)');
    console.log('Datos en: ' + config.DATOS);
  });
})().catch((error) => {
  console.error('No se pudo iniciar el servidor:', error);
  process.exitCode = 1;
});
