/*
 * CultivaCódigo — Controlador de la interfaz (pre-alfa).
 * Progresión: nivel de jugador por XP (curva propia), puntos de talento,
 * chispas por reto con XP en riesgo, talentos únicos y compra en árbol.
 */
(function () {
  'use strict';

  const { ejecutar, normalizarSalida, crearHechizo } = window.Interpreter;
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
    botonEjecutarFlotante: $('boton-ejecutar-flotante'),
    botonRestaurar: $('boton-restaurar'),
    botonSangria: $('boton-sangria'),
    estadoEjecucion: $('estado-ejecucion'),
    pantallaTitulo: $('pantalla-titulo'),
    pantalla: $('pantalla'),
    pantallaMeta: $('pantalla-meta'),
    canvasGranja: $('granja'),
    botonModoFundamentos: $('modo-fundamentos'),
    botonModoGranja: $('modo-granja'),
    botonSonido: $('boton-sonido'),
    botonTema: $('boton-tema'),
    autocompletar: $('autocompletar'),
    mascota: $('mascota'),
    mascotaDicho: $('mascota-dicho'),
    vistaMapa: $('vista-mapa'),
    mapaContenedor: $('mapa-contenedor'),
    insigniasContenedor: $('insignias'),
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
  let varianteActual = null;
  let granjaActual = null;
  let mundoGranjaVisible = null;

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

  /* ============ Editor: carga de código y guardado ============ */

  function idEjercicioActual() {
    if (estado.modo === 'granja' && granjaActual) return granjaActual.id;
    return nivelActual().id;
  }

  function codigoInicialActual() {
    if (estado.modo === 'granja' && granjaActual) return granjaActual.codigoInicial;
    return varianteActual ? varianteActual.codigoInicial : '';
  }

  function alEscribirEditor(valor) {
    if (temporizadorGuardado) clearTimeout(temporizadorGuardado);
    temporizadorGuardado = setTimeout(() => {
      estado.codigos[idEjercicioActual()] = valor;
      guardar();
    }, 350);
  }

  function cargarCodigoEnEditor(codigo) {
    solucionCargada = true;
    CultivaEditor.ponerValor(codigo);
    estado.codigos[idEjercicioActual()] = codigo;
    guardar();
    CultivaEditor.enfocar();
    CultivaEditor.seleccionarFinal();
    mostrarEstado('Código cargado en el editor. Pulsa «Ejecutar» (o Ctrl+Enter) para probarlo. Ojo: cargar la solución quita el bonus «sin cargar solución» (+10 % de XP) en este reto.', 'info');
  }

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
    if (window.CultivaAuth) window.CultivaAuth.guardarProgreso(estado);
  }

  /* ============ Cuenta / sincronización ============ */

  function recargarTrasSesion() {
    if (!estaDesbloqueado(estado.nivelActual)) estado.nivelActual = 1;
    renderJugador();
    renderTalentos();
    if (estado.modo === 'granja' && granjaLista().length) {
      let id = estado.granja.actualId;
      if (!granjaPorId(id) || !granjaDesbloqueada(id)) id = granjaLista()[0].id;
      estado.granja.actualId = id;
      cargarGranja(id);
    } else {
      estado.modo = 'fundamentos';
      cargarNivel(estado.nivelActual);
    }

    if (el.botonModoFundamentos) el.botonModoFundamentos.addEventListener('click', () => cambiarModo('fundamentos'));
    if (el.botonModoGranja) el.botonModoGranja.addEventListener('click', () => cambiarModo('granja'));
  }

  /** Decide si se aplica el progreso remoto o se sube el local (gana el de más XP). */
  function aplicarSesionIniciada(progresoRemoto) {
    const remoto = progresoRemoto ? window.Progreso.normalizar(progresoRemoto) : null;
    const tieneDatos = remoto && (remoto.xp > 0 || remoto.completados.length > 0);
    if (tieneDatos && remoto.xp >= estado.xp) {
      estado = remoto;
      window.Progreso.guardar(estado);
      recargarTrasSesion();
      mostrarEstado('Sesión iniciada: se cargó tu progreso del servidor.', 'exito');
    } else {
      guardar();
      window.CultivaAuth.guardarProgreso(estado);
      mostrarEstado('Sesión iniciada: tu progreso local se sincroniza con el servidor.', 'exito');
    }
  }

  function aplicarSesionCerrada() {
    mostrarEstado('Sesión cerrada. Sigues jugando en modo local.', 'info');
  }

  function alSincronizar(resultado, mensaje) {
    if (resultado === 'error') {
      mostrarEstado(`Sin conexión con el servidor (${mensaje || 'error'}). Tu progreso queda guardado en este dispositivo.`, 'info');
    }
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
    if (estado.modo === 'granja' && granjaActual) {
      rotarVariante(granjaActual.id);
      cargarGranja(granjaActual.id);
      mostrarEstado('Nuevo reto aleatorio de la granja cargado. ¡A por él!', 'info');
      mensajeMascota('Otro reto nuevo: ¡a por él!', 'feliz');
      CultivaEditor.enfocar();
      return;
    }
    const nivel = nivelActual();
    rotarVariante(nivel.id);
    cargarNivel(nivel.id);
    mostrarEstado('Nuevo ejercicio aleatorio cargado. ¡A por él!', 'info');
    mensajeMascota('Otro reto nuevo: ¡a por él!', 'feliz');
    CultivaEditor.enfocar();
  }

  /* ============ Sonido, insignias y mapa ============ */

  function sonar(nombre) {
    if (window.CultivaSonido) window.CultivaSonido.sonar(nombre);
  }

  function aplicarTema() {
    const claro = estado.tema === 'claro';
    if (claro) document.documentElement.dataset.theme = 'light';
    else delete document.documentElement.dataset.theme;
    if (el.botonTema) {
      el.botonTema.textContent = claro ? 'Tema: claro' : 'Tema: oscuro';
      el.botonTema.setAttribute('aria-pressed', String(claro));
    }
    const metaTema = document.querySelector('meta[name="theme-color"]');
    if (metaTema) metaTema.setAttribute('content', claro ? '#f4eee2' : '#17120f');
    if (estado.modo === 'granja' && granjaActual && mundoGranjaVisible) {
      pintarGranja(mundoGranjaVisible, granjaActual);
    }
  }

  function mensajeMascota(texto, animo) {
    if (!el.mascota || !el.mascotaDicho) return;
    el.mascotaDicho.textContent = texto;
    el.mascota.dataset.animo = animo || 'feliz';
  }

  function renderSonido() {
    if (!el.botonSonido) return;
    const activo = estado.sonido !== false;
    el.botonSonido.textContent = activo ? 'Sonido: sí' : 'Sonido: no';
    el.botonSonido.setAttribute('aria-pressed', String(activo));
    if (window.CultivaSonido) window.CultivaSonido.activar(activo);
  }

  function reclamarInsignias() {
    if (!window.CultivaInsignias) return [];
    estado.insignias = Array.isArray(estado.insignias) ? estado.insignias : [];
    const nuevas = window.CultivaInsignias.evaluar(estado);
    if (nuevas.length) {
      estado.insignias = Array.from(new Set([...estado.insignias, ...nuevas]));
      guardar();
      renderInsignias();
      sonar('insignia');
    }
    return nuevas;
  }

  function renderInsignias() {
    if (el.insigniasContenedor && window.CultivaInsignias) {
      window.CultivaInsignias.render(el.insigniasContenedor, estado);
    }
  }

  function renderMapa() {
    if (!el.mapaContenedor || !window.CultivaMapa) return;
    window.CultivaMapa.render(el.mapaContenedor, {
      modo: estado.modo,
      estado,
      niveles: window.NIVELES,
      granja: window.GRANJA_NIVELES || [],
      estaDesbloqueado,
      granjaDesbloqueada,
      alElegir: (modo, id) => {
        mostrarVista('jugar');
        if (modo === 'granja') {
          if (estado.modo !== 'granja') cambiarModo('granja');
          if (granjaDesbloqueada(id)) cargarGranja(id);
        } else {
          if (estado.modo !== 'fundamentos') cambiarModo('fundamentos');
          cargarNivel(id);
        }
      },
    });
  }

  if (el.botonSonido) {
    el.botonSonido.addEventListener('click', () => {
      estado.sonido = estado.sonido === false;
      guardar();
      renderSonido();
      if (estado.sonido !== false) sonar('talento');
    });
  }

  if (el.botonTema) {
    el.botonTema.addEventListener('click', () => {
      estado.tema = estado.tema === 'claro' ? 'oscuro' : 'claro';
      guardar();
      aplicarTema();
      sonar('talento');
    });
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
    if (el.botonEjecutarFlotante) el.botonEjecutarFlotante.disabled = chispas <= 0;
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
    CultivaEditor.enfocar();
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

  /* ============ Estados y mensajes ============ */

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

  function construirResultado(datos, config) {
    const { nivel, nuevoNivel, recompensa, xpGanada, mismoCodigo, mejorXP, puntosGanados, nivelDespues } = datos;
    el.resultado.replaceChildren();
    el.resultado.className = 'resultado';

    const titulo = document.createElement('p');
    titulo.className = 'resultado-titulo';
    if (nuevoNivel) titulo.textContent = config.tituloNuevo || '¡Nivel completado!';
    else if (xpGanada > 0) titulo.textContent = '¡Objetivo cumplido!';
    else titulo.textContent = '¡Correcto, pero sin XP nueva!';
    el.resultado.appendChild(titulo);

    const xp = document.createElement('p');
    xp.className = 'resultado-xp';
    if (xpGanada > 0) xp.textContent = `+${xpGanada} XP acreditada`;
    else xp.textContent = 'Sin XP nueva: este ejercicio ya te dio XP con este mismo código';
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
      nota.textContent = config.notaMismoCodigo || 'Para volver a ganar XP en este mismo ejercicio cambia tu código (y que siga siendo correcto), o pulsa «Otro ejercicio» para recibir una variante nueva del mismo nivel.';
      el.resultado.appendChild(nota);
    }

    if (nuevoNivel) {
      const concepto = document.createElement('p');
      concepto.textContent = `Concepto dominado: ${nivel.concepto}.`;
      el.resultado.appendChild(concepto);
    }

    if (datos.insigniasNuevas && datos.insigniasNuevas.length) {
      const nombres = datos.insigniasNuevas.map((id) => {
        const def = window.CultivaInsignias && window.CultivaInsignias.definicion(id);
        return def ? def.nombre : id;
      }).join(', ');
      const linea = document.createElement('p');
      linea.className = 'resultado-subida';
      linea.textContent = `Insignia${datos.insigniasNuevas.length > 1 ? 's' : ''} desbloqueada${datos.insigniasNuevas.length > 1 ? 's' : ''}: ${nombres}.`;
      el.resultado.appendChild(linea);
    }

    if (puntosGanados > 0) {
      const subida = document.createElement('p');
      subida.className = 'resultado-subida';
      subida.textContent = `¡Subes a Nivel ${nivelDespues} de jugador (${P.tituloDeNivel(nivelDespues)})! +${puntosGanados} ${puntosGanados === 1 ? 'punto' : 'puntos'} de talento para gastar en la pestaña Talentos.`;
      el.resultado.appendChild(subida);
    }

    const botones = document.createElement('div');
    botones.className = 'resultado-botones';

    if (config.incluirOtroEjercicio) {
      const botonOtro = document.createElement('button');
      botonOtro.type = 'button';
      botonOtro.className = 'boton boton-secundario';
      botonOtro.textContent = estado.modo === 'granja' ? 'Otro reto de la granja' : 'Otro ejercicio de este nivel';
      botonOtro.addEventListener('click', () => {
        mostrarVista('jugar');
        pedirOtroEjercicio();
      });
      botones.appendChild(botonOtro);
    }

    if (config.alHacerClicSiguiente && config.etiquetaSiguiente) {
      const boton = document.createElement('button');
      boton.type = 'button';
      boton.className = 'boton boton-primario';
      boton.textContent = config.etiquetaSiguiente;
      boton.addEventListener('click', config.alHacerClicSiguiente);
      botones.appendChild(boton);
    } else if (config.textoFinal) {
      const final = document.createElement('p');
      final.textContent = config.textoFinal;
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

  function mostrarResultado(datos) {
    const siguiente = nivelPorId(datos.nivel.id + 1);
    construirResultado(datos, {
      incluirOtroEjercicio: true,
      etiquetaSiguiente: siguiente ? `Siguiente nivel: ${siguiente.titulo} →` : null,
      alHacerClicSiguiente: siguiente ? () => { mostrarVista('jugar'); cargarNivel(siguiente.id); } : null,
      textoFinal: siguiente ? null : '¡Has completado los retos de Fundamentos! Prueba el modo Granja o repite ejercicios con «Otro ejercicio».',
    });
  }

  function mostrarResultadoGranja(datos) {
    const lista = granjaLista();
    const indice = lista.findIndex((g) => g.id === datos.nivel.id);
    const siguiente = indice >= 0 ? lista[indice + 1] : null;
    construirResultado(datos, {
      incluirOtroEjercicio: true,
      tituloNuevo: '¡Reto completado!',
      notaMismoCodigo: 'Para volver a ganar XP en este reto cambia tu código (y que siga siendo correcto) o pide «Otro reto de la granja».',
      etiquetaSiguiente: siguiente ? `Siguiente reto de la granja: ${siguiente.titulo} →` : null,
      alHacerClicSiguiente: siguiente ? () => { mostrarVista('jugar'); cargarGranja(siguiente.id); } : null,
      textoFinal: siguiente ? null : '¡Has completado el modo Granja! El oráculo te nombra Granjero del Código.',
    });
  }

  /* ============ Modo granja ============ */

  function granjaLista() {
    return window.GRANJA_NIVELES || [];
  }

  function granjaPorId(id) {
    return granjaLista().find((g) => g.id === id) || null;
  }

  function granjaDesbloqueada(id) {
    const lista = granjaLista();
    const indice = lista.findIndex((g) => g.id === id);
    if (indice <= 0) return indice === 0;
    return estado.granja.completados.includes(lista[indice - 1].id);
  }

  function mundoDeGranja(ejercicio) {
    return new window.Mundo({ cols: ejercicio.cols || 6, rows: ejercicio.rows || 6, bloques: ejercicio.bloques || [] });
  }

  function crearBuiltinsGranja(mundo) {
    return {
      poner: crearHechizo('poner', 3, (args) => { mundo.poner(args[0], args[1], args[2]); return null; }),
      estado: crearHechizo('estado', 2, (args) => mundo.estado(args[0], args[1])),
      pasar_turno: crearHechizo('pasar_turno', 0, () => { mundo.pasarTurno(); return null; }),
      cosechar: crearHechizo('cosechar', 2, (args) => mundo.cosechar(args[0], args[1])),
    };
  }

  function renderGranjaNav() {
    el.nivelesNav.replaceChildren();
    granjaLista().forEach((ejercicio, indice) => {
      const boton = document.createElement('button');
      boton.type = 'button';
      const completado = estado.granja.completados.includes(ejercicio.id);
      const actual = estado.granja.actualId === ejercicio.id;
      boton.className = 'nivel-pildora';
      if (completado) boton.classList.add('completada');
      if (actual) boton.classList.add('actual');
      boton.textContent = completado ? `${indice + 1} ✓` : String(indice + 1);
      boton.disabled = !granjaDesbloqueada(ejercicio.id);
      boton.setAttribute('aria-label', `Granja: reto ${indice + 1}, ${ejercicio.titulo}${completado ? ' (completado)' : ''}`);
      if (actual) boton.setAttribute('aria-current', 'true');
      boton.addEventListener('click', () => {
        if (ejercicio.id !== estado.granja.actualId && estado.granja.completados.includes(ejercicio.id)) {
          rotarVariante(ejercicio.id);
        }
        cargarGranja(ejercicio.id);
      });
      el.nivelesNav.appendChild(boton);
    });
  }

  function renderModo() {
    const esGranja = estado.modo === 'granja';
    if (el.botonModoFundamentos) {
      el.botonModoFundamentos.classList.toggle('activo', !esGranja);
      el.botonModoFundamentos.setAttribute('aria-pressed', String(!esGranja));
    }
    if (el.botonModoGranja) {
      el.botonModoGranja.classList.toggle('activo', esGranja);
      el.botonModoGranja.setAttribute('aria-pressed', String(esGranja));
    }
    if (el.canvasGranja) el.canvasGranja.hidden = !esGranja;
    if (el.pantallaTitulo) el.pantallaTitulo.textContent = esGranja ? 'Tu granja' : 'Tu pantalla';
    if (el.botonVariante) {
      el.botonVariante.hidden = false;
      el.botonVariante.textContent = esGranja ? 'Otro reto de la granja' : 'Otro ejercicio de este nivel';
    }
  }

  function pintarGranja(mundo, ejercicio) {
    mundoGranjaVisible = mundo;
    window.dibujarMundo(el.canvasGranja, mundo, ejercicio.resaltar || [], estado.tema === 'claro' ? 'claro' : 'oscuro');
  }

  function cargarGranja(id) {
    const base = granjaPorId(id);
    if (!base || !granjaDesbloqueada(id)) return;
    estado.granja.actualId = id;
    const semilla = semillaDeNivel(base);
    const variante = base.generar(semilla);
    granjaActual = {
      ...variante,
      id: base.id,
      titulo: base.titulo,
      concepto: base.concepto,
      etiqueta: base.etiqueta,
      explicacion: base.explicacion,
      xp: base.xp,
      rama: base.rama,
      semilla,
    };
    varianteActual = null;
    renderModo();
    guardar();

    pistasMostradas = 0;
    el.listaPistas.replaceChildren();
    el.botonPista.disabled = false;
    el.botonPista.textContent = 'Ver pista';

    const indice = granjaLista().indexOf(base) + 1;
    el.misionNumero.textContent = `Granja · reto ${indice} de ${granjaLista().length} · ejercicio ${(semilla % 9000) + 1000}`;
    el.misionTitulo.textContent = granjaActual.titulo;
    el.misionEtiqueta.textContent = granjaActual.etiqueta;
    el.misionConcepto.textContent = granjaActual.concepto;
    el.misionHistoria.textContent = granjaActual.historia;
    el.misionObjetivo.textContent = granjaActual.objetivoTexto;
    el.misionEsperado.hidden = true;

    const codigoGuardado = estado.codigos[granjaActual.id];
    CultivaEditor.ponerValor(typeof codigoGuardado === 'string' ? codigoGuardado : granjaActual.codigoInicial);

    ocultarResultado();
    limpiarEstado();
    mostrarPantallaVacia('La granja está lista. Pulsa «Ejecutar» para ver el resultado de tu programa.', 'vacio');
    iniciarSesionReto();
    renderModo();
    renderGranjaNav();
    renderSangria();
    renderGuia();
    renderJugador();
    pintarGranja(mundoDeGranja(granjaActual), granjaActual);
  }

  function cambiarModo(modo) {
    if (modo !== 'granja' && modo !== 'fundamentos') return;
    if (estado.modo === modo) return;
    estado.modo = modo;
    guardar();
    renderModo();
    mensajeMascota(modo === 'granja' ? '¡A la granja! Aquí también se programa.' : 'De vuelta a los fundamentos.', 'feliz');
    if (modo === 'granja') {
      let id = estado.granja.actualId;
      if (!granjaPorId(id) || !granjaDesbloqueada(id)) {
        id = granjaLista().length ? granjaLista()[0].id : 101;
        estado.granja.actualId = id;
        guardar();
      }
      cargarGranja(id);
    } else {
      cargarNivel(estado.nivelActual);
    }
  }

  function calcularRecompensaEjercicio(ejercicio) {
    return P.calcularRecompensa({
      base: ejercicio.xp,
      rama: ejercicio.rama,
      chispas,
      chispasMax: chispasMaxSesion,
      pistasUsadas,
      solucionCargada,
      reintentos,
      talentos: estado.talentosComprados,
    });
  }

  function completarGranja(ejercicio, recompensa, codigo) {
    const clave = claveEjercicio(ejercicio.id, ejercicio.semilla || 1);
    const registro = estado.ejercicios[clave] || null;
    const entrega = P.registrarSolucion(registro, codigo, recompensa.xp);
    estado.ejercicios[clave] = entrega.nuevoRegistro;

    const nivelAntes = nivelJugador();
    const nuevoReto = !estado.granja.completados.includes(ejercicio.id);
    if (nuevoReto) estado.granja.completados.push(ejercicio.id);
    estado.xp += entrega.xpGanada;
    guardar();

    const nivelDespues = nivelJugador();
    const puntosGanados = nivelDespues - nivelAntes;

    const insigniasNuevas = reclamarInsignias();

    renderJugador();
    renderGranjaNav();
    renderSangria();
    renderTalentos();
    renderGuia();
    mostrarResultadoGranja({
      nivel: ejercicio,
      nuevoNivel: nuevoReto,
      recompensa,
      xpGanada: entrega.xpGanada,
      mismoCodigo: entrega.mismoCodigo,
      mejorXP: entrega.mejorXP,
      puntosGanados,
      nivelDespues,
      insigniasNuevas,
    });
    return { nuevoReto, xpGanada: entrega.xpGanada, mismoCodigo: entrega.mismoCodigo, puntosGanados };
  }

  function ejecutarGranja() {
    const ejercicio = granjaActual;
    if (!ejercicio || chispas <= 0) return;

    ocultarResultado();
    limpiarEstado();

    estado.codigos[ejercicio.id] = CultivaEditor.valor();
    guardar();
    CultivaEditor.limpiarError();
    const codigo = CultivaEditor.valor();

    if (tieneTalento('revisor')) {
      const avisos = revisarDescuidos(codigo);
      if (avisos.length) {
        const texto = `El Revisor detectó: ${avisos.join('; ')}.`;
        mostrarEstado(texto, 'info');
        const coincidencia = avisos[0].match(/^línea (\d+)/);
        if (coincidencia) CultivaEditor.marcarError(Number(coincidencia[1]));
        return;
      }
    }

    const mundo = mundoDeGranja(ejercicio);
    let resultado;
    try {
      resultado = ejecutar(codigo, { builtins: crearBuiltinsGranja(mundo) });
    } catch (error) {
      pintarGranja(mundoDeGranja(ejercicio), ejercicio);
      renderPantalla([], 'error');
      perderChispa();
      sonar('error');
      mensajeMascota('Casi. Lee el aviso, ajusta el código y vuelve a intentarlo.', 'pensativa');
      const mensaje = formatearError(error);
      mostrarEstado(`✖ ${mensaje}${sufijoChispas()}`, 'error');
      if (error && error.name === 'ProgramError' && error.linea) CultivaEditor.marcarError(error.linea);
      return;
    }

    const lineas = normalizarSalida(resultado.salida);
    renderPantalla(lineas, 'ok');
    pintarGranja(mundo, ejercicio);

    let chequeo;
    try {
      chequeo = ejercicio.verificar({ mundo, lineas, salida: resultado.salida, entorno: resultado.entorno, codigo, ast: resultado.ast });
    } catch (error) {
      chequeo = { ok: false, detalle: 'No pude comprobar la granja. Revisa tu código.' };
    }

    if (chequeo.ok) {
      const recompensa = calcularRecompensaEjercicio(ejercicio);
      const info = completarGranja(ejercicio, recompensa, codigo);
      let aviso;
      if (info.xpGanada > 0) aviso = info.nuevoReto ? `✔ ¡Reto completado! +${info.xpGanada} XP` : `✔ ¡Objetivo cumplido! +${info.xpGanada} XP`;
      else aviso = '✔ Correcto, pero sin XP nueva: este reto ya te dio XP con este mismo código.';
      if (info.puntosGanados > 0) aviso += ` ¡Subes a Nivel ${nivelJugador()}! +${info.puntosGanados} ${info.puntosGanados === 1 ? 'punto' : 'puntos'} de talento.`;
      sonar(info.puntosGanados > 0 ? 'nivel' : 'exito');
      mensajeMascota(info.puntosGanados > 0 ? '¡Subiste de nivel! Se nota que practicas.' : '¡Bien hecho! El código ha brotado.', 'feliz');
      mostrarEstado(aviso, 'exito');
    } else {
      perderChispa();
      sonar('error');
      mensajeMascota('Casi. Lee el aviso, ajusta el código y vuelve a intentarlo.', 'pensativa');
      const detalle = `${chequeo.detalle || 'revisa el objetivo.'}${sufijoChispas()}`;
      mostrarEstado(`Aún no se cumple el objetivo: ${detalle}`, 'info');
    }
  }

  /* ============ Carga de nivel ============ */

  function cargarNivel(id) {
    const nivel = nivelPorId(id);
    if (!nivel || !estaDesbloqueado(id)) return;

    estado.nivelActual = id;
    const semilla = semillaDeNivel(nivel);
    varianteActual = nivel.generar(semilla);
    granjaActual = null;
    renderModo();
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

    const codigoGuardado = estado.codigos[nivel.id];
    CultivaEditor.ponerValor(typeof codigoGuardado === 'string' ? codigoGuardado : varianteActual.codigoInicial);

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

  function pistasDeGranja(ejercicio) {
    const lista = ejercicio.pistas.map((pista) => ({ ...pista }));
    if (tieneTalento('cuaderno')) {
      lista.push({
        texto: `Consejo del Cuaderno: ${(ejercicio.explicacion || [])[0] || 'Repasa la explicación en la Guía.'}`,
        codigo: ejercicio.ejemplo,
      });
    }
    return lista;
  }

  function pistasActuales() {
    if (estado.modo === 'granja' && granjaActual) {
      return { pistas: pistasDeGranja(granjaActual), originales: granjaActual.pistas.length };
    }
    return { pistas: pistasDelNivel(nivelActual()), originales: varianteActual ? varianteActual.pistas.length : 0 };
  }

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
    const { pistas, originales } = pistasActuales();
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
    if (pistasMostradas < originales) {
      pistasUsadas++;
      mostrarEstado(`Pista ${pistasMostradas + 1} de ${originales} revelada. Ojo: usar pistas quita el bonus «sin pistas» (+10 % de XP) en este ejercicio.`, 'info');
    } else {
      mostrarEstado('Consejo del Cuaderno revelado (no cuenta como pista para el bonus de XP).', 'info');
    }
    mensajeMascota('Una pista nunca viene mal: ya sabes por dónde seguir.', 'pensativa');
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

    const insigniasNuevas = reclamarInsignias();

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
      insigniasNuevas,
    });
    return { nuevoNivel, xpGanada: entrega.xpGanada, mismoCodigo: entrega.mismoCodigo, mejorXP: entrega.mejorXP, puntosGanados };
  }

  function ejecutarCodigo() {
    if (estado.modo === 'granja') {
      ejecutarGranja();
      return;
    }
    const nivel = nivelActual();
    if (chispas <= 0) return;

    ocultarResultado();
    limpiarEstado();

    estado.codigos[nivel.id] = CultivaEditor.valor();
    guardar();

    CultivaEditor.limpiarError();

    const codigo = CultivaEditor.valor();

    if (tieneTalento('revisor')) {
      const avisos = revisarDescuidos(codigo);
      if (avisos.length) {
        const texto = `El Revisor detectó: ${avisos.join('; ')}.`;
        mostrarEstado(texto, 'info');
        const coincidencia = avisos[0].match(/^línea (\d+)/);
        if (coincidencia) {
          CultivaEditor.marcarError(Number(coincidencia[1]));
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
      sonar('error');
      mensajeMascota('Casi. Lee el aviso, ajusta el código y vuelve a intentarlo.', 'pensativa');
      const mensaje = formatearError(error);
      mostrarEstado(`✖ ${mensaje}${sufijoChispas()}`, 'error');
      if (error && error.name === 'ProgramError' && error.linea) {
        CultivaEditor.marcarError(error.linea);
      }
      return;
    }

    const lineas = normalizarSalida(resultado.salida);
    renderPantalla(lineas, 'ok');

    let chequeo;
    try {
      chequeo = varianteActual.verificar({ lineas, salida: resultado.salida, entorno: resultado.entorno, codigo, ast: resultado.ast });
    } catch (error) {
      chequeo = { ok: false, detalle: 'No pude comprobar el objetivo. Revisa tu código.' };
    }

    if (chequeo.ok) {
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
      sonar(info.puntosGanados > 0 ? 'nivel' : 'exito');
      mensajeMascota(info.puntosGanados > 0 ? '¡Subiste de nivel! Se nota que practicas.' : '¡Bien hecho! El código ha brotado.', 'feliz');
      mostrarEstado(aviso, 'exito');
    } else {
      perderChispa();
      sonar('error');
      mensajeMascota('Casi. Lee el aviso, ajusta el código y vuelve a intentarlo.', 'pensativa');
      const detalle = `${chequeo.detalle || 'revisa el objetivo.'}${sufijoChispas()}`;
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
    CultivaEditor.enfocar();
  });

  /* ============ Botones del editor ============ */

  el.botonEjecutar.addEventListener('click', ejecutarCodigo);
  if (el.botonEjecutarFlotante) el.botonEjecutarFlotante.addEventListener('click', ejecutarCodigo);

  el.botonRestaurar.addEventListener('click', () => {
    const id = idEjercicioActual();
    CultivaEditor.ponerValor(codigoInicialActual());
    delete estado.codigos[id];
    guardar();
    ocultarResultado();
    limpiarEstado();
    mostrarPantallaVacia(PLANTILLA_VACIA, 'vacio');
    CultivaEditor.enfocar();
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
    renderInsignias();
    sonar('talento');
    reclamarInsignias();
    mensajeMascota('¡Nuevo talento! Se nota el esfuerzo.', 'feliz');
    mostrarEstado(`Talento aprendido: ${talento.nombre}.`, 'exito');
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
      contenedorEjemplo.innerHTML = CultivaHighlight.resaltarCodigo(ejemploCodigo);
      contenedorEjemplo.hidden = false;
    } else {
      contenedorEjemplo.hidden = true;
      contenedorEjemplo.replaceChildren();
    }
  }

  function renderGuia() {
    const esGranja = estado.modo === 'granja' && granjaActual;
    const nivel = esGranja ? granjaActual : nivelActual();
    const listaGranja = granjaLista();
    el.guiaActualNumero.textContent = esGranja
      ? `Granja · reto ${listaGranja.indexOf(nivel) + 1} de ${listaGranja.length}`
      : `Nivel ${nivel.id} de ${window.NIVELES.length}`;
    el.guiaActualTitulo.textContent = nivel.titulo;
    el.guiaActualEtiqueta.textContent = nivel.etiqueta;
    el.guiaActualConcepto.textContent = nivel.concepto;
    renderExplicacion(el.guiaActualCuerpo, el.guiaActualEjemplo, nivel, esGranja ? nivel.ejemplo : (varianteActual ? varianteActual.ejemplo : ''));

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
    if (el.botonEjecutarFlotante) el.botonEjecutarFlotante.hidden = nombre !== 'jugar';
    el.vistaMapa.hidden = nombre !== 'mapa';
    el.vistaGuia.hidden = nombre !== 'guia';
    el.vistaTalentos.hidden = nombre !== 'talentos';

    if (nombre === 'jugar') CultivaEditor.refrescar();
    if (nombre === 'mapa') renderMapa();
    if (nombre === 'guia') renderGuia();
    if (nombre === 'talentos') { renderTalentos(); renderInsignias(); }
  }

  /* ============ Inicio ============ */

  function iniciar() {
    if (!estaDesbloqueado(estado.nivelActual)) estado.nivelActual = 1;

    CultivaEditor.init({ editor: el.editor, capa: el.editorResaltado, sugerencias: el.autocompletar }, {
      alEjecutar: ejecutarCodigo,
      autoSangriaActiva: () => tieneTalento('auto-sangria') && estado.autoSangria,
      autocompletarActivo: () => tieneTalento('autocompletar'),
      alEscribir: alEscribirEditor,
    });

    if (window.CultivaSonido) window.CultivaSonido.init({ activo: estado.sonido !== false });
    if (el.botonSonido) renderSonido();
    aplicarTema();

    if (window.CultivaInsignias) {
      estado.insignias = Array.isArray(estado.insignias) ? estado.insignias : [];
      const iniciales = window.CultivaInsignias.evaluar(estado);
      if (iniciales.length) {
        estado.insignias = Array.from(new Set([...estado.insignias, ...iniciales]));
        guardar();
      }
    }

    renderJugador();
    renderTalentos();
    if (estado.modo === 'granja' && granjaLista().length) {
      let id = estado.granja.actualId;
      if (!granjaPorId(id) || !granjaDesbloqueada(id)) id = granjaLista()[0].id;
      estado.granja.actualId = id;
      cargarGranja(id);
    } else {
      estado.modo = 'fundamentos';
      cargarNivel(estado.nivelActual);
    }

    if (el.botonModoFundamentos) el.botonModoFundamentos.addEventListener('click', () => cambiarModo('fundamentos'));
    if (el.botonModoGranja) el.botonModoGranja.addEventListener('click', () => cambiarModo('granja'));

    for (const pestana of el.pestanas) {
      pestana.addEventListener('click', () => mostrarVista(pestana.dataset.vista));
    }

    // Navegación de pestañas con flechas (patrón tablist accesible).
    const barraPestanas = el.pestanas[0] ? el.pestanas[0].parentElement : null;
    if (barraPestanas) {
      barraPestanas.addEventListener('keydown', (evento) => {
        const actual = el.pestanas.findIndex((p) => p.classList.contains('activa'));
        if (actual < 0) return;
        let siguiente = null;
        if (evento.key === 'ArrowRight') siguiente = (actual + 1) % el.pestanas.length;
        else if (evento.key === 'ArrowLeft') siguiente = (actual - 1 + el.pestanas.length) % el.pestanas.length;
        else if (evento.key === 'Home') siguiente = 0;
        else if (evento.key === 'End') siguiente = el.pestanas.length - 1;
        if (siguiente === null) return;
        evento.preventDefault();
        mostrarVista(el.pestanas[siguiente].dataset.vista);
        el.pestanas[siguiente].focus();
      });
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

    if (window.CultivaDatos) {
      window.CultivaDatos.init({
        botonExportar: $('boton-exportar'),
        botonImportar: $('boton-importar'),
        archivo: $('archivo-importar'),
        aviso: $('aviso-datos'),
      }, {
        obtenerEstado: () => estado,
        alImportar: (progreso) => {
          estado = progreso;
          window.Progreso.guardar(estado);
          if (window.CultivaAuth) window.CultivaAuth.guardarProgreso(estado);
          window.location.reload();
        },
      });
    }

    if (window.CultivaAuth) {
      window.CultivaAuth.init({
        cuenta: $('cuenta'),
        cuentaSesion: $('cuenta-sesion'),
        cuentaEstado: $('cuenta-estado'),
        botonCuenta: $('boton-cuenta'),
        dialogo: $('dialogo-cuenta'),
        form: $('form-cuenta'),
        nombre: $('cuenta-nombre'),
        password: $('cuenta-password'),
        error: $('cuenta-error'),
        info: $('cuenta-info'),
        botonEntrar: $('cuenta-entrar'),
        botonCrear: $('cuenta-crear'),
        botonCerrar: $('cuenta-cerrar'),
      }, {
        apiBase: window.CULTIVA_API_BASE || '/api',
        alEntrar: aplicarSesionIniciada,
        alSalir: aplicarSesionCerrada,
        alSincronizar,
        obtenerProgresoLocal: () => estado,
      });
    }

    window.addEventListener('resize', () => {
      if (temporizadorAltura) clearTimeout(temporizadorAltura);
      temporizadorAltura = setTimeout(() => {
        if (!el.vistaJugar.hidden) CultivaEditor.ajustarAltura();
      }, 150);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciar);
  } else {
    iniciar();
  }
})();
