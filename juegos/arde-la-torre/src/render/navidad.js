// Modo navideño (F26): cuándo se activa, gorros de Papá Noel, nieve, guirnalda de luces y regalos.
// Todo en pixel art con fillRect (bordes nítidos), sin destellos rápidos.
import { W, H } from '../sim/constants.js';

// Del 1 de diciembre al 6 de enero (Reyes), salvo que la preferencia diga SÍ o NO.
export function christmasOn(date = new Date(), pref = 'auto') {
  if (pref === 'si') return true;
  if (pref === 'no') return false;
  const m = date.getMonth(), d = date.getDate();
  return m === 11 || (m === 0 && d <= 6);
}

let on = false;
export const setChristmas = (v) => { on = !!v; };
export const isChristmas = () => on;

// Cabeza de un fotograma: la primera fila (desde arriba) con un tramo opaco de ≥ `min` px que sigue siendo
// ancho y en el mismo sitio durante `tall` filas. Así no cuentan un brazo en alto, un puño (debajo va el
// antebrazo, fino) ni un mástil de guitarra (ancho pero de 2–3 filas). Devuelve centro, fila y ancho, o null.
function runs(alpha, w, y) {
  const out = [];
  let start = -1;
  for (let x = 0; x <= w; x++) {
    const on = x < w && alpha[y * w + x] > 128;
    if (on && start < 0) start = x;
    if (!on && start >= 0) { out.push([start, x - 1]); start = -1; }
  }
  return out;
}
export function headTop(alpha, w, h, min = 6, tall = 7, ax = null) {
  const found = [];
  let first = -1;
  for (let y = 0; y < h && (first < 0 || y <= first + 22); y++) {
    for (const [x0, x1] of runs(alpha, w, y)) {
      const len = x1 - x0 + 1, cx = (x0 + x1) / 2;
      if (len < min || found.some((c) => Math.abs(c.x - cx) <= 5)) continue;
      let ok = true;
      for (let k = 1; k < tall && ok; k++) {
        if (y + k >= h) { ok = false; break; }
        ok = runs(alpha, w, y + k).some(([p, q]) => q - p + 1 >= min && p <= cx + 3 && q >= cx - 3);
      }
      if (ok) { found.push({ x: cx, y, w: len }); if (first < 0) first = y; }
    }
    if (ax == null && found.length) break;
  }
  if (!found.length) return null;
  // Si hay varias candidatas (cabeza y brazo en alto), la cabeza es la que está sobre los pies.
  return ax == null ? found[0] : found.reduce((b, c) => (Math.abs(c.x - ax) < Math.abs(b.x - ax) - 2 ? c : b));
}

// Gorro de Papá Noel: (x, y) = centro de lo alto de la cabeza; cae hacia atrás según hacia dónde mira.
const OUT = '#1a1018';
export function drawHat(ctx, x, y, headW = 10, face = 1) {
  x = Math.round(x); y = Math.round(y);
  const bw = Math.max(10, Math.min(16, headW + 2)), rows = 9, back = -face * 6;
  const row = (i, grow, color) => {
    const t = i / rows, cx = x + back * t, hw = (bw / 2) * (1 - t * 0.85) + grow;
    ctx.fillStyle = color; ctx.fillRect(Math.round(cx - hw), y - 1 - i, Math.max(1, Math.round(hw * 2)), 1);
  };
  for (let i = -1; i <= rows; i++) row(i, 1, OUT);                         // contorno
  for (let i = 0; i < rows; i++) row(i, 0, i % 3 === 2 ? '#a3161f' : '#d42a2a');
  for (let i = 0; i < rows; i++) {                                         // sombra del lado de atrás
    const t = i / rows, cx = x + back * t, hw = (bw / 2) * (1 - t * 0.85);
    ctx.fillStyle = '#8e1420'; ctx.fillRect(Math.round(face > 0 ? cx - hw : cx + hw - 2), y - 1 - i, 2, 1);
  }
  ctx.fillStyle = OUT; ctx.fillRect(x - bw / 2 - 1, y - 1, bw + 2, 5);       // ribete de pelo blanco
  ctx.fillStyle = '#f4f4f0'; ctx.fillRect(x - bw / 2, y, bw, 3);
  ctx.fillStyle = '#c9c9d4'; ctx.fillRect(x - bw / 2, y + 2, bw, 1);
  const px = Math.round(x + back), py = y - rows - 1;                       // pompón
  ctx.fillStyle = OUT; ctx.fillRect(px - 2, py - 2, 5, 5);
  ctx.fillStyle = '#f4f4f0'; ctx.fillRect(px - 1, py - 1, 3, 3);
}

// Nieve: copos deterministas que caen despacio (< 1 px por fotograma) con un vaivén suave.
export function snowField(n = 70, seed = 1) {
  let s = seed >>> 0 || 1;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  return Array.from({ length: n }, () => {
    const bx = rnd() * W, y = rnd() * H;
    return { bx, x: bx, y, v: 0.22 + rnd() * 0.45, ph: rnd() * 6.28, big: rnd() < 0.3 };
  });
}
export function stepSnow(flakes, k = 1) {
  for (const f of flakes) {
    f.y += f.v * k;
    if (f.y > H + 4) f.y -= H + 8;
    f.x = f.bx + Math.sin(f.ph + f.y * 0.05) * 3;
  }
}
// Nieve en función del tiempo (sin estado): cada pantalla la dibuja con su reloj.
const FIELD = snowField(70, 24);
export function drawSnowAt(ctx, t) {
  for (const f of FIELD) {
    const y = ((f.y + f.v * t) % (H + 8) + H + 8) % (H + 8) - 4, x = f.bx + Math.sin(f.ph + y * 0.05) * 3;
    ctx.fillStyle = f.big ? '#ffffff' : 'rgba(255,255,255,0.75)';
    ctx.fillRect(Math.round(x), Math.round(y), f.big ? 2 : 1, f.big ? 2 : 1);
  }
}
export function drawSnow(ctx, flakes) {
  for (const f of flakes) {
    ctx.fillStyle = f.big ? '#ffffff' : 'rgba(255,255,255,0.75)';
    ctx.fillRect(Math.round(f.x), Math.round(f.y), f.big ? 2 : 1, f.big ? 2 : 1);
  }
}

// Guirnalda de luces que cuelga en curvas; las bombillas alternan despacio (fijas con destellos reducidos).
const BULBS = ['#ff4d4d', '#3fdc7a', '#ffd23f', '#3fa9ff'];
export function drawLights(ctx, t, flashes = true, y0 = 31, span = 96) {
  ctx.fillStyle = '#1d4a2a';
  for (let x = 0; x < W; x++) ctx.fillRect(x, Math.round(y0 + 6 * Math.sin(Math.PI * ((x % span) / span))), 1, 1);
  const phase = flashes ? Math.floor(t / 40) % 2 : 0;
  for (let i = 0, x = 6; x < W; x += 12, i++) {
    const y = Math.round(y0 + 6 * Math.sin(Math.PI * ((x % span) / span)));
    const lit = (i + phase) % 2 === 0;
    ctx.fillStyle = '#2a2a2a'; ctx.fillRect(x - 1, y + 1, 3, 1);
    ctx.fillStyle = OUT; ctx.fillRect(x - 2, y + 2, 5, 5);
    ctx.fillStyle = lit ? BULBS[i % 4] : '#4a3a4a'; ctx.fillRect(x - 1, y + 2, 3, 4);
    if (lit) { ctx.fillStyle = '#fff'; ctx.fillRect(x - 1, y + 3, 1, 1); }
  }
}

// Regalo: (x, y) = centro de la base. Papel, sombra, cinta en cruz y lazo.
export function drawGift(ctx, x, y, w, h, paper = '#c8202a', ribbon = '#3fdc7a') {
  x = Math.round(x); y = Math.round(y);
  const x0 = x - Math.floor(w / 2);
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(x0 - 1, y - 1, w + 3, 3);
  ctx.fillStyle = OUT; ctx.fillRect(x0 - 1, y - h - 1, w + 2, h + 1);
  ctx.fillStyle = paper; ctx.fillRect(x0, y - h, w, h - 1);
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x0 + w - 3, y - h, 3, h - 1);
  ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(x0, y - h, w, 1);
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x0, y - h + 4, w, 1);       // borde de la tapa
  ctx.fillStyle = ribbon; ctx.fillRect(x - 1, y - h, 3, h - 1); ctx.fillRect(x0, y - Math.round(h / 2) - 1, w, 3);
  ctx.fillStyle = OUT; ctx.fillRect(x - 6, y - h - 5, 5, 5); ctx.fillRect(x + 2, y - h - 5, 5, 5);
  ctx.fillStyle = ribbon; ctx.fillRect(x - 5, y - h - 4, 3, 3); ctx.fillRect(x + 3, y - h - 4, 3, 3);
  ctx.fillStyle = OUT; ctx.fillRect(x - 1, y - h - 3, 3, 3);
  ctx.fillStyle = ribbon; ctx.fillRect(x, y - h - 2, 1, 1);
}
