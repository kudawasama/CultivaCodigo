/*
 * Tests de CultivaCódigo (Node, sin dependencias).
 * Uso: node tests/run.js
 * Cubre: intérprete, niveles (pista/ejemplo), trampas de evaluación y estructura del RPG.
 */
'use strict';

const assert = require('assert');
const path = require('path');

global.window = global;
require(path.join(__dirname, '..', 'js', 'core', 'interpreter.js'));
require(path.join(__dirname, '..', 'js', 'game', 'levels.js'));
require(path.join(__dirname, '..', 'js', 'game', 'progression.js'));
require(path.join(__dirname, '..', 'js', 'game', 'worlds.js'));
require(path.join(__dirname, '..', 'js', 'game', 'world.js'));
require(path.join(__dirname, '..', 'js', 'game', 'farm.js'));
require(path.join(__dirname, '..', 'js', 'ui', 'insignias.js'));
require(path.join(__dirname, '..', 'js', 'core', 'storage.js'));
require(path.join(__dirname, '..', 'js', 'core', 'backup.js'));
require(path.join(__dirname, '..', 'js', 'core', 'revisor.js'));
const Progression = global.Progresion;

let pasadas = 0;
const fallidas = [];

function prueba(nombre, fn) {
  try {
    fn();
    pasadas++;
    console.log('  ok   ' + nombre);
  } catch (error) {
    fallidas.push({ nombre, error });
    console.log('  FALLA ' + nombre + ': ' + (error && error.message ? error.message.split('\n')[0] : error));
  }
}

function grupo(nombre, fn) {
  console.log('\n' + nombre);
  fn();
}

function ejecutar(codigo) {
  const r = Interpreter.ejecutar(codigo);
  return {
    lineas: Interpreter.normalizarSalida(r.salida),
    salida: r.salida,
    entorno: r.entorno,
    codigo,
    ast: r.ast,
  };
}

function lineas(codigo) {
  return ejecutar(codigo).lineas;
}

function errorDe(codigo) {
  try {
    Interpreter.ejecutar(codigo);
  } catch (error) {
    return error;
  }
  throw new Error('Se esperaba un error, pero el programa terminó sin errores.');
}

function nivel(id) {
  const n = NIVELES.find((x) => x.id === id);
  assert.ok(n, 'no existe el nivel ' + id);
  return n;
}

function verificar(id, codigo) {
  const n = nivel(id);
  return n.verificar(ejecutar(codigo));
}

/* =====================================================================
 * 1. Intérprete
 * ===================================================================== */

grupo('Intérprete — operaciones y textos', () => {
  prueba('suma y resta', () => assert.deepStrictEqual(lineas('print(2 + 3)\nprint(10 - 4)'), ['5', '6']));
  prueba('precedencia de multiplicación', () => assert.deepStrictEqual(lineas('print(2 + 3 * 4)'), ['14']));
  prueba('paréntesis cambian el orden', () => assert.deepStrictEqual(lineas('print((2 + 3) * 4)'), ['20']));
  prueba('división entera y resto', () => {
    assert.deepStrictEqual(lineas('print(17 // 5)\nprint(17 % 5)'), ['3', '2']);
  });
  prueba('división normal con decimales', () => assert.deepStrictEqual(lineas('print(2 / 4)'), ['0.5']));
  prueba('potencia y asociatividad a la derecha', () => {
    assert.deepStrictEqual(lineas('print(2 ** 6)'), ['64']);
    assert.deepStrictEqual(lineas('print(2 ** 3 ** 2)'), ['512']);
    assert.deepStrictEqual(lineas('print(-2 ** 2)'), ['-4']);
    assert.deepStrictEqual(lineas('print(2 ** -1)'), ['0.5']);
  });
  prueba('textos entre comillas y concatenación', () => {
    assert.deepStrictEqual(lineas('print("Hola, " + "mundo")'), ['Hola, mundo']);
    assert.deepStrictEqual(lineas("print('hola')"), ['hola']);
  });
  prueba('print con varios valores', () => {
    assert.deepStrictEqual(lineas('print(True, False, None)'), ['True False None']);
    assert.deepStrictEqual(lineas('print(1, "x", [1, 2])'), ['1 x [1, 2]']);
  });
  prueba('comparaciones y lógica', () => {
    assert.deepStrictEqual(lineas('print(3 > 2 and 2 >= 2)'), ['True']);
    assert.deepStrictEqual(lineas('print(1 == 2 or not False)'), ['True']);
    assert.deepStrictEqual(lineas('print(5 != 5)'), ['False']);
  });
  prueba('bugs aritméticos: precedencia de unarios', () => {
    assert.deepStrictEqual(lineas('print(-3 + 5)'), ['2']);
    assert.deepStrictEqual(lineas('print(+3 - 1)'), ['2']);
  });
});

grupo('Intérprete — variables y condicionales', () => {
  prueba('asignación y reutilización', () => {
    assert.deepStrictEqual(lineas('a = 5\nb = 3\nprint(a * b)'), ['15']);
  });
  prueba('asignación aumentada (+=, -=, *=, /=, //=, %=)', () => {
    assert.deepStrictEqual(lineas('x = 5\nx += 3\nprint(x)'), ['8']);
    assert.deepStrictEqual(lineas('x = 10\nx -= 2\nx *= 3\nprint(x)'), ['24']);
    assert.deepStrictEqual(lineas('x = 9\nx //= 2\nprint(x)'), ['4']);
    assert.deepStrictEqual(lineas('x = 10\nx %= 3\nprint(x)'), ['1']);
    assert.deepStrictEqual(lineas('x = 9\nx /= 2\nprint(x)'), ['4.5']);
    assert.deepStrictEqual(lineas('s = "ho"\ns += "la"\nprint(s)'), ['hola']);
  });

  prueba('+= sobre variable inexistente da error con pista', () => {
    const e = errorDe('y += 1');
    assert.ok(/No existe «y»/.test(e.message), e.message);
    assert.ok(/\+=/.test(e.message), e.message);
  });

  prueba('asignación en cadena dentro de función es local', () => {
    const codigo = 'x = 10\ndef f():\n    x = 1\n    return x\nprint(f(), x)';
    assert.deepStrictEqual(lineas(codigo), ['1 10']);
  });
  prueba('if / elif / else', () => {
    const codigo = 'hora = 14\nif hora < 12:\n    print("días")\nelif hora < 20:\n    print("tardes")\nelse:\n    print("noches")';
    assert.deepStrictEqual(lineas(codigo), ['tardes']);
  });
  prueba('if anidado', () => {
    const codigo = 'a = 2\nif a > 0:\n    if a % 2 == 0:\n        print("par positivo")';
    assert.deepStrictEqual(lineas(codigo), ['par positivo']);
  });
});

grupo('Intérprete — funciones', () => {
  prueba('def con parámetro y return', () => {
    assert.deepStrictEqual(lineas('def doble(n):\n    return n * 2\nprint(doble(8))'), ['16']);
  });
  prueba('varios parámetros', () => {
    assert.deepStrictEqual(lineas('def suma(a, b):\n    return a + b\nprint(suma(2, 3))'), ['5']);
  });
  prueba('recursión (factorial)', () => {
    const codigo = 'def fact(n):\n    if n <= 1:\n        return 1\n    return n * fact(n - 1)\nprint(fact(5))';
    assert.deepStrictEqual(lineas(codigo), ['120']);
  });
  prueba('función sin return devuelve None', () => {
    assert.deepStrictEqual(lineas('def nada():\n    pass\nprint(nada())'), ['None']);
  });
  prueba('print como valor de retorno', () => {
    assert.deepStrictEqual(lineas('def saluda(n):\n    print("Hola, " + n)\nsaluda("Ada")'), ['Hola, Ada']);
  });
});

grupo('Intérprete — bucles', () => {
  prueba('for con range y acumulador', () => {
    const codigo = 'suma = 0\nfor i in range(1, 6):\n    suma = suma + i\nprint(suma)';
    assert.deepStrictEqual(lineas(codigo), ['15']);
  });
  prueba('for con range de paso negativo', () => {
    assert.deepStrictEqual(lineas('for i in range(3, 0, -1):\n    print(i)'), ['3', '2', '1']);
  });
  prueba('while con cuenta atrás', () => {
    const codigo = 'n = 3\nwhile n >= 1:\n    print(n)\n    n = n - 1';
    assert.deepStrictEqual(lineas(codigo), ['3', '2', '1']);
  });
  prueba('break y continue', () => {
    const codigo = 'for i in range(1, 11):\n    if i == 4:\n        continue\n    if i == 8:\n        break\n    print(i)';
    assert.deepStrictEqual(lineas(codigo), ['1', '2', '3', '5', '6', '7']);
  });
  prueba('while con break', () => {
    const codigo = 'n = 0\nwhile True:\n    n = n + 1\n    if n == 3:\n        break\nprint(n)';
    assert.deepStrictEqual(lineas(codigo), ['3']);
  });
  prueba('recorrer lista con for', () => {
    const codigo = 'for nombre in ["Ada", "Alan"]:\n    print("Hola, " + nombre)';
    assert.deepStrictEqual(lineas(codigo), ['Hola, Ada', 'Hola, Alan']);
  });
  prueba('recorrer texto con for', () => {
    assert.deepStrictEqual(lineas('for c in "abc":\n    print(c)'), ['a', 'b', 'c']);
  });
});

grupo('Intérprete — listas y utilidades', () => {
  prueba('lista, índices y len', () => {
    const codigo = 'frutas = ["manzana", "pera", "uva"]\nprint(len(frutas))\nprint(frutas[0])\nprint(frutas[-1])';
    assert.deepStrictEqual(lineas(codigo), ['3', 'manzana', 'uva']);
  });
  prueba('str(), int() y len() de texto', () => {
    assert.deepStrictEqual(lineas('print(str(12) + "!")\nprint(int("7") + 1)\nprint(len("hola"))'), ['12!', '8', '4']);
  });
  prueba('truthiness de listas y textos', () => {
    assert.deepStrictEqual(lineas('if []:\n    print("no")\nelse:\n    print("vacía")'), ['vacía']);
  });
});

grupo('Intérprete — errores con pista', () => {
  prueba('expresión incompleta (sintaxis, con línea)', () => {
    const e = errorDe('print(2 + )');
    assert.strictEqual(e.name, 'ProgramError');
    assert.strictEqual(e.tipo, 'sintaxis');
    assert.strictEqual(e.linea, 1);
  });
  prueba('«=» en vez de «==» en condición', () => {
    const e = errorDe('if 1 = 2:\n    pass');
    assert.ok(/==/.test(e.message), e.message);
    assert.strictEqual(e.linea, 1);
  });
  prueba('falta «:» tras if', () => {
    const e = errorDe('if 1 < 2\n    print(1)');
    assert.ok(/«:»/.test(e.message), e.message);
  });
  prueba('falta paréntesis en llamada', () => {
    const e = errorDe('print "hola"');
    assert.ok(/paréntesis/.test(e.message), e.message);
  });
  prueba('sangría inesperada al inicio', () => {
    const e = errorDe('    print(1)');
    assert.ok(/sangría/.test(e.message), e.message);
  });
  prueba('bloque sin indentar', () => {
    const e = errorDe('if True:\nprint(1)');
    assert.ok(/sangría/.test(e.message), e.message);
  });
  prueba('nombre inexistente', () => {
    const e = errorDe('print(noexiste)');
    assert.ok(/No existe «noexiste»/.test(e.message), e.message);
  });
  prueba('división entre cero', () => {
    const e = errorDe('print(1 / 0)');
    assert.ok(/dividir entre cero/.test(e.message), e.message);
  });
  prueba('índice fuera de rango', () => {
    const e = errorDe('l = [1, 2]\nprint(l[5])');
    assert.ok(/fuera de rango/.test(e.message), e.message);
  });
  prueba('bucle infinito cortado por límite de instrucciones', () => {
    const e = errorDe('while True:\n    pass');
    assert.ok(/demasiadas instrucciones/.test(e.message), e.message);
  });
  prueba('recursión infinita cortada', () => {
    const e = errorDe('def f(n):\n    return f(n)\nf(1)');
    assert.ok(/demasiadas veces/.test(e.message), e.message);
  });
  prueba('return fuera de función', () => {
    const e = errorDe('return 5');
    assert.ok(/return/.test(e.message), e.message);
  });
  prueba('llamar a algo que no es función', () => {
    const e = errorDe('x = 5\nprint(x(2))');
    assert.ok(/no es una función/.test(e.message), e.message);
  });
  prueba('argumentos incorrectos', () => {
    const e = errorDe('print(1, 2)\nrange()');
    assert.ok(/range\(\)/.test(e.message), e.message);
  });
});

/* =====================================================================
 * 2. Niveles
 * ===================================================================== */

grupo('Niveles — estructura', () => {
  prueba('111 misiones con ids únicos y todas asignadas a un mundo', () => {
    assert.strictEqual(NIVELES.length, 111);
    const ids = NIVELES.map((n) => n.id);
    assert.strictEqual(new Set(ids).size, ids.length);
    const enMundos = MUNDOS.flatMap((m) => m.misiones.map((x) => x.id));
    assert.strictEqual(new Set(enMundos).size, enMundos.length);
    for (const id of ids) assert.ok(enMundos.includes(id), 'misión sin mundo: ' + id);
  });

  prueba('las misiones fijas devuelven siempre el mismo ejercicio', () => {
    const fijas = NIVELES.filter((n) => n.fija);
    assert.ok(fijas.length >= 20, 'debería haber misiones fijas nuevas');
    for (const n of fijas) {
      const a = n.generar(1);
      const b = n.generar(99999);
      assert.deepStrictEqual(a.esperado, b.esperado);
      assert.strictEqual(a.historia, b.historia);
    }
  });

  prueba('campos base y generador en cada nivel', () => {
    for (const n of NIVELES) {
      assert.ok(n.titulo && n.concepto && n.etiqueta, 'textos base del nivel ' + n.id);
      assert.ok(Array.isArray(n.explicacion) && n.explicacion.length >= 3, 'explicación del nivel ' + n.id);
      assert.ok(Progression.RAMAS[n.rama], 'rama válida del nivel ' + n.id);
      assert.ok(Number.isInteger(n.xp) && n.xp > 0, 'xp del nivel ' + n.id);
      assert.strictEqual(typeof n.generar, 'function', 'generador del nivel ' + n.id);
    }
    const usadas = new Set(NIVELES.map((n) => n.rama));
    assert.strictEqual(usadas.size, Object.keys(Progression.RAMAS).length, 'todas las ramas tienen niveles');
  });

  prueba('misma semilla genera el mismo ejercicio (determinista)', () => {
    for (const n of NIVELES) {
      const a = n.generar(12345);
      const b = n.generar(12345);
      assert.deepStrictEqual(a.esperado, b.esperado);
      assert.strictEqual(a.historia, b.historia);
    }
  });

  prueba('XP base total de las 111 misiones', () => {
    const total = NIVELES.reduce((s, n) => s + n.xp, 0);
    assert.strictEqual(total, 14415);
  });
});

grupo('Mundos — compuertas, orden y práctica', () => {
  prueba('7 mundos con nivel mínimo y prueba final', () => {
    assert.strictEqual(MUNDOS.length, 7);
    MUNDOS.forEach((mundo, i) => {
      assert.ok(mundo.id && mundo.nombre && mundo.descripcion, 'textos del mundo ' + i);
      assert.ok(Number.isInteger(mundo.nivelRequerido) && mundo.nivelRequerido >= 1);
      assert.ok(mundo.misiones.some((m) => m.dificultad === 'prueba'), 'prueba final en ' + mundo.id);
    });
    assert.strictEqual(MUNDOS[0].nivelRequerido, 1);
    assert.ok(MUNDOS[0].misiones.some((m) => m.opcional), 'práctica opcional en Mundo 1');
  });

  prueba('todos los mundos tienen 14 misiones + la 15.ª prueba final', () => {
    for (const mundo of MUNDOS) {
      const obligatorias = mundo.misiones.filter((m) => !m.opcional);
      assert.strictEqual(obligatorias.length, 15, mundo.id);
      assert.strictEqual(obligatorias[14].dificultad, 'prueba', mundo.id);
      assert.ok(obligatorias.slice(0, 14).every((m) => m.dificultad !== 'prueba'), mundo.id);
    }
  });

  prueba('una misión se desbloquea en orden dentro del mundo', () => {
    const estado = { xp: 0, completados: [] };
    const [m1, m2] = MUNDOS[0].misiones;
    assert.ok(CultivaMundos.misionDesbloqueada(m1.id, estado).ok);
    assert.strictEqual(CultivaMundos.misionDesbloqueada(m2.id, estado).ok, false);
    estado.completados.push(m1.id);
    assert.ok(CultivaMundos.misionDesbloqueada(m2.id, estado).ok);
  });

  prueba('las opcionales se abren con el mundo y no bloquean el orden', () => {
    const estado = { xp: 0, completados: [] };
    const opcional = MUNDOS[0].misiones.find((m) => m.opcional);
    assert.ok(CultivaMundos.misionDesbloqueada(opcional.id, estado).ok);
    assert.strictEqual(CultivaMundos.siguienteMision(MUNDOS[0].misiones[0].id), MUNDOS[0].misiones[1].id);
  });

  prueba('mundo bloqueado si el jugador no llega al nivel mínimo', () => {
    const mundo2 = MUNDOS[1];
    const sinXP = { xp: 0, completados: [] };
    assert.ok(mundo2.nivelRequerido >= 2);
    assert.strictEqual(CultivaMundos.mundoDesbloqueado(mundo2, sinXP).ok, false);
    const mundo1 = MUNDOS[0];
    const conNivel = { xp: Progression.xpParaNivel(mundo2.nivelRequerido), completados: mundo1.misiones.map((m) => m.id) };
    const r = CultivaMundos.mundoDesbloqueado(mundo2, conNivel);
    assert.ok(r.ok, r.motivo || 'debería abrirse');
  });

  prueba('mundo siguiente bloqueado si falta la prueba final del anterior', () => {
    const mundo2 = MUNDOS[1];
    const r = CultivaMundos.mundoDesbloqueado(mundo2, { xp: Progression.xpParaNivel(10), completados: [] });
    assert.strictEqual(r.ok, false);
    assert.ok(r.motivo.includes('prueba final'), r.motivo);
  });
});

const SEMILLAS = [1, 7, 42, 1234, 99999, 555, 2024, 88];
const NUMERICO = /^-?\d+(\.\d+)?$/;

grupo('Niveles — ejercicios aleatorios (pista y ejemplo resuelven)', () => {
  for (const n of NIVELES) {
    prueba(`nivel ${n.id} · ${n.titulo}: 8 variantes con pista y ejemplo`, () => {
      for (const semilla of SEMILLAS) {
        const v = n.generar(semilla);
        if (!n.fija) assert.strictEqual(v.semilla, semilla, 'semilla');
        assert.ok(v.historia && v.objetivoTexto && v.codigoInicial, 'textos de la variante');
        assert.ok(Array.isArray(v.esperado) && v.esperado.length > 0, 'esperado');
        assert.ok(Array.isArray(v.pistas) && v.pistas.length >= 2 && v.pistas[0].codigo, 'pistas con código');
        assert.strictEqual(typeof v.verificar, 'function', 'verificar');
        const ctxPista = ejecutar(v.pistas[0].codigo);
        const rp = v.verificar(ctxPista);
        assert.ok(rp.ok, `semilla ${semilla}: la pista no pasa (${rp.detalle})`);
        const ctxEj = ejecutar(v.ejemplo);
        assert.deepStrictEqual(ctxEj.lineas, v.esperado.slice(), `semilla ${semilla}: salida del ejemplo`);
        const re = v.verificar(ctxEj);
        assert.ok(re.ok, `semilla ${semilla}: el ejemplo no pasa (${re.detalle})`);
      }
    });
  }
});

grupo('Niveles — las variantes cambian de ejercicio', () => {
  for (const n of NIVELES) {
    if (n.fija) continue;
    prueba(`nivel ${n.id} · ${n.titulo}: al menos 2 ejercicios distintos`, () => {
      const salidas = new Set();
      for (const semilla of SEMILLAS) salidas.add(JSON.stringify(n.generar(semilla).esperado));
      assert.ok(salidas.size >= 2, `solo ${salidas.size} variante(s) distinta(s) en ${SEMILLAS.length} semillas`);
    });
  }
});

grupo('Niveles — trampas y alternativas (sobre variantes)', () => {
  const variante = (id, semilla = 42) => nivel(id).generar(semilla);
  const codigoHardcodeado = (esperado) => esperado.map((linea) => {
    if (NUMERICO.test(linea) || linea === 'True' || linea === 'False') return `print(${linea})`;
    return `print("${linea}")`;
  }).join('\n');

  const trampas = [
    [1, (v) => ({ codigo: codigoHardcodeado(v.esperado), fragmento: 'usa + y -' })],
    [2, (v) => ({ codigo: codigoHardcodeado(v.esperado), fragmento: 'multiplicación' })],
    [3, (v) => ({ codigo: 'print(12)', fragmento: 'Tu programa mostró' })],
    [4, (v) => ({ codigo: `print("${v.esperado[0]}")`, fragmento: 'variable' })],
    [5, (v) => ({ codigo: `print(${v.esperado[0]})`, fragmento: 'dos variables' })],
    [6, (v) => ({ codigo: `hora = ${v.datos.hora}\nprint("${v.esperado[0]}")`, fragmento: 'if' })],
    [7, (v) => ({ codigo: `def doble(n):\n    print(n * 2)\ndoble(${v.datos.n})`, fragmento: 'return' })],
    [8, (v) => ({ codigo: codigoHardcodeado(v.esperado), fragmento: 'for' })],
    [9, (v) => ({ codigo: codigoHardcodeado(v.esperado), fragmento: '//' })],
    [10, (v) => ({ codigo: codigoHardcodeado(v.esperado), fragmento: '**' })],
    [11, (v) => ({ codigo: codigoHardcodeado(v.esperado), fragmento: 'edad' })],
    [12, (v) => ({ codigo: codigoHardcodeado(v.esperado), fragmento: '**' })],
    [13, (v) => ({ codigo: codigoHardcodeado(v.esperado), fragmento: 'while' })],
    [14, (v) => ({ codigo: `for i in range(1, ${v.datos.total + 1}):\n    if i == ${v.datos.saltar}:\n        continue\n    print(i)`, fragmento: 'break' })],
    [15, (v) => ({ codigo: codigoHardcodeado(v.esperado), fragmento: 'frutas' })],
    [16, (v) => ({ codigo: codigoHardcodeado(v.esperado), fragmento: 'equipo' })],
    [17, (v) => ({ codigo: `numeros = [${v.datos.numeros.join(', ')}]\nfor numero in numeros:\n    if numero % 2 == 0:\n        print(numero)\nfor n in range(${v.datos.cuenta}, 0, -1):\n    print(n)`, fragmento: 'while' })],
    [18, (v) => ({ codigo: codigoHardcodeado(v.esperado), fragmento: 'area' })],
    [19, (v) => ({ codigo: codigoHardcodeado(v.esperado), fragmento: 'doble' })],
    [20, (v) => ({ codigo: `edad = ${v.datos.edad}\nprint("${v.esperado[0]}")\nprint(${v.esperado[1]})`, fragmento: 'str(' })],
    [21, (v) => ({ codigo: codigoHardcodeado(v.esperado), fragmento: 'total_con_iva' })],
    [7, (v) => ({ codigo: `def doble(n):\n    return ${v.datos.doble}\nprint(doble(${v.datos.n}))`, fragmento: 'Debe funcionar para cualquier valor' })],
    [18, (v) => ({ codigo: `def area(base, altura):\n    return ${v.datos.superficie}\nprint(area(${v.datos.base}, ${v.datos.altura}))`, fragmento: 'Debe funcionar para cualquier valor' })],
    [19, (v) => ({ codigo: `def doble(n):\n    return ${v.datos.k * 2}\ndef cuadruple(n):\n    return doble(doble(n))\nprint(cuadruple(${v.datos.k}))`, fragmento: 'Debe funcionar para cualquier valor' })],
    [21, (v) => ({ codigo: `def total_con_iva(precio, iva):\n    return ${v.datos.total} + 0 * 0 // 1\nprint("Total con IVA: " + str(total_con_iva(${v.datos.precio}, ${v.datos.iva})))`, fragmento: 'Debe funcionar para cualquier valor' })],
    [22, (v) => ({ codigo: `numeros = [${v.datos.numeros.join(', ')}]\ndef contar_mayores(lista, limite):\n    total = ${v.esperado[0]}\n    for x in lista:\n        if x > limite:\n            total = total\n    return total\nprint(contar_mayores(numeros, ${v.datos.limite}))`, fragmento: 'Debe funcionar para cualquier valor' })],
    [23, (v) => ({ codigo: `dias = [${v.datos.dias.map((d) => '"' + d + '"').join(', ')}]\nfindes = 0\nfor dia in dias:\n    if dia == "sábado":\n        findes += 1\n    if dia == "domingo":\n        findes += 1\nprint(findes)`, fragmento: 'or' })],
    [23, (v) => ({ codigo: `dias = [${v.datos.dias.map((d) => '"' + d + '"').join(', ')}]\nfindes = 0\nfor dia in dias:\n    if dia == "sábado" or dia == "domingo":\n        findes = findes + 1\nprint(findes)`, fragmento: '+=' })],
    [24, (v) => ({ codigo: `def suma_hasta(n):\n    total = 0\n    i = 1\n    while i <= n:\n        total = total + i\n        i = i + 1\n    return total\nprint("Suma: " + str(suma_hasta(${v.datos.n})))`, fragmento: '+=' })],
    [24, (v) => ({ codigo: `def suma_hasta(n):\n    total = 0\n    for j in range(0, n):\n        total += 1\n    return total\nprint("Suma: " + str(suma_hasta(${v.datos.n})))`, fragmento: 'while' })],
    [25, () => ({ codigo: 'print(1)', fragmento: 'Tu programa mostró' })],
    [29, () => ({ codigo: 'print("Hola, mundo")', fragmento: 'operador +' })],
    [39, () => ({ codigo: 'print("Nace un guerrero")\nprint("Hola, mundo")\nprint("Soy Ada")\nprint("Listo para el campo de batalla")', fragmento: 'operador +' })],
    [40, () => ({ codigo: 'print("Edad: 12")\nprint("Monedas: 5")\nprint(12)', fragmento: 'Declara edad' })],
    [41, () => ({ codigo: 'numero = 7\nprint("impar")\nprint("entre 1 y 9")\nprint("listo")', fragmento: 'if' })],
    [46, () => ({ codigo: 'def eco(texto, veces):\n    print(texto)\neco("Hola", 3)', fragmento: 'for' })],
    [47, () => ({ codigo: 'numeros = [3, 5, 7, 10]\ndef suma_lista(lista):\n    total = 10\n    for x in lista:\n        total = total\n    return total\nprint(suma_lista(numeros))', fragmento: 'Debe funcionar para cualquier valor' })],
    [48, () => ({ codigo: 'print(13)', fragmento: 'operador' })],
    [68, () => ({ codigo: 'print("mayor")', fragmento: 'if' })],
    [80, () => ({ codigo: 'print("Hola")', fragmento: 'función saludar' })],
    [84, () => ({ codigo: 'def triple(n):\n    return 12\nprint(triple(4))', fragmento: 'Debe funcionar para cualquier valor' })],
    [85, () => ({ codigo: 'def sumar(a, b):\n    return 13\nprint(sumar(4, 9))', fragmento: 'Debe funcionar para cualquier valor' })],
    [91, () => ({ codigo: 'print("Hola")\nprint("Hola")\nprint("Hola")', fragmento: 'bucle for' })],
    [99, () => ({ codigo: 'frutas = ["pera", "uva", "kiwi", "higo"]\nprint(4)', fragmento: 'len' })],
    [103, () => ({ codigo: 'def es_par(n):\n    return True\nprint(es_par(6))\nprint(es_par(7))', fragmento: 'Tu programa mostró' })],
    [106, () => ({ codigo: 'numeros = [2, 5, 8, 11, 14]\nfor n in numeros:\n    print(n)', fragmento: 'Tu programa mostró' })],
    [107, () => ({ codigo: 'n = 4\ntotal = 0\nwhile n > 0:\n    total = total + n\n    n = n - 1\nprint(total)', fragmento: '+=' })],
  ];

  for (const [id, construir] of trampas) {
    prueba(`nivel ${id} rechaza solución tramposa`, () => {
      const v = variante(id);
      const { codigo, fragmento } = construir(v);
      const r = v.verificar(ejecutar(codigo));
      assert.strictEqual(r.ok, false, 'no debería superar el nivel');
      assert.ok(r.detalle && r.detalle.includes(fragmento), `detalle inesperado: ${r.detalle}`);
    });
  }

  prueba('nivel 13: bucle infinito se corta con aviso', () => {
    const e = errorDe('n = 5\nwhile n >= 1:\n    print(n)');
    assert.ok(/demasiadas instrucciones/.test(e.message), e.message);
  });

  prueba('nivel 6: una variante de noche espera «Buenas noches»', () => {
    for (const semilla of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]) {
      const v = variante(6, semilla);
      if (v.datos.hora >= 20) {
        assert.deepStrictEqual(v.esperado, ['Buenas noches']);
        return;
      }
    }
    assert.fail('ninguna semilla dio hora de noche');
  });

  prueba('nivel 11: una variante con carnet False espera «Revisión pendiente»', () => {
    for (const semilla of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) {
      const v = variante(11, semilla);
      if (v.datos.carnet === false) {
        assert.strictEqual(v.esperado[1], 'Revisión pendiente');
        if (v.datos.edad < 18) assert.strictEqual(v.esperado[0], 'No puede conducir');
        return;
      }
    }
    assert.fail('ninguna semilla dio carnet False');
  });

  prueba('soluciones alternativas válidas (nivel 1 y 8)', () => {
    const v1 = variante(1);
    const codigo1 = `print(${v1.datos.a} + ${v1.datos.b})\nprint(${v1.datos.c} - ${v1.datos.d})`;
    assert.ok(v1.verificar(ejecutar(codigo1)).ok);
    const v8 = variante(8);
    const codigo8 = `for n in range(${v8.datos.inicio}, ${v8.datos.fin + 1}):\n    print(n)`;
    assert.ok(v8.verificar(ejecutar(codigo8)).ok);
  });
});

grupo('Progresión — XP, talentos, chispas y registro de ejercicios', () => {
  prueba('curva de XP: 100, 300, 600, 1000, 1500…', () => {
    assert.strictEqual(Progression.xpParaNivel(1), 0);
    assert.strictEqual(Progression.xpParaNivel(2), 100);
    assert.strictEqual(Progression.xpParaNivel(3), 300);
    assert.strictEqual(Progression.xpParaNivel(4), 600);
    assert.strictEqual(Progression.xpParaNivel(5), 1000);
    assert.strictEqual(Progression.xpParaNivel(6), 1500);
  });

  prueba('nivel de jugador por XP acumulada (no por ejercicio)', () => {
    assert.strictEqual(Progression.nivelPorXP(0), 1);
    assert.strictEqual(Progression.nivelPorXP(99), 1);
    assert.strictEqual(Progression.nivelPorXP(100), 2);
    assert.strictEqual(Progression.nivelPorXP(299), 2);
    assert.strictEqual(Progression.nivelPorXP(300), 3);
    assert.strictEqual(Progression.nivelPorXP(600), 4);
    assert.strictEqual(Progression.nivelPorXP(1500), 6);
  });

  prueba('títulos por nivel de jugador', () => {
    assert.strictEqual(Progression.tituloDeNivel(1), 'Aprendiz');
    assert.strictEqual(Progression.tituloDeNivel(2), 'Iniciado');
    assert.strictEqual(Progression.tituloDeNivel(4), 'Conjurador');
    assert.strictEqual(Progression.tituloDeNivel(6), 'Tejedor de Lógica');
    assert.strictEqual(Progression.tituloDeNivel(11), 'Maestro del Código');
    assert.strictEqual(Progression.tituloDeNivel(12), 'Leyenda del Código');
    assert.strictEqual(Progression.tituloDeNivel(20), 'Leyenda del Código');
  });

  prueba('talentos únicos, con rama y coste válidos', () => {
    const ids = Progression.TALENTOS.map((t) => t.id);
    assert.strictEqual(ids.length, 10);
    assert.strictEqual(new Set(ids).size, ids.length);
    for (const t of Progression.TALENTOS) {
      assert.ok(Progression.RAMAS[t.rama], 'rama válida en ' + t.id);
      assert.ok(t.coste === 1 || t.coste === 2, 'coste válido en ' + t.id);
      assert.ok(t.nombre && t.descripcion && t.runa, 'textos completos en ' + t.id);
    }
    for (const rama of Object.keys(Progression.RAMAS)) {
      assert.ok(Progression.TALENTOS.filter((t) => t.rama === rama).length >= 2, 'rama ' + rama + ' con al menos 2 talentos');
    }
    const ultimo = Progression.TALENTOS[Progression.TALENTOS.length - 1];
    assert.strictEqual(ultimo.id, 'autocompletar');
    assert.strictEqual(ultimo.rama, 'voz');
    assert.strictEqual(ultimo.coste, 2);
  });

  prueba('puntos de talento: 1 por nivel de jugador, no negativos', () => {
    assert.strictEqual(Progression.puntosTotales(0), 0);
    assert.strictEqual(Progression.puntosTotales(100), 1);
    assert.strictEqual(Progression.puntosTotales(300), 2);
    assert.strictEqual(Progression.puntosDisponibles(300, []), 2);
    assert.strictEqual(Progression.puntosDisponibles(300, ['revisor']), 1);
    assert.strictEqual(Progression.puntosDisponibles(300, ['revisor', 'chispa-extra']), 0);
    assert.strictEqual(Progression.puntosDisponibles(300, ['revisor', 'chispa-extra', 'cuaderno']), 0);
    assert.strictEqual(Progression.puntosDisponibles(0, ['chispa-extra']), 0);
    assert.strictEqual(Progression.costeDeTalentos(['revisor', 'chispa-extra', 'inventado']), 3);
  });

  prueba('chispas máximas: 3, o 4 con «Chispa extra»', () => {
    assert.strictEqual(Progression.chispasMaximas([]), 3);
    assert.strictEqual(Progression.chispasMaximas(['chispa-extra']), 4);
  });

  prueba('recompensa: limpio con todas las chispas = base × 1.2', () => {
    const r = Progression.calcularRecompensa({ base: 100, rama: 'voz', chispas: 3, chispasMax: 3, pistasUsadas: 0, solucionCargada: false, reintentos: 0, talentos: [] });
    assert.strictEqual(r.xp, 120);
    assert.strictEqual(r.factorChispas, 1);
    assert.strictEqual(r.multiplicador, 1.2);
    assert.ok(r.detalle.includes('sin pistas') && r.detalle.includes('sin cargar solución'));
  });

  prueba('recompensa: perder chispas reduce la XP en juego (mínimo ×0.50)', () => {
    const una = Progression.calcularRecompensa({ base: 100, rama: 'voz', chispas: 1, chispasMax: 3, pistasUsadas: 1, solucionCargada: true, reintentos: 0, talentos: [] });
    assert.strictEqual(una.multiplicador, 1);
    assert.ok(Math.abs(una.factorChispas - (0.5 + 0.5 * (1 / 3))) < 1e-9);
    assert.strictEqual(una.xp, 67);

    const cero = Progression.calcularRecompensa({ base: 100, rama: 'voz', chispas: 0, chispasMax: 3, pistasUsadas: 1, solucionCargada: true, reintentos: 0, talentos: [] });
    assert.strictEqual(cero.factorChispas, 0.5);
    assert.strictEqual(cero.xp, 50);

    const reintento = Progression.calcularRecompensa({ base: 100, rama: 'voz', chispas: 3, chispasMax: 3, pistasUsadas: 1, solucionCargada: true, reintentos: 1, talentos: [] });
    assert.strictEqual(reintento.factorChispas, 0.5);
    assert.strictEqual(reintento.xp, 50);
  });

  prueba('recompensa: pistas y solución cargada quitan bonos', () => {
    const r = Progression.calcularRecompensa({ base: 100, rama: 'voz', chispas: 3, chispasMax: 3, pistasUsadas: 2, solucionCargada: true, reintentos: 0, talentos: [] });
    assert.strictEqual(r.multiplicador, 1);
    assert.strictEqual(r.xp, 100);
  });

  prueba('recompensa: talentos de rama, Mochila y Chispa extra', () => {
    const rama = Progression.calcularRecompensa({ base: 100, rama: 'manos', chispas: 3, chispasMax: 3, pistasUsadas: 0, solucionCargada: false, reintentos: 0, talentos: ['calculo-mental'] });
    assert.strictEqual(rama.multiplicador, 1.3);
    assert.strictEqual(rama.xp, 130);
    const otraRama = Progression.calcularRecompensa({ base: 100, rama: 'voz', chispas: 3, chispasMax: 3, pistasUsadas: 0, solucionCargada: false, reintentos: 0, talentos: ['calculo-mental'] });
    assert.strictEqual(otraRama.multiplicador, 1.2);
    const todo = Progression.calcularRecompensa({ base: 100, rama: 'manos', chispas: 3, chispasMax: 3, pistasUsadas: 0, solucionCargada: false, reintentos: 0, talentos: ['calculo-mental', 'mochila'] });
    assert.strictEqual(todo.multiplicador, 1.4);
    assert.strictEqual(todo.xp, 140);
    const cuatro = Progression.calcularRecompensa({ base: 100, rama: 'voz', chispas: 4, chispasMax: 4, pistasUsadas: 0, solucionCargada: false, reintentos: 0, talentos: ['chispa-extra'] });
    assert.strictEqual(cuatro.factorChispas, 1);
    assert.strictEqual(cuatro.xp, 120);
  });

  prueba('normalizarCodigo ignora espacios y líneas vacías', () => {
    assert.strictEqual(Progression.normalizarCodigo('  print(1)  \n\n   x = 2\t\n'), 'print(1)\nx = 2');
  });

  prueba('registrarSolucion: mismo código no da XP; código distinto sí', () => {
    const r1 = Progression.registrarSolucion(null, 'print(7 + 5)', 60);
    assert.strictEqual(r1.xpGanada, 60);
    assert.strictEqual(r1.mismoCodigo, false);
    assert.deepStrictEqual(r1.nuevoRegistro, { mejorXP: 60, codigo: 'print(7 + 5)' });

    const r2 = Progression.registrarSolucion(r1.nuevoRegistro, 'print(7 + 5)', 60);
    assert.strictEqual(r2.xpGanada, 0);
    assert.strictEqual(r2.mismoCodigo, true);
    assert.strictEqual(r2.mejorXP, 60);

    const r3 = Progression.registrarSolucion(r1.nuevoRegistro, 'print(7 + 5)\n', 50);
    assert.strictEqual(r3.xpGanada, 0);
    assert.strictEqual(r3.mismoCodigo, true);

    const r4 = Progression.registrarSolucion(r1.nuevoRegistro, 'a = 7\nb = 5\nprint(a + b)', 50);
    assert.strictEqual(r4.xpGanada, 50);
    assert.strictEqual(r4.mismoCodigo, false);
    assert.strictEqual(r4.mejorXP, 60);
    assert.strictEqual(r4.nuevoRegistro.codigo, 'a = 7\nb = 5\nprint(a + b)');
  });
});

grupo('Granja — retos con variantes aleatorias', () => {
  function correrGranja(variante, codigo) {
    const mundo = new global.Mundo({ cols: 6, rows: 6, bloques: variante.bloques || [] });
    const builtins = {
      poner: Interpreter.crearHechizo('poner', 3, (a) => { mundo.poner(a[0], a[1], a[2]); return null; }),
      estado: Interpreter.crearHechizo('estado', 2, (a) => mundo.estado(a[0], a[1])),
      pasar_turno: Interpreter.crearHechizo('pasar_turno', 0, () => { mundo.pasarTurno(); return null; }),
      cosechar: Interpreter.crearHechizo('cosechar', 2, (a) => mundo.cosechar(a[0], a[1])),
    };
    const r = Interpreter.ejecutar(codigo, { builtins });
    return { mundo, lineas: Interpreter.normalizarSalida(r.salida), salida: r.salida, entorno: r.entorno, codigo, ast: r.ast };
  }

  prueba('5 retos con generador y campos base', () => {
    assert.strictEqual(GRANJA_NIVELES.length, 5);
    GRANJA_NIVELES.forEach((g, i) => {
      assert.strictEqual(g.id, 101 + i);
      assert.ok(g.titulo && g.concepto && g.etiqueta);
      assert.ok(Array.isArray(g.explicacion) && g.explicacion.length >= 4);
      assert.strictEqual(typeof g.generar, 'function');
    });
  });

  prueba('misma semilla genera el mismo reto (determinista)', () => {
    for (const g of GRANJA_NIVELES) {
      const a = g.generar(777);
      const b = g.generar(777);
      assert.strictEqual(a.historia, b.historia);
      assert.deepStrictEqual(a.bloques, b.bloques);
    }
  });

  prueba('cada reto de granja genera al menos 2 variantes distintas en 8 semillas', () => {
    for (const g of GRANJA_NIVELES) {
      const variantes = new Set(SEMILLAS.map((s) => JSON.stringify(g.generar(s).datos)));
      assert.ok(variantes.size >= 2, 'reto ' + g.id + ' solo ' + variantes.size + ' variante(s)');
    }
  });

  for (const g of GRANJA_NIVELES) {
    prueba(`granja ${g.id} · ${g.titulo}: 8 variantes con pista y ejemplo`, () => {
      for (const semilla of SEMILLAS) {
        const v = g.generar(semilla);
        assert.ok(v.historia && v.objetivoTexto && v.codigoInicial, 'textos del reto');
        assert.ok(Array.isArray(v.pistas) && v.pistas.length >= 2 && v.pistas[0].codigo, 'pistas con código');
        assert.strictEqual(typeof v.verificar, 'function');
        const pista = v.pistas.find((p) => p.codigo);
        const rp = v.verificar(correrGranja(v, pista.codigo));
        assert.ok(rp.ok, `semilla ${semilla}: la pista no pasa (${rp.detalle})`);
        const re = v.verificar(correrGranja(v, v.ejemplo));
        assert.ok(re.ok, `semilla ${semilla}: el ejemplo no pasa (${re.detalle})`);
      }
    });
  }

  prueba('granja 101: rechaza granja vacía', () => {
    const v = GRANJA_NIVELES[0].generar(42);
    assert.strictEqual(v.verificar(correrGranja(v, 'pass')).ok, false);
  });

  prueba('granja 101: rechaza bloques fuera de las celdas marcadas', () => {
    const v = GRANJA_NIVELES[0].generar(42);
    const fila = v.datos.celdas[0][1];
    const r = v.verificar(correrGranja(v, `for x in range(4):\n    poner(x, ${fila}, "tierra")`));
    assert.strictEqual(r.ok, false);
    assert.ok(r.detalle.includes('fuera de las celdas marcadas'), r.detalle);
  });

  prueba('granja 103: cosechar antes de tiempo no cumple', () => {
    const v = GRANJA_NIVELES[2].generar(42);
    const [x, y] = v.datos.parcela;
    const r = v.verificar(correrGranja(v, `pasar_turno()\ncosechar(${x}, ${y})`));
    assert.strictEqual(r.ok, false);
  });

  prueba('granja 103: tres turnos y cosecha sí cumplen (y dejan tierra)', () => {
    const v = GRANJA_NIVELES[2].generar(42);
    const [x, y] = v.datos.parcela;
    const r = v.verificar(correrGranja(v, `for i in range(3):\n    pasar_turno()\ncosechar(${x}, ${y})`));
    assert.ok(r.ok, r.detalle || 'no cumple');
  });

  prueba('granja 104: exige todos los frutos', () => {
    const v = GRANJA_NIVELES[3].generar(42);
    const { fila, cantidad } = v.datos;
    const codigo = `for x in range(${cantidad}):\n    poner(x, ${fila}, "tierra")\n    poner(x, ${fila + 1}, "agua")\n    poner(x, ${fila}, "semilla")\nfor i in range(3):\n    pasar_turno()\nfor x in range(${cantidad - 1}):\n    cosechar(x, ${fila})`;
    const r = v.verificar(correrGranja(v, codigo));
    assert.strictEqual(r.ok, false);
  });

  prueba('granja 104: re-plantar tras cosechar no cumple (las parcelas deben quedar como tierra)', () => {
    const v = GRANJA_NIVELES[3].generar(42);
    const { fila, cantidad } = v.datos;
    const codigo = `for x in range(${cantidad}):\n    poner(x, ${fila}, "tierra")\n    poner(x, ${fila + 1}, "agua")\n    poner(x, ${fila}, "semilla")\nfor i in range(3):\n    pasar_turno()\nfor x in range(${cantidad}):\n    cosechar(x, ${fila})\nponer(0, ${fila}, "semilla")`;
    const r = v.verificar(correrGranja(v, codigo));
    assert.strictEqual(r.ok, false);
    assert.ok(r.detalle.includes('debe quedar como tierra'), r.detalle);
  });

  prueba('granja 105: solución del jefe con bucles anidados', () => {
    const v = GRANJA_NIVELES[4].generar(42);
    const r = v.verificar(correrGranja(v, v.ejemplo));
    assert.ok(r.ok, r.detalle || 'no cumple');
  });

  prueba('granja: error amable al plantar semilla sin tierra', () => {
    const v = GRANJA_NIVELES[0].generar(42);
    assert.throws(() => correrGranja(v, 'poner(0, 0, "semilla")'), /tierra/);
  });
});

grupo('Insignias — definiciones y desbloqueo', () => {
  const base = (extra) => ({
    xp: 0,
    completados: [],
    talentosComprados: [],
    ejercicios: {},
    granja: { actualId: 101, completados: [] },
    insignias: [],
    ...(extra || {}),
  });

  prueba('9 definiciones únicas con textos y comprobación', () => {
    assert.strictEqual(CultivaInsignias.DEFINICIONES.length, 10);
    const ids = CultivaInsignias.DEFINICIONES.map((d) => d.id);
    assert.strictEqual(new Set(ids).size, ids.length);
    for (const d of CultivaInsignias.DEFINICIONES) {
      assert.ok(d.nombre && d.descripcion && d.runa, 'textos de ' + d.id);
      assert.strictEqual(typeof d.comprobar, 'function', 'comprobar de ' + d.id);
    }
  });

  prueba('estado vacío no desbloquea insignias', () => {
    assert.deepStrictEqual(CultivaInsignias.evaluar(base()), []);
  });

  prueba('primer nivel y práctica (5 ejercicios distintos)', () => {
    assert.deepStrictEqual(CultivaInsignias.evaluar(base({ completados: [25] })), ['primer-hechizo']);
    const ejercicios = {};
    for (let i = 1; i <= 5; i++) ejercicios[i + ':1'] = { mejorXP: 10, codigo: 'x' };
    assert.deepStrictEqual(CultivaInsignias.evaluar(base({ ejercicios })), ['practicante']);
  });

  prueba('jefes, granja, talentos y leyenda', () => {
    assert.ok(CultivaInsignias.evaluar(base({ completados: [12] })).includes('jefe-operaciones'));
    assert.ok(CultivaInsignias.evaluar(base({ completados: [17] })).includes('jefe-control'));
    assert.ok(CultivaInsignias.evaluar(base({ completados: [21] })).includes('jefe-funciones'));
    assert.ok(CultivaInsignias.evaluar(base({ completados: [24] })).includes('oraculo-vencido'));
    assert.ok(CultivaInsignias.evaluar(base({ granja: { actualId: 101, completados: [101] } })).includes('granjero'));
    assert.ok(CultivaInsignias.evaluar(base({ granja: { actualId: 105, completados: [101, 102, 103, 104, 105] } })).includes('cosecha-maestra'));
    assert.ok(CultivaInsignias.evaluar(base({ talentosComprados: ['revisor', 'cuaderno', 'mochila'] })).includes('coleccionista'));
    assert.ok(CultivaInsignias.evaluar(base({ xp: Progression.xpParaNivel(12) })).includes('leyenda'));
  });

  prueba('evaluar no repite insignias ya ganadas', () => {
    assert.deepStrictEqual(CultivaInsignias.evaluar(base({ completados: [25], insignias: ['primer-hechizo'] })), []);
    assert.strictEqual(CultivaInsignias.definicion('primer-hechizo').nombre, 'Primer hechizo');
    assert.strictEqual(CultivaInsignias.definicion('no-existe'), null);
  });
});

grupo('Respaldo de progreso (exportar / importar)', () => {
  const estadoEjemplo = () => ({
    version: 6,
    xp: 250,
    nivelActual: 2,
    completados: [1, 2],
    talentosComprados: ['revisor'],
    codigos: { 1: 'print(1)' },
    autoSangria: true,
    variantes: { 1: 77 },
    ejercicios: { '1:77': { mejorXP: 60, codigo: 'print(1)' } },
    modo: 'granja',
    granja: { actualId: 101, completados: [] },
    sonido: true,
    tema: 'claro',
    insignias: ['primer-hechizo'],
  });

  prueba('crearPaquete + leerPaquete: ida y vuelta sin pérdidas', () => {
    const paquete = CultivaBackup.crearPaquete(estadoEjemplo(), '2026-01-01T00:00:00.000Z');
    assert.strictEqual(paquete.formato, 'cultivacodigo-progreso');
    assert.strictEqual(paquete.version, 6);
    assert.strictEqual(paquete.exportado, '2026-01-01T00:00:00.000Z');
    const r = CultivaBackup.leerPaquete(JSON.stringify(paquete));
    assert.ok(r.ok, r.error);
    assert.strictEqual(r.progreso.xp, 250);
    assert.deepStrictEqual(r.progreso.completados, [1, 2]);
    assert.strictEqual(r.progreso.tema, 'claro');
    assert.strictEqual(r.progreso.modo, 'granja');
    assert.deepStrictEqual(r.progreso.insignias, ['primer-hechizo']);
    assert.strictEqual(r.progreso.ejercicios['1:77'].mejorXP, 60);
  });

  prueba('acepta progreso suelto v6 y rechaza versiones antiguas (v5, v4, v3)', () => {
    const r6 = CultivaBackup.leerPaquete(JSON.stringify(estadoEjemplo()));
    assert.ok(r6.ok);
    assert.strictEqual(r6.versionOriginal, 6);
    assert.strictEqual(r6.progreso.version, 6);
    assert.strictEqual(CultivaBackup.leerPaquete(JSON.stringify({ version: 5, xp: 1 })).ok, false);
    assert.strictEqual(CultivaBackup.leerPaquete(JSON.stringify({ version: 4, xp: 1 })).ok, false);
    assert.strictEqual(CultivaBackup.leerPaquete(JSON.stringify({ version: 3, xp: 1 })).ok, false);
  });

  prueba('rechaza JSON inválido, basura y versiones desconocidas', () => {
    assert.strictEqual(CultivaBackup.leerPaquete('no es json').ok, false);
    assert.strictEqual(CultivaBackup.leerPaquete('[]').ok, false);
    assert.strictEqual(CultivaBackup.leerPaquete('null').ok, false);
    assert.strictEqual(CultivaBackup.leerPaquete(JSON.stringify({ version: 99 })).ok, false);
    assert.strictEqual(CultivaBackup.leerPaquete(JSON.stringify({ formato: 'cultivacodigo-progreso', progreso: null })).ok, false);
  });
});

grupo('Revisor — descuidos comunes antes de ejecutar', () => {
  prueba('código correcto no genera avisos', () => {
    assert.deepStrictEqual(CultivaRevisor.revisar('def f(a):\n    if a > 0:\n        print("ok")\n'), []);
    assert.deepStrictEqual(CultivaRevisor.revisar('x = 5\nif x == 5:\n    print(1)'), []);
  });

  prueba('detecta «:» olvidado tras if/def/for/while/else', () => {
    assert.ok(CultivaRevisor.revisar('if x > 0\n    print(1)').some((a) => a.includes('terminar en «:»')));
    assert.ok(CultivaRevisor.revisar('def f(a)\n    pass').some((a) => a.includes('«:»')));
  });

  prueba('detecta «=» en vez de «==» en condiciones', () => {
    const avisos = CultivaRevisor.revisar('if x = 3:\n    pass');
    assert.ok(avisos.some((a) => a.includes('«==»')), JSON.stringify(avisos));
  });

  prueba('detecta paréntesis, comillas y tabuladores', () => {
    assert.ok(CultivaRevisor.revisar('print((1 + 2)').some((a) => a.includes('paréntesis')));
    assert.ok(CultivaRevisor.revisar('print("hola)').some((a) => a.includes('comillas')));
    assert.ok(CultivaRevisor.revisar('def f():\n\tpass').some((a) => a.includes('tabulador')));
  });

  prueba('ignora comentarios y textos con símbolos', () => {
    assert.deepStrictEqual(CultivaRevisor.revisar('# if x = 3\nprint("if x = 3: (")'), []);
  });
});

/* =====================================================================
 * Resumen
 * ===================================================================== */
console.log('\n==============================');
console.log('Pasadas: ' + pasadas + ' | Fallidas: ' + fallidas.length);
console.log('==============================');
if (fallidas.length) {
  for (const f of fallidas) {
    console.error('\n✖ ' + f.nombre);
    console.error(f.error && f.error.stack ? f.error.stack : f.error);
  }
  process.exitCode = 1;
}
