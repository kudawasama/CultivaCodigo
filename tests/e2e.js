/*
 * E2E de CultivaCódigo con Chrome headless vía CDP (sin dependencias).
 * Uso: node tests/e2e.js  (o npm run test:e2e)
 *
 * Requiere Node 22+ (WebSocket global) y Chrome/Chromium instalado (o CHROME_PATH).
 * Si falta alguno, termina con aviso y código 0 para no romper entornos locales.
 */
'use strict';

const { spawn } = require('child_process');
const fs = require('fs');
const net = require('net');
const os = require('os');
const path = require('path');
const { crearApp } = require('../server/app');

const dormir = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function encontrarChrome() {
  const candidatos = [
    process.env.CHROME_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ].filter(Boolean);
  for (const candidato of candidatos) {
    try {
      if (fs.existsSync(candidato)) return candidato;
    } catch (error) { /* siguiente */ }
  }
  return null;
}

function puertoLibre() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.once('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const puerto = srv.address().port;
      srv.close(() => resolve(puerto));
    });
  });
}

async function main() {
  if (typeof WebSocket === 'undefined') {
    console.log('E2E omitido: se requiere Node 22+ (WebSocket global).');
    return 0;
  }
  const chromePath = encontrarChrome();
  if (!chromePath) {
    console.log('E2E omitido: no se encontró Chrome/Chromium (define CHROME_PATH).');
    return 0;
  }

  const perfil = fs.mkdtempSync(path.join(os.tmpdir(), 'cultiva-e2e-'));
  const rutaDatos = path.join(os.tmpdir(), `cultiva-e2e-${process.pid}.json`);
  const app = crearApp({ DATOS: rutaDatos });
  await app.listo;
  await new Promise((resolve) => app.servidor.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${app.servidor.address().port}`;
  const cdp = await puertoLibre();

  const args = [
    '--headless=new', '--disable-gpu', '--no-first-run', '--disable-extensions',
    `--remote-debugging-port=${cdp}`, `--user-data-dir=${perfil}`,
    'about:blank',
  ];
  if (process.platform === 'linux') args.unshift('--no-sandbox');
  const chrome = spawn(chromePath, args, { stdio: 'ignore' });

  let ws = null;
  const fallos = [];
  let pasadas = 0;
  const erroresPagina = [];

  function comprobar(nombre, condicion, detalle) {
    if (condicion) {
      pasadas++;
      console.log('  ok   ' + nombre);
    } else {
      fallos.push(nombre + (detalle ? ' :: ' + detalle : ''));
      console.log('  FALLA ' + nombre + (detalle ? ' :: ' + detalle : ''));
    }
  }

  try {
    let version = null;
    for (let i = 0; i < 50 && !version; i++) {
      await dormir(250);
      try { version = await (await fetch(`http://127.0.0.1:${cdp}/json/version`)).json(); } catch (error) { /* reintento */ }
    }
    if (!version) throw new Error('Chrome no expuso el endpoint CDP');

    const objetivo = await (await fetch(`http://127.0.0.1:${cdp}/json/new?url=about:blank`, { method: 'PUT' })).json();
    ws = new WebSocket(objetivo.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = () => reject(new Error('No se pudo abrir CDP')); });

    let siguienteId = 0;
    const pendientes = new Map();
    ws.onmessage = (evento) => {
      const msg = JSON.parse(evento.data);
      if (msg.method === 'Runtime.exceptionThrown') {
        const detalle = msg.params && msg.params.exceptionDetails;
        erroresPagina.push(detalle ? (detalle.exception && detalle.exception.description) || detalle.text : 'excepción');
      }
      if (msg.id && pendientes.has(msg.id)) {
        pendientes.get(msg.id)(msg);
        pendientes.delete(msg.id);
      }
    };
    const enviar = (metodo, params) => new Promise((resolve) => {
      const id = ++siguienteId;
      pendientes.set(id, resolve);
      ws.send(JSON.stringify({ id, method: metodo, params: params || {} }));
    });
    const evaluar = async (expresion) => {
      const r = await Promise.race([
        enviar('Runtime.evaluate', { expression: expresion, awaitPromise: true, returnByValue: true }),
        dormir(8000).then(() => null),
      ]);
      if (!r) throw new Error('Tiempo agotado evaluando en el navegador');
      if (r.result && r.result.exceptionDetails) {
        throw new Error('Excepción JS: ' + JSON.stringify(r.result.exceptionDetails.text));
      }
      return r.result && r.result.result ? r.result.result.value : undefined;
    };
    const esperarListo = async () => {
      for (let i = 0; i < 80; i++) {
        await dormir(150);
        const listo = await evaluar("(function(){return document.readyState === 'complete' && !!window.CultivaGranja && document.getElementById('niveles-nav').children.length > 0 && document.getElementById('mision-numero').textContent.length > 0;})()");
        if (listo === true) return;
      }
      throw new Error('La app no terminó de inicializar');
    };
    const navegar = async (url) => {
      await enviar('Page.navigate', { url });
      await dormir(500);
      await esperarListo();
    };

    await enviar('Page.enable');
    await enviar('Runtime.enable');
    await enviar('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });

    /* ==== Escritorio: carga básica ==== */
    await navegar(base + '/index.html');
    const escritorio = await evaluar(`(function(){
      var q=function(id){return document.getElementById(id);};
      return {
        consola: !!q('consola'),
        fab: getComputedStyle(q('boton-ejecutar-flotante')).display,
        titulo: q('mision-titulo').textContent,
        mascota: !!q('mascota-dicho'),
        mapa: q('niveles-nav').children.length
      };
    })()`);
    comprobar('escritorio: sin consola redundante', escritorio.consola === false);
    comprobar('escritorio: FAB de Ejecutar oculto', escritorio.fab === 'none', escritorio.fab);
    comprobar('escritorio: primera misión del Mundo 1 cargada', escritorio.titulo === 'Aprende a hablar con los demás', escritorio.titulo);
    comprobar('escritorio: mascota presente', escritorio.mascota === true);
    comprobar('escritorio: 16 píldoras del Mundo 1 (15 + 1 práctica)', escritorio.mapa === 16, String(escritorio.mapa));

    /* ==== Móvil: FAB y ejecución con pista ==== */
    await enviar('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
    await dormir(250);
    const movil = await evaluar(`(async function(){
      var q=function(id){return document.getElementById(id);};
      var w=function(ms){return new Promise(function(r){setTimeout(r,ms);});};
      var fab=q('boton-ejecutar-flotante');
      var antes=getComputedStyle(fab).display;
      q('pestana-guia').click();
      var enGuia=fab.hidden;
      q('pestana-jugar').click();
      q('boton-pista').click();
      document.querySelector('#lista-pistas .pista-acciones button').click();
      fab.click();
      await w(200);
      return {
        fab: antes,
        fabEnGuia: enGuia,
        resultado: !!q('resultado') && !q('resultado').hidden,
        resultadoTexto: q('resultado').textContent.slice(0, 22),
        xp: q('jugador-xp').textContent,
        insignias: JSON.parse(localStorage.getItem('cultivacodigo.progreso.v6') || '{}').insignias || []
      };
    })()`);
    comprobar('móvil: FAB visible', movil.fab === 'inline-flex' || movil.fab === 'flex', movil.fab);
    comprobar('móvil: FAB oculto en Guía', movil.fabEnGuia === true);
    comprobar('móvil: FAB ejecuta y completa nivel 1', movil.resultado === true && movil.resultadoTexto.includes('Nivel completado'), movil.resultadoTexto);
    comprobar('móvil: XP acreditada (40)', movil.xp.startsWith('40 XP'), movil.xp);
    comprobar('móvil: insignia primer-hechizo', Array.isArray(movil.insignias) && movil.insignias.includes('primer-hechizo'));

    /* ==== Tema + granja (píxel del canvas) ==== */
    const granja = await evaluar(`(async function(){
      var q=function(id){return document.getElementById(id);};
      var w=function(ms){return new Promise(function(r){setTimeout(r,ms);});};
      q('modo-granja').click();
      await w(250);
      var c=q('granja'), ctx=c.getContext('2d');
      var pixel=function(){return Array.from(ctx.getImageData(6,6,1,1).data).slice(0,3).join(',');};
      var oscuro=pixel();
      q('boton-tema').click();
      await w(250);
      var claro=pixel();
      return { modo: q('mision-numero').textContent, oscuro: oscuro, claro: claro, data: document.documentElement.dataset.theme };
    })()`);
    comprobar('granja: reto cargado', granja.modo.includes('Granja'), granja.modo);
    comprobar('granja: canvas cambia con el tema', granja.data === 'light' && granja.oscuro !== granja.claro, `${granja.oscuro} -> ${granja.claro}`);

    /* ==== Pestañas con flechas y Esc en editor ==== */
    const teclado = await evaluar(`(function(){
      var q=function(id){return document.getElementById(id);};
      q('pestana-jugar').click();
      q('pestana-jugar').focus();
      document.querySelector('.pestanas').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }));
      var guiaVisible = !q('vista-mapa').hidden || !q('vista-guia').hidden;
      document.querySelector('.pestanas').dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true, cancelable: true }));
      q('editor').focus();
      q('editor').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
      return { guiaVisible: guiaVisible, focoFuera: document.activeElement !== q('editor') };
    })()`);
    comprobar('teclado: flecha mueve de pestaña', teclado.guiaVisible === true);
    comprobar('teclado: Esc sale del editor', teclado.focoFuera === true);

    /* ==== Autocompletado como talento (con estado precargado) ==== */
    await evaluar(`(function(){
      var estado = { version: 6, xp: 500, nivelActual: 25, completados: [25, 26, 27, 28], talentosComprados: ['autocompletar'],
        codigos: {}, autoSangria: true, variantes: {}, ejercicios: {}, modo: 'fundamentos',
        granja: { actualId: 101, completados: [] }, sonido: false, tema: 'oscuro', insignias: [] };
      localStorage.setItem('cultivacodigo.progreso.v6', JSON.stringify(estado));
    })()`);
    await navegar(base + '/index.html');
    const autocompletar = await evaluar(`(function(){
      var e=document.getElementById('editor');
      e.value='pri'; e.dispatchEvent(new Event('input', { bubbles: true }));
      e.selectionStart = e.selectionEnd = 3;
      var barra=document.getElementById('autocompletar');
      var sugerencias=Array.prototype.map.call(barra.querySelectorAll('.sugerencia'), function(b){return b.textContent;});
      var visibleAntes = !barra.hidden;
      e.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }));
      return { visible: visibleAntes, sugerencias: sugerencias, valor: e.value };
    })()`);
    comprobar('autocompletado: sugiere print con el talento', autocompletar.visible === true && autocompletar.sugerencias.join(',') === 'print', JSON.stringify(autocompletar.sugerencias));
    comprobar('autocompletado: Tab completa la palabra', autocompletar.valor === 'print', autocompletar.valor);

    /* ==== Mapa con bloques temáticos ==== */
    const mapa = await evaluar(`(function(){
      var q=function(id){return document.getElementById(id);};
      q('modo-fundamentos').click();
      q('pestana-mapa').click();
      return { bloques: document.querySelectorAll('#vista-mapa .bloque').length, nodos: document.querySelectorAll('#vista-mapa .mapa-nodo').length };
    })()`);
    comprobar('mapa: 7 mundos y 111 misiones', mapa.bloques === 7 && mapa.nodos === 111, JSON.stringify(mapa));

    comprobar('sin errores JS en la página', erroresPagina.length === 0, erroresPagina.join(' | '));
  } catch (error) {
    fallos.push('excepción E2E: ' + error.message);
    console.log('  FALLA excepción E2E: ' + error.message);
  } finally {
    try { if (ws) ws.close(); } catch (error) { /* ok */ }
    try { chrome.kill(); } catch (error) { /* ok */ }
    await dormir(400);
    try { fs.rmSync(perfil, { recursive: true, force: true }); } catch (error) { /* ok */ }
    try { fs.rmSync(rutaDatos, { force: true }); } catch (error) { /* ok */ }
    await new Promise((resolve) => app.servidor.close(resolve));
  }

  console.log(`\nE2E: ${pasadas} pasada(s) | ${fallos.length} fallo(s)`);
  if (fallos.length) {
    for (const fallo of fallos) console.log('  ✖ ' + fallo);
    return 1;
  }
  return 0;
}

main().then((codigo) => { process.exitCode = codigo; }).catch((error) => {
  console.error('E2E error inesperado:', error);
  process.exitCode = 1;
});
