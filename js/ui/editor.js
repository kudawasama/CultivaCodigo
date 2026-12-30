/*
 * CultivaCódigo — Editor de código.
 * Gestiona la capa de texto resaltado, la altura automática, Tab/Shift+Tab,
 * Enter con auto-sangría (si el talento está activo) y la línea de error.
 *
 * API: window.CultivaEditor.init(elementos, opciones)
 *   opciones.alEjecutar()        -> Ctrl+Enter
 *   opciones.autoSangriaActiva() -> bool (talento comprado + activado)
 *   opciones.alEscribir(valor)   -> cada cambio del usuario
 */
(function (global) {
  'use strict';

  const { resaltarCodigo } = global.CultivaHighlight;

  let editor = null;
  let capa = null;
  let opciones = {};
  let lineaError = null;

  function ajustarAltura() {
    if (!editor) return;
    editor.style.height = 'auto';
    editor.style.height = `${editor.scrollHeight + 2}px`;
  }

  function refrescar() {
    if (!editor) return;
    ajustarAltura();
    capa.innerHTML = `${resaltarCodigo(editor.value, lineaError)}\n`;
  }

  function valor() {
    return editor ? editor.value : '';
  }

  /** Cambia el contenido programáticamente (sin disparar alEscribir). */
  function ponerValor(codigo) {
    if (!editor) return;
    lineaError = null;
    editor.value = codigo;
    refrescar();
  }

  function enfocar() {
    if (editor) editor.focus();
  }

  function limpiarError() {
    if (lineaError === null) return;
    lineaError = null;
    refrescar();
  }

  /** Marca (1-indexada) la línea del error en la capa resaltada. */
  function marcarError(numeroLinea) {
    lineaError = numeroLinea || null;
    refrescar();
  }

  function insertar(texto) {
    if (!editor) return;
    lineaError = null;
    const inicio = editor.selectionStart;
    const fin = editor.selectionEnd;
    editor.setRangeText(texto, inicio, fin, 'end');
    editor.dispatchEvent(new Event('input', { bubbles: true }));
  }

  function quitarSangriaDeLinea() {
    const contenido = editor.value;
    const posicion = editor.selectionStart;
    const inicioLinea = contenido.lastIndexOf('\n', posicion - 1) + 1;
    if (contenido.slice(inicioLinea, inicioLinea + 4) !== '    ') return;
    const selInicio = editor.selectionStart;
    const selFin = editor.selectionEnd;
    editor.value = contenido.slice(0, inicioLinea) + contenido.slice(inicioLinea + 4);
    const nuevoInicio = Math.max(inicioLinea, selInicio - 4);
    editor.selectionStart = nuevoInicio;
    editor.selectionEnd = Math.max(nuevoInicio, selFin - 4);
    editor.dispatchEvent(new Event('input', { bubbles: true }));
  }

  function alPulsarTecla(evento) {
    if (evento.key === 'Escape') {
      editor.blur();
      return;
    }
    if ((evento.ctrlKey || evento.metaKey) && evento.key === 'Enter') {
      evento.preventDefault();
      if (opciones.alEjecutar) opciones.alEjecutar();
      return;
    }
    if (evento.key === 'Tab') {
      evento.preventDefault();
      if (evento.shiftKey) quitarSangriaDeLinea();
      else insertar('    ');
      return;
    }
    if (evento.key === 'Enter') {
      const autoActiva = opciones.autoSangriaActiva ? opciones.autoSangriaActiva() : false;
      if (!autoActiva) return;
      evento.preventDefault();
      const contenido = editor.value;
      const inicio = editor.selectionStart;
      const inicioLinea = contenido.lastIndexOf('\n', inicio - 1) + 1;
      const hastaCursor = contenido.slice(inicioLinea, inicio);
      const sangria = hastaCursor.match(/^ */)[0];
      const extra = hastaCursor.trimEnd().endsWith(':') ? '    ' : '';
      insertar(`\n${sangria}${extra}`);
    }
  }

  function alEscribir() {
    lineaError = null;
    refrescar();
    if (opciones.alEscribir) opciones.alEscribir(valor());
  }

  function init(elementos, op) {
    editor = elementos.editor;
    capa = elementos.capa;
    opciones = op || {};
    editor.addEventListener('keydown', alPulsarTecla);
    editor.addEventListener('input', alEscribir);
    refrescar();
  }

  /** Selecciona el final del texto (útil tras cargar una solución). */
  function seleccionarFinal() {
    if (!editor) return;
    const fin = editor.value.length;
    editor.setSelectionRange(fin, fin);
  }

  global.CultivaEditor = {
    init,
    valor,
    ponerValor,
    refrescar,
    ajustarAltura,
    enfocar,
    limpiarError,
    marcarError,
    insertar,
    seleccionarFinal,
  };
})(window);
