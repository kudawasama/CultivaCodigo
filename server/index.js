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

  const cerrar = () => {
    app.servidor.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 3000).unref();
  };
  process.on('SIGTERM', cerrar);
  process.on('SIGINT', cerrar);
})().catch((error) => {
  console.error('No se pudo iniciar el servidor:', error);
  process.exitCode = 1;
});
