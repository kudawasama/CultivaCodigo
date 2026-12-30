/*
 * CultivaCódigo — Cuenta de usuario (UI de sesión + sincronización con el servidor).
 *
 * - Si no hay servidor (/api/health falla), el juego sigue en modo local.
 * - Al iniciar sesión o crear cuenta, entrega el progreso remoto a la app;
 *   la app decide si lo aplica o si sube el progreso local.
 * - guardarProgreso(progreso) sube cambios (debounce) solo con sesión activa.
 */
(function (global) {
  'use strict';

  const CLAVE_SESION = 'cultivacodigo.sesion.v1';

  let api = null;
  let opciones = {};
  let elementos = {};
  let sesion = null; // { token, nombre }
  let disponible = false;
  let temporizadorSubida = null;
  let subidaPendiente = false;

  function leerSesion() {
    try {
      const datos = JSON.parse(global.localStorage.getItem(CLAVE_SESION) || 'null');
      if (datos && typeof datos.token === 'string' && typeof datos.nombre === 'string') return datos;
    } catch (error) { /* sesión ilegible */ }
    return null;
  }

  function guardarSesion(datos) {
    sesion = datos;
    try {
      if (datos) global.localStorage.setItem(CLAVE_SESION, JSON.stringify(datos));
      else global.localStorage.removeItem(CLAVE_SESION);
    } catch (error) { /* sin almacenamiento */ }
  }

  function pintar() {
    if (!elementos.cuenta) return;
    if (!disponible) {
      elementos.cuentaSesion.hidden = true;
      elementos.botonCuenta.hidden = true;
      elementos.cuentaEstado.hidden = false;
      elementos.cuentaEstado.textContent = 'Modo local · las cuentas requieren el servidor (node server/index.js).';
      return;
    }
    elementos.botonCuenta.hidden = false;
    elementos.cuentaEstado.hidden = true;
    elementos.cuentaEstado.textContent = '';
    if (sesion) {
      elementos.cuentaSesion.hidden = false;
      elementos.cuentaSesion.textContent = `Hola, ${sesion.nombre}`;
      elementos.botonCuenta.textContent = 'Salir';
    } else {
      elementos.cuentaSesion.hidden = true;
      elementos.botonCuenta.textContent = 'Entrar / Crear cuenta';
    }
  }

  function mostrarError(texto) {
    elementos.error.textContent = texto;
    elementos.error.hidden = false;
    elementos.info.hidden = true;
  }

  function mostrarInfo(texto) {
    elementos.info.textContent = texto;
    elementos.info.hidden = false;
    elementos.error.hidden = true;
  }

  function limpiarMensajes() {
    elementos.error.hidden = true;
    elementos.error.textContent = '';
    elementos.info.hidden = true;
    elementos.info.textContent = '';
  }

  function abrirDialogo() {
    limpiarMensajes();
    elementos.password.value = '';
    if (!elementos.dialogo.open) elementos.dialogo.showModal();
    elementos.nombre.focus();
  }

  function validarCampos() {
    const nombre = elementos.nombre.value.trim();
    const password = elementos.password.value;
    if (!/^[\p{L}\p{N}_-]{3,20}$/u.test(nombre)) {
      mostrarError('El nombre debe tener entre 3 y 20 caracteres: letras, números, guion o guion bajo.');
      return null;
    }
    if (password.length < 6) {
      mostrarError('La contraseña debe tener al menos 6 caracteres.');
      return null;
    }
    return { nombre, password };
  }

  function aplicarSesion(respuesta) {
    guardarSesion({ token: respuesta.token, nombre: respuesta.usuario.nombre });
    pintar();
    if (opciones.alEntrar) opciones.alEntrar(respuesta.progreso || null, respuesta.usuario);
  }

  async function entrar() {
    const campos = validarCampos();
    if (!campos) return;
    elementos.botonEntrar.disabled = true;
    elementos.botonCrear.disabled = true;
    try {
      const respuesta = await api.iniciarSesion(campos.nombre, campos.password);
      aplicarSesion(respuesta);
      elementos.dialogo.close();
    } catch (error) {
      mostrarError(error.message);
    } finally {
      elementos.botonEntrar.disabled = false;
      elementos.botonCrear.disabled = false;
    }
  }

  async function crearCuenta() {
    const campos = validarCampos();
    if (!campos) return;
    elementos.botonEntrar.disabled = true;
    elementos.botonCrear.disabled = true;
    try {
      const progresoLocal = opciones.obtenerProgresoLocal ? opciones.obtenerProgresoLocal() : null;
      const respuesta = await api.registrar(campos.nombre, campos.password, progresoLocal);
      aplicarSesion(respuesta);
      elementos.dialogo.close();
    } catch (error) {
      mostrarError(error.message);
    } finally {
      elementos.botonEntrar.disabled = false;
      elementos.botonCrear.disabled = false;
    }
  }

  async function salir() {
    const actual = sesion;
    guardarSesion(null);
    pintar();
    if (actual) {
      try { await api.cerrarSesion(actual.token); } catch (error) { /* sesión local ya cerrada */ }
    }
    if (opciones.alSalir) opciones.alSalir();
  }

  function alPulsarCuenta() {
    if (sesion) salir();
    else abrirDialogo();
  }

  /* ===== Sincronización ===== */

  function guardarProgreso(progreso) {
    if (!sesion || !disponible) return;
    subidaPendiente = true;
    if (temporizadorSubida) clearTimeout(temporizadorSubida);
    temporizadorSubida = setTimeout(async () => {
      if (!subidaPendiente || !sesion) return;
      subidaPendiente = false;
      const actual = sesion;
      try {
        await api.guardarProgreso(actual.token, progreso);
        if (opciones.alSincronizar) opciones.alSincronizar('ok');
      } catch (error) {
        if (error.estado === 401) {
          guardarSesion(null);
          pintar();
          if (opciones.alSalir) opciones.alSalir();
        } else if (opciones.alSincronizar) {
          opciones.alSincronizar('error', error.message);
        }
      }
    }, 800);
  }

  async function recuperarSesion() {
    const guardada = leerSesion();
    if (!guardada) return;
    sesion = guardada;
    try {
      const respuesta = await api.miCuenta(guardada.token);
      if (opciones.alEntrar) opciones.alEntrar(respuesta.progreso || null, respuesta.usuario);
      pintar();
    } catch (error) {
      if (error.estado === 401) {
        guardarSesion(null);
      } else if (opciones.alSincronizar) {
        opciones.alSincronizar('error', error.message);
      }
      pintar();
    }
  }

  async function init(elementosDOM, op) {
    elementos = elementosDOM;
    opciones = op || {};
    api = global.CultivaApi.crear(opciones.apiBase || '');
    sesion = leerSesion();

    elementos.botonCuenta.addEventListener('click', alPulsarCuenta);
    elementos.botonCerrar.addEventListener('click', () => elementos.dialogo.close());
    elementos.botonEntrar.addEventListener('click', entrar);
    elementos.botonCrear.addEventListener('click', crearCuenta);
    elementos.form.addEventListener('submit', (evento) => {
      evento.preventDefault();
      entrar();
    });

    try {
      await api.salud();
      disponible = true;
    } catch (error) {
      disponible = false;
    }
    pintar();
    if (disponible) await recuperarSesion();
  }

  global.CultivaAuth = {
    init,
    guardarProgreso,
    sesionActual: () => sesion,
  };
})(window);
