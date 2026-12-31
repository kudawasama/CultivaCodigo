/*
 * Tests del servidor de cuentas (Node, sin dependencias).
 * Uso: node tests/server.test.js
 */
'use strict';

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { crearApp } = require('../server/app');

let pasadas = 0;
const fallidas = [];

async function prueba(nombre, fn) {
  try {
    await fn();
    pasadas++;
    console.log('  ok   ' + nombre);
  } catch (error) {
    fallidas.push({ nombre, error });
    console.log('  FALLA ' + nombre + ': ' + (error && error.message ? error.message.split('\n')[0] : error));
  }
}

function progresoDemo(extra) {
  return {
    version: 6,
    xp: 150,
    nivelActual: 2,
    completados: [1, 2],
    talentosComprados: ['revisor'],
    codigos: { 1: 'print(7 + 5)\nprint(10 - 3)' },
    autoSangria: true,
    variantes: { 1: 12345 },
    ejercicios: { '1:12345': { mejorXP: 60, codigo: 'print(7 + 5)\nprint(10 - 3)' } },
    modo: 'fundamentos',
    granja: { actualId: 101, completados: [] },
    sonido: true,
    tema: 'oscuro',
    insignias: [],
    ...(extra || {}),
  };
}

(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cultiva-'));
  const rutaDatos = path.join(tmp, 'db.json');
  const app = crearApp({ DATOS: rutaDatos, RATE_LIMITE: 500 });
  await app.listo;
  await new Promise((resolve) => app.servidor.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${app.servidor.address().port}`;

  async function pedir(ruta, opciones) {
    const op = opciones || {};
    const headers = { ...(op.headers || {}) };
    if (op.token) headers.Authorization = `Bearer ${op.token}`;
    if (op.cuerpo !== undefined) headers['Content-Type'] = 'application/json';
    const res = await fetch(base + ruta, {
      method: op.metodo || 'GET',
      headers,
      body: op.cuerpo !== undefined ? JSON.stringify(op.cuerpo) : undefined,
    });
    const texto = await res.text();
    let json = null;
    try { json = texto ? JSON.parse(texto) : null; } catch (error) { /* no JSON */ }
    return { estado: res.status, json, texto, headers: res.headers };
  }

  let tokenAda = null;
  let tokenSegundo = null;

  console.log('\nServidor — salud, estáticos y seguridad');

  await prueba('GET /api/health responde ok', async () => {
    const r = await pedir('/api/health');
    assert.strictEqual(r.estado, 200);
    assert.strictEqual(r.json.ok, true);
    assert.strictEqual(r.json.servicio, 'cultivacodigo');
  });

  await prueba('cabeceras CORS en /api', async () => {
    const r = await pedir('/api/health');
    assert.strictEqual(r.headers.get('access-control-allow-origin'), '*');
  });

  await prueba('sirve la web estática (index, css, js)', async () => {
    const html = await pedir('/');
    assert.strictEqual(html.estado, 200);
    assert.ok(html.texto.includes('CultivaCódigo'));
    assert.ok(html.headers.get('content-type').includes('text/html'));
    const css = await pedir('/css/tokens.css');
    assert.strictEqual(css.estado, 200);
    assert.ok(css.headers.get('content-type').includes('text/css'));
    const js = await pedir('/js/core/interpreter.js');
    assert.strictEqual(js.estado, 200);
    assert.ok(js.headers.get('content-type').includes('javascript'));
    assert.strictEqual((await pedir('/manifest.webmanifest')).estado, 200);
    assert.strictEqual((await pedir('/sw.js')).estado, 200);
    assert.strictEqual((await pedir('/icons/favicon.svg')).estado, 200);
    assert.strictEqual((await pedir('/icons/icon-192.png')).estado, 200);
  });

  await prueba('no sirve archivos internos ni permite path traversal', async () => {
    assert.strictEqual((await pedir('/server/index.js')).estado, 404);
    assert.strictEqual((await pedir('/package.json')).estado, 404);
    assert.strictEqual((await pedir('/..%2fpackage.json')).estado, 404);
    assert.strictEqual((await pedir('/css/..%2f..%2fserver/config.js')).estado, 404);
    assert.strictEqual((await pedir('/api/inexistente')).estado, 404);
  });

  console.log('\nServidor — registro y login');

  await prueba('registro valida nombre y contraseña', async () => {
    assert.strictEqual((await pedir('/api/register', { metodo: 'POST', cuerpo: { nombre: 'ab', password: 'secreto123' } })).estado, 400);
    assert.strictEqual((await pedir('/api/register', { metodo: 'POST', cuerpo: { nombre: 'ada', password: '123' } })).estado, 400);
    assert.strictEqual((await pedir('/api/register', { metodo: 'POST', cuerpo: { nombre: 'ada con espacios', password: 'secreto123' } })).estado, 400);
  });

  await prueba('registro correcto guarda el progreso local y devuelve token', async () => {
    const r = await pedir('/api/register', {
      metodo: 'POST',
      cuerpo: { nombre: 'Ada', password: 'secreto123', progreso: progresoDemo() },
    });
    assert.strictEqual(r.estado, 201);
    assert.strictEqual(r.json.usuario.nombre, 'Ada');
    assert.ok(typeof r.json.token === 'string' && r.json.token.length >= 32);
    assert.strictEqual(r.json.progreso.xp, 150);
    assert.deepStrictEqual(r.json.progreso.completados, [1, 2]);
    tokenAda = r.json.token;
  });

  await prueba('nombre duplicado (sin distinguir mayúsculas) devuelve 409', async () => {
    const r = await pedir('/api/register', { metodo: 'POST', cuerpo: { nombre: 'ada', password: 'otraclave1' } });
    assert.strictEqual(r.estado, 409);
  });

  await prueba('login con contraseña incorrecta o usuario inexistente devuelve 401', async () => {
    assert.strictEqual((await pedir('/api/login', { metodo: 'POST', cuerpo: { nombre: 'ada', password: 'malaclave' } })).estado, 401);
    assert.strictEqual((await pedir('/api/login', { metodo: 'POST', cuerpo: { nombre: 'nadie', password: 'secreto123' } })).estado, 401);
  });

  await prueba('login correcto devuelve token y progreso', async () => {
    const r = await pedir('/api/login', { metodo: 'POST', cuerpo: { nombre: 'ADA', password: 'secreto123' } });
    assert.strictEqual(r.estado, 200);
    assert.strictEqual(r.json.usuario.nombre, 'Ada');
    assert.strictEqual(r.json.progreso.xp, 150);
    tokenAda = r.json.token;
  });

  await prueba('la contraseña no se guarda en claro en el almacén', async () => {
    const datos = JSON.parse(fs.readFileSync(rutaDatos, 'utf8'));
    const usuario = datos.usuarios.find((u) => u.nombre === 'Ada');
    assert.ok(usuario.passwordHash.startsWith('scrypt$'));
    assert.ok(!JSON.stringify(datos).includes('secreto123'));
    assert.ok(!JSON.stringify(datos).includes(tokenAda), 'el token no se guarda en claro');
  });

  console.log('\nServidor — sesión y progreso');

  await prueba('/api/me exige sesión y devuelve usuario + progreso', async () => {
    assert.strictEqual((await pedir('/api/me')).estado, 401);
    assert.strictEqual((await pedir('/api/me', { token: 'token-invalido' })).estado, 401);
    const r = await pedir('/api/me', { token: tokenAda });
    assert.strictEqual(r.estado, 200);
    assert.strictEqual(r.json.usuario.nombre, 'Ada');
    assert.strictEqual(r.json.progreso.xp, 150);
    assert.strictEqual(r.json.progreso.ejercicios['1:12345'].mejorXP, 60);
  });

  await prueba('PUT /api/progress exige sesión y valida el progreso', async () => {
    assert.strictEqual((await pedir('/api/progress', { metodo: 'PUT', cuerpo: { progreso: progresoDemo() } })).estado, 401);
    assert.strictEqual((await pedir('/api/progress', { metodo: 'PUT', token: tokenAda, cuerpo: { progreso: progresoDemo({ xp: -5 }) } })).estado, 400);
    assert.strictEqual((await pedir('/api/progress', { metodo: 'PUT', token: tokenAda, cuerpo: { progreso: progresoDemo({ version: 3 }) } })).estado, 400);
    assert.strictEqual((await pedir('/api/progress', { metodo: 'PUT', token: tokenAda, cuerpo: { progreso: progresoDemo({ nivelActual: 999 }) } })).estado, 400);
    assert.strictEqual((await pedir('/api/progress', { metodo: 'PUT', token: tokenAda, cuerpo: { progreso: progresoDemo({ codigos: { 1: 'x'.repeat(25000) } }) } })).estado, 400);
    assert.strictEqual((await pedir('/api/progress', { metodo: 'PUT', token: tokenAda, cuerpo: { progreso: 'nada' } })).estado, 400);
  });

  await prueba('PUT /api/progress guarda y /api/me lo devuelve', async () => {
    const actualizado = progresoDemo({
      xp: 300,
      nivelActual: 3,
      completados: [1, 2, 3],
      talentosComprados: ['revisor', 'auto-sangria'],
      variantes: { 1: 12345, 3: 777 },
      ejercicios: {
        '1:12345': { mejorXP: 60, codigo: 'print(7 + 5)\nprint(10 - 3)' },
        '3:777': { mejorXP: 110, codigo: 'print("Hola, mundo")' },
      },
    });
    const put = await pedir('/api/progress', { metodo: 'PUT', token: tokenAda, cuerpo: { progreso: actualizado } });
    assert.strictEqual(put.estado, 200);
    assert.strictEqual(put.json.progreso.xp, 300);
    const me = await pedir('/api/me', { token: tokenAda });
    assert.strictEqual(me.json.progreso.xp, 300);
    assert.deepStrictEqual(me.json.progreso.completados, [1, 2, 3]);
    assert.strictEqual(me.json.progreso.ejercicios['3:777'].mejorXP, 110);
  });

  await prueba('cuerpo demasiado grande devuelve 413', async () => {
    const enorme = JSON.stringify({ nombre: 'x', password: 'y', progreso: { relleno: 'a'.repeat(1100000) } });
    const r = await fetch(base + '/api/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: enorme,
    });
    assert.strictEqual(r.status, 413);
  });

  await prueba('logout invalida el token', async () => {
    const salir = await pedir('/api/logout', { metodo: 'POST', token: tokenAda });
    assert.strictEqual(salir.estado, 204);
    assert.strictEqual((await pedir('/api/me', { token: tokenAda })).estado, 401);
  });

  console.log('\nServidor — persistencia y validación adicional');

  await prueba('un segundo usuario no ve el progreso del primero', async () => {
    const r = await pedir('/api/register', { metodo: 'POST', cuerpo: { nombre: 'linus', password: 'otraclave1' } });
    assert.strictEqual(r.estado, 201);
    tokenSegundo = r.json.token;
    assert.strictEqual(r.json.progreso.xp, 0);
    assert.deepStrictEqual(r.json.progreso.completados, []);
  });

  await prueba('los datos persisten en disco al recargar el almacén', async () => {
    const datos = JSON.parse(fs.readFileSync(rutaDatos, 'utf8'));
    assert.strictEqual(datos.usuarios.length, 2);
    const ada = datos.usuarios.find((u) => u.nombre === 'Ada');
    assert.strictEqual(datos.progresos[ada.id].xp, 300);
    assert.strictEqual(datos.sesiones.length >= 1, true);
  });

  await prueba('guarda y devuelve el modo granja', async () => {
    const r = await pedir('/api/progress', {
      metodo: 'PUT',
      token: tokenSegundo,
      cuerpo: { progreso: progresoDemo({ modo: 'granja', granja: { actualId: 102, completados: [101] } }) },
    });
    assert.strictEqual(r.estado, 200);
    assert.strictEqual(r.json.progreso.modo, 'granja');
    assert.strictEqual(r.json.progreso.granja.actualId, 102);
    assert.deepStrictEqual(r.json.progreso.granja.completados, [101]);
  });

  await prueba('normalización ignora campos inválidos sueltos de códigos/variantes', async () => {
    const r = await pedir('/api/progress', {
      metodo: 'PUT',
      token: tokenSegundo,
      cuerpo: { progreso: progresoDemo({ codigos: { 999: 'x', 2: 'print(1)' }, variantes: { 1: 55, 999: 5 }, ejercicios: {} }) },
    });
    assert.strictEqual(r.estado, 200);
    assert.deepStrictEqual(Object.keys(r.json.progreso.codigos), ['2']);
  });

  await new Promise((resolve) => app.servidor.close(resolve));
  fs.rmSync(tmp, { recursive: true, force: true });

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
})();
