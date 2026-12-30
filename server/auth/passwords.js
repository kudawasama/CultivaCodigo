'use strict';

const crypto = require('crypto');
const { promisify } = require('util');

const scrypt = promisify(crypto.scrypt);
const LONGITUD = 64;

/** Devuelve "scrypt$<sal_hex>$<hash_hex>". */
async function hashPassword(password) {
  const sal = crypto.randomBytes(16);
  const derivada = await scrypt(String(password), sal, LONGITUD);
  return `scrypt$${sal.toString('hex')}$${derivada.toString('hex')}`;
}

async function verificarPassword(password, almacenado) {
  const partes = String(almacenado || '').split('$');
  if (partes.length !== 3 || partes[0] !== 'scrypt') return false;
  try {
    const sal = Buffer.from(partes[1], 'hex');
    const esperado = Buffer.from(partes[2], 'hex');
    const derivada = await scrypt(String(password), sal, esperado.length);
    return derivada.length === esperado.length && crypto.timingSafeEqual(derivada, esperado);
  } catch (error) {
    return false;
  }
}

module.exports = { hashPassword, verificarPassword };
