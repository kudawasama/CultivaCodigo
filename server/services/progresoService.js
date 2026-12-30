'use strict';

const { ErrorHttp } = require('../http/errors');

const VERSION = 5;
const MAX_NIVELES = 21;
const MAX_ID = 200;
const GRANJA_MIN = 101;
const GRANJA_MAX = 200;
const LIMITE_CODIGO = 20000;
const MAX_TALENTOS = 50;
const MAX_XP = 100000000;

function invalido(detalle) {
  throw new ErrorHttp(400, `Progreso inválido: ${detalle}.`);
}

function progresoVacio() {
  return {
    version: VERSION,
    xp: 0,
    nivelActual: 1,
    completados: [],
    talentosComprados: [],
    codigos: {},
    autoSangria: true,
    variantes: {},
    ejercicios: {},
    modo: 'fundamentos',
    granja: { actualId: 101, completados: [] },
    sonido: true,
    tema: 'oscuro',
    insignias: [],
  };
}

function esObjetoPlano(valor) {
  return valor !== null && typeof valor === 'object' && !Array.isArray(valor);
}

/** Valida y sanea el progreso que envía el cliente. */
function normalizarProgreso(entrada) {
  if (!esObjetoPlano(entrada)) invalido('debe ser un objeto');
  if (Number(entrada.version) !== VERSION) invalido('versión no soportada');

  const xp = Number(entrada.xp);
  if (!Number.isFinite(xp) || xp < 0 || xp > MAX_XP) invalido('xp');

  const nivelActual = Number(entrada.nivelActual);
  if (!Number.isInteger(nivelActual) || nivelActual < 1 || nivelActual > MAX_NIVELES) invalido('nivelActual');

  if (!Array.isArray(entrada.completados)) invalido('completados');
  const completados = Array.from(new Set(entrada.completados.map(Number)))
    .filter((id) => Number.isInteger(id) && id >= 1 && id <= MAX_ID)
    .sort((a, b) => a - b);

  if (!Array.isArray(entrada.talentosComprados)) invalido('talentosComprados');
  const talentosComprados = Array.from(new Set(entrada.talentosComprados))
    .filter((id) => typeof id === 'string' && /^[a-z0-9-]{1,40}$/.test(id))
    .slice(0, MAX_TALENTOS);

  const codigos = {};
  if (entrada.codigos !== undefined && !esObjetoPlano(entrada.codigos)) invalido('codigos');
  for (const [clave, valor] of Object.entries(entrada.codigos || {})) {
    if (!/^\d+$/.test(clave) || Number(clave) < 1 || Number(clave) > MAX_ID) continue;
    if (typeof valor !== 'string' || valor.length > LIMITE_CODIGO) invalido(`código del nivel ${clave}`);
    codigos[clave] = valor;
  }

  const variantes = {};
  if (entrada.variantes !== undefined && !esObjetoPlano(entrada.variantes)) invalido('variantes');
  for (const [clave, valor] of Object.entries(entrada.variantes || {})) {
    if (!/^\d+$/.test(clave) || Number(clave) < 1 || Number(clave) > MAX_NIVELES) continue;
    const semilla = Number(valor);
    if (!Number.isInteger(semilla) || semilla <= 0) invalido(`variante del nivel ${clave}`);
    variantes[clave] = semilla;
  }

  const ejercicios = {};
  if (entrada.ejercicios !== undefined && !esObjetoPlano(entrada.ejercicios)) invalido('ejercicios');
  for (const [clave, valor] of Object.entries(entrada.ejercicios || {})) {
    if (!/^\d+:\d+$/.test(clave)) continue;
    if (!esObjetoPlano(valor)) invalido(`ejercicio ${clave}`);
    const mejorXP = Number(valor.mejorXP);
    if (!Number.isFinite(mejorXP) || mejorXP < 0 || mejorXP > MAX_XP) invalido(`mejorXP de ${clave}`);
    if (typeof valor.codigo !== 'string' || valor.codigo.length > LIMITE_CODIGO) invalido(`código de ${clave}`);
    ejercicios[clave] = { mejorXP: Math.floor(mejorXP), codigo: valor.codigo };
  }

  const autoSangria = typeof entrada.autoSangria === 'boolean' ? entrada.autoSangria : true;
  const modo = entrada.modo === 'granja' ? 'granja' : 'fundamentos';
  const sonido = typeof entrada.sonido === 'boolean' ? entrada.sonido : true;
  const tema = entrada.tema === 'claro' ? 'claro' : 'oscuro';
  if (entrada.insignias !== undefined && !Array.isArray(entrada.insignias)) invalido('insignias');
  const insignias = Array.isArray(entrada.insignias)
    ? Array.from(new Set(entrada.insignias.filter((i) => typeof i === 'string' && /^[a-z0-9-]{1,40}$/.test(i)))).slice(0, 50)
    : [];

  const granja = { actualId: 101, completados: [] };
  if (entrada.granja !== undefined && !esObjetoPlano(entrada.granja)) invalido('granja');
  if (entrada.granja) {
    const actual = Number(entrada.granja.actualId);
    if (Number.isInteger(actual) && actual >= GRANJA_MIN && actual <= GRANJA_MAX) granja.actualId = actual;
    if (Array.isArray(entrada.granja.completados)) {
      granja.completados = Array.from(new Set(entrada.granja.completados.map(Number)))
        .filter((id) => Number.isInteger(id) && id >= GRANJA_MIN && id <= GRANJA_MAX)
        .sort((a, b) => a - b);
    }
  }

  return {
    version: VERSION,
    xp: Math.floor(xp),
    nivelActual,
    completados,
    talentosComprados,
    codigos,
    autoSangria,
    variantes,
    ejercicios,
    modo,
    granja,
    sonido,
    tema,
    insignias,
  };
}

class ProgresoService {
  constructor(progresos) {
    this.progresos = progresos;
  }

  obtener(usuarioId) {
    return this.progresos.obtener(usuarioId) || progresoVacio();
  }

  guardar(usuarioId, progresoCrudo) {
    const progreso = normalizarProgreso(progresoCrudo);
    return this.progresos.guardar(usuarioId, progreso);
  }
}

module.exports = { ProgresoService, normalizarProgreso, progresoVacio };
