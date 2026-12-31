/*
 * CultivaCódigo — Intérprete de un subconjunto de Python.
 *
 * Soporta: def, if/elif/else, for/in, while, return, break, continue, pass,
 * asignación, expresiones aritméticas y lógicas, listas e índices.
 * Las palabras clave son las nativas de Python (en inglés).
 * Cualquier identificador (incluidos los del juego) admite Unicode: «tierra», «estado», etc.
 */
(function (global) {
  'use strict';

  /* ============ Errores ============ */

  class ProgramError extends Error {
    constructor(mensaje, linea, tipo) {
      super(mensaje);
      this.name = 'ProgramError';
      this.linea = linea || null;
      this.tipo = tipo || 'ejecucion'; // 'sintaxis' | 'ejecucion'
    }
  }

  /** Error lanzado por los hechizos base del mundo (API del juego). */
  class GameError extends Error {
    constructor(mensaje) {
      super(mensaje);
      this.name = 'GameError';
    }
  }

  /* ============ Señales internas de control ============ */

  class ReturnSignal {
    constructor(valor) { this.valor = valor; }
  }
  class BreakSignal {}
  class ContinueSignal {}

  /* ============ Palabras clave y símbolos ============ */

  const PALABRAS_CLAVE = new Set([
    'def', 'if', 'elif', 'else', 'for', 'in', 'while', 'return',
    'break', 'continue', 'pass', 'and', 'or', 'not', 'True', 'False', 'None',
  ]);
  const OPERADORES_DOBLES = ['//', '==', '!=', '<=', '>=', '**', '+=', '-=', '*=', '/=', '%='];
  const OPERADORES_AUMENTO = ['//=', '+=', '-=', '*=', '/=', '%='];
  const OPERADORES_SIMPLES = '+-*/%=<>(),:[]';

  /* ============ 1. Tokenizador ============ */

  function separarComentario(linea) {
    let enTexto = null;
    for (let i = 0; i < linea.length; i++) {
      const c = linea[i];
      if (enTexto) {
        if (c === '\\') { i++; continue; }
        if (c === enTexto) enTexto = null;
      } else if (c === '"' || c === "'") {
        enTexto = c;
      } else if (c === '#') {
        return linea.slice(0, i);
      }
    }
    return linea;
  }

  function tokenizarLinea(linea, numero, tokens) {
    let i = 0;
    const n = linea.length;
    const reNombre = /[\p{L}_][\p{L}\p{N}_]*/uy;

    while (i < n) {
      const c = linea[i];
      if (c === ' ' || c === '\t') { i++; continue; }

      if (c === '"' || c === "'") {
        const comilla = c;
        i++;
        let valor = '';
        let cerrada = false;
        while (i < n) {
          const d = linea[i];
          if (d === '\\') {
            const sig = linea[i + 1];
            if (sig === 'n') valor += '\n';
            else if (sig === 't') valor += '\t';
            else if (sig === '\\') valor += '\\';
            else if (sig === '"') valor += '"';
            else if (sig === "'") valor += "'";
            else valor += sig === undefined ? '' : sig;
            i += 2;
            continue;
          }
          if (d === comilla) { cerrada = true; i++; break; }
          valor += d;
          i++;
        }
        if (!cerrada) {
          throw new ProgramError('Olvidé cerrar las comillas de este texto.', numero, 'sintaxis');
        }
        tokens.push({ tipo: 'TEXTO', valor, linea: numero });
        continue;
      }

      if (c >= '0' && c <= '9') {
        let j = i;
        while (j < n && linea[j] >= '0' && linea[j] <= '9') j++;
        if (linea[j] === '.' && linea[j + 1] >= '0' && linea[j + 1] <= '9') {
          j++;
          while (j < n && linea[j] >= '0' && linea[j] <= '9') j++;
        }
        tokens.push({ tipo: 'NUMERO', valor: Number(linea.slice(i, j)), linea: numero });
        i = j;
        continue;
      }

      reNombre.lastIndex = i;
      const coincidencia = reNombre.exec(linea);
      if (coincidencia) {
        const palabra = coincidencia[0];
        if (PALABRAS_CLAVE.has(palabra)) {
          tokens.push({ tipo: 'CLAVE', valor: palabra, linea: numero });
        } else {
          tokens.push({ tipo: 'NOMBRE', valor: palabra, linea: numero });
        }
        i += palabra.length;
        continue;
      }

      if (linea.slice(i, i + 3) === '//=') {
        tokens.push({ tipo: 'OP', valor: '//=', linea: numero });
        i += 3;
        continue;
      }
      const doble = linea.slice(i, i + 2);
      if (OPERADORES_DOBLES.includes(doble)) {
        tokens.push({ tipo: 'OP', valor: doble, linea: numero });
        i += 2;
        continue;
      }
      if (OPERADORES_SIMPLES.includes(c)) {
        tokens.push({ tipo: 'OP', valor: c, linea: numero });
        i++;
        continue;
      }

      throw new ProgramError(`No entiendo el símbolo «${c}».`, numero, 'sintaxis');
    }
  }

  function tokenizar(codigo) {
    const lineas = String(codigo).replace(/\r\n?/g, '\n').split('\n');
    const tokens = [];
    const pilaSangria = [0];
    let ultimaLinea = 1;

    for (let idx = 0; idx < lineas.length; idx++) {
      const numero = idx + 1;
      ultimaLinea = numero;
      const cruda = lineas[idx].replace(/\t/g, '    ');
      const codigoLinea = separarComentario(cruda);
      if (codigoLinea.trim() === '') continue;

      const margen = codigoLinea.match(/^ */)[0].length;
      const tope = pilaSangria[pilaSangria.length - 1];

      if (margen > tope) {
        pilaSangria.push(margen);
        tokens.push({ tipo: 'INDENT', linea: numero });
      } else if (margen < tope) {
        while (pilaSangria.length > 1 && margen < pilaSangria[pilaSangria.length - 1]) {
          pilaSangria.pop();
          tokens.push({ tipo: 'DEDENT', linea: numero });
        }
        if (margen !== pilaSangria[pilaSangria.length - 1]) {
          throw new ProgramError('La sangría no coincide con ningún bloque. Usa 4 espacios por nivel.', numero, 'sintaxis');
        }
      }

      tokenizarLinea(codigoLinea, numero, tokens);
      tokens.push({ tipo: 'NEWLINE', linea: numero });
    }

    while (pilaSangria.length > 1) {
      pilaSangria.pop();
      tokens.push({ tipo: 'DEDENT', linea: ultimaLinea });
    }
    tokens.push({ tipo: 'EOF', linea: ultimaLinea });
    return tokens;
  }

  /* ============ 2. Analizador sintáctico ============ */

  class Parser {
    constructor(tokens) {
      this.tokens = tokens;
      this.pos = 0;
    }

    actual() { return this.tokens[this.pos]; }
    ver(k) { return this.tokens[this.pos + k] || this.tokens[this.tokens.length - 1]; }
    avanzar() { return this.tokens[this.pos++]; }

    esClave(valor, k = 0) {
      const t = this.ver(k);
      return t.tipo === 'CLAVE' && t.valor === valor;
    }
    esOp(valor, k = 0) {
      const t = this.ver(k);
      return t.tipo === 'OP' && t.valor === valor;
    }
    esperar(tipo, valor, mensaje) {
      const t = this.actual();
      if (t.tipo !== tipo || (valor !== undefined && t.valor !== valor)) {
        throw new ProgramError(mensaje, t.linea, 'sintaxis');
      }
      return this.avanzar();
    }

    parsePrograma() {
      const cuerpo = [];
      while (this.actual().tipo === 'NEWLINE') this.avanzar();
      while (this.actual().tipo !== 'EOF') {
        cuerpo.push(this.parseSentencia());
        while (this.actual().tipo === 'NEWLINE') this.avanzar();
      }
      return { tipo: 'Programa', cuerpo };
    }

    parseBloque() {
      // El «:» ya se consumió.
      this.esperar('NEWLINE', undefined, 'Después de «:» esperaba un salto de línea.');
      if (this.actual().tipo !== 'INDENT') {
        throw new ProgramError(
          'Después de «:» escribe el bloque en la línea siguiente, con 4 espacios de sangría.',
          this.actual().linea, 'sintaxis'
        );
      }
      this.avanzar();
      const cuerpo = [];
      while (this.actual().tipo !== 'DEDENT' && this.actual().tipo !== 'EOF') {
        if (this.actual().tipo === 'NEWLINE') { this.avanzar(); continue; }
        cuerpo.push(this.parseSentencia());
        while (this.actual().tipo === 'NEWLINE') this.avanzar();
      }
      if (this.actual().tipo !== 'DEDENT') {
        throw new ProgramError('El bloque no terminó bien. Revisa la sangría.', this.actual().linea, 'sintaxis');
      }
      this.avanzar();
      if (cuerpo.length === 0) {
        throw new ProgramError('Un bloque no puede estar vacío: escribe al menos una instrucción o «pass».', this.actual().linea, 'sintaxis');
      }
      return cuerpo;
    }

    parseSentencia() {
      const t = this.actual();

      if (t.tipo === 'INDENT') {
        throw new ProgramError(
          'Esta línea tiene una sangría inesperada: los espacios del principio solo van dentro de un bloque (if, for, while, def...).',
          t.linea, 'sintaxis'
        );
      }
      if (t.tipo === 'DEDENT' || t.tipo === 'EOF') {
        throw new ProgramError('Esperaba una instrucción.', t.linea, 'sintaxis');
      }

      if (t.tipo === 'CLAVE') {
        if (t.valor === 'def') return this.parseDef();
        if (t.valor === 'if') return this.parseIf();
        if (t.valor === 'while') return this.parseWhile();
        if (t.valor === 'for') return this.parseFor();

        if (t.valor === 'return') {
          this.avanzar();
          let valor = null;
          const siguiente = this.actual();
          if (siguiente.tipo !== 'NEWLINE' && siguiente.tipo !== 'EOF' && siguiente.tipo !== 'DEDENT') {
            valor = this.parseExpresion();
          }
          this.esperar('NEWLINE', undefined, 'Después de «return» esperaba un salto de línea.');
          return { tipo: 'Return', valor, linea: t.linea };
        }

        if (t.valor === 'pass' || t.valor === 'break' || t.valor === 'continue') {
          this.avanzar();
          this.esperar('NEWLINE', undefined, `Después de «${t.valor}» esperaba un salto de línea.`);
          const nombre = t.valor === 'pass' ? 'Pass' : t.valor === 'break' ? 'Break' : 'Continue';
          return { tipo: nombre, linea: t.linea };
        }

        throw new ProgramError(`No esperaba «${t.valor}» al inicio de esta línea.`, t.linea, 'sintaxis');
      }

      if (t.tipo === 'NOMBRE' && this.esOp('=', 1)) {
        const nombre = this.avanzar().valor;
        this.avanzar(); // «=»
        const valor = this.parseExpresion();
        this.esperar('NEWLINE', undefined, 'Después de una asignación esperaba un salto de línea.');
        return { tipo: 'Asignar', nombre, valor, linea: t.linea };
      }

      if (t.tipo === 'NOMBRE' && this.ver(1).tipo === 'OP' && OPERADORES_AUMENTO.includes(this.ver(1).valor)) {
        const nombre = this.avanzar().valor;
        const op = this.avanzar().valor;
        const valor = this.parseExpresion();
        this.esperar('NEWLINE', undefined, 'Después de una asignación esperaba un salto de línea.');
        return { tipo: 'AsignarCompuesto', nombre, op, valor, linea: t.linea };
      }

      const expr = this.parseExpresion();
      const siguiente = this.actual();
      if (siguiente.tipo !== 'NEWLINE' && expr.tipo === 'Nombre'
        && ['TEXTO', 'NUMERO', 'NOMBRE', 'CLAVE'].includes(siguiente.tipo)) {
        throw new ProgramError(
          `Si querías usar «${expr.nombre}» como función o mostrar un valor, escribe paréntesis; por ejemplo: print("hola").`,
          siguiente.linea, 'sintaxis'
        );
      }
      this.esperar('NEWLINE', undefined, 'No entiendo el final de esta línea.');
      return { tipo: 'Expresion', expr, linea: t.linea };
    }

    /** Consume «:» pero da una pista si se escribió «=» (la igualdad en condiciones es ==). */
    consumirDosPuntos(mensaje) {
      if (this.esOp('=')) {
        throw new ProgramError(
          'En una condición la igualdad se escribe con dos iguales: == (un solo = sirve para guardar valores en variables).',
          this.actual().linea, 'sintaxis'
        );
      }
      this.esperar('OP', ':', mensaje);
    }

    parseDef() {
      const t = this.avanzar(); // «def»
      const nombreTok = this.esperar('NOMBRE', undefined, 'Después de «def» escribe el nombre de la función.');
      this.esperar('OP', '(', 'Después del nombre de la función esperaba «(».');
      const parametros = [];
      if (!this.esOp(')')) {
        while (true) {
          const p = this.esperar('NOMBRE', undefined, 'Esperaba el nombre de un parámetro.');
          parametros.push(p.valor);
          if (this.esOp(',')) { this.avanzar(); continue; }
          break;
        }
      }
      this.esperar('OP', ')', 'Me falta cerrar «)» en la lista de parámetros.');
      this.esperar('OP', ':', 'Después de los parámetros va «:».');
      const cuerpo = this.parseBloque();
      return { tipo: 'Funcion', nombre: nombreTok.valor, parametros, cuerpo, linea: t.linea };
    }

    parseIf() {
      const t = this.avanzar(); // «if»
      const ramas = [];

      const condicion = this.parseExpresion();
      this.consumirDosPuntos('Después de la condición va «:».');
      ramas.push({ condicion, cuerpo: this.parseBloque() });

      while (this.esClave('elif')) {
        this.avanzar();
        const cond = this.parseExpresion();
        this.consumirDosPuntos('Después de la condición va «:».');
        ramas.push({ condicion: cond, cuerpo: this.parseBloque() });
      }
      if (this.esClave('else')) {
        this.avanzar();
        this.esperar('OP', ':', 'Después de «else» va «:».');
        ramas.push({ condicion: null, cuerpo: this.parseBloque() });
      }
      return { tipo: 'Si', ramas, linea: t.linea };
    }

    parseWhile() {
      const t = this.avanzar();
      const condicion = this.parseExpresion();
      this.consumirDosPuntos('Después de la condición va «:».');
      const cuerpo = this.parseBloque();
      return { tipo: 'Mientras', condicion, cuerpo, linea: t.linea };
    }

    parseFor() {
      const t = this.avanzar();
      const variableTok = this.esperar('NOMBRE', undefined, 'Después de «for» escribe el nombre de la variable.');
      this.esperar('CLAVE', 'in', 'Después de la variable va «in».');
      const iterable = this.parseExpresion();
      this.esperar('OP', ':', 'Después del bucle va «:».');
      const cuerpo = this.parseBloque();
      return { tipo: 'Para', variable: variableTok.valor, iterable, cuerpo, linea: t.linea };
    }

    /* ---- Expresiones ---- */

    parseExpresion() { return this.parseOr(); }

    parseOr() {
      let izq = this.parseAnd();
      while (this.esClave('or')) {
        const op = this.avanzar();
        izq = { tipo: 'Logico', op: 'or', izq, der: this.parseAnd(), linea: op.linea };
      }
      return izq;
    }

    parseAnd() {
      let izq = this.parseNot();
      while (this.esClave('and')) {
        const op = this.avanzar();
        izq = { tipo: 'Logico', op: 'and', izq, der: this.parseNot(), linea: op.linea };
      }
      return izq;
    }

    parseNot() {
      if (this.esClave('not')) {
        const op = this.avanzar();
        return { tipo: 'Unario', op: 'not', valor: this.parseNot(), linea: op.linea };
      }
      return this.parseComparacion();
    }

    parseComparacion() {
      let izq = this.parseSuma();
      while (this.actual().tipo === 'OP' && ['==', '!=', '<', '>', '<=', '>='].includes(this.actual().valor)) {
        const op = this.avanzar();
        izq = { tipo: 'Comparacion', op: op.valor, izq, der: this.parseSuma(), linea: op.linea };
      }
      return izq;
    }

    parseSuma() {
      let izq = this.parseProducto();
      while (this.actual().tipo === 'OP' && (this.actual().valor === '+' || this.actual().valor === '-')) {
        const op = this.avanzar();
        izq = { tipo: 'Binaria', op: op.valor, izq, der: this.parseProducto(), linea: op.linea };
      }
      return izq;
    }

    parseProducto() {
      let izq = this.parseUnario();
      while (this.actual().tipo === 'OP' && ['*', '/', '//', '%'].includes(this.actual().valor)) {
        const op = this.avanzar();
        izq = { tipo: 'Binaria', op: op.valor, izq, der: this.parseUnario(), linea: op.linea };
      }
      return izq;
    }

    parseUnario() {
      if (this.esOp('-') || this.esOp('+')) {
        const op = this.avanzar();
        return { tipo: 'Unario', op: op.valor, valor: this.parseUnario(), linea: op.linea };
      }
      return this.parsePotencia();
    }

    // «**» se asocia por la derecha: 2 ** 3 ** 2 = 2 ** (3 ** 2) = 512.
    parsePotencia() {
      const base = this.parsePostfijo();
      if (this.esOp('**')) {
        const op = this.avanzar();
        const exponente = this.parseUnario();
        return { tipo: 'Binaria', op: '**', izq: base, der: exponente, linea: op.linea };
      }
      return base;
    }

    parsePostfijo() {
      let nodo = this.parsePrimario();
      while (true) {
        if (this.esOp('(')) {
          const t = this.avanzar();
          const args = [];
          if (!this.esOp(')')) {
            while (true) {
              args.push(this.parseExpresion());
              if (this.esOp(',')) { this.avanzar(); continue; }
              break;
            }
          }
          this.esperar('OP', ')', 'Me falta cerrar «)» en la llamada.');
          nodo = { tipo: 'Llamada', funcion: nodo, args, linea: t.linea };
        } else if (this.esOp('[')) {
          const t = this.avanzar();
          const indice = this.parseExpresion();
          this.esperar('OP', ']', 'Me falta cerrar «]».');
          nodo = { tipo: 'Indice', objeto: nodo, indice, linea: t.linea };
        } else {
          break;
        }
      }
      return nodo;
    }

    parsePrimario() {
      const t = this.actual();

      if (t.tipo === 'NUMERO' || t.tipo === 'TEXTO') {
        this.avanzar();
        return { tipo: 'Literal', valor: t.valor, linea: t.linea };
      }
      if (t.tipo === 'CLAVE' && (t.valor === 'True' || t.valor === 'False' || t.valor === 'None')) {
        this.avanzar();
        const valor = t.valor === 'True' ? true : t.valor === 'False' ? false : null;
        return { tipo: 'Literal', valor, linea: t.linea };
      }
      if (t.tipo === 'NOMBRE') {
        this.avanzar();
        return { tipo: 'Nombre', nombre: t.valor, linea: t.linea };
      }
      if (this.esOp('(')) {
        this.avanzar();
        const expr = this.parseExpresion();
        this.esperar('OP', ')', 'Me falta cerrar «)».');
        return expr;
      }
      if (this.esOp('[')) {
        this.avanzar();
        const elementos = [];
        if (!this.esOp(']')) {
          while (true) {
            elementos.push(this.parseExpresion());
            if (this.esOp(',')) { this.avanzar(); continue; }
            break;
          }
        }
        this.esperar('OP', ']', 'Me falta cerrar «]».');
        return { tipo: 'Lista', elementos, linea: t.linea };
      }

      throw new ProgramError(
        `No entiendo esta expresión${t.valor !== undefined ? ` (cerca de «${t.valor}»)` : ''}.`,
        t.linea, 'sintaxis'
      );
    }
  }

  /* ============ 3. Entorno y valores ============ */

  class Entorno {
    constructor(padre) {
      this.variables = new Map();
      this.padre = padre || null;
    }
    definir(nombre, valor) { this.variables.set(nombre, valor); }
    tiene(nombre) {
      let e = this;
      while (e) {
        if (e.variables.has(nombre)) return true;
        e = e.padre;
      }
      return false;
    }
    obtener(nombre) {
      let e = this;
      while (e) {
        if (e.variables.has(nombre)) return e.variables.get(nombre);
        e = e.padre;
      }
      return undefined;
    }
    // Como en Python: asignar crea o actualiza la variable en el ámbito actual.
    // Dentro de una función eso la hace local; fuera, global.
    asignar(nombre, valor) {
      this.variables.set(nombre, valor);
    }
  }

  class FuncionUsuario {
    constructor(nombre, parametros, cuerpo, entorno) {
      this.nombre = nombre;
      this.parametros = parametros;
      this.cuerpo = cuerpo;
      this.entorno = entorno;
    }
  }

  class HechizoBase {
    constructor(nombre, aridad, fn) {
      this.nombre = nombre;
      this.aridad = aridad; // -1 = argumentos variables
      this.fn = fn;         // recibe el array de argumentos
    }
  }

  /* ============ 4. Intérprete ============ */

  class Interprete {
    constructor(builtins, maxInstrucciones) {
      this.builtins = builtins || {};
      this.maxInstrucciones = maxInstrucciones || 30000;
      this.instrucciones = 0;
      this.salida = [];
      this.lineaActual = 1;
      this.profundidad = 0;
    }

    contar(linea) {
      this.instrucciones++;
      if (this.instrucciones > this.maxInstrucciones) {
        throw new ProgramError(
          'Tu programa ejecutó demasiadas instrucciones. ¿Tienes un bucle que nunca termina?',
          linea, 'ejecucion'
        );
      }
    }

    ejecutar(programa) {
      const globalEntorno = new Entorno(null);
      this.definirEstandar(globalEntorno);
      for (const nombre of Object.keys(this.builtins)) {
        globalEntorno.definir(nombre, this.builtins[nombre]);
      }
      try {
        this.ejecutarBloque(programa.cuerpo, globalEntorno);
      } catch (e) {
        if (e instanceof ReturnSignal) {
          throw new ProgramError('«return» solo puede usarse dentro de una función.', this.lineaActual, 'sintaxis');
        }
        if (e instanceof BreakSignal) {
          throw new ProgramError('«break» solo puede usarse dentro de un bucle.', this.lineaActual, 'sintaxis');
        }
        if (e instanceof ContinueSignal) {
          throw new ProgramError('«continue» solo puede usarse dentro de un bucle.', this.lineaActual, 'sintaxis');
        }
        throw e;
      }
      return { entorno: globalEntorno, salida: this.salida, ast: programa };
    }

    definirEstandar(entorno) {
      const interprete = this;

      entorno.definir('print', new HechizoBase('print', -1, (args) => {
        interprete.salida.push(args.map(Interprete.formatear).join(' '));
        return null;
      }));

      entorno.definir('str', new HechizoBase('str', 1, (args) => Interprete.formatear(args[0])));

      entorno.definir('int', new HechizoBase('int', 1, (args) => {
        const v = args[0];
        if (typeof v === 'number') return Math.trunc(v);
        if (typeof v === 'boolean') return v ? 1 : 0;
        if (typeof v === 'string') {
          const n = Number(v.trim());
          if (v.trim() !== '' && Number.isFinite(n)) return Math.trunc(n);
        }
        throw new GameError(`No puedo convertir ${Interprete.nombreTipo(v)} en un número entero.`);
      }));

      entorno.definir('len', new HechizoBase('len', 1, (args) => {
        const v = args[0];
        if (typeof v === 'string' || Array.isArray(v)) return v.length;
        throw new GameError(`len() necesita una lista o un texto, y recibió ${Interprete.nombreTipo(v)}.`);
      }));

      entorno.definir('range', new HechizoBase('range', -1, (args) => {
        if (args.length < 1 || args.length > 3) {
          throw new GameError('range() necesita 1, 2 o 3 números enteros.');
        }
        let inicio = 0;
        let fin = args[0];
        let paso = 1;
        if (args.length >= 2) { inicio = args[0]; fin = args[1]; }
        if (args.length === 3) { paso = args[2]; }
        if (![inicio, fin, paso].every(Number.isInteger)) {
          throw new GameError('range() solo acepta números enteros.');
        }
        if (paso === 0) throw new GameError('range() no puede avanzar de 0 en 0.');
        if (Math.abs((fin - inicio) / paso) > 10000) {
          throw new GameError('range() es demasiado grande para esta demo.');
        }
        const resultado = [];
        if (paso > 0) {
          for (let i = inicio; i < fin; i += paso) resultado.push(i);
        } else {
          for (let i = inicio; i > fin; i += paso) resultado.push(i);
        }
        return resultado;
      }));
    }

    ejecutarBloque(sentencias, entorno) {
      for (const s of sentencias) this.ejecutarSentencia(s, entorno);
    }

    ejecutarSentencia(s, entorno) {
      this.lineaActual = s.linea;
      this.contar(s.linea);

      switch (s.tipo) {
        case 'Pass':
          return;

        case 'Expresion':
          this.evaluar(s.expr, entorno);
          return;

        case 'Asignar':
          entorno.asignar(s.nombre, this.evaluar(s.valor, entorno));
          return;

        case 'AsignarCompuesto': {
          if (!entorno.tiene(s.nombre)) {
            throw new ProgramError(`No existe «${s.nombre}»: crea la variable con «=» antes de usar «${s.op}».`, s.linea, 'ejecucion');
          }
          const actual = entorno.obtener(s.nombre);
          const valor = this.evaluar(s.valor, entorno);
          entorno.asignar(s.nombre, this.operar(s.op.slice(0, -1), actual, valor, s.linea));
          return;
        }

        case 'Funcion':
          entorno.definir(s.nombre, new FuncionUsuario(s.nombre, s.parametros, s.cuerpo, entorno));
          return;

        case 'Return':
          throw new ReturnSignal(s.valor ? this.evaluar(s.valor, entorno) : null);

        case 'Break':
          throw new BreakSignal();

        case 'Continue':
          throw new ContinueSignal();

        case 'Si': {
          for (const rama of s.ramas) {
            if (rama.condicion === null || Interprete.esVerdadero(this.evaluar(rama.condicion, entorno))) {
              this.ejecutarBloque(rama.cuerpo, entorno);
              return;
            }
          }
          return;
        }

        case 'Mientras': {
          while (Interprete.esVerdadero(this.evaluar(s.condicion, entorno))) {
            this.contar(s.linea);
            try {
              this.ejecutarBloque(s.cuerpo, entorno);
            } catch (e) {
              if (e instanceof BreakSignal) break;
              if (e instanceof ContinueSignal) continue;
              throw e;
            }
          }
          return;
        }

        case 'Para': {
          const iterable = this.evaluar(s.iterable, entorno);
          if (!Array.isArray(iterable) && typeof iterable !== 'string') {
            throw new ProgramError('Solo puedo recorrer con «for» listas, textos o un range().', s.linea, 'ejecucion');
          }
          for (const elemento of iterable) {
            this.contar(s.linea);
            entorno.asignar(s.variable, elemento);
            try {
              this.ejecutarBloque(s.cuerpo, entorno);
            } catch (e) {
              if (e instanceof BreakSignal) break;
              if (e instanceof ContinueSignal) continue;
              throw e;
            }
          }
          return;
        }

        default:
          throw new ProgramError('No pude entender esta instrucción.', s.linea, 'ejecucion');
      }
    }

    evaluar(expr, entorno) {
      switch (expr.tipo) {
        case 'Literal':
          return expr.valor;

        case 'Nombre': {
          if (!entorno.tiene(expr.nombre)) {
            throw new ProgramError(
              `No existe «${expr.nombre}». ¿Escribiste bien el nombre o falta crearlo?`,
              expr.linea, 'ejecucion'
            );
          }
          return entorno.obtener(expr.nombre);
        }

        case 'Lista':
          return expr.elementos.map((e) => this.evaluar(e, entorno));

        case 'Unario': {
          const v = this.evaluar(expr.valor, entorno);
          if (expr.op === 'not') return !Interprete.esVerdadero(v);
          if (expr.op === '-') { this.exigirNumero(v, expr.linea, 'negar'); return -v; }
          if (expr.op === '+') { this.exigirNumero(v, expr.linea, 'usar como número'); return v; }
          break;
        }

        case 'Logico': {
          const izq = this.evaluar(expr.izq, entorno);
          if (expr.op === 'and') {
            return Interprete.esVerdadero(izq) ? this.evaluar(expr.der, entorno) : izq;
          }
          return Interprete.esVerdadero(izq) ? izq : this.evaluar(expr.der, entorno);
        }

        case 'Comparacion': {
          const a = this.evaluar(expr.izq, entorno);
          const b = this.evaluar(expr.der, entorno);
          return this.comparar(expr.op, a, b, expr.linea);
        }

        case 'Binaria': {
          const a = this.evaluar(expr.izq, entorno);
          const b = this.evaluar(expr.der, entorno);
          return this.operar(expr.op, a, b, expr.linea);
        }

        case 'Llamada': {
          const funcion = this.evaluar(expr.funcion, entorno);
          const args = expr.args.map((a) => this.evaluar(a, entorno));
          return this.llamar(funcion, args, expr.linea);
        }

        case 'Indice': {
          const objeto = this.evaluar(expr.objeto, entorno);
          const indice = this.evaluar(expr.indice, entorno);
          return this.indexar(objeto, indice, expr.linea);
        }
      }
      throw new ProgramError('No pude entender esta expresión.', expr.linea || this.lineaActual, 'ejecucion');
    }

    llamar(funcion, args, linea) {
      if (funcion instanceof FuncionUsuario) {
        if (args.length !== funcion.parametros.length) {
          throw new ProgramError(
            `La función «${funcion.nombre}()» necesita ${funcion.parametros.length} argumento(s) y recibió ${args.length}.`,
            linea, 'ejecucion'
          );
        }
        if (this.profundidad >= 150) {
          throw new ProgramError(
            `La función «${funcion.nombre}()» se llamó demasiadas veces a sí misma.`,
            linea, 'ejecucion'
          );
        }
        this.profundidad++;
        const entornoLocal = new Entorno(funcion.entorno);
        funcion.parametros.forEach((p, i) => entornoLocal.definir(p, args[i]));
        try {
          this.ejecutarBloque(funcion.cuerpo, entornoLocal);
        } catch (e) {
          if (e instanceof ReturnSignal) return e.valor;
          if (e instanceof BreakSignal || e instanceof ContinueSignal) {
            throw new ProgramError('«break» y «continue» solo pueden usarse dentro de un bucle.', linea, 'sintaxis');
          }
          throw e;
        } finally {
          this.profundidad--;
        }
        return null;
      }

      if (funcion instanceof HechizoBase) {
        if (funcion.aridad >= 0 && args.length !== funcion.aridad) {
          throw new ProgramError(
            `El hechizo «${funcion.nombre}()» necesita ${funcion.aridad} argumento(s) y recibió ${args.length}.`,
            linea, 'ejecucion'
          );
        }
        try {
          const resultado = funcion.fn(args);
          return resultado === undefined ? null : resultado;
        } catch (e) {
          if (e instanceof GameError) throw new ProgramError(e.message, linea, 'ejecucion');
          if (e instanceof ProgramError) {
            if (!e.linea) e.linea = linea;
            throw e;
          }
          throw e;
        }
      }

      throw new ProgramError('Esto no es una función: no puedo llamarlo con «()».', linea, 'ejecucion');
    }

    exigirNumero(v, linea, verbo) {
      if (typeof v !== 'number') {
        throw new ProgramError(`No puedo ${verbo} ${Interprete.nombreTipo(v)} como si fuera un número.`, linea, 'ejecucion');
      }
    }

    comparar(op, a, b, linea) {
      if (op === '==') return Interprete.iguales(a, b);
      if (op === '!=') return !Interprete.iguales(a, b);

      const ambosNumero = typeof a === 'number' && typeof b === 'number';
      const ambosTexto = typeof a === 'string' && typeof b === 'string';
      if (!ambosNumero && !ambosTexto) {
        throw new ProgramError(
          'Solo puedo comparar con «<», «>», «<=» o «>=» dos números o dos textos.',
          linea, 'ejecucion'
        );
      }
      if (op === '<') return a < b;
      if (op === '>') return a > b;
      if (op === '<=') return a <= b;
      if (op === '>=') return a >= b;
      return false;
    }

    operar(op, a, b, linea) {
      if (op === '+') {
        if (typeof a === 'number' && typeof b === 'number') return a + b;
        if (typeof a === 'string' && typeof b === 'string') return a + b;
        throw new ProgramError(
          `No puedo sumar ${Interprete.nombreTipo(a)} y ${Interprete.nombreTipo(b)}.`,
          linea, 'ejecucion'
        );
      }

      if (typeof a !== 'number' || typeof b !== 'number') {
        throw new ProgramError(
          `Solo puedo usar «${op}» con números, y recibí ${Interprete.nombreTipo(a)} y ${Interprete.nombreTipo(b)}.`,
          linea, 'ejecucion'
        );
      }

      switch (op) {
        case '-': return a - b;
        case '*': return a * b;
        case '/':
          if (b === 0) throw new ProgramError('No se puede dividir entre cero.', linea, 'ejecucion');
          return a / b;
        case '//':
          if (b === 0) throw new ProgramError('No se puede dividir entre cero.', linea, 'ejecucion');
          return Math.floor(a / b);
        case '%':
          if (b === 0) throw new ProgramError('No se puede calcular el resto entre cero.', linea, 'ejecucion');
          return a % b;
        case '**':
          return a ** b;
        default:
          throw new ProgramError(`No conozco el operador «${op}».`, linea, 'ejecucion');
      }
    }

    indexar(objeto, indice, linea) {
      if (!Array.isArray(objeto) && typeof objeto !== 'string') {
        throw new ProgramError(`No puedo sacar posiciones de ${Interprete.nombreTipo(objeto)}.`, linea, 'ejecucion');
      }
      if (!Number.isInteger(indice)) {
        throw new ProgramError('El índice para acceder a una posición debe ser un número entero.', linea, 'ejecucion');
      }
      const tamano = objeto.length;
      let real = indice;
      if (real < 0) real += tamano;
      if (real < 0 || real >= tamano) {
        throw new ProgramError(
          `La posición [${indice}] está fuera de rango (tamaño ${tamano}).`,
          linea, 'ejecucion'
        );
      }
      return objeto[real];
    }

    /* ---- Utilidades estáticas ---- */

    static esVerdadero(v) {
      if (v === null || v === undefined) return false;
      if (typeof v === 'boolean') return v;
      if (typeof v === 'number') return v !== 0 && !Number.isNaN(v);
      if (typeof v === 'string') return v.length > 0;
      if (Array.isArray(v)) return v.length > 0;
      return true;
    }

    static iguales(a, b) {
      return a === b;
    }

    static nombreTipo(v) {
      if (typeof v === 'number') return 'un número';
      if (typeof v === 'string') return 'un texto';
      if (typeof v === 'boolean') return 'un booleano';
      if (Array.isArray(v)) return 'una lista';
      if (v === null || v === undefined) return 'None';
      if (v instanceof FuncionUsuario || v instanceof HechizoBase) return 'una función';
      return 'ese valor';
    }

    static formatear(v) {
      if (v === null || v === undefined) return 'None';
      if (typeof v === 'boolean') return v ? 'True' : 'False';
      if (typeof v === 'number') return String(v);
      if (typeof v === 'string') return v;
      if (Array.isArray(v)) return '[' + v.map(Interprete.formatear).join(', ') + ']';
      if (v instanceof FuncionUsuario) return `<función ${v.nombre}>`;
      if (v instanceof HechizoBase) return `<hechizo ${v.nombre}>`;
      return String(v);
    }
  }

  /* ============ 5. API pública ============ */

  function ejecutar(codigo, opciones) {
    opciones = opciones || {};
    const tokens = tokenizar(codigo);
    const parser = new Parser(tokens);
    const programa = parser.parsePrograma();
    const interprete = new Interprete(opciones.builtins, opciones.maxInstrucciones);
    return interprete.ejecutar(programa);
  }

  /** Convierte la salida de print() en líneas limpias, sin líneas vacías al final. */
  function normalizarSalida(salida) {
    const lineas = [];
    for (const item of salida || []) {
      for (const parte of String(item).split('\n')) {
        lineas.push(parte.replace(/\s+$/, ''));
      }
    }
    while (lineas.length && lineas[lineas.length - 1] === '') lineas.pop();
    return lineas;
  }

  function crearHechizo(nombre, aridad, fn) {
    return new HechizoBase(nombre, aridad, fn);
  }

  /** Invoca una función del usuario con unos argumentos dados (usado por verificadores con casos ocultos). */
  function invocar(funcion, args) {
    const interprete = new Interprete(null, 30000);
    return interprete.llamar(funcion, Array.isArray(args) ? args : [], null);
  }

  function esFuncion(valor) {
    return valor instanceof FuncionUsuario || valor instanceof HechizoBase;
  }

  function parametrosDe(valor) {
    return valor instanceof FuncionUsuario ? valor.parametros.slice() : [];
  }

  global.Interpreter = {
    ejecutar,
    normalizarSalida,
    crearHechizo,
    invocar,
    esFuncion,
    parametrosDe,
    formatear: Interprete.formatear,
    ProgramError,
    GameError,
  };
})(typeof window !== 'undefined' ? window : globalThis);
