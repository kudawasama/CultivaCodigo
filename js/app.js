/*
 * CultivaCódigo — Controlador de la interfaz (pre-alfa).
 * Estado único → render de jugador, misión, pantalla, consola y talentos.
 */
(function () {
  'use strict';

  const { ejecutar, normalizarSalida } = window.Interpreter;

  const $ = (id) => document.getElementById(id);

  const el = {
    jugadorRango: $('jugador-rango'),
    jugadorNivel: $('jugador-nivel'),
    xpBarra: $('xp-barra'),
    xpRelleno: $('xp-relleno'),
    jugadorXp: $('jugador-xp'),
    pestanas: Array.from(document.querySelectorAll('.pestana')),
    vistaJugar: $('vista-jugar'),
    vistaGuia: $('vista-guia'),
    vistaTalentos: $('vista-talentos'),
    misionNumero: $('mision-numero'),
    nivelesNav: $('niveles-nav'),
    misionTitulo: $('mision-titulo'),
    misionEtiqueta: $('mision-etiqueta'),
    misionConcepto: $('mision-concepto'),
    misionHistoria: $('mision-historia'),
    misionObjetivo: $('mision-objetivo'),
    misionEsperado: $('mision-esperado'),
    misionEsperadoCodigo: $('mision-esperado-codigo'),
    botonGuia: $('boton-guia'),
    botonPista: $('boton-pista'),
    listaPistas: $('lista-pistas'),
    editor: $('editor'),
    editorResaltado: $('editor-resaltado-codigo'),
    botonEjecutar: $('boton-ejecutar'),
    botonRestaurar: $('boton-restaurar'),
    botonSangria: $('boton-sangria'),
    estadoEjecucion: $('estado-ejecucion'),
    consola: $('consola'),
    pantalla: $('pantalla'),
    pantallaMeta: $('pantalla-meta'),
    resultado: $('resultado'),
    arbol: $('arbol'),
    guiaActualNumero: $('guia-actual-numero'),
    guiaActualTitulo: $('guia-actual-titulo'),
    guiaActualEtiqueta: $('guia-actual-etiqueta'),
    guiaActualConcepto: $('guia-actual-concepto'),
    guiaActualCuerpo: $('guia-actual-cuerpo'),
    guiaActualEjemplo: $('guia-actual-ejemplo'),
    guiaLecciones: $('guia-lecciones'),
  };

  let estado = window.Progreso.cargar();
  let pistasMostradas = 0;
  let temporizadorGuardado = null;
  let temporizadorAltura = null;
  let lineaError = null;

  const totalXP = window.NIVELES.reduce((suma, nivel) => suma + nivel.xp, 0);

  /* ============ Resaltado de sintaxis ============ */

  const CLAVES_RESALTADO = new Set([
    'def', 'if', 'elif', 'else', 'for', 'in', 'while', 'return', 'break', 'continue',
    'pass', 'and', 'or', 'not', 'True', 'False', 'None',
  ]);
  const HECHIZOS_RESALTADO = new Set(['print', 'range', 'len', 'str', 'int']);

  function escaparHTML(texto) {
    return texto.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function resaltarLinea(linea) {
    const patron = /#[^\n]*|"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?|[\p{L}_][\p{L}\p{N}_]*|\d+(?:\.\d+)?|[ \t]+|./gu;
    let html = '';
    let palabraAnterior = '';
    let coincidencia;

    while ((coincidencia = patron.exec(linea)) !== null) {
      const token = coincidencia[0];
      const primero = token[0];

      if (/^[\p{L}_]/u.test(token)) {
        let clase = '';
        if (CLAVES_RESALTADO.has(token)) {
          clase = 'tok-clave';
        } else if (palabraAnterior === 'def') {
          clase = 'tok-funcion';
        } else if (HECHIZOS_RESALTADO.has(token)) {
          clase = 'tok-hechizo';
        } else {
          let j = patron.lastIndex;
          while (j < linea.length && (linea[j] === ' ' || linea[j] === '\t')) j++;
          if (linea[j] === '(') clase = 'tok-hechizo';
        }
        palabraAnterior = token;
        html += clase ? `<span class="${clase}">${escaparHTML(token)}</span>` : escaparHTML(token);
        continue;
      }

      if (token === ' ' || token === '\t') {
        html += escaparHTML(token);
        continue;
      }

      palabraAnterior = '';
      let clase = '';
      if (primero === '#') clase = 'tok-comentario';
      else if (primero === '"' || primero === "'") clase = 'tok-texto';
      else if (primero >= '0' && primero <= '9') clase = 'tok-numero';
      html += clase ? `<span class="${clase}">${escaparHTML(token)}</span>` : escaparHTML(token);
    }
    return html;
  }

  function resaltarCodigo(codigo, lineaMarcada) {
    return String(codigo).split('\n').map((linea, indice) => {
      const html = resaltarLinea(linea);
      if (lineaMarcada === indice + 1) {
        return `<span class="linea-error">${html || ' '}</span>`;
      }
      return html;
    }).join('\n');
  }

  /* ============ Editor (altura automática + capa resaltada) ============ */

  function ajustarAlturaEditor() {
    el.editor.style.height = 'auto';
    el.editor.style.height = `${el.editor.scrollHeight + 2}px`;
  }

  function refrescarEditor() {
    ajustarAlturaEditor();
    el.editorResaltado.innerHTML = `${resaltarCodigo(el.editor.value, lineaError)}\n`;
  }

  function insertarEnEditor(texto) {
    lineaError = null;
    const inicio = el.editor.selectionStart;
    const fin = el.editor.selectionEnd;
    el.editor.setRangeText(texto, inicio, fin, 'end');
    el.editor.dispatchEvent(new Event('input', { bubbles: true }));
  }

  /** Quita 4 espacios de sangría al principio de la línea actual (Shift+Tab). */
  function quitarSangriaDeLinea() {
    const valor = el.editor.value;
    const posicion = el.editor.selectionStart;
    const inicioLinea = valor.lastIndexOf('\n', posicion - 1) + 1;
    if (valor.slice(inicioLinea, inicioLinea + 4) !== '    ') return;
    const selInicio = el.editor.selectionStart;
    const selFin = el.editor.selectionEnd;
    el.editor.value = valor.slice(0, inicioLinea) + valor.slice(inicioLinea + 4);
    const nuevoInicio = Math.max(inicioLinea, selInicio - 4);
    el.editor.selectionStart = nuevoInicio;
    el.editor.selectionEnd = Math.max(nuevoInicio, selFin - 4);
    el.editor.dispatchEvent(new Event('input', { bubbles: true }));
  }

  /** Reemplaza el editor con el programa completo de una pista. */
  function cargarCodigoEnEditor(codigo) {
    lineaError = null;
    el.editor.value = codigo;
    el.editor.dispatchEvent(new Event('input', { bubbles: true }));
    el.editor.focus();
    const fin = el.editor.value.length;
    el.editor.setSelectionRange(fin, fin);
    mostrarEstado('Código cargado en el editor. Pulsa «Ejecutar» (o Ctrl+Enter) para probarlo.', 'info');
  }

  el.editor.addEventListener('keydown', (evento) => {
    if ((evento.ctrlKey || evento.metaKey) && evento.key === 'Enter') {
      evento.preventDefault();
      ejecutarCodigo();
      return;
    }
    if (evento.key === 'Tab') {
      evento.preventDefault();
      if (evento.shiftKey) quitarSangriaDeLinea();
      else insertarEnEditor('    ');
      return;
    }
    if (evento.key === 'Enter') {
      const autoSangriaActiva = estado.talentos.includes('sangria') && estado.autoSangria;
      if (!autoSangriaActiva) return; // Salto de línea normal: la sangría se escribe a mano.
      evento.preventDefault();
      const valor = el.editor.value;
      const inicio = el.editor.selectionStart;
      const inicioLinea = valor.lastIndexOf('\n', inicio - 1) + 1;
      const hastaCursor = valor.slice(inicioLinea, inicio);
      const sangria = hastaCursor.match(/^ */)[0];
      const extra = hastaCursor.trimEnd().endsWith(':') ? '    ' : '';
      insertarEnEditor(`\n${sangria}${extra}`);
    }
  });

  el.editor.addEventListener('input', () => {
    lineaError = null;
    refrescarEditor();
    if (temporizadorGuardado) clearTimeout(temporizadorGuardado);
    temporizadorGuardado = setTimeout(() => {
      estado.codigos[nivelActual().id] = el.editor.value;
      guardar();
    }, 350);
  });

  /* ============ Consultas de estado ============ */

  function nivelActual() {
    return window.NIVELES.find((n) => n.id === estado.nivelActual) || window.NIVELES[0];
  }

  function nivelPorId(id) {
    return window.NIVELES.find((n) => n.id === id) || null;
  }

  function estaDesbloqueado(id) {
    return id === 1 || estado.completados.includes(id - 1);
  }

  function guardar() {
    window.Progreso.guardar(estado);
  }

  function rangoDe(xp) {
    let actual = window.RANGOS[0];
    for (const rango of window.RANGOS) {
      if (xp >= rango.xp) actual = rango;
    }
    return actual;
  }

  /* ============ Render del jugador ============ */

  function renderJugador() {
    const rango = rangoDe(estado.xp);
    const indice = window.RANGOS.indexOf(rango);
    const siguiente = window.RANGOS[indice + 1] || null;

    el.jugadorRango.textContent = rango.nombre;
    el.jugadorNivel.textContent = `Nivel ${indice + 1}`;

    const porcentaje = siguiente
      ? Math.min(100, Math.max(0, ((estado.xp - rango.xp) / (siguiente.xp - rango.xp)) * 100))
      : 100;
    el.xpRelleno.style.width = `${porcentaje}%`;

    el.xpBarra.setAttribute('aria-valuemin', '0');
    el.xpBarra.setAttribute('aria-valuemax', String(totalXP));
    el.xpBarra.setAttribute('aria-valuenow', String(estado.xp));
    el.xpBarra.setAttribute('aria-valuetext', `${estado.xp} de ${totalXP} XP`);

    el.jugadorXp.textContent = siguiente
      ? `${estado.xp} XP · faltan ${siguiente.xp - estado.xp} para ${siguiente.nombre}`
      : `${estado.xp} XP · rango máximo`;
  }

  /* ============ Navegación de niveles ============ */

  function renderNivelesNav() {
    el.nivelesNav.replaceChildren();
    for (const nivel of window.NIVELES) {
      const boton = document.createElement('button');
      boton.type = 'button';
      const completado = estado.completados.includes(nivel.id);
      const actual = estado.nivelActual === nivel.id;

      boton.className = 'nivel-pildora';
      if (completado) boton.classList.add('completada');
      if (actual) boton.classList.add('actual');
      boton.textContent = completado ? `${nivel.id} ✓` : String(nivel.id);
      boton.disabled = !estaDesbloqueado(nivel.id);
      boton.setAttribute('aria-label', `Nivel ${nivel.id}: ${nivel.titulo}${completado ? ' (completado)' : ''}`);
      if (actual) boton.setAttribute('aria-current', 'true');
      boton.addEventListener('click', () => cargarNivel(nivel.id));
      el.nivelesNav.appendChild(boton);
    }
  }

  /* ============ Consola ============ */

  function limpiarConsola() {
    el.consola.replaceChildren();
  }

  function agregarConsola(texto, tipo) {
    const linea = document.createElement('p');
    linea.className = `consola-linea consola-${tipo || 'salida'}`;
    linea.textContent = texto;
    el.consola.appendChild(linea);
    el.consola.scrollTop = el.consola.scrollHeight;
  }

  function formatearError(error) {
    const esSintaxis = error && error.tipo === 'sintaxis';
    const etiqueta = esSintaxis ? 'Error de sintaxis' : 'Error';
    const linea = error && error.linea ? ` (línea ${error.linea})` : '';
    return error && error.name === 'ProgramError'
      ? `${etiqueta}${linea}: ${error.message}`
      : 'Algo salió mal al ejecutar tu hechizo. Revisa el código e inténtalo de nuevo.';
  }

  function mostrarError(error) {
    const mensaje = formatearError(error);
    agregarConsola(`✖ ${mensaje}`, 'error');
    mostrarEstado(`✖ ${mensaje}`, 'error');
  }

  /* ============ Aviso visible junto al botón Ejecutar ============ */

  function mostrarEstado(texto, tipo) {
    el.estadoEjecucion.textContent = texto;
    el.estadoEjecucion.className = `estado-ejecucion ${tipo || 'info'}`;
    el.estadoEjecucion.hidden = false;
  }

  function limpiarEstado() {
    el.estadoEjecucion.hidden = true;
    el.estadoEjecucion.textContent = '';
    el.estadoEjecucion.className = 'estado-ejecucion';
  }

  /* ============ Pantalla de salida ============ */

  const PLANTILLA_VACIA = 'La pantalla está vacía. Pulsa «Ejecutar» para ver el resultado de tu programa.';

  function mostrarPantallaVacia(mensaje, tipo) {
    el.pantalla.replaceChildren();
    el.pantalla.className = 'pantalla';
    if (tipo === 'error') el.pantalla.classList.add('error');
    const vacia = document.createElement('p');
    vacia.className = 'pantalla-vacia';
    vacia.textContent = mensaje;
    el.pantalla.appendChild(vacia);
    el.pantallaMeta.textContent = tipo === 'error' ? 'Error al ejecutar' : 'Sin resultados';
  }

  function renderPantalla(lineas, tipo) {
    if (!lineas || lineas.length === 0) {
      mostrarPantallaVacia(
        tipo === 'error'
          ? 'Tu programa se detuvo antes de mostrar resultados. Revisa el aviso junto al botón Ejecutar.'
          : PLANTILLA_VACIA,
        tipo
      );
      return;
    }
    el.pantalla.replaceChildren();
    el.pantalla.className = 'pantalla';
    for (const linea of lineas) {
      const parrafo = document.createElement('p');
      parrafo.className = 'pantalla-linea';
      parrafo.textContent = linea === '' ? ' ' : linea;
      el.pantalla.appendChild(parrafo);
    }
    el.pantallaMeta.textContent = lineas.length === 1 ? '1 línea' : `${lineas.length} líneas`;
  }

  /* ============ Resultado ============ */

  function ocultarResultado() {
    el.resultado.hidden = true;
    el.resultado.replaceChildren();
    el.resultado.className = 'resultado';
  }

  function mostrarResultado(nivel, xpGanada, nuevo, talentosNuevos) {
    el.resultado.replaceChildren();
    el.resultado.className = 'resultado';

    const titulo = document.createElement('p');
    titulo.className = 'resultado-titulo';
    titulo.textContent = nuevo ? '¡Nivel completado!' : '¡Objetivo cumplido!';
    el.resultado.appendChild(titulo);

    if (xpGanada > 0) {
      const xp = document.createElement('p');
      xp.className = 'resultado-xp';
      xp.textContent = `+${xpGanada} XP`;
      el.resultado.appendChild(xp);
    }

    if (talentosNuevos && talentosNuevos.length) {
      const nombres = talentosNuevos.map((t) => t.nombre).join(', ');
      const talentoP = document.createElement('p');
      talentoP.textContent = talentosNuevos.length === 1
        ? `Talento desbloqueado: ${nombres}.`
        : `Talentos desbloqueados: ${nombres}.`;
      el.resultado.appendChild(talentoP);
    }

    if (talentosNuevos && talentosNuevos.some((t) => t.id === 'sangria')) {
      const aviso = document.createElement('p');
      aviso.textContent = 'Ya puedes activar o desactivar la «Auto-sangría» en la barra del editor. Al pulsar Enter después de «:», colocará los 4 espacios por ti.';
      el.resultado.appendChild(aviso);
    }

    const siguiente = nivelPorId(nivel.id + 1);
    if (siguiente) {
      const boton = document.createElement('button');
      boton.type = 'button';
      boton.className = 'boton boton-primario';
      boton.textContent = `Siguiente nivel: ${siguiente.titulo} →`;
      boton.addEventListener('click', () => {
        mostrarVista('jugar');
        cargarNivel(siguiente.id);
      });
      el.resultado.appendChild(boton);
    } else {
      const final = document.createElement('p');
      final.textContent = '¡Has completado la pre-alfa! Muy pronto: el modo granja y más retos.';
      el.resultado.appendChild(final);
    }

    el.resultado.hidden = false;
    try {
      const sinMovimiento = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      el.resultado.scrollIntoView({ block: 'nearest', behavior: sinMovimiento ? 'auto' : 'smooth' });
    } catch (error) {
      // Sin scroll automático si el navegador no lo soporta.
    }
  }

  /* ============ Carga de nivel ============ */

  function cargarNivel(id) {
    const nivel = nivelPorId(id);
    if (!nivel || !estaDesbloqueado(id)) return;

    estado.nivelActual = id;
    guardar();

    pistasMostradas = 0;
    el.listaPistas.replaceChildren();
    el.botonPista.disabled = nivel.pistas.length === 0;
    el.botonPista.textContent = 'Ver pista';

    el.misionNumero.textContent = `Nivel ${nivel.id} de ${window.NIVELES.length}`;
    el.misionTitulo.textContent = nivel.titulo;
    el.misionEtiqueta.textContent = nivel.etiqueta;
    el.misionConcepto.textContent = nivel.concepto;
    el.misionHistoria.textContent = nivel.historia;
    el.misionObjetivo.textContent = nivel.objetivoTexto;

    const tieneEsperado = Array.isArray(nivel.esperado) && nivel.esperado.length > 0;
    el.misionEsperado.hidden = !tieneEsperado;
    el.misionEsperadoCodigo.textContent = tieneEsperado ? nivel.esperado.join('\n') : '';

    lineaError = null;
    const codigoGuardado = estado.codigos[nivel.id];
    el.editor.value = typeof codigoGuardado === 'string' ? codigoGuardado : nivel.codigoInicial;
    refrescarEditor();

    limpiarConsola();
    ocultarResultado();
    limpiarEstado();
    mostrarPantallaVacia(PLANTILLA_VACIA, 'vacio');
    renderNivelesNav();
    renderSangria();
    renderGuia();
    renderJugador();
  }

  /* ============ Ejecución ============ */

  function ejecutarCodigo() {
    const nivel = nivelActual();
    limpiarConsola();
    ocultarResultado();
    limpiarEstado();

    estado.codigos[nivel.id] = el.editor.value;
    guardar();

    lineaError = null;
    refrescarEditor();

    const codigo = el.editor.value;
    let resultado;
    try {
      resultado = ejecutar(codigo);
    } catch (error) {
      renderPantalla([], 'error');
      mostrarError(error);
      if (error && error.name === 'ProgramError' && error.linea) {
        lineaError = error.linea;
        refrescarEditor();
      }
      return;
    }

    const lineas = normalizarSalida(resultado.salida);
    for (const linea of lineas) agregarConsola(linea, 'salida');
    renderPantalla(lineas, 'ok');

    let chequeo;
    try {
      chequeo = nivel.verificar({ lineas, salida: resultado.salida, entorno: resultado.entorno, codigo, ast: resultado.ast });
    } catch (error) {
      chequeo = { ok: false, detalle: 'No pude comprobar el objetivo. Revisa tu código.' };
    }

    if (chequeo.ok) {
      agregarConsola('✔ Objetivo cumplido.', 'exito');
      const info = completarNivel(nivel);
      let aviso = info.nuevo ? `✔ ¡Nivel completado! +${info.xpGanada} XP` : '✔ Objetivo cumplido.';
      if (info.talentosNuevos.length) {
        aviso += ` Talentos: ${info.talentosNuevos.map((t) => t.nombre).join(', ')}.`;
      }
      mostrarEstado(aviso, 'exito');
    } else {
      const detalle = chequeo.detalle || 'revisa el objetivo.';
      agregarConsola(`Aún no se cumple el objetivo: ${detalle}`, 'info');
      mostrarEstado(`Aún no se cumple el objetivo: ${detalle}`, 'info');
    }
  }

  function completarNivel(nivel) {
    const nuevo = !estado.completados.includes(nivel.id);
    let xpGanada = 0;
    const talentosNuevos = [];

    if (nuevo) {
      estado.completados.push(nivel.id);
      estado.xp += nivel.xp;
      xpGanada = nivel.xp;
      for (const talento of nivel.talentos || []) {
        if (!estado.talentos.includes(talento.id)) {
          estado.talentos.push(talento.id);
          talentosNuevos.push(talento);
        }
      }
    }
    guardar();

    renderJugador();
    renderNivelesNav();
    renderSangria();
    renderTalentos();
    renderGuia();
    mostrarResultado(nivel, xpGanada, nuevo, talentosNuevos);
    return { nuevo, xpGanada, talentosNuevos };
  }

  /* ============ Auto-sangría (talento desbloqueable) ============ */

  function renderSangria() {
    const desbloqueada = estado.talentos.includes('sangria');
    el.botonSangria.hidden = !desbloqueada;
    if (!desbloqueada) return;
    el.botonSangria.textContent = `Auto-sangría: ${estado.autoSangria ? 'activada' : 'desactivada'}`;
    el.botonSangria.setAttribute('aria-pressed', String(estado.autoSangria));
  }

  el.botonSangria.addEventListener('click', () => {
    estado.autoSangria = !estado.autoSangria;
    guardar();
    renderSangria();
    el.editor.focus();
  });

  /* ============ Botones del editor y pistas ============ */

  el.botonEjecutar.addEventListener('click', ejecutarCodigo);

  el.botonRestaurar.addEventListener('click', () => {
    const nivel = nivelActual();
    lineaError = null;
    el.editor.value = nivel.codigoInicial;
    refrescarEditor();
    delete estado.codigos[nivel.id];
    guardar();
    limpiarConsola();
    ocultarResultado();
    limpiarEstado();
    mostrarPantallaVacia(PLANTILLA_VACIA, 'vacio');
    el.editor.focus();
  });

  el.botonPista.addEventListener('click', () => {
    const nivel = nivelActual();
    if (pistasMostradas >= nivel.pistas.length) return;
    const pista = nivel.pistas[pistasMostradas];

    const item = document.createElement('li');

    const texto = document.createElement('p');
    texto.textContent = pista.texto;
    item.appendChild(texto);

    if (pista.codigo) {
      const codigo = document.createElement('pre');
      codigo.className = 'pista-codigo';
      codigo.textContent = pista.codigo;
      item.appendChild(codigo);

      const acciones = document.createElement('div');
      acciones.className = 'pista-acciones';
      const boton = document.createElement('button');
      boton.type = 'button';
      boton.className = 'boton boton-secundario boton-pequeno';
      boton.textContent = 'Usar este código';
      boton.setAttribute('aria-label', 'Cargar este código en el editor (reemplaza el código actual)');
      boton.addEventListener('click', () => cargarCodigoEnEditor(pista.codigo));
      acciones.appendChild(boton);
      item.appendChild(acciones);
    }

    el.listaPistas.appendChild(item);
    pistasMostradas++;
    if (pistasMostradas >= nivel.pistas.length) {
      el.botonPista.disabled = true;
      el.botonPista.textContent = 'Sin más pistas';
    }
  });

  /* ============ Guía del aprendiz ============ */

  function renderExplicacion(contenedorTexto, contenedorEjemplo, nivel) {
    contenedorTexto.replaceChildren();
    for (const parrafo of nivel.explicacion || []) {
      const p = document.createElement('p');
      p.textContent = parrafo;
      contenedorTexto.appendChild(p);
    }
    if (nivel.ejemplo) {
      contenedorEjemplo.innerHTML = resaltarCodigo(nivel.ejemplo);
      contenedorEjemplo.hidden = false;
    } else {
      contenedorEjemplo.hidden = true;
      contenedorEjemplo.replaceChildren();
    }
  }

  function renderGuia() {
    const nivel = nivelActual();
    el.guiaActualNumero.textContent = `Nivel ${nivel.id} de ${window.NIVELES.length}`;
    el.guiaActualTitulo.textContent = nivel.titulo;
    el.guiaActualEtiqueta.textContent = nivel.etiqueta;
    el.guiaActualConcepto.textContent = nivel.concepto;
    renderExplicacion(el.guiaActualCuerpo, el.guiaActualEjemplo, nivel);

    el.guiaLecciones.replaceChildren();
    const otras = window.NIVELES.filter((n) => estado.completados.includes(n.id) && n.id !== nivel.id);
    if (otras.length === 0) {
      const vacio = document.createElement('p');
      vacio.className = 'guia-vacio';
      vacio.textContent = 'Las explicaciones de los niveles que vayas superando aparecerán aquí para repasar.';
      el.guiaLecciones.appendChild(vacio);
      return;
    }
    for (const otra of otras) {
      const detalles = document.createElement('details');
      detalles.className = 'guia-leccion';

      const resumen = document.createElement('summary');
      resumen.textContent = `Nivel ${otra.id} · ${otra.titulo} (${otra.concepto})`;
      detalles.appendChild(resumen);

      const cuerpo = document.createElement('div');
      cuerpo.className = 'guia-texto';
      const ejemplo = document.createElement('pre');
      ejemplo.className = 'guia-codigo';
      renderExplicacion(cuerpo, ejemplo, otra);
      detalles.append(cuerpo, ejemplo);
      el.guiaLecciones.appendChild(detalles);
    }
  }

  /* ============ Pestañas ============ */

  function mostrarVista(nombre) {
    for (const pestana of el.pestanas) {
      const activa = pestana.dataset.vista === nombre;
      pestana.classList.toggle('activa', activa);
      pestana.setAttribute('aria-selected', String(activa));
      pestana.tabIndex = activa ? 0 : -1;
    }
    el.vistaJugar.hidden = nombre !== 'jugar';
    el.vistaGuia.hidden = nombre !== 'guia';
    el.vistaTalentos.hidden = nombre !== 'talentos';

    if (nombre === 'jugar') refrescarEditor();
    if (nombre === 'guia') renderGuia();
    if (nombre === 'talentos') renderTalentos();
  }

  /* ============ Talentos ============ */

  function renderTalentos() {
    el.arbol.replaceChildren();
    for (const nivel of window.NIVELES) {
      for (const talento of nivel.talentos || []) {
        const desbloqueado = estado.talentos.includes(talento.id);

        const item = document.createElement('li');
        item.className = `talento ${desbloqueado ? 'desbloqueado' : 'bloqueado'}`;

        const runa = document.createElement('span');
        runa.className = 'talento-runa';
        runa.setAttribute('aria-hidden', 'true');
        runa.textContent = talento.runa;

        const cuerpo = document.createElement('div');
        cuerpo.className = 'talento-cuerpo';

        const estadoTexto = document.createElement('p');
        estadoTexto.className = 'talento-estado';
        estadoTexto.textContent = desbloqueado ? 'Desbloqueado' : `Bloqueado · supera el nivel ${nivel.id}`;

        const nombre = document.createElement('h3');
        nombre.className = 'talento-nombre';
        nombre.textContent = talento.nombre;

        const concepto = document.createElement('p');
        concepto.className = 'talento-concepto';
        concepto.textContent = `${talento.concepto || nivel.concepto} · ${talento.descripcion}`;

        cuerpo.append(estadoTexto, nombre, concepto);
        item.append(runa, cuerpo);
        el.arbol.appendChild(item);
      }
    }
  }

  /* ============ Inicio ============ */

  function iniciar() {
    if (!estaDesbloqueado(estado.nivelActual)) estado.nivelActual = 1;

    renderJugador();
    renderTalentos();
    cargarNivel(estado.nivelActual);

    for (const pestana of el.pestanas) {
      pestana.addEventListener('click', () => mostrarVista(pestana.dataset.vista));
    }

    el.botonGuia.addEventListener('click', () => {
      mostrarVista('guia');
      try {
        el.vistaGuia.scrollIntoView({ block: 'start' });
      } catch (error) {
        // Sin scroll automático si el navegador no lo soporta.
      }
    });

    window.addEventListener('resize', () => {
      if (temporizadorAltura) clearTimeout(temporizadorAltura);
      temporizadorAltura = setTimeout(() => {
        if (!el.vistaJugar.hidden) ajustarAlturaEditor();
      }, 150);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciar);
  } else {
    iniciar();
  }
})();
