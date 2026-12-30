/*
 * Tests de CultivaCódigo (Node, sin dependencias).
 * Uso: node tests/run.js
 * Cubre: intérprete, niveles (pista/ejemplo), trampas de evaluación y estructura del RPG.
 */
'use strict';

const assert = require('assert');
const path = require('path');

global.window = global;
require(path.join(__dirname, '..', 'js', 'interpreter.js'));
require(path.join(__dirname, '..', 'js', 'levels.js'));
require(path.join(__dirname, '..', 'js', 'progress.js'));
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
  prueba('17 niveles con ids consecutivos', () => {
    assert.strictEqual(NIVELES.length, 17);
    NIVELES.forEach((n, i) => assert.strictEqual(n.id, i + 1));
  });

  prueba('campos didácticos completos en cada nivel', () => {
    for (const n of NIVELES) {
      assert.ok(n.titulo && n.concepto && n.etiqueta && n.historia && n.objetivoTexto, 'textos del nivel ' + n.id);
      assert.ok(Array.isArray(n.explicacion) && n.explicacion.length >= 4, 'explicación detallada del nivel ' + n.id);
      assert.ok(typeof n.ejemplo === 'string' && n.ejemplo.length > 0, 'ejemplo del nivel ' + n.id);
      assert.ok(Array.isArray(n.esperado) && n.esperado.length > 0, 'salida esperada del nivel ' + n.id);
      assert.ok(Array.isArray(n.pistas) && n.pistas.length >= 2, 'pistas del nivel ' + n.id);
      assert.ok(n.pistas[0].codigo, 'pista con código en el nivel ' + n.id);
      assert.strictEqual(typeof n.verificar, 'function', 'verificar en el nivel ' + n.id);
    }
  });

  prueba('cada nivel pertenece a una rama de talento válida', () => {
    for (const n of NIVELES) {
      assert.ok(Progression.RAMAS[n.rama], `rama desconocida en nivel ${n.id}: ${n.rama}`);
    }
    const usadas = new Set(NIVELES.map((n) => n.rama));
    assert.strictEqual(usadas.size, Object.keys(Progression.RAMAS).length, 'todas las ramas tienen niveles');
  });

  prueba('XP base total de los 17 retos', () => {
    const total = NIVELES.reduce((s, n) => s + n.xp, 0);
    assert.strictEqual(total, 4025);
  });
});

grupo('Progresión — XP, talentos y recompensa', () => {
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
    assert.strictEqual(Progression.tituloDeNivel(20), 'Leyenda del Código');
  });

  prueba('talentos únicos, con rama y coste válidos', () => {
    const ids = Progression.TALENTOS.map((t) => t.id);
    assert.strictEqual(ids.length, 9);
    assert.strictEqual(new Set(ids).size, ids.length);
    for (const t of Progression.TALENTOS) {
      assert.ok(Progression.RAMAS[t.rama], 'rama válida en ' + t.id);
      assert.ok(t.coste === 1 || t.coste === 2, 'coste válido en ' + t.id);
      assert.ok(t.nombre && t.descripcion && t.runa, 'textos completos en ' + t.id);
    }
    for (const rama of Object.keys(Progression.RAMAS)) {
      assert.ok(Progression.TALENTOS.filter((t) => t.rama === rama).length >= 2, 'rama ' + rama + ' con al menos 2 talentos');
    }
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
});

grupo('Niveles — pista y ejemplo resuelven', () => {
  for (const n of NIVELES) {
    prueba(`nivel ${n.id} · ${n.titulo} (pista)`, () => {
      const pista = n.pistas.find((p) => p.codigo);
      assert.ok(pista, 'pista con código');
      const ctx = ejecutar(pista.codigo);
      const v = n.verificar(ctx);
      assert.ok(v.ok, v.detalle || 'no cumple');
    });
    prueba(`nivel ${n.id} · ${n.titulo} (ejemplo de la Guía)`, () => {
      const ctx = ejecutar(n.ejemplo);
      assert.deepStrictEqual(ctx.lineas, n.esperado.slice(), 'la salida del ejemplo debe ser la esperada');
      const v = n.verificar(ctx);
      assert.ok(v.ok, v.detalle || 'no cumple');
    });
  }
});

grupo('Niveles — soluciones alternativas válidas', () => {
  const alternativas = [
    [1, 'print(7 + 5)\nprint(10 - 3)'],
    [2, 'print(2 + 3 * 4)\nprint((2 + 3) * 4)'],
    [3, 'print("Hola, mundo")'],
    [4, 'nombre = "Ada"\nsaludo = "Hola, " + nombre\nprint(saludo)'],
    [5, 'a = 5\nb = 3\nprint(a * b)'],
    [6, 'hora = 14\nif hora < 12:\n    print("Buenos días")\nelif hora < 20:\n    print("Buenas tardes")\nelse:\n    print("Buenas noches")'],
    [7, 'def doble(numero):\n    return numero + numero\nprint(doble(8))'],
    [8, 'for n in range(5):\n    print(n + 1)'],
    [9, 'print(17 // 5)\nprint(17 % 5)'],
    [10, 'print(2 ** 6)\nprint(46 // 4)'],
    [11, 'edad = 20\ncarnet = True\nif edad >= 18 and carnet:\n    print("Puede conducir")\nelse:\n    print("No puede conducir")\nif not carnet:\n    print("Revisión pendiente")\nelse:\n    print("Todo en regla")'],
    [12, 'print(2 ** 5)\nprint(47 // 6)\nprint(47 % 6)\nprint((3 + 4) * 2 > 10)'],
    [13, 'n = 5\nwhile n > 0:\n    print(n)\n    n = n - 1'],
    [14, 'i = 1\nwhile i <= 10:\n    if i == 4:\n        i = i + 1\n        continue\n    if i == 8:\n        break\n    print(i)\n    i = i + 1'],
    [15, 'frutas = ["manzana", "pera", "uva"]\nprint(len(frutas))\nprint(frutas[0])\nprint(frutas[2])'],
    [16, 'equipo = ["Ada", "Alan", "Grace"]\nfor x in equipo:\n    print("Hola, " + x)'],
    [17, 'numeros = [4, 8, 15, 16, 23, 42]\nfor n in numeros:\n    if n % 2 == 0:\n        print(n)\nn = 3\nwhile n > 0:\n    print(n)\n    n = n - 1'],
  ];
  for (const [id, codigo] of alternativas) {
    prueba(`nivel ${id} acepta solución alternativa`, () => {
      const v = verificar(id, codigo);
      assert.ok(v.ok, v.detalle || 'no cumple');
    });
  }
});

grupo('Niveles — trampas (deben fallar con mensaje claro)', () => {
  const trampas = [
    [1, 'print(12)\nprint(7)', 'usa + y -'],
    [2, 'print(2 + 3 * 4)\nprint(8 + 12)', 'paréntesis'],
    [3, 'print(12)', 'Tu programa mostró'],
    [4, 'print("Hola, Ada")', 'variable'],
    [5, 'precio = 5\nprint(precio * 3)', 'dos variables'],
    [5, 'a = 5\nb = 3\nprint(a + b + 7)', 'Multiplica dos variables'],
    [6, 'hora = 14\nprint("Buenas tardes")', 'if'],
    [6, 'hora = 9\nif hora < 12:\n    print("Buenos días")', 'hora = 14'],
    [7, 'def doble(n):\n    print(n * 2)\ndoble(8)', 'return'],
    [7, 'def doble(n):\n    return n + 1\nprint(doble(8))', 'se esperaba'],
    [8, 'print(1)\nprint(2)\nprint(3)\nprint(4)\nprint(5)', 'for'],
    [9, 'print(3)\nprint(2)', '//'],
    [9, 'print(17 // 5)\nprint(2)', '%'],
    [10, 'print(2 * 6)\nprint(46 // 4)', '**'],
    [11, 'print("Puede conducir")\nprint("Todo en regla")', 'edad'],
    [11, 'edad = 20\ncarnet = True\nif edad >= 18 and carnet:\n    print("Puede conducir")\nif True:\n    print("Todo en regla")', 'not'],
    [12, 'print(32)\nprint(7)\nprint(5)\nprint(True)', '**'],
    [13, 'print(5)\nprint(4)\nprint(3)\nprint(2)\nprint(1)', 'while'],
    [14, 'for i in range(1, 8):\n    if i == 4:\n        continue\n    print(i)', 'break'],
    [15, 'print(3)\nprint("manzana")\nprint("uva")', 'frutas'],
    [15, 'frutas = ["manzana", "pera", "uva"]\nprint(len(frutas))\nprint("manzana")\nprint("uva")', 'índices'],
    [16, 'equipo = ["Ada", "Alan", "Grace"]\nprint("Hola, Ada")\nprint("Hola, Alan")\nprint("Hola, Grace")', 'for'],
    [17, 'numeros = [4, 8, 15, 16, 23, 42]\nfor numero in numeros:\n    if numero % 2 == 0:\n        print(numero)\nfor n in range(3, 0, -1):\n    print(n)', 'while'],
  ];
  for (const [id, codigo, fragmento] of trampas) {
    prueba(`nivel ${id} rechaza: ${codigo.split('\n')[0].slice(0, 38)}`, () => {
      const v = verificar(id, codigo);
      assert.strictEqual(v.ok, false, 'no debería superar el nivel');
      assert.ok(v.detalle && v.detalle.includes(fragmento), `detalle inesperado: ${v.detalle}`);
    });
  }

  prueba('nivel 13: bucle infinito se corta con aviso', () => {
    const e = errorDe('n = 5\nwhile n >= 1:\n    print(n)');
    assert.ok(/demasiadas instrucciones/.test(e.message), e.message);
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
