/*
 * CultivaCódigo — UI de respaldo de progreso (exportar / importar archivo JSON).
 * API: window.CultivaDatos.init(elementos, opciones)
 *   opciones.obtenerEstado()      -> estado actual
 *   opciones.alImportar(progreso) -> aplica el progreso importado
 */
(function (global) {
  'use strict';

  let el = {};
  let op = {};
  let temporizadorAviso = null;

  function avisar(texto, tipo) {
    if (!el.aviso) return;
    el.aviso.textContent = texto;
    el.aviso.dataset.tipo = tipo || 'info';
    el.aviso.hidden = false;
    if (temporizadorAviso) clearTimeout(temporizadorAviso);
    if (tipo !== 'error') {
      temporizadorAviso = setTimeout(() => {
        if (el.aviso) el.aviso.hidden = true;
      }, 4000);
    }
  }

  function nombreArchivo() {
    const fecha = new Date();
    const dos = (n) => String(n).padStart(2, '0');
    return `cultivacodigo-progreso-${fecha.getFullYear()}${dos(fecha.getMonth() + 1)}${dos(fecha.getDate())}.json`;
  }

  function exportar() {
    try {
      if (!global.CultivaBackup) throw new Error('backup no disponible');
      const paquete = global.CultivaBackup.crearPaquete(op.obtenerEstado());
      const blob = new Blob([JSON.stringify(paquete, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const enlace = document.createElement('a');
      enlace.href = url;
      enlace.download = nombreArchivo();
      document.body.appendChild(enlace);
      enlace.click();
      enlace.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      avisar('Progreso exportado como archivo JSON.', 'ok');
    } catch (error) {
      avisar('No se pudo exportar el progreso.', 'error');
    }
  }

  function alElegirArchivo() {
    const archivo = el.archivo.files && el.archivo.files[0];
    if (!archivo) return;
    const lector = new FileReader();
    lector.onerror = () => {
      avisar('No se pudo leer el archivo.', 'error');
      el.archivo.value = '';
    };
    lector.onload = () => {
      el.archivo.value = '';
      const resultado = global.CultivaBackup.leerPaquete(String(lector.result || ''));
      if (!resultado.ok) {
        avisar(resultado.error, 'error');
        return;
      }
      const confirmar = global.confirm
        ? global.confirm('Se reemplazará tu progreso actual por el del archivo. ¿Continuar?')
        : true;
      if (!confirmar) return;
      avisar('Progreso importado. Recargando…', 'ok');
      op.alImportar(resultado.progreso);
    };
    lector.readAsText(archivo);
  }

  function init(elementos, opciones) {
    el = elementos || {};
    op = opciones || {};
    if (el.botonExportar) el.botonExportar.addEventListener('click', exportar);
    if (el.botonImportar && el.archivo) {
      el.botonImportar.addEventListener('click', () => el.archivo.click());
      el.archivo.addEventListener('change', alElegirArchivo);
    }
  }

  global.CultivaDatos = { init, exportar };
})(window);
