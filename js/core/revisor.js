/*
 * CultivaCódigo — Revisor de descuidos comunes (módulo puro, sin DOM).
 * Se usa con el talento «Revisor» antes de ejecutar; no gasta chispa si avisa.
 * API: window.CultivaRevisor.revisar(codigo) -> string[] (avisos con "línea N: ...")
 */
(function (global) {
  'use strict';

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

  function revisar(codigo) {
    const avisos = [];
    let parentesis = 0;
    String(codigo || '').split('\n').forEach((original, indice) => {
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

  global.CultivaRevisor = { revisar };
})(typeof window !== 'undefined' ? window : globalThis);
