/*
 * CultivaCódigo — Resaltado de sintaxis (módulo puro, sin DOM).
 * Expone window.CultivaHighlight: { escaparHTML, resaltarCodigo }
 */
(function (global) {
  'use strict';

  const CLAVES = new Set([
    'def', 'if', 'elif', 'else', 'for', 'in', 'while', 'return', 'break', 'continue',
    'pass', 'and', 'or', 'not', 'True', 'False', 'None',
  ]);
  const HECHIZOS = new Set(['print', 'range', 'len', 'str', 'int']);

  function escaparHTML(texto) {
    return String(texto).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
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
        if (CLAVES.has(token)) {
          clase = 'tok-clave';
        } else if (palabraAnterior === 'def') {
          clase = 'tok-funcion';
        } else if (HECHIZOS.has(token)) {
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

  /** Devuelve el HTML resaltado; envuelve la línea marcada (1-indexada) en .linea-error. */
  function resaltarCodigo(codigo, lineaMarcada) {
    return String(codigo).split('\n').map((linea, indice) => {
      const html = resaltarLinea(linea);
      if (lineaMarcada === indice + 1) {
        return `<span class="linea-error">${html || ' '}</span>`;
      }
      return html;
    }).join('\n');
  }

  global.CultivaHighlight = { escaparHTML, resaltarCodigo };
})(window);
