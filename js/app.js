/*
 * CultivaCódigo — Controlador de la interfaz (pre-alfa).
 * Progresión: nivel de jugador por XP (curva propia), puntos de talento,
 * chispas por reto con XP en riesgo, talentos únicos y compra en árbol.
 */
(function () {
  'use strict';

  const { ejecutar, normalizarSalida } = window.Interpreter;
  const P = window.Progresion;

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
    botonVariante: $('boton-variante'),
    botonPista: $('boton-pista'),
    listaPistas: $('lista-pistas'),
    editor: $('editor'),
    editorResaltado: $('editor-resaltado-codigo'),
    chispas: $('chispas'),
    botonReintentar: $('boton-reintentar'),
    botonEjecutar: $('boton-ejecutar'),
    botonRestaurar: $('boton-restaurar'),
    botonSangria: $('boton-sangria'),
    estadoEjecucion: $('estado-ejecucion'),
    consola: $('consola'),
    pantalla: $('pantalla'),
    pantallaMeta: $('pantalla-meta'),
    resultado: $('resultado'),
    talentosNivel: $('talentos-nivel'),
    talentosPuntos: $('talentos-puntos'),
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
  let varianteActual = null;

  /* Sesión del reto actual (no se persiste) */
  let chispas = 3;
  let chispasMaxSesion = 3;
  let pistasUsadas = 0;
  let solucionCargada = false;
  let reintentos = 0;

  /* ============ Talentos y progresión ============ */

  function tieneTalento(id) {
    return estado.talentosComprados.includes(id);
  }

  function nivelJugador() {
    return P.nivelPorXP(estado.xp);
  }

  function puntosDisponibles() {
    return P.puntosDisponibles(estado.xp, estado.talentosComprados);
  }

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
    solucionCargada = true;
    el.editor.value = codigo;
    el.editor.dispatchEvent(new Event('input', { bubbles: true }));
    el.editor.focus();
    const fin = el.editor.value.length;
    el.editor.setSelectionRange(fin, fin);
    mostrarEstado('Código cargado en el editor. Pulsa «Ejecutar» (o Ctrl+Enter) para probarlo. Ojo: cargar la solución quita el bonus «sin cargar solución» (+10 % de XP) en este reto.', 'info');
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
      const autoSangriaActiva = tieneTalento('auto-sangria') && estado.autoSangria;
      if (!autoSangriaActiva) return;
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

  /* ============ Ejercicios aleatorios (variantes) ============ */

  function nuevaSemilla() {
    return Math.floor(Math.random() * 0x7FFFFFFF) + 1;
  }

  function claveEjercicio(nivelId, semilla) {
    return `${nivelId}:${semilla}`;
  }

  function semillaDeNivel(nivel) {
    let semilla = estado.variantes[nivel.id];
    if (!Number.isInteger(semilla) || semilla <= 0) {
      semilla = nuevaSemilla();
      estado.variantes[nivel.id] = semilla;
    }
    return semilla;
  }

  function rotarVariante(nivelId) {
    let semilla = nuevaSemilla();
    while (semilla === estado.variantes[nivelId]) semilla = nuevaSemilla();
    estado.variantes[nivelId] = semilla;
    delete estado.codigos[nivelId];
    guardar();
  }

  function pedirOtroEjercicio() {
    const nivel = nivelActual();
    rotarVariante(nivel.id);
    cargarNivel(nivel.id);
    mostrarEstado('Nuevo ejercicio aleatorio cargado. ¡A por él!', 'info');
    el.editor.focus();
  }

  /* ============ Render del jugador ============ */

  function renderJugador() {
    const nivel = nivelJugador();
    const titulo = P.tituloDeNivel(nivel);
    const xpActual = P.xpParaNivel(nivel);
    const xpSiguiente = P.xpParaNivel(nivel + 1);

    el.jugadorRango.textContent = titulo;
    el.jugadorNivel.textContent = `Nivel ${nivel}`;

    const porcentaje = Math.min(100, Math.max(0, ((estado.xp - xpActual) / (xpSiguiente - xpActual)) * 100));
    el.xpRelleno.style.width = `${porcentaje}%`;

    el.xpBarra.setAttribute('aria-valuemin', String(xpActual));
    el.xpBarra.setAttribute('aria-valuemax', String(xpSiguiente));
    el.xpBarra.setAttribute('aria-valuenow', String(estado.xp));
    el.xpBarra.setAttribute('aria-valuetext', `${estado.xp} XP. Faltan ${xpSiguiente - estado.xp} para el nivel ${nivel + 1}.`);
    el.jugadorXp.textContent = `${estado.xp} XP · faltan ${xpSiguiente - estado.xp} para Nivel ${nivel + 1}`;

    const pestanaTalentos = el.pestanas.find((p) => p.dataset.vista === 'talentos');
    if (pestanaTalentos) {
      const puntos = puntosDisponibles();
      pestanaTalentos.textContent = puntos > 0 ? `Talentos (${puntos})` : 'Talentos';
      pestanaTalentos.classList.toggle('con-puntos', puntos > 0);
    }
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
      boton.addEventListener('click', () => {
        if (nivel.id !== estado.nivelActual && estado.completados.includes(nivel.id)) {
          rotarVariante(nivel.id);
        }
        cargarNivel(nivel.id);
      });
      el.nivelesNav.appendChild(boton);
    }
  }

  /* ============ Chispas (intentos con XP en riesgo) ============ */

  function renderChispas() {
    el.chispas.replaceChildren();
    const texto = document.createElement('span');
    texto.className = 'chispas-texto';
    texto.textContent = chispas > 0 ? 'Chispas' : 'Sin chispas';
    el.chispas.appendChild(texto);

    for (let i = 0; i < chispasMaxSesion; i++) {
      const punto = document.createElement('span');
      punto.className = `chispa-punto${i < chispas ? '' : ' apagada'}`;
      punto.setAttribute('aria-hidden', 'true');
      punto.textContent = '●';
      el.chispas.appendChild(punto);
    }

    const contador = document.createElement('span');
    contador.className = 'chispas-contador';
    contador.textContent = `${chispas}/${chispasMaxSesion}`;
    el.chispas.appendChild(contador);

    el.chispas.classList.toggle('sin-chispas', chispas <= 0);
    el.chispas.setAttribute('aria-label', `Chispas restantes: ${chispas} de ${chispasMaxSesion}`);
    el.botonEjecutar.disabled = chispas <= 0;
    el.botonReintentar.hidden = chispas > 0;
  }

  function iniciarSesionReto() {
    chispasMaxSesion = P.chispasMaximas(estado.talentosComprados);
    chispas = chispasMaxSesion;
    pistasUsadas = 0;
    solucionCargada = false;
    reintentos = 0;
    renderChispas();
  }

  function perderChispa() {
    if (chispas > 0) chispas--;
    renderChispas();
  }

  function sufijoChispas() {
    if (chispas > 0) return ` · Chispas: ${chispas}/${chispasMaxSesion}`;
    return ' · Sin chispas: pulsa «Reintentar» para recuperarlas (la XP de este reto quedará a la mitad).';
  }

  el.botonReintentar.addEventListener('click', () => {
    reintentos++;
    chispas = chispasMaxSesion;
    renderChispas();
    mostrarEstado('Chispas recuperadas. Recuerda: la XP de este reto queda a la mitad por haber reintentado.', 'info');
    el.editor.focus();
  });

  /* ============ Revisor (talento): despistes antes de ejecutar ============ */

  function quitarTextosYComentario(linea) {
    let salida = '';
    let comilla = null;
    for (let i = 0; i < linea.length; i++) {
      const c = linea[i];
      if (comilla) {
        if (c === '\\') { i++; continue; }
        if (c === comilla) comilla = null;
        continue;
      }
      if (c === '"' || c === "'") { comilla = c; salida += ' '; continue; }
      if (c === '#') break;
      salida += c;
    }
    return { codigo: salida, textoAbierto: comilla !== null };
  }

  function revisarDescuidos(codigo) {
    const avisos = [];
    let parentesis = 0;
    String(codigo).split('\n').forEach((original, indice) => {
      const n = indice + 1;
      if (/^[ \t]*\t/.test(original)) {
        avisos.push(`línea ${n}: usa espacios en vez de tabulador para la sangría`);
      }
      const { codigo: limpia, textoAbierto } = quitarTextosYComentario(original);
      if (textoAbierto) avisos.push(`línea ${n}: parece que falta cerrar las comillas`);
      for (const c of limpia) {
        if (c === '(' || c === '[') parentesis++;
        if (c === ')' || c === ']') parentesis--;
      }
      const recortada = limpia.trim();
      if (/^(if|elif|while|def|for|else)\b/.test(recortada) && !recortada.endsWith(':')) {
        avisos.push(`línea ${n}: las líneas que empiezan por if, elif, while, def, for o else deben terminar en «:»`);
      }
      if (/^(if|elif|while)\b/.test(recortada)) {
        const resto = recortada.replace(/^(if|elif|while)\b/, '');
        if (/(^|[^=!<>])=(?!=)/.test(resto)) {
          avisos.push(`línea ${n}: en una condición la igualdad se escribe con «==», no con «=»`);
        }
      }
    });
    if (parentesis !== 0) {
      avisos.push('los paréntesis o corchetes no están equilibrados (sobra uno o falta cerrarlo)');
    }
    return avisos;
  }

  /* ============ Consola y estados ============ */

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

  /* ============ Resultado del reto ============ */

  function ocultarResultado() {
    el.resultado.hidden = true;
    el.resultado.replaceChildren();
    el.resultado.className = 'resultado';
  }

  function mostrarResultado(datos) {
    const { nivel, nuevoNivel, recompensa, xpGanada, mismoCodigo, mejorXP, puntosGanados, nivelDespues } = datos;
    el.resultado.replaceChildren();
    el.resultado.className = 'resultado';

    const titulo = document.createElement('p');
    titulo.className = 'resultado-titulo';
    if (nuevoNivel) titulo.textContent = '¡Nivel completado!';
    else if (xpGanada > 0) titulo.textContent = '¡Objetivo cumplido!';
    else titulo.textContent = '¡Correcto, pero sin XP nueva!';
    el.resultado.appendChild(titulo);

    const xp = document.createElement('p');
    xp.className = 'resultado-xp';
    if (xpGanada > 0) {
      xp.textContent = `+${xpGanada} XP acreditada`;
    } else {
      xp.textContent = 'Sin XP nueva: este ejercicio ya te dio XP con este mismo código';
    }
    el.resultado.appendChild(xp);

    const marca = document.createElement('p');
    marca.className = 'resultado-detalle';
    marca.textContent = `Recompensa de esta ronda: ${recompensa.xp} XP · Mejor marca de este ejercicio: ${mejorXP} XP`;
    el.resultado.appendChild(marca);

    const detalle = document.createElement('p');
    detalle.className = 'resultado-detalle';
    detalle.textContent = recompensa.detalle;
    el.resultado.appendChild(detalle);

    if (mismoCodigo) {
      const nota = document.createElement('p');
      nota.className = 'resultado-detalle';
      nota.textContent = 'Para volver a ganar XP en este mismo ejercicio cambia tu código (y que siga siendo correcto), o pulsa «Otro ejercicio» para recibir una variante nueva del mismo nivel.';
      el.resultado.appendChild(nota);
    }

    if (nuevoNivel) {
      const concepto = document.createElement('p');
      concepto.textContent = `Concepto dominado: ${nivel.concepto}.`;
      el.resultado.appendChild(concepto);
    }

    if (puntosGanados > 0) {
      const subida = document.createElement('p');
      subida.className = 'resultado-subida';
      subida.textContent = `¡Subes a Nivel ${nivelDespues} de jugador (${P.tituloDeNivel(nivelDespues)})! +${puntosGanados} ${puntosGanados === 1 ? 'punto' : 'puntos'} de talento para gastar en la pestaña Talentos.`;
      el.resultado.appendChild(subida);
    }

    const botones = document.createElement('div');
    botones.className = 'resultado-botones';

    const botonOtro = document.createElement('button');
    botonOtro.type = 'button';
    botonOtro.className = 'boton boton-secundario';
    botonOtro.textContent = 'Otro ejercicio de este nivel';
    botonOtro.addEventListener('click', () => {
      mostrarVista('jugar');
      pedirOtroEjercicio();
    });
    botones.appendChild(botonOtro);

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
      botones.appendChild(boton);
    } else {
      const final = document.createElement('p');
      final.textContent = '¡Has completado la pre-alfa! Muy pronto: el modo granja y más retos.';
      botones.appendChild(final);
    }
    el.resultado.appendChild(botones);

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
    const semilla = semillaDeNivel(nivel);
    varianteActual = nivel.generar(semilla);
    guardar();

    pistasMostradas = 0;
    el.listaPistas.replaceChildren();
    el.botonPista.disabled = false;
    el.botonPista.textContent = 'Ver pista';

    el.misionNumero.textContent = `Nivel ${nivel.id} de ${window.NIVELES.length} · ejercicio ${(semilla % 9000) + 1000}`;
    el.misionTitulo.textContent = nivel.titulo;
    el.misionEtiqueta.textContent = nivel.etiqueta;
    el.misionConcepto.textContent = nivel.concepto;
    el.misionHistoria.textContent = varianteActual.historia;
    el.misionObjetivo.textContent = varianteActual.objetivoTexto;

    const tieneEsperado = Array.isArray(varianteActual.esperado) && varianteActual.esperado.length > 0;
    el.misionEsperado.hidden = !tieneEsperado;
    el.misionEsperadoCodigo.textContent = tieneEsperado ? varianteActual.esperado.join('\n') : '';

    lineaError = null;
    const codigoGuardado = estado.codigos[nivel.id];
    el.editor.value = typeof codigoGuardado === 'string' ? codigoGuardado : varianteActual.codigoInicial;
    refrescarEditor();

    limpiarConsola();
    ocultarResultado();
    limpiarEstado();
    mostrarPantallaVacia(PLANTILLA_VACIA, 'vacio');
    iniciarSesionReto();
    renderNivelesNav();
    renderSangria();
    renderGuia();
    renderJugador();
  }

  /* ============ Pistas (con talento «Cuaderno») ============ */

  function pistasDelNivel(nivel) {
    const lista = varianteActual.pistas.map((pista) => ({ ...pista }));
    if (tieneTalento('cuaderno')) {
      lista.push({
        texto: `Consejo del Cuaderno: ${(nivel.explicacion || [])[0] || 'Repasa la lección en la Guía.'}`,
        codigo: varianteActual.ejemplo,
      });
    }
    return lista;
  }

  el.botonPista.addEventListener('click', () => {
    const nivel = nivelActual();
    const pistas = pistasDelNivel(nivel);
    if (pistasMostradas >= pistas.length) return;
    const pista = pistas[pistasMostradas];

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
    const originales = varianteActual.pistas.length;
    if (pistasMostradas < originales) {
      pistasUsadas++;
      mostrarEstado(`Pista ${pistasMostradas + 1} de ${originales} revelada. Ojo: usar pistas quita el bonus «sin pistas» (+10 % de XP) en este ejercicio.`, 'info');
    } else {
      mostrarEstado('Consejo del Cuaderno revelado (no cuenta como pista para el bonus de XP).', 'info');
    }
    pistasMostradas++;
    if (pistasMostradas >= pistas.length) {
      el.botonPista.disabled = true;
      el.botonPista.textContent = 'Sin más pistas';
    }
  });

  /* ============ Recompensa y ejecución ============ */

  function calcularRecompensa(nivel) {
    return P.calcularRecompensa({
      base: nivel.xp,
      rama: nivel.rama,
      chispas,
      chispasMax: chispasMaxSesion,
      pistasUsadas,
      solucionCargada,
      reintentos,
      talentos: estado.talentosComprados,
    });
  }

  function completarNivel(nivel, variante, recompensa, codigo) {
    const clave = claveEjercicio(nivel.id, variante.semilla);
    const registro = estado.ejercicios[clave] || null;
    const entrega = P.registrarSolucion(registro, codigo, recompensa.xp);
    estado.ejercicios[clave] = entrega.nuevoRegistro;

    const nivelAntes = nivelJugador();
    const nuevoNivel = !estado.completados.includes(nivel.id);
    if (nuevoNivel) estado.completados.push(nivel.id);
    estado.xp += entrega.xpGanada;
    guardar();

    const nivelDespues = nivelJugador();
    const puntosGanados = nivelDespues - nivelAntes;

    renderJugador();
    renderNivelesNav();
    renderSangria();
    renderTalentos();
    renderGuia();
    mostrarResultado({
      nivel,
      variante,
      nuevoNivel,
      recompensa,
      xpGanada: entrega.xpGanada,
      mismoCodigo: entrega.mismoCodigo,
      mejorXP: entrega.mejorXP,
      puntosGanados,
      nivelDespues,
    });
    return { nuevoNivel, xpGanada: entrega.xpGanada, mismoCodigo: entrega.mismoCodigo, mejorXP: entrega.mejorXP, puntosGanados };
  }

  function ejecutarCodigo() {
    const nivel = nivelActual();
    if (chispas <= 0) return;

    limpiarConsola();
    ocultarResultado();
    limpiarEstado();

    estado.codigos[nivel.id] = el.editor.value;
    guardar();

    lineaError = null;
    refrescarEditor();

    const codigo = el.editor.value;

    if (tieneTalento('revisor')) {
      const avisos = revisarDescuidos(codigo);
      if (avisos.length) {
        const texto = `El Revisor detectó: ${avisos.join('; ')}.`;
        agregarConsola(texto, 'info');
        mostrarEstado(texto, 'info');
        const coincidencia = avisos[0].match(/^línea (\d+)/);
        if (coincidencia) {
          lineaError = Number(coincidencia[1]);
          refrescarEditor();
        }
        return;
      }
    }

    let resultado;
    try {
      resultado = ejecutar(codigo);
    } catch (error) {
      renderPantalla([], 'error');
      perderChispa();
      const mensaje = formatearError(error);
      agregarConsola(`✖ ${mensaje}`, 'error');
      mostrarEstado(`✖ ${mensaje}${sufijoChispas()}`, 'error');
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
      chequeo = varianteActual.verificar({ lineas, salida: resultado.salida, entorno: resultado.entorno, codigo, ast: resultado.ast });
    } catch (error) {
      chequeo = { ok: false, detalle: 'No pude comprobar el objetivo. Revisa tu código.' };
    }

    if (chequeo.ok) {
      agregarConsola('✔ Objetivo cumplido.', 'exito');
      const recompensa = calcularRecompensa(nivel);
      const info = completarNivel(nivel, varianteActual, recompensa, codigo);
      let aviso;
      if (info.xpGanada > 0) {
        aviso = info.nuevoNivel
          ? `✔ ¡Nivel completado! +${info.xpGanada} XP`
          : `✔ ¡Objetivo cumplido! +${info.xpGanada} XP`;
      } else {
        aviso = '✔ Correcto, pero sin XP nueva: este ejercicio ya te dio XP con este mismo código. Cámbialo o pide «Otro ejercicio».';
      }
      if (info.puntosGanados > 0) {
        aviso += ` ¡Subes a Nivel ${nivelJugador()}! +${info.puntosGanados} ${info.puntosGanados === 1 ? 'punto' : 'puntos'} de talento.`;
      }
      mostrarEstado(aviso, 'exito');
    } else {
      perderChispa();
      const detalle = `${chequeo.detalle || 'revisa el objetivo.'}${sufijoChispas()}`;
      agregarConsola(`Aún no se cumple el objetivo: ${detalle}`, 'info');
      mostrarEstado(`Aún no se cumple el objetivo: ${detalle}`, 'info');
    }
  }

  /* ============ Auto-sangría (talento comprable) ============ */

  function renderSangria() {
    const disponible = tieneTalento('auto-sangria');
    el.botonSangria.hidden = !disponible;
    if (!disponible) return;
    el.botonSangria.textContent = `Auto-sangría: ${estado.autoSangria ? 'activada' : 'desactivada'}`;
    el.botonSangria.setAttribute('aria-pressed', String(estado.autoSangria));
  }

  el.botonSangria.addEventListener('click', () => {
    estado.autoSangria = !estado.autoSangria;
    guardar();
    renderSangria();
    el.editor.focus();
  });

  /* ============ Botones del editor ============ */

  el.botonEjecutar.addEventListener('click', ejecutarCodigo);

  el.botonRestaurar.addEventListener('click', () => {
    const nivel = nivelActual();
    lineaError = null;
    el.editor.value = varianteActual ? varianteActual.codigoInicial : '';
    refrescarEditor();
    delete estado.codigos[nivel.id];
    guardar();
    limpiarConsola();
    ocultarResultado();
    limpiarEstado();
    mostrarPantallaVacia(PLANTILLA_VACIA, 'vacio');
    el.editor.focus();
  });

  /* ============ Talentos: compra y render ============ */

  function comprarTalento(talento) {
    if (tieneTalento(talento.id) || puntosDisponibles() < talento.coste) return;
    estado.talentosComprados.push(talento.id);
    guardar();

    if (talento.id === 'chispa-extra') {
      chispasMaxSesion = P.chispasMaximas(estado.talentosComprados);
      if (chispas > 0) chispas = chispasMaxSesion;
      renderChispas();
    }

    renderJugador();
    renderTalentos();
    renderSangria();
  }

  function renderTalentos() {
    const nivel = nivelJugador();
    el.talentosNivel.textContent = `Nivel ${nivel} · ${P.tituloDeNivel(nivel)}`;
    const puntos = puntosDisponibles();
    el.talentosPuntos.textContent = puntos === 0
      ? 'Sin puntos disponibles (sube de nivel de jugador para ganar más)'
      : `${puntos} ${puntos === 1 ? 'punto disponible' : 'puntos disponibles'}`;

    el.arbol.replaceChildren();
    for (const claveRama of Object.keys(P.RAMAS)) {
      const rama = P.RAMAS[claveRama];
      const seccion = document.createElement('section');
      seccion.className = 'rama';

      const cabecera = document.createElement('div');
      cabecera.className = 'rama-cabecera';
      const tituloRama = document.createElement('h3');
      tituloRama.textContent = rama.nombre;
      const tema = document.createElement('span');
      tema.className = 'rama-tema';
      tema.textContent = rama.tema;
      cabecera.append(tituloRama, tema);
      seccion.appendChild(cabecera);

      const lista = document.createElement('div');
      lista.className = 'rama-talentos';

      for (const talento of P.TALENTOS.filter((t) => t.rama === claveRama)) {
        const comprado = tieneTalento(talento.id);
        const tarjeta = document.createElement('article');
        tarjeta.className = `talento${comprado ? ' comprado' : ''}`;

        const cab = document.createElement('div');
        cab.className = 'talento-cabecera';
        const runa = document.createElement('span');
        runa.className = 'talento-runa';
        runa.setAttribute('aria-hidden', 'true');
        runa.textContent = talento.runa;
        const textos = document.createElement('div');
        const estadoTexto = document.createElement('p');
        estadoTexto.className = 'talento-estado';
        estadoTexto.textContent = comprado ? 'Comprado' : 'Disponible';
        const nombre = document.createElement('h4');
        nombre.className = 'talento-nombre';
        nombre.textContent = talento.nombre;
        textos.append(estadoTexto, nombre);
        cab.append(runa, textos);

        const descripcion = document.createElement('p');
        descripcion.className = 'talento-descripcion';
        descripcion.textContent = talento.descripcion;

        const pie = document.createElement('div');
        pie.className = 'talento-pie';
        const coste = document.createElement('span');
        coste.className = 'talento-coste';
        coste.textContent = `${talento.coste} ${talento.coste === 1 ? 'punto' : 'puntos'}`;
        pie.appendChild(coste);

        if (!comprado) {
          const boton = document.createElement('button');
          boton.type = 'button';
          boton.className = 'boton boton-primario boton-pequeno';
          const puede = puntos >= talento.coste;
          boton.disabled = !puede;
          boton.textContent = puede
            ? `Comprar (${talento.coste} ${talento.coste === 1 ? 'pto' : 'ptos'})`
            : 'Faltan puntos';
          boton.addEventListener('click', () => comprarTalento(talento));
          pie.appendChild(boton);
        }

        tarjeta.append(cab, descripcion, pie);
        lista.appendChild(tarjeta);
      }

      seccion.appendChild(lista);
      el.arbol.appendChild(seccion);
    }
  }

  /* ============ Guía del aprendiz ============ */

  function renderExplicacion(contenedorTexto, contenedorEjemplo, nivel, ejemploCodigo) {
    contenedorTexto.replaceChildren();
    for (const parrafo of nivel.explicacion || []) {
      const p = document.createElement('p');
      p.textContent = parrafo;
      contenedorTexto.appendChild(p);
    }
    if (ejemploCodigo) {
      contenedorEjemplo.innerHTML = resaltarCodigo(ejemploCodigo);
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
    renderExplicacion(el.guiaActualCuerpo, el.guiaActualEjemplo, nivel, varianteActual ? varianteActual.ejemplo : '');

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
      renderExplicacion(cuerpo, ejemplo, otra, otra.generar(1).ejemplo);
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

    el.botonVariante.addEventListener('click', pedirOtroEjercicio);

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
