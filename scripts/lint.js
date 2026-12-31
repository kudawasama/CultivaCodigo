/*
 * Lint ligero sin dependencias para CultivaCódigo.
 * Uso: node scripts/lint.js (o npm run lint)
 *
 * Comprueba:
 *  - Sintaxis JS (node --check) en js/, server/, tests/, scripts/ y sw.js
 *  - Tabuladores, espacios al final y consola olvidada (console.log en frontend/scripts)
 *  - «var» y «debugger» en fuentes
 *  - Llaves equilibradas en CSS y referencias locales de <script>/<link> en index.html
 *  - IDs duplicados en index.html y que los $(id) usados por la UI existan
 *  - JSON válidos (package.json, manifest.webmanifest)
 */
'use strict';

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const RAIZ = path.resolve(__dirname, '..');
const problemas = [];
let revisados = 0;

function error(archivo, mensaje) {
  problemas.push(`${archivo}: ${mensaje}`);
}

function listarJs(dir, acumulado) {
  const resultado = acumulado || [];
  for (const entrada of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entrada.name === 'node_modules' || entrada.name.startsWith('.tmp')) continue;
    const completa = path.join(dir, entrada.name);
    if (entrada.isDirectory()) listarJs(completa, resultado);
    else if (entrada.name.endsWith('.js')) resultado.push(completa);
  }
  return resultado;
}

function relativa(absoluta) {
  return path.relative(RAIZ, absoluta).replace(/\\/g, '/');
}

/* ===== JS ===== */
const archivosJs = [
  ...listarJs(path.join(RAIZ, 'js')),
  ...listarJs(path.join(RAIZ, 'server')),
  ...listarJs(path.join(RAIZ, 'tests')),
  ...listarJs(path.join(RAIZ, 'scripts')),
  path.join(RAIZ, 'sw.js'),
];

for (const archivo of archivosJs) {
  const rel = relativa(archivo);
  if (rel === 'scripts/lint.js') continue; // el propio linter contiene los patrones como texto
  revisados++;
  const sintaxis = spawnSync(process.execPath, ['--check', archivo], { encoding: 'utf8' });
  if (sintaxis.status !== 0) {
    error(rel, 'error de sintaxis: ' + String(sintaxis.stderr || '').split('\n')[0]);
    continue;
  }
  const contenido = fs.readFileSync(archivo, 'utf8');
  const lineas = contenido.split('\n');
  const permitirConsola = rel.startsWith('server/') || rel.startsWith('scripts/') || rel.startsWith('tests/');
  const permitirVar = rel === 'tests/e2e.js'; // contiene fragmentos JS embebidos para el navegador
  lineas.forEach((linea, i) => {
    const n = i + 1;
    if (/[ \t]+$/.test(linea)) error(rel, `línea ${n}: espacios al final`);
    if (linea.startsWith('\t') || /^\s*\t/.test(linea)) error(rel, `línea ${n}: tabulador en la sangría (usa espacios)`);
    if (/\bdebugger\b/.test(linea)) error(rel, `línea ${n}: «debugger» olvidado`);
    if (!permitirVar && /^\s*var\s+[A-Za-z_$]/.test(linea)) error(rel, `línea ${n}: usa let/const en vez de var`);
    if (!permitirConsola && /\bconsole\.log\(/.test(linea)) error(rel, `línea ${n}: console.log olvidado`);
    if (/\beval\s*\(/.test(linea)) error(rel, `línea ${n}: eval() no permitido`);
  });
  if (contenido.length > 0 && !contenido.endsWith('\n')) error(rel, 'falta salto de línea final');
}

/* ===== CSS ===== */
const dirCss = path.join(RAIZ, 'css');
for (const nombre of fs.readdirSync(dirCss)) {
  if (!nombre.endsWith('.css')) continue;
  const rel = 'css/' + nombre;
  revisados++;
  const contenido = fs.readFileSync(path.join(dirCss, nombre), 'utf8');
  const abre = (contenido.match(/{/g) || []).length;
  const cierra = (contenido.match(/}/g) || []).length;
  if (abre !== cierra) error(rel, `llaves desequilibradas (${abre} «{» y ${cierra} «}»)`);
  contenido.split('\n').forEach((linea, i) => {
    if (/[ \t]+$/.test(linea)) error(rel, `línea ${i + 1}: espacios al final`);
    if (/^\s*\t/.test(linea)) error(rel, `línea ${i + 1}: tabulador en la sangría`);
  });
}

/* ===== index.html ===== */
const rutaHtml = path.join(RAIZ, 'index.html');
const html = fs.readFileSync(rutaHtml, 'utf8');
revisados++;

const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
const vistos = new Set();
for (const id of ids) {
  if (vistos.has(id)) error('index.html', `id duplicado: ${id}`);
  vistos.add(id);
}

for (const m of html.matchAll(/<(?:script[^>]+src|link[^>]+href)="([^"]+)"/g)) {
  const ref = m[1];
  if (/^(https?:)?\/\//.test(ref)) continue;
  if (!fs.existsSync(path.join(RAIZ, ref))) error('index.html', `referencia local rota: ${ref}`);
}

const uiJs = ['js/ui/app.js', 'js/ui/granja.js', 'js/ui/auth.js', 'js/ui/datos.js'];
for (const rel of uiJs) {
  const contenido = fs.readFileSync(path.join(RAIZ, rel), 'utf8');
  for (const m of contenido.matchAll(/\$\('([^']+)'\)/g)) {
    const id = m[1];
    if (!vistos.has(id)) error(rel, `usa $('${id}') pero no existe ese id en index.html`);
  }
}

/* ===== JSON ===== */
for (const rel of ['package.json', 'manifest.webmanifest']) {
  revisados++;
  try {
    JSON.parse(fs.readFileSync(path.join(RAIZ, rel), 'utf8'));
  } catch (errorJson) {
    error(rel, 'JSON inválido: ' + errorJson.message);
  }
}

/* ===== Resultado ===== */
console.log(`Lint: ${revisados} archivo(s) revisado(s) | ${problemas.length} problema(s)`);
for (const problema of problemas) console.log('  ✖ ' + problema);
if (problemas.length) process.exitCode = 1;
