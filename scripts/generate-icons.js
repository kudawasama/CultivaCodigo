/*
 * Genera los iconos PNG de la PWA (192 y 512) sin dependencias externas.
 * Uso: node scripts/generate-icons.js
 */
'use strict';

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const HEX_BG = '#211a16';
const HEX_VERDE = '#8ee078';
const HEX_BORDE = '#3d3029';

function rgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}

function crc32(buf) {
  let crc = 0xFFFFFFFF;
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (0xEDB88320 & -(crc & 1));
    }
  }
  return (crc ^ 0xFFFFFFFF) >>> 0;
}

function trozo(tipo, datos) {
  const largo = Buffer.alloc(4);
  largo.writeUInt32BE(datos.length, 0);
  const contenido = Buffer.concat([Buffer.from(tipo, 'ascii'), datos]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(contenido), 0);
  return Buffer.concat([largo, contenido, crc]);
}

function iconoPNG(tamano) {
  const px = new Uint8Array(tamano * tamano * 4);
  const [bgR, bgG, bgB] = rgb(HEX_BG);
  const [vR, vG, vB] = rgb(HEX_VERDE);
  const [bR, bG, bB] = rgb(HEX_BORDE);

  const radio = tamano * 0.22;
  const poner = (x, y, r, g, b) => {
    if (x < 0 || y < 0 || x >= tamano || y >= tamano) return;
    const i = (y * tamano + x) * 4;
    px[i] = r; px[i + 1] = g; px[i + 2] = b; px[i + 3] = 255;
  };
  const dentroRectRedondeado = (x, y) => {
    const cx = Math.min(Math.max(x, radio), tamano - radio);
    const cy = Math.min(Math.max(y, radio), tamano - radio);
    const dx = x - cx;
    const dy = y - cy;
    return dx * dx + dy * dy <= radio * radio;
  };
  const mezclar = (x, y, r, g, b, alfa) => {
    if (x < 0 || y < 0 || x >= tamano || y >= tamano) return;
    const i = (y * tamano + x) * 4;
    px[i] = Math.round(px[i] * (1 - alfa) + r * alfa);
    px[i + 1] = Math.round(px[i + 1] * (1 - alfa) + g * alfa);
    px[i + 2] = Math.round(px[i + 2] * (1 - alfa) + b * alfa);
    px[i + 3] = 255;
  };

  // Fondo redondeado con borde interior
  for (let y = 0; y < tamano; y++) {
    for (let x = 0; x < tamano; x++) {
      if (!dentroRectRedondeado(x, y)) continue;
      const borde = tamano * 0.012;
      const enBorde = !dentroRectRedondeado(x + borde, y) || !dentroRectRedondeado(x - borde, y)
        || !dentroRectRedondeado(x, y + borde) || !dentroRectRedondeado(x, y - borde);
      if (enBorde) poner(x, y, bR, bG, bB);
      else poner(x, y, bgR, bgG, bgB);
    }
  }

  const distAElipse = (x, y, cx, cy, rx, ry, angulo) => {
    const dx = x - cx;
    const dy = y - cy;
    const cos = Math.cos(-angulo);
    const sin = Math.sin(-angulo);
    const rx1 = dx * cos - dy * sin;
    const ry1 = dx * sin + dy * cos;
    return (rx1 * rx1) / (rx * rx) + (ry1 * ry1) / (ry * ry);
  };

  for (let y = 0; y < tamano; y++) {
    for (let x = 0; x < tamano; x++) {
      const nx = x / tamano;
      const ny = y / tamano;

      // tallo
      const tallo = Math.abs(nx - 0.5) < 0.032 && ny > 0.40 && ny < 0.74;
      // hojas (dos elipses giradas)
      const hojaDer = distAElipse(nx, ny, 0.655, 0.36, 0.20, 0.085, -0.5) <= 1;
      const hojaIzq = distAElipse(nx, ny, 0.345, 0.45, 0.165, 0.075, 0.45) <= 1;
      // suelo
      const suelo = ny > 0.735 && ny < 0.775 && nx > 0.30 && nx < 0.70;
      // base del tallo sobresale un poco del suelo
      if (tallo || hojaDer || hojaIzq || suelo) {
        mezclar(x, y, vR, vG, vB, 1);
      }
    }
  }

  // Construir PNG (RGBA 8 bits, filtro 0 por fila)
  const filas = Buffer.alloc(tamano * (tamano * 4 + 1));
  for (let y = 0; y < tamano; y++) {
    const inicio = y * (tamano * 4 + 1);
    filas[inicio] = 0;
    Buffer.from(px.buffer, y * tamano * 4, tamano * 4).copy(filas, inicio + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(tamano, 0);
  ihdr.writeUInt32BE(tamano, 4);
  ihdr[8] = 8;  // bits por canal
  ihdr[9] = 6;  // RGBA
  const firma = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    firma,
    trozo('IHDR', ihdr),
    trozo('IDAT', zlib.deflateSync(filas, { level: 9 })),
    trozo('IEND', Buffer.alloc(0)),
  ]);
}

const destino = path.resolve(__dirname, '..', 'icons');
fs.mkdirSync(destino, { recursive: true });
for (const tamano of [192, 512]) {
  const ruta = path.join(destino, `icon-${tamano}.png`);
  fs.writeFileSync(ruta, iconoPNG(tamano));
  console.log('generado', path.relative(process.cwd(), ruta));
}
