// v11 (spec §3.0f R): especial navideño. Es ambientación del juego, no un dato: no lleva fuentes.
import { W, H, TILE } from './constants.js';

// Temporada: del 1 de diciembre al 6 de enero (Día de Reyes), con la fecha del dispositivo.
export const NAVIDAD = { desde: { mes: 12, dia: 1 }, hasta: { mes: 1, dia: 6 } };
// Dónde se ve: Carmesí, Noche, el Museo y la portada (Alba tiene su propio vestuario).
export const NAVIDAD_WORLDS = new Set(['carmesi', 'noche', 'museo', 'titulo']);

export function isChristmas(date = new Date()) {
  const m = date.getMonth() + 1, d = date.getDate();
  return (m === NAVIDAD.desde.mes && d >= NAVIDAD.desde.dia) || (m === NAVIDAD.hasta.mes && d <= NAVIDAD.hasta.dia);
}

export function navidadOn(date, options = {}, where = '') {
  return options.navidad !== false && NAVIDAD_WORLDS.has(where) && isChristmas(date);
}

// Copos deterministas (cualquier t da siempre la misma imagen): pocos, de 1–2 px, cayendo despacio con vaivén.
const frac = (n) => n - Math.floor(n);
const rnd = (i, k) => frac(Math.sin(i * 127.1 + k * 311.7) * 43758.5453);
export function snowFlakes(t, n = 36) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const speed = 10 + rnd(i, 1) * 18, sway = 4 + rnd(i, 2) * 6;
    const y = (rnd(i, 3) * H + t * speed) % H;
    const x = ((rnd(i, 4) * W + Math.sin(t * 0.8 + i) * sway) % W + W) % W;
    out.push({ x: Math.floor(x), y: Math.floor(y), r: rnd(i, 5) < 0.3 ? 2 : 1 });
  }
  return out;
}

// Bordes con nieve: tiles sólidos o semisólidos con aire encima (se calcula una vez por nivel).
const capsCache = new WeakMap();
export function snowCaps(level) {
  if (capsCache.has(level)) return capsCache.get(level);
  const isGround = (c) => c === '#' || c === '=';
  const caps = [];
  for (let ty = 0; ty < level.h; ty++) {
    for (let tx = 0; tx < level.w; tx++) {
      if (!isGround(level.grid[ty][tx])) continue;
      if (ty > 0 && isGround(level.grid[ty - 1][tx])) continue;
      caps.push({ x: tx * TILE, y: ty * TILE, w: TILE });
    }
  }
  capsCache.set(level, caps);
  return caps;
}
