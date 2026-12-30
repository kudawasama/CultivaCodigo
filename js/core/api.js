/*
 * CultivaCódigo — Cliente HTTP de la API de cuentas.
 * Centraliza todas las llamadas al backend (mismo origen por defecto: /api).
 * Expone window.CultivaApi.crear(baseUrl).
 */
(function (global) {
  'use strict';

  function crear(baseUrl) {
    const base = String(!baseUrl ? '/api' : baseUrl).replace(/\/+$/, '');

    async function pedir(ruta, opciones) {
      const op = opciones || {};
      const cabeceras = { Accept: 'application/json' };
      if (op.cuerpo !== undefined) cabeceras['Content-Type'] = 'application/json';
      if (op.token) cabeceras.Authorization = `Bearer ${op.token}`;

      let respuesta;
      try {
        respuesta = await fetch(`${base}${ruta}`, {
          method: op.metodo || 'GET',
          headers: cabeceras,
          body: op.cuerpo !== undefined ? JSON.stringify(op.cuerpo) : undefined,
        });
      } catch (error) {
        const fallo = new Error('No se pudo conectar con el servidor de cuentas.');
        fallo.codigo = 'sin_conexion';
        throw fallo;
      }

      let datos = null;
      const texto = await respuesta.text();
      if (texto) {
        try { datos = JSON.parse(texto); } catch (error) { datos = null; }
      }

      if (!respuesta.ok) {
        const fallo = new Error((datos && datos.error) || `Error del servidor (${respuesta.status}).`);
        fallo.estado = respuesta.status;
        throw fallo;
      }
      return datos;
    }

    return {
      base,
      salud: () => pedir('/health'),
      registrar: (nombre, password, progreso) => pedir('/register', { metodo: 'POST', cuerpo: { nombre, password, progreso } }),
      iniciarSesion: (nombre, password) => pedir('/login', { metodo: 'POST', cuerpo: { nombre, password } }),
      cerrarSesion: (token) => pedir('/logout', { metodo: 'POST', token }),
      miCuenta: (token) => pedir('/me', { token }),
      guardarProgreso: (token, progreso) => pedir('/progress', { metodo: 'PUT', token, cuerpo: { progreso } }),
    };
  }

  global.CultivaApi = { crear };
})(window);
