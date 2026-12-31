/*
 * CultivaCódigo — Insignias (logros) del jugador.
 * API: window.CultivaInsignias = { DEFINICIONES, evaluar(estado), definicion(id), render(contenedor, estado) }
 */
(function (global) {
  'use strict';

  function nivelDeJugador(xp) {
    if (global.Progresion) return global.Progresion.nivelPorXP(xp);
    return 1;
  }

  const DEFINICIONES = [
    {
      id: 'primer-hechizo',
      nombre: 'Primer hechizo',
      runa: '1',
      descripcion: 'Completa el nivel 1 de Fundamentos.',
      comprobar: (e) => Array.isArray(e.completados) && e.completados.includes(1),
    },
    {
      id: 'practicante',
      nombre: 'Practicante',
      runa: '5×',
      descripcion: 'Resuelve 5 ejercicios distintos (Fundamentos o Granja).',
      comprobar: (e) => Object.keys(e.ejercicios || {}).length >= 5,
    },
    {
      id: 'coleccionista',
      nombre: 'Coleccionista',
      runa: '3★',
      descripcion: 'Compra 3 talentos en el árbol.',
      comprobar: (e) => (e.talentosComprados || []).length >= 3,
    },
    {
      id: 'jefe-operaciones',
      nombre: 'Autómata vencido',
      runa: 'J1',
      descripcion: 'Supera al jefe de Operaciones (nivel 12).',
      comprobar: (e) => Array.isArray(e.completados) && e.completados.includes(12),
    },
    {
      id: 'jefe-control',
      nombre: 'Guardián vencido',
      runa: 'J2',
      descripcion: 'Supera al jefe de Control y Listas (nivel 17).',
      comprobar: (e) => Array.isArray(e.completados) && e.completados.includes(17),
    },
    {
      id: 'granjero',
      nombre: 'Granjero',
      runa: 'G',
      descripcion: 'Completa tu primer reto del modo Granja.',
      comprobar: (e) => ((e.granja && e.granja.completados) || []).length >= 1,
    },
    {
      id: 'cosecha-maestra',
      nombre: 'Cosecha maestra',
      runa: 'G5',
      descripcion: 'Completa los 5 retos del modo Granja.',
      comprobar: (e) => ((e.granja && e.granja.completados) || []).length >= 5,
    },
    {
      id: 'jefe-funciones',
      nombre: 'Hechicero vencido',
      runa: 'J3',
      descripcion: 'Supera al jefe de Funciones (nivel 21).',
      comprobar: (e) => Array.isArray(e.completados) && e.completados.includes(21),
    },
    {
      id: 'oraculo-vencido',
      nombre: 'Oráculo vencido',
      runa: 'J4',
      descripcion: 'Supera al jefe final (nivel 24).',
      comprobar: (e) => Array.isArray(e.completados) && e.completados.includes(24),
    },
    {
      id: 'leyenda',
      nombre: 'Leyenda del Código',
      runa: '12',
      descripcion: 'Alcanza el nivel 12 de jugador.',
      comprobar: (e) => nivelDeJugador(e.xp) >= 12,
    },
  ];

  /** Ids de insignias nuevas (aún no guardadas) que el estado cumple. */
  function evaluar(estado) {
    const ganadas = new Set((estado && estado.insignias) || []);
    return DEFINICIONES
      .filter((definicion) => !ganadas.has(definicion.id) && definicion.comprobar(estado))
      .map((definicion) => definicion.id);
  }

  function definicion(id) {
    return DEFINICIONES.find((d) => d.id === id) || null;
  }

  function render(contenedor, estado) {
    if (!contenedor) return;
    contenedor.replaceChildren();
    const ganadas = new Set((estado && estado.insignias) || []);
    for (const item of DEFINICIONES) {
      const ganada = ganadas.has(item.id);
      const tarjeta = document.createElement('article');
      tarjeta.className = `insignia${ganada ? ' ganada' : ''}`;

      const runa = document.createElement('span');
      runa.className = 'insignia-runa';
      runa.setAttribute('aria-hidden', 'true');
      runa.textContent = item.runa;

      const cuerpo = document.createElement('div');
      cuerpo.className = 'insignia-cuerpo';

      const estadoTexto = document.createElement('p');
      estadoTexto.className = 'insignia-estado';
      estadoTexto.textContent = ganada ? 'Conseguida' : 'Bloqueada';

      const nombre = document.createElement('h4');
      nombre.className = 'insignia-nombre';
      nombre.textContent = item.nombre;

      const descripcion = document.createElement('p');
      descripcion.className = 'insignia-descripcion';
      descripcion.textContent = item.descripcion;

      cuerpo.append(estadoTexto, nombre, descripcion);
      tarjeta.append(runa, cuerpo);
      contenedor.appendChild(tarjeta);
    }
  }

  global.CultivaInsignias = { DEFINICIONES, evaluar, definicion, render };
})(typeof window !== 'undefined' ? window : globalThis);
