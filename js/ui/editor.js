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
  let listaSugerencias = null;
  let sugerencias = [];
  let indiceSugerencia = 0;
  let opciones = {};
  let lineaError = null;

  const VOCABULARIO = [
    'def', 'if', 'elif', 'else', 'for', 'in', 'while', 'return', 'break', 'continue', 'pass',
    'and', 'or', 'not', 'True', 'False', 'None',
    'print', 'range', 'len', 'str', 'int',
    'poner', 'estado', 'pasar_turno', 'cosechar',
  ];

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
    ocultarSugerencias();
    refrescar();
  }

  /* ===== Autocompletado simple (palabras clave, funciones del juego y nombres propios) ===== */

  function prefijoActual() {
    if (editor.selectionStart !== editor.selectionEnd) return null;
    const antes = editor.value.slice(0, editor.selectionStart);
    const coincidencia = antes.match(/[\p{L}_][\p{L}\p{N}_]*$/u);
    if (!coincidencia) return null;
    return { texto: coincidencia[0], inicio: editor.selectionStart - coincidencia[0].length, fin: editor.selectionStart };
  }

  function identificadoresUsuario() {
    const encontrados = new Set();
    const patron = /\b(?:def|for)\s+([\p{L}_][\p{L}\p{N}_]*)|([\p{L}_][\p{L}\p{N}_]*)\s*=/gu;
    let coincidencia;
    while ((coincidencia = patron.exec(editor.value)) !== null) {
      const nombre = coincidencia[1] || coincidencia[2];
      if (nombre && nombre.length >= 2) encontrados.add(nombre);
    }
    return Array.from(encontrados);
  }

  function ocultarSugerencias() {
    sugerencias = [];
    indiceSugerencia = 0;
    if (!listaSugerencias) return;
    listaSugerencias.hidden = true;
    listaSugerencias.replaceChildren();
  }

  function pintarSugerencias() {
    if (!listaSugerencias) return;
    listaSugerencias.replaceChildren();
    sugerencias.forEach((sugerencia, indice) => {
      const boton = document.createElement('button');
      boton.type = 'button';
      boton.className = `sugerencia${indice === indiceSugerencia ? ' activa' : ''}`;
      boton.setAttribute('role', 'option');
      boton.setAttribute('aria-selected', String(indice === indiceSugerencia));
      boton.tabIndex = -1;
      boton.textContent = sugerencia;
      boton.addEventListener('mousedown', (evento) => evento.preventDefault());
      boton.addEventListener('click', () => aceptarSugerencia(indice));
      listaSugerencias.appendChild(boton);
    });
    listaSugerencias.hidden = false;
  }

  function refrescarSugerencias() {
    if (!listaSugerencias) return;
    if (!(opciones.autocompletarActivo && opciones.autocompletarActivo())) {
      ocultarSugerencias();
      return;
    }
    const prefijo = prefijoActual();
    if (!prefijo || prefijo.texto.length < 2) {
      ocultarSugerencias();
      return;
    }
    const minusculas = prefijo.texto.toLowerCase();
    const candidatos = [];
    const agregar = (palabra) => {
      if (palabra !== prefijo.texto && palabra.toLowerCase().startsWith(minusculas) && !candidatos.includes(palabra)) {
        candidatos.push(palabra);
      }
    };
    VOCABULARIO.forEach(agregar);
    identificadoresUsuario().forEach(agregar);
    sugerencias = candidatos.slice(0, 8);
    indiceSugerencia = 0;
    if (sugerencias.length === 0) {
      ocultarSugerencias();
      return;
    }
    pintarSugerencias();
  }

  function aceptarSugerencia(indice) {
    const prefijo = prefijoActual();
    if (!prefijo || sugerencias.length === 0) return;
    const elegida = sugerencias[indice === undefined ? indiceSugerencia : indice];
    editor.setRangeText(elegida, prefijo.inicio, prefijo.fin, 'end');
    ocultarSugerencias();
    editor.dispatchEvent(new Event('input', { bubbles: true }));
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
    if (listaSugerencias && !listaSugerencias.hidden && sugerencias.length > 0) {
      if (evento.key === 'Tab' || evento.key === 'Enter') {
        evento.preventDefault();
        aceptarSugerencia();
        return;
      }
      if (evento.key === 'ArrowDown') {
        evento.preventDefault();
        indiceSugerencia = (indiceSugerencia + 1) % sugerencias.length;
        pintarSugerencias();
        return;
      }
      if (evento.key === 'ArrowUp') {
        evento.preventDefault();
        indiceSugerencia = (indiceSugerencia - 1 + sugerencias.length) % sugerencias.length;
        pintarSugerencias();
        return;
      }
      if (evento.key === 'Escape') {
        evento.preventDefault();
        ocultarSugerencias();
        return;
      }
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
    refrescarSugerencias();
    if (opciones.alEscribir) opciones.alEscribir(valor());
  }

  function alMoverCursor() {
    if (listaSugerencias && !listaSugerencias.hidden) refrescarSugerencias();
  }

  function init(elementos, op) {
    editor = elementos.editor;
    capa = elementos.capa;
    listaSugerencias = elementos.sugerencias || null;
    opciones = op || {};
    editor.addEventListener('keydown', alPulsarTecla);
    editor.addEventListener('input', alEscribir);
    editor.addEventListener('click', alMoverCursor);
    editor.addEventListener('keyup', (evento) => {
      if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(evento.key)) alMoverCursor();
    });
    editor.addEventListener('blur', () => setTimeout(ocultarSugerencias, 120));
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
    ocultarSugerencias,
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
