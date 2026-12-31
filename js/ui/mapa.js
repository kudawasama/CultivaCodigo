/*
 * CultivaCódigo — Mapa de aventura: mundos con sus misiones (y modo Granja).
 * API: window.CultivaMapa = { render(contenedor, opciones) }
 *
 * opciones: { modo, estado, niveles, granja, estaDesbloqueado(id), granjaDesbloqueada(id),
 *             mundos, motivoMundo(mundo), alElegir(modo, id) }
 */
(function (global) {
  'use strict';

  function crearNodo(opciones) {
    const { etiqueta, titulo, subtitulo, estadoNodo, runa, alHacerClic } = opciones;
    const boton = document.createElement('button');
    boton.type = 'button';
    boton.className = `mapa-nodo ${estadoNodo}`;
    boton.disabled = estadoNodo === 'bloqueado';

    const cabeza = document.createElement('span');
    cabeza.className = 'mapa-nodo-cabeza';

    const numero = document.createElement('span');
    numero.className = 'mapa-nodo-runa';
    numero.setAttribute('aria-hidden', 'true');
    numero.textContent = runa;

    const estadoTexto = document.createElement('span');
    estadoTexto.className = 'mapa-nodo-estado';
    estadoTexto.textContent = estadoNodo === 'completado' ? 'Completado ✓' : (estadoNodo === 'actual' ? 'En curso' : (estadoNodo === 'bloqueado' ? 'Bloqueado' : 'Disponible'));
    cabeza.append(numero, estadoTexto);

    const nombre = document.createElement('span');
    nombre.className = 'mapa-nodo-titulo';
    nombre.textContent = titulo;

    const sub = document.createElement('span');
    sub.className = 'mapa-nodo-sub';
    sub.textContent = subtitulo;

    boton.append(cabeza, nombre, sub);
    boton.setAttribute('aria-label', `${etiqueta}: ${titulo}. ${estadoTexto.textContent}`);
    if (estadoNodo === 'actual') boton.setAttribute('aria-current', 'true');
    if (estadoNodo !== 'bloqueado') boton.addEventListener('click', alHacerClic);
    return boton;
  }

  function renderGranja(contenedor, opciones) {
    const { estado, granja, granjaDesbloqueada, alElegir } = opciones;
    const bloque = document.createElement('section');
    bloque.className = 'bloque';
    const cabecera = document.createElement('div');
    cabecera.className = 'bloque-cabecera';
    const h3 = document.createElement('h3');
    h3.textContent = 'Modo Granja · 5 retos';
    const p = document.createElement('p');
    p.textContent = 'Mundo 2D en canvas con poner / estado / pasar_turno / cosechar';
    cabecera.append(h3, p);
    const rejilla = document.createElement('div');
    rejilla.className = 'mapa-nodos';
    (granja || []).forEach((ejercicio, indice) => {
      const completado = estado.granja.completados.includes(ejercicio.id);
      const actual = estado.granja.actualId === ejercicio.id && !completado;
      const desbloqueado = granjaDesbloqueada(ejercicio.id);
      const estadoNodo = completado ? 'completado' : (desbloqueado ? (actual ? 'actual' : 'disponible') : 'bloqueado');
      rejilla.appendChild(crearNodo({
        etiqueta: `Granja reto ${indice + 1}`,
        titulo: ejercicio.titulo,
        subtitulo: `${ejercicio.concepto} · ${ejercicio.xp} XP`,
        estadoNodo,
        runa: completado ? '✓' : String(indice + 1),
        alHacerClic: () => alElegir('granja', ejercicio.id),
      }));
    });
    bloque.append(cabecera, rejilla);
    contenedor.appendChild(bloque);
  }

  function render(contenedor, opciones) {
    if (!contenedor) return;
    const { modo, estado, niveles, mundos, estaDesbloqueado, motivoMundo, alElegir } = opciones;
    contenedor.replaceChildren();

    if (modo === 'granja') {
      renderGranja(contenedor, opciones);
      return;
    }

    const listaMundos = mundos || global.MUNDOS || [];
    const etiquetas = (global.CultivaMundos && global.CultivaMundos.ETIQUETAS) || {};

    listaMundos.forEach((mundo, indiceMundo) => {
      const seccion = document.createElement('section');
      seccion.className = 'bloque';

      const cabecera = document.createElement('div');
      cabecera.className = 'bloque-cabecera';
      const h3 = document.createElement('h3');
      h3.textContent = `Mundo ${indiceMundo + 1} · ${mundo.nombre}`;
      const p = document.createElement('p');
      p.textContent = `${mundo.descripcion} · Nivel mínimo: ${mundo.nivelRequerido}`;
      cabecera.append(h3, p);

      const motivo = motivoMundo ? motivoMundo(mundo) : null;
      if (motivo) {
        const aviso = document.createElement('p');
        aviso.className = 'bloque-bloqueado';
        aviso.textContent = `🔒 ${motivo}`;
        cabecera.appendChild(aviso);
      }
      seccion.appendChild(cabecera);

      const rejilla = document.createElement('div');
      rejilla.className = 'mapa-nodos';

      for (const entrada of mundo.misiones) {
        const mision = (niveles || []).find((n) => n.id === entrada.id);
        if (!mision) continue;
        const completado = estado.completados.includes(entrada.id);
        const actual = estado.nivelActual === entrada.id && !completado;
        const desbloqueado = estaDesbloqueado(entrada.id);
        const estadoNodo = completado ? 'completado' : (desbloqueado ? (actual ? 'actual' : 'disponible') : 'bloqueado');
        const dificultad = etiquetas[entrada.dificultad] || entrada.dificultad || '';
        const sub = `${dificultad} · ${mision.xp} XP${entrada.opcional ? ' · opcional' : ''}`;
        rejilla.appendChild(crearNodo({
          etiqueta: `Misión ${entrada.id}`,
          titulo: mision.titulo,
          subtitulo: sub,
          estadoNodo,
          runa: completado ? '✓' : (entrada.opcional ? '★' : String(entrada.id)),
          alHacerClic: () => alElegir('fundamentos', entrada.id),
        }));
      }

      seccion.appendChild(rejilla);
      contenedor.appendChild(seccion);
    });
  }

  global.CultivaMapa = { render };
})(typeof window !== 'undefined' ? window : globalThis);
