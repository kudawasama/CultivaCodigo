/*
 * CultivaCódigo — Mundo de cultivo 2D.
 * Contiene la simulación (cuadrícula 6x6, crecimiento de plantas) y el dibujado en canvas.
 */
(function (global) {
  'use strict';

  const TIPOS = ['vacio', 'tierra', 'agua', 'semilla', 'brote', 'planta', 'fruto'];
  const ETAPAS = { semilla: 'brote', brote: 'planta', planta: 'fruto' };
  const TIPOS_PONIBLES = ['tierra', 'agua', 'semilla'];

  /* Paleta alineada con los tokens CSS (el canvas no puede leer variables CSS directamente). */
  const PALETAS = {
    oscuro: {
      vacioA: '#2b211b',
      vacioB: '#261d18',
      bordeCelda: 'rgba(0, 0, 0, 0.28)',
      tierra: '#8a5a36',
      tierraOscura: '#734a2c',
      agua: '#2f7fd0',
      aguaClara: '#7bbcf5',
      semilla: '#e6c15a',
      tallo: '#4f9b3a',
      hoja: '#7ed957',
      hojaOscura: '#58b03f',
      fruto: '#ff7a4d',
      frutoClaro: '#ffc09a',
      resaltado: '#f0b429',
    },
    claro: {
      vacioA: '#efe4cf',
      vacioB: '#e8dcc5',
      bordeCelda: 'rgba(90, 70, 40, 0.22)',
      tierra: '#b07a45',
      tierraOscura: '#8f5f34',
      agua: '#2f7fd0',
      aguaClara: '#8cc6f7',
      semilla: '#c9971f',
      tallo: '#3c7d2e',
      hoja: '#5cb54a',
      hojaOscura: '#479a38',
      fruto: '#e8623a',
      frutoClaro: '#ffb08a',
      resaltado: '#a66c00',
    },
  };

  function obtenerPaleta(tema) {
    return PALETAS[tema] || PALETAS.oscuro;
  }

  /* ============ Simulación ============ */

  class Mundo {
    constructor(opciones) {
      const op = opciones || {};
      this.cols = op.cols || 6;
      this.rows = op.rows || 6;
      this.grid = Array.from({ length: this.rows }, () => new Array(this.cols).fill('vacio'));
      for (const bloque of op.bloques || []) {
        const [x, y, tipo] = bloque;
        if (this.dentro(x, y) && TIPOS.includes(tipo)) this.grid[y][x] = tipo;
      }
      this.turnos = 0;
      this.cosechados = 0;
      this.llamadasPoner = 0;
    }

    dentro(x, y) {
      return Number.isInteger(x) && Number.isInteger(y)
        && x >= 0 && y >= 0 && x < this.cols && y < this.rows;
    }

    validar(x, y) {
      if (!this.dentro(x, y)) {
        const error = new global.Interpreter.GameError(
          `La celda (${x}, ${y}) está fuera del mundo. Usa coordenadas entre 0 y ${this.cols - 1}.`
        );
        throw error;
      }
    }

    estado(x, y) {
      this.validar(x, y);
      return this.grid[y][x];
    }

    poner(x, y, tipo) {
      this.validar(x, y);
      if (typeof tipo !== 'string' || !TIPOS_PONIBLES.includes(tipo)) {
        throw new global.Interpreter.GameError(
          `No conozco el bloque «${tipo}». Puedes poner "tierra", "agua" o "semilla".`
        );
      }
      if (tipo === 'semilla' && this.grid[y][x] !== 'tierra') {
        throw new global.Interpreter.GameError(
          `Solo puedes plantar una semilla sobre "tierra". En (${x}, ${y}) hay "${this.grid[y][x]}".`
        );
      }
      this.grid[y][x] = tipo;
      this.llamadasPoner++;
    }

    tieneAguaVecina(x, y) {
      const vecinos = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      return vecinos.some(([dx, dy]) => this.dentro(x + dx, y + dy) && this.grid[y + dy][x + dx] === 'agua');
    }

    pasarTurno() {
      const nueva = this.grid.map((fila) => fila.slice());
      for (let y = 0; y < this.rows; y++) {
        for (let x = 0; x < this.cols; x++) {
          const actual = this.grid[y][x];
          const siguiente = ETAPAS[actual];
          if (!siguiente) continue;
          if (this.tieneAguaVecina(x, y)) nueva[y][x] = siguiente;
        }
      }
      this.grid = nueva;
      this.turnos++;
    }

    cosechar(x, y) {
      this.validar(x, y);
      if (this.grid[y][x] !== 'fruto') return false;
      this.grid[y][x] = 'tierra';
      this.cosechados++;
      return true;
    }
  }

  /* ============ Dibujado ============ */

  function redondear(ctx, x, y, w, h, r) {
    const radio = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radio, y);
    ctx.lineTo(x + w - radio, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radio);
    ctx.lineTo(x + w, y + h - radio);
    ctx.quadraticCurveTo(x + w, y + h, x + w - radio, y + h);
    ctx.lineTo(x + radio, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - radio);
    ctx.lineTo(x, y + radio);
    ctx.quadraticCurveTo(x, y, x + radio, y);
    ctx.closePath();
  }

  function dibujarPlanta(ctx, px, py, tam, altura, hojas, paleta) {
    const baseX = px + tam * 0.5;
    const baseY = py + tam * 0.78;
    const alto = tam * 0.5 * altura;

    ctx.strokeStyle = paleta.tallo;
    ctx.lineWidth = Math.max(2, tam * 0.06);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(baseX, baseY);
    ctx.lineTo(baseX, baseY - alto);
    ctx.stroke();

    for (let i = 0; i < hojas; i++) {
      const t = (i + 1) / (hojas + 1);
      const y = baseY - alto * (0.25 + 0.7 * t);
      const lado = i % 2 === 0 ? 1 : -1;
      ctx.fillStyle = i % 2 === 0 ? paleta.hoja : paleta.hojaOscura;
      ctx.beginPath();
      ctx.ellipse(baseX + lado * tam * 0.14, y, tam * 0.15, tam * 0.07, lado * -0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function dibujarCelda(ctx, tipo, px, py, tam, paleta) {
    if (tipo === 'vacio') return;

    const margen = tam * 0.06;
    const x = px + margen;
    const y = py + margen;
    const w = tam - margen * 2;
    const h = tam - margen * 2;

    if (tipo === 'agua') {
      ctx.fillStyle = paleta.agua;
      redondear(ctx, x, y, w, h, tam * 0.14);
      ctx.fill();

      ctx.strokeStyle = paleta.aguaClara;
      ctx.lineWidth = Math.max(1.5, tam * 0.035);
      ctx.lineCap = 'round';
      for (let i = 0; i < 2; i++) {
        const yy = py + tam * (0.42 + i * 0.22);
        ctx.beginPath();
        ctx.moveTo(px + tam * 0.2, yy);
        ctx.quadraticCurveTo(px + tam * 0.35, yy - tam * 0.08, px + tam * 0.5, yy);
        ctx.quadraticCurveTo(px + tam * 0.65, yy + tam * 0.08, px + tam * 0.8, yy);
        ctx.stroke();
      }
      return;
    }

    // Base de tierra para tierra, semilla, brote, planta y fruto.
    ctx.fillStyle = paleta.tierra;
    redondear(ctx, x, y, w, h, tam * 0.14);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.07)';
    redondear(ctx, x, y, w, h * 0.32, tam * 0.12);
    ctx.fill();

    ctx.fillStyle = paleta.tierraOscura;
    for (const [mx, my, mr] of [[0.26, 0.68, 0.045], [0.68, 0.78, 0.035], [0.5, 0.55, 0.03], [0.78, 0.5, 0.04]]) {
      ctx.beginPath();
      ctx.arc(px + mx * tam, py + my * tam, Math.max(1.2, mr * tam), 0, Math.PI * 2);
      ctx.fill();
    }

    if (tipo === 'semilla') {
      ctx.fillStyle = paleta.semilla;
      for (const [dx, dy] of [[0.42, 0.56], [0.58, 0.5], [0.52, 0.66]]) {
        ctx.beginPath();
        ctx.ellipse(px + dx * tam, py + dy * tam, tam * 0.055, tam * 0.04, 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (tipo === 'brote') {
      dibujarPlanta(ctx, px, py, tam, 0.42, 2, paleta);
    } else if (tipo === 'planta') {
      dibujarPlanta(ctx, px, py, tam, 0.72, 3, paleta);
    } else if (tipo === 'fruto') {
      dibujarPlanta(ctx, px, py, tam, 0.72, 3, paleta);
      ctx.fillStyle = paleta.fruto;
      for (const [dx, dy] of [[0.36, 0.42], [0.64, 0.5]]) {
        ctx.beginPath();
        ctx.arc(px + dx * tam, py + dy * tam, tam * 0.085, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = paleta.frutoClaro;
      for (const [dx, dy] of [[0.335, 0.395], [0.615, 0.475]]) {
        ctx.beginPath();
        ctx.arc(px + dx * tam, py + dy * tam, tam * 0.028, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function dibujarResaltado(ctx, px, py, tam, paleta) {
    ctx.save();
    ctx.strokeStyle = paleta.resaltado;
    ctx.lineWidth = Math.max(2, tam * 0.045);
    ctx.setLineDash([tam * 0.14, tam * 0.09]);
    redondear(ctx, px + 3, py + 3, tam - 6, tam - 6, tam * 0.12);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  function dibujarMundo(canvas, mundo, resaltar, tema) {
    if (!canvas || !mundo) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = global.devicePixelRatio || 1;
    const ancho = Math.max(240, Math.min(canvas.clientWidth || 480, 640));
    const lado = ancho;

    canvas.width = Math.round(lado * dpr);
    canvas.height = Math.round(lado * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, lado, lado);

    const tam = lado / Math.max(mundo.cols, mundo.rows);
    const paleta = obtenerPaleta(tema);
    const resaltados = new Set((resaltar || []).map(([x, y]) => `${x},${y}`));

    for (let y = 0; y < mundo.rows; y++) {
      for (let x = 0; x < mundo.cols; x++) {
        const px = x * tam;
        const py = y * tam;
        const tipo = mundo.grid[y][x];

        ctx.fillStyle = (x + y) % 2 === 0 ? paleta.vacioA : paleta.vacioB;
        ctx.fillRect(px, py, tam, tam);
        ctx.strokeStyle = paleta.bordeCelda;
        ctx.lineWidth = 1;
        ctx.strokeRect(px + 0.5, py + 0.5, tam - 1, tam - 1);

        dibujarCelda(ctx, tipo, px, py, tam, paleta);
        if (resaltados.has(`${x},${y}`)) dibujarResaltado(ctx, px, py, tam, paleta);
      }
    }

    ctx.strokeStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, lado - 2, lado - 2);
  }

  global.Mundo = Mundo;
  global.dibujarMundo = dibujarMundo;
  global.TIPOS_MUNDO = TIPOS;
})(typeof window !== 'undefined' ? window : globalThis);
