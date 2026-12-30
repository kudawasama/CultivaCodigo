/*
 * CultivaCódigo — Efectos de sonido sintetizados (Web Audio API, sin archivos externos).
 * API: window.CultivaSonido = { init({ activo }), activar(bool), sonar(nombre) }
 * Sonidos: exito · error · nivel · talento · insignia
 */
(function (global) {
  'use strict';

  let ctx = null;
  let activo = true;

  function asegurarContexto() {
    if (ctx) return ctx;
    const AC = global.AudioContext || global.webkitAudioContext;
    if (!AC) return null;
    try {
      ctx = new AC();
    } catch (error) {
      ctx = null;
    }
    return ctx;
  }

  function tono(frecuencia, inicio, duracion, tipo, volumen) {
    const audio = asegurarContexto();
    if (!audio) return;
    const t0 = audio.currentTime + inicio;
    const osc = audio.createOscillator();
    const ganancia = audio.createGain();
    osc.type = tipo || 'sine';
    osc.frequency.setValueAtTime(frecuencia, t0);
    const vol = volumen || 0.05;
    ganancia.gain.setValueAtTime(0.0001, t0);
    ganancia.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
    ganancia.gain.exponentialRampToValueAtTime(0.0001, t0 + duracion);
    osc.connect(ganancia);
    ganancia.connect(audio.destination);
    osc.start(t0);
    osc.stop(t0 + duracion + 0.03);
  }

  const SONIDOS = {
    exito: () => {
      tono(523.25, 0, 0.12, 'triangle', 0.05);
      tono(659.25, 0.1, 0.14, 'triangle', 0.05);
      tono(783.99, 0.2, 0.24, 'triangle', 0.05);
    },
    error: () => {
      tono(196, 0, 0.18, 'sawtooth', 0.03);
      tono(147, 0.13, 0.22, 'sawtooth', 0.028);
    },
    nivel: () => {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tono(f, i * 0.09, 0.2, 'square', 0.028));
    },
    talento: () => {
      tono(880, 0, 0.1, 'triangle', 0.05);
      tono(1174.66, 0.09, 0.18, 'triangle', 0.05);
    },
    insignia: () => {
      tono(659.25, 0, 0.1, 'sine', 0.05);
      tono(987.77, 0.08, 0.22, 'sine', 0.05);
    },
  };

  function init(opciones) {
    activo = opciones && typeof opciones.activo === 'boolean' ? opciones.activo : true;
  }

  function activar(estado) {
    activo = !!estado;
    if (!ctx) return;
    try {
      if (!activo && ctx.state === 'running') ctx.suspend();
      else if (activo && ctx.state === 'suspended') ctx.resume();
    } catch (error) { /* sin audio */ }
  }

  function sonar(nombre) {
    if (!activo) return;
    const reproducir = SONIDOS[nombre];
    if (!reproducir) return;
    try {
      const audio = asegurarContexto();
      if (!audio) return;
      if (audio.state === 'suspended') audio.resume();
      reproducir();
    } catch (error) { /* sin audio */ }
  }

  global.CultivaSonido = { init, activar, sonar };
})(typeof window !== 'undefined' ? window : globalThis);
