/*
 * CultivaCódigo — Modo Granja (lógica de UI y ejecución).
 * Los retos viven en js/game/farm.js; el mundo/canvas en js/game/world.js.
 *
 * API: window.CultivaGranja.init(contexto)
 * contexto reúne las dependencias compartidas con la app (estado, editor, feedback, etc.);
 * este módulo no toca variables globales de app.js.
 */
(function (global) {
  'use strict';

  let ctx = null;
  let actual = null; // reto + variante en curso
  let ultimoMundo = null;

  function lista() {
    return global.GRANJA_NIVELES || [];
  }

  function porId(id) {
    return lista().find((g) => g.id === id) || null;
  }

  function desbloqueada(id) {
    const estado = ctx.obtenerEstado();
    const retos = lista();
    const indice = retos.findIndex((g) => g.id === id);
    if (indice <= 0) return indice === 0;
    return estado.granja.completados.includes(retos[indice - 1].id);
  }

  function mundoDe(ejercicio) {
    return new global.Mundo({ cols: ejercicio.cols || 6, rows: ejercicio.rows || 6, bloques: ejercicio.bloques || [] });
  }

  function crearBuiltins(mundo) {
    const crear = global.Interpreter.crearHechizo;
    return {
      poner: crear('poner', 3, (args) => { mundo.poner(args[0], args[1], args[2]); return null; }),
      estado: crear('estado', 2, (args) => mundo.estado(args[0], args[1])),
      pasar_turno: crear('pasar_turno', 0, () => { mundo.pasarTurno(); return null; }),
      cosechar: crear('cosechar', 2, (args) => mundo.cosechar(args[0], args[1])),
    };
  }

  function pintar(mundo, ejercicio) {
    ultimoMundo = mundo;
    const estado = ctx.obtenerEstado();
    global.dibujarMundo(ctx.el.canvasGranja, mundo, ejercicio.resaltar || [], estado.tema === 'claro' ? 'claro' : 'oscuro');
  }

  function repintar() {
    if (actual && ultimoMundo) pintar(ultimoMundo, actual);
  }

  function renderNav() {
    const estado = ctx.obtenerEstado();
    const nav = ctx.el.nivelesNav;
    nav.replaceChildren();
    lista().forEach((reto, indice) => {
      const boton = document.createElement('button');
      boton.type = 'button';
      const completado = estado.granja.completados.includes(reto.id);
      const esActual = estado.granja.actualId === reto.id;
      boton.className = 'nivel-pildora';
      if (completado) boton.classList.add('completada');
      if (esActual) boton.classList.add('actual');
      boton.textContent = completado ? `${indice + 1} ✓` : String(indice + 1);
      boton.disabled = !desbloqueada(reto.id);
      boton.setAttribute('aria-label', `Granja: reto ${indice + 1}, ${reto.titulo}${completado ? ' (completado)' : ''}`);
      if (esActual) boton.setAttribute('aria-current', 'true');
      boton.addEventListener('click', () => {
        const est = ctx.obtenerEstado();
        if (reto.id !== est.granja.actualId && est.granja.completados.includes(reto.id)) {
          ctx.rotarVariante(reto.id);
        }
        cargar(reto.id);
      });
      nav.appendChild(boton);
    });
  }

  /** Id del reto de granja con el que debe abrirse el modo (válido y desbloqueado). */
  function retoInicial() {
    const estado = ctx.obtenerEstado();
    const id = estado.granja.actualId;
    if (porId(id) && desbloqueada(id)) return id;
    return lista().length ? lista()[0].id : 101;
  }

  function cargar(id) {
    const base = porId(id);
    if (!base || !desbloqueada(id)) return;
    const estado = ctx.obtenerEstado();
    estado.granja.actualId = id;
    const semilla = ctx.semillaDeNivel(base);
    const variante = base.generar(semilla);
    actual = {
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
    ctx.alCargarReto();
    ctx.guardar();

    ctx.el.listaPistas.replaceChildren();
    ctx.el.botonPista.disabled = false;
    ctx.el.botonPista.textContent = 'Ver pista';

    const indice = lista().indexOf(base) + 1;
    ctx.el.misionNumero.textContent = `Granja · reto ${indice} de ${lista().length} · ejercicio ${(semilla % 9000) + 1000}`;
    ctx.el.misionTitulo.textContent = actual.titulo;
    ctx.el.misionEtiqueta.textContent = actual.etiqueta;
    ctx.el.misionConcepto.textContent = actual.concepto;
    ctx.el.misionHistoria.textContent = actual.historia;
    ctx.el.misionObjetivo.textContent = actual.objetivoTexto;
    ctx.el.misionEsperado.hidden = true;

    const codigoGuardado = estado.codigos[actual.id];
    ctx.editor.ponerValor(typeof codigoGuardado === 'string' ? codigoGuardado : actual.codigoInicial);

    ctx.ocultarResultado();
    ctx.limpiarEstado();
    ctx.mostrarPantallaVacia('La granja está lista. Pulsa «Ejecutar» para ver el resultado de tu programa.', 'vacio');
    ctx.iniciarSesionReto();
    ctx.renderModo();
    renderNav();
    ctx.renderSangria();
    ctx.renderGuia();
    ctx.renderJugador();
    pintar(mundoDe(actual), actual);
  }

  /** Pistas del reto actual (con el extra del talento «Cuaderno»). */
  function pistasActuales() {
    if (!actual) return { pistas: [], originales: 0 };
    const pistas = actual.pistas.map((p) => ({ ...p }));
    if (ctx.tieneTalento('cuaderno')) {
      pistas.push({
        texto: `Consejo del Cuaderno: ${(actual.explicacion || [])[0] || 'Repasa la explicación en la Guía.'}`,
        codigo: actual.ejemplo,
      });
    }
    return { pistas, originales: actual.pistas.length };
  }

  function calcularRecompensa(ejercicio) {
    const estado = ctx.obtenerEstado();
    const sesion = ctx.sesion();
    return ctx.P.calcularRecompensa({
      base: ejercicio.xp,
      rama: ejercicio.rama,
      chispas: sesion.chispas,
      chispasMax: sesion.chispasMaxSesion,
      pistasUsadas: sesion.pistasUsadas,
      solucionCargada: sesion.solucionCargada,
      reintentos: sesion.reintentos,
      talentos: estado.talentosComprados,
    });
  }

  function completar(ejercicio, recompensa, codigo) {
    const estado = ctx.obtenerEstado();
    const clave = ctx.claveEjercicio(ejercicio.id, ejercicio.semilla || 1);
    const registro = estado.ejercicios[clave] || null;
    const entrega = ctx.P.registrarSolucion(registro, codigo, recompensa.xp);
    estado.ejercicios[clave] = entrega.nuevoRegistro;

    const nivelAntes = ctx.nivelJugador();
    const nuevoReto = !estado.granja.completados.includes(ejercicio.id);
    if (nuevoReto) estado.granja.completados.push(ejercicio.id);
    estado.xp += entrega.xpGanada;
    ctx.guardar();

    const nivelDespues = ctx.nivelJugador();
    const puntosGanados = nivelDespues - nivelAntes;
    const insigniasNuevas = ctx.reclamarInsignias();

    ctx.renderJugador();
    renderNav();
    ctx.renderSangria();
    ctx.renderTalentos();
    ctx.renderGuia();
    ctx.mostrarResultadoGranja({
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

  function ejecutar() {
    if (!actual) return;
    const ejercicio = actual;
    const estado = ctx.obtenerEstado();
    if (ctx.sesion().chispas <= 0) return;

    ctx.ocultarResultado();
    ctx.limpiarEstado();

    estado.codigos[ejercicio.id] = ctx.editor.valor();
    ctx.guardar();
    ctx.editor.limpiarError();
    const codigo = ctx.editor.valor();

    if (ctx.tieneTalento('revisor')) {
      const avisos = ctx.revisarCodigo(codigo);
      if (avisos.length) {
        ctx.mostrarEstado(`El Revisor detectó: ${avisos.join('; ')}.`, 'info');
        const coincidencia = avisos[0].match(/^línea (\d+)/);
        if (coincidencia) ctx.editor.marcarError(Number(coincidencia[1]));
        return;
      }
    }

    const mundo = mundoDe(ejercicio);
    let resultado;
    try {
      resultado = global.Interpreter.ejecutar(codigo, { builtins: crearBuiltins(mundo) });
    } catch (error) {
      pintar(mundoDe(ejercicio), ejercicio);
      ctx.renderPantalla([], 'error');
      ctx.perderChispa();
      ctx.sonar('error');
      ctx.mensajeMascota('Casi. Lee el aviso, ajusta el código y vuelve a intentarlo.', 'pensativa');
      const mensaje = ctx.formatearError(error);
      ctx.mostrarEstado(`✖ ${mensaje}${ctx.sufijoChispas()}`, 'error');
      if (error && error.name === 'ProgramError' && error.linea) ctx.editor.marcarError(error.linea);
      return;
    }

    const lineas = global.Interpreter.normalizarSalida(resultado.salida);
    ctx.renderPantalla(lineas, 'ok');
    pintar(mundo, ejercicio);

    let chequeo;
    try {
      chequeo = ejercicio.verificar({ mundo, lineas, salida: resultado.salida, entorno: resultado.entorno, codigo, ast: resultado.ast });
    } catch (error) {
      chequeo = { ok: false, detalle: 'No pude comprobar la granja. Revisa tu código.' };
    }

    if (chequeo.ok) {
      const recompensa = calcularRecompensa(ejercicio);
      const info = completar(ejercicio, recompensa, codigo);
      let aviso;
      if (info.xpGanada > 0) {
        aviso = info.nuevoReto ? `✔ ¡Reto completado! +${info.xpGanada} XP` : `✔ ¡Objetivo cumplido! +${info.xpGanada} XP`;
      } else {
        aviso = '✔ Correcto, pero sin XP nueva: este reto ya te dio XP con este mismo código.';
      }
      if (info.puntosGanados > 0) {
        aviso += ` ¡Subes a Nivel ${ctx.nivelJugador()}! +${info.puntosGanados} ${info.puntosGanados === 1 ? 'punto' : 'puntos'} de talento.`;
      }
      ctx.sonar(info.puntosGanados > 0 ? 'nivel' : 'exito');
      ctx.mensajeMascota(info.puntosGanados > 0 ? '¡Subiste de nivel! Se nota que practicas.' : '¡Bien hecho! El código ha brotado.', 'feliz');
      ctx.mostrarEstado(aviso, 'exito');
    } else {
      ctx.perderChispa();
      ctx.sonar('error');
      ctx.mensajeMascota('Casi. Lee el aviso, ajusta el código y vuelve a intentarlo.', 'pensativa');
      const detalle = `${chequeo.detalle || 'revisa el objetivo.'}${ctx.sufijoChispas()}`;
      ctx.mostrarEstado(`Aún no se cumple el objetivo: ${detalle}`, 'info');
    }
  }

  /** Otro reto aleatorio del mismo ejercicio (nueva semilla). */
  function otro() {
    if (!actual) return;
    const id = actual.id;
    ctx.rotarVariante(id);
    cargar(id);
    ctx.mostrarEstado('Nuevo reto aleatorio de la granja cargado. ¡A por él!', 'info');
    ctx.mensajeMascota('Otro reto nuevo: ¡a por él!', 'feliz');
    ctx.editor.enfocar();
  }

  function init(contexto) {
    ctx = contexto;
    actual = null;
    ultimoMundo = null;
  }

  global.CultivaGranja = {
    init,
    lista,
    porId,
    desbloqueada,
    retoInicial,
    cargar,
    ejecutar,
    renderNav,
    repintar,
    pistasActuales,
    otro,
    actual: () => actual,
  };
})(window);
