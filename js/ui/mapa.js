/*
 * CultivaCódigo — Mapa de niveles y retos por bloques temáticos.
 * API: window.CultivaMapa = { BLOQUES, render(contenedor, opciones) }
 *
 * opciones: { modo, estado, niveles, granja, estaDesbloqueado(id), granjaDesbloqueada(id), alElegir(modo, id) }
 */
(function (global) {
  'use strict';

  const BLOQUES = [
    {
      id: 'inicio',
      nombre: 'Bloque 1 · Primeros pasos',
      descripcion: 'Operaciones, textos y variables',
      niveles: [1, 2, 3, 4, 5],
    },
    {
      id: 'decisiones',
      nombre: 'Bloque 2 · Decisiones y funciones',
      descripcion: 'Condicionales, funciones y primeros bucles',
      niveles: [6, 7, 8],
    },
    {
      id: 'operadores',
      nombre: 'Bloque 3 · Operadores y lógica',
      descripcion: 'División entera, resto, potencias, lógica y jefe de bloque',
      niveles: [9, 10, 11, 12],
    },
    {
      id: 'bucles',
      nombre: 'Bloque 4 · Bucles y listas',
      descripcion: 'while, break/continue, listas, for sobre listas y jefe de bloque',
      niveles: [13, 14, 15, 16, 17],
    },
    {
      id: 'funciones',
      nombre: 'Bloque 5 · Funciones avanzadas',
      descripcion: 'Varios parámetros, composición, str()/int() y jefe de bloque',
      niveles: [18, 19, 20, 21],
    },
    {
      id: 'mixtos',
      nombre: 'Bloque 6 · Retos mixtos y jefe final',
      descripcion: 'Funciones + listas + if, lógica or + acumulador +=, while y jefe final',
      niveles: [22, 23, 24],
    },
  ];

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
    estadoTexto.textContent = estadoNodo === 'completado' ? 'Completado ✓' : (estadoNodo === 'actual' ? 'En curso' : 'Bloqueado');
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

  function render(contenedor, opciones) {
    if (!contenedor) return;
    const { modo, estado, niveles, granja, estaDesbloqueado, granjaDesbloqueada, alElegir } = opciones;
    contenedor.replaceChildren();

    if (modo === 'granja') {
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
      return;
    }

    for (const bloque of BLOQUES) {
      const seccion = document.createElement('section');
      seccion.className = 'bloque';
      const cabecera = document.createElement('div');
      cabecera.className = 'bloque-cabecera';
      const h3 = document.createElement('h3');
      h3.textContent = bloque.nombre;
      const p = document.createElement('p');
      p.textContent = bloque.descripcion;
      cabecera.append(h3, p);

      const rejilla = document.createElement('div');
      rejilla.className = 'mapa-nodos';
      for (const id of bloque.niveles) {
        const nivel = niveles.find((n) => n.id === id);
        if (!nivel) continue;
        const completado = estado.completados.includes(id);
        const actual = estado.nivelActual === id && !completado;
        const desbloqueado = estaDesbloqueado(id);
        const estadoNodo = completado ? 'completado' : (desbloqueado ? (actual ? 'actual' : 'disponible') : 'bloqueado');
        rejilla.appendChild(crearNodo({
          etiqueta: `Nivel ${id}`,
          titulo: nivel.titulo,
          subtitulo: `${nivel.concepto} · ${nivel.xp} XP`,
          estadoNodo,
          runa: completado ? '✓' : String(id),
          alHacerClic: () => alElegir('fundamentos', id),
        }));
      }
      seccion.append(cabecera, rejilla);
      contenedor.appendChild(seccion);
    }
  }

  global.CultivaMapa = { BLOQUES, render };
})(typeof window !== 'undefined' ? window : globalThis);
