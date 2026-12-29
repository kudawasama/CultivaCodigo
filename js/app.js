/*
 * CultivaCódigo — Controlador de la interfaz (pre-alfa).
 * Estado único → render de jugador, misión, mundo, consola, talentos.
 */
(function () {
  'use strict';

  const { ejecutar, crearHechizo } = window.Interpreter;

  const $ = (id) => document.getElementById(id);

  const el = {
    jugadorRango: $('jugador-rango'),
    jugadorNivel: $('jugador-nivel'),
    xpBarra: $('xp-barra'),
    xpRelleno: $('xp-relleno'),
    jugadorXp: $('jugador-xp'),
    pestanas: Array.from(document.querySelectorAll('.pestana')),
    vistaJugar: $('vista-jugar'),
    vistaTalentos: $('vista-talentos'),
    misionNumero: $('mision-numero'),
    nivelesNav: $('niveles-nav'),
    misionTitulo: $('mision-titulo'),
    misionEtiqueta: $('mision-etiqueta'),
    misionConcepto: $('mision-concepto'),
    misionHistoria: $('mision-historia'),
    misionObjetivo: $('mision-objetivo'),
    misionNota: $('mision-nota'),
    botonPista: $('boton-pista'),
    listaPistas: $('lista-pistas'),
    editor: $('editor'),
    editorResaltado: $('editor-resaltado-codigo'),
    botonEjecutar: $('boton-ejecutar'),
    botonRestaurar: $('boton-restaurar'),
    botonSangria: $('boton-sangria'),
    estadoEjecucion: $('estado-ejecucion'),
    consola: $('consola'),
    mundo: $('mundo'),
    mundoMeta: $('mundo-meta'),
    mundoResumen: $('mundo-resumen'),
    resultado: $('resultado'),
    arbol: $('arbol'),
  };

  let estado = window.Progreso.cargar();
  let mundoVisible = null;
  let pistasMostradas = 0;
  let temporizadorGuardado = null;
  let temporizadorRedibujo = null;

  const totalXP = window.NIVELES.reduce((suma, nivel) => suma + nivel.xp, 0);

  /* ============ Resaltado de sintaxis ============ */

  const CLAVES_RESALTADO = new Set([
    'def', 'if', 'elif', 'else', 'for', 'in', 'while', 'return', 'break', 'continue',
    'pass', 'and', 'or', 'not', 'True', 'False', 'None',
  ]);
  const HECHIZOS_RESALTADO = new Set([
    'poner', 'estado', 'pasar_turno', 'cosechar', 'print', 'range', 'len', 'str', 'int',
  ]);

  function escaparHTML(texto) {
    return texto.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function resaltarCodigo(codigo) {
    const patron = /#[^\n]*|"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?|[\p{L}_][\p{L}\p{N}_]*|\d+(?:\.\d+)?|[ \t]+|\n|./gu;
    let html = '';
    let palabraAnterior = '';
    let coincidencia;

    while ((coincidencia = patron.exec(codigo)) !== null) {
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
          while (j < codigo.length && (codigo[j] === ' ' || codigo[j] === '\t')) j++;
          if (codigo[j] === '(') clase = 'tok-hechizo';
        }
        palabraAnterior = token;
        html += clase ? `<span class="${clase}">${escaparHTML(token)}</span>` : escaparHTML(token);
        continue;
      }

      if (token === ' ' || token === '\t' || token === '\n') {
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

  /* ============ Editor (altura automática + capa resaltada) ============ */

  function ajustarAlturaEditor() {
    el.editor.style.height = 'auto';
    el.editor.style.height = `${el.editor.scrollHeight + 2}px`;
  }

  function refrescarEditor() {
    ajustarAlturaEditor();
    el.editorResaltado.innerHTML = `${resaltarCodigo(el.editor.value)}\n`;
  }

  function insertarEnEditor(texto) {
    const inicio = el.editor.selectionStart;
    const fin = el.editor.selectionEnd;
    el.editor.setRangeText(texto, inicio, fin, 'end');
    el.editor.dispatchEvent(new Event('input', { bubbles: true }));
  }

  /** Inserta un bloque de código en su propia línea (usado por las pistas). */
  function insertarCodigoEnEditor(codigo) {
    const valor = el.editor.value;
    const inicio = el.editor.selectionStart;
    const fin = el.editor.selectionEnd;
    const prefijo = inicio > 0 && valor[inicio - 1] !== '\n' ? '\n' : '';
    const sufijo = fin < valor.length && valor[fin] !== '\n' ? '\n' : '';
    el.editor.setRangeText(`${prefijo}${codigo}${sufijo}`, inicio, fin, 'end');
    el.editor.dispatchEvent(new Event('input', { bubbles: true }));
    el.editor.focus();
    mostrarEstado('Código insertado. Pulsa «Ejecutar» (o Ctrl+Enter) para probarlo.', 'info');
  }

  el.editor.addEventListener('keydown', (evento) => {
    if ((evento.ctrlKey || evento.metaKey) && evento.key === 'Enter') {
      evento.preventDefault();
      ejecutarCodigo();
      return;
    }
    if (evento.key === 'Tab') {
      evento.preventDefault();
      insertarEnEditor('    ');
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

  function mundoInicial(nivel) {
    return new window.Mundo({ cols: 6, rows: 6, bloques: nivel.bloques || [] });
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

  /* ============ Mundo ============ */

  function pintarMundo(mundo, nivel) {
    mundoVisible = mundo;
    window.dibujarMundo(el.mundo, mundo, nivel.resaltar || []);
    el.mundoMeta.textContent = `Turno ${mundo.turnos} · Frutos cosechados: ${mundo.cosechados}`;

    const conteo = {};
    for (let y = 0; y < mundo.rows; y++) {
      for (let x = 0; x < mundo.cols; x++) {
        const tipo = mundo.grid[y][x];
        conteo[tipo] = (conteo[tipo] || 0) + 1;
      }
    }
    const partes = window.TIPOS_MUNDO
      .filter((tipo) => conteo[tipo])
      .map((tipo) => `${conteo[tipo]} de ${tipo === 'vacio' ? 'vacío' : tipo}`);
    el.mundoResumen.textContent = `Mundo de ${mundo.cols} por ${mundo.rows}. ${partes.join(', ')}. Turno ${mundo.turnos}.`;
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
      final.textContent = '¡Has completado la pre-alfa! Muy pronto: clases, listas y más cultivos.';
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
    el.misionNota.textContent = nivel.nota || '';
    el.misionNota.hidden = !nivel.nota;

    const codigoGuardado = estado.codigos[nivel.id];
    el.editor.value = typeof codigoGuardado === 'string' ? codigoGuardado : nivel.codigoInicial;
    refrescarEditor();

    limpiarConsola();
    ocultarResultado();
    limpiarEstado();
    renderNivelesNav();
    renderSangria();
    pintarMundo(mundoInicial(nivel), nivel);
    renderJugador();
  }

  /* ============ Ejecución ============ */

  function crearBuiltinsMundo(mundo) {
    return {
      poner: crearHechizo('poner', 3, (args) => {
        mundo.poner(args[0], args[1], args[2]);
        return null;
      }),
      estado: crearHechizo('estado', 2, (args) => mundo.estado(args[0], args[1])),
      pasar_turno: crearHechizo('pasar_turno', 0, () => {
        mundo.pasarTurno();
        return null;
      }),
      cosechar: crearHechizo('cosechar', 2, (args) => mundo.cosechar(args[0], args[1])),
    };
  }

  function ejecutarCodigo() {
    const nivel = nivelActual();
    limpiarConsola();
    ocultarResultado();

    estado.codigos[nivel.id] = el.editor.value;
    guardar();

    limpiarEstado();
    const mundo = mundoInicial(nivel);
    let resultado;
    try {
      resultado = ejecutar(el.editor.value, { builtins: crearBuiltinsMundo(mundo) });
    } catch (error) {
      pintarMundo(mundoInicial(nivel), nivel);
      mostrarError(error);
      return;
    }

    for (const linea of resultado.salida) agregarConsola(linea, 'salida');
    pintarMundo(mundo, nivel);

    let chequeo;
    try {
      chequeo = nivel.verificar(mundo, resultado.entorno);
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
      const detalle = chequeo.detalle || 'revisa las celdas marcadas.';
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
    el.editor.value = nivel.codigoInicial;
    refrescarEditor();
    delete estado.codigos[nivel.id];
    guardar();
    limpiarConsola();
    ocultarResultado();
    limpiarEstado();
    pintarMundo(mundoInicial(nivel), nivel);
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
      boton.textContent = 'Insertar en el editor';
      boton.setAttribute('aria-label', 'Insertar este código en el editor');
      boton.addEventListener('click', () => insertarCodigoEnEditor(pista.codigo));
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

  /* ============ Pestañas ============ */

  function mostrarVista(nombre) {
    for (const pestana of el.pestanas) {
      const activa = pestana.dataset.vista === nombre;
      pestana.classList.toggle('activa', activa);
      pestana.setAttribute('aria-selected', String(activa));
      pestana.tabIndex = activa ? 0 : -1;
    }
    el.vistaJugar.hidden = nombre !== 'jugar';
    el.vistaTalentos.hidden = nombre !== 'talentos';

    if (nombre === 'jugar' && mundoVisible) {
      pintarMundo(mundoVisible, nivelActual());
      refrescarEditor();
    }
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

    window.addEventListener('resize', () => {
      if (temporizadorRedibujo) clearTimeout(temporizadorRedibujo);
      temporizadorRedibujo = setTimeout(() => {
        if (!el.vistaJugar.hidden) {
          if (mundoVisible) pintarMundo(mundoVisible, nivelActual());
          ajustarAlturaEditor();
        }
      }, 150);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciar);
  } else {
    iniciar();
  }
})();
