// v11 (spec §3.0f R): especial navideño (nieve y guirnalda por código; árbol y gorro, atlas nb3). Ambientación, sin datos.
import { W, H } from '../game/constants.js';
import { snowFlakes, snowCaps } from '../game/navidad.js';
import { NAVIDAD_META, NAVIDAD_PNG } from '../data/navidad-atlas.js';

// Hoja navideña cargada una vez; la variante gris (Noche) se desatura al vuelo y se cachea,
// igual que graySheet en draw.js. Si la imagen aún no carga, se dibuja la versión por rectángulos.
let sheetImg = null, sheetGray = null;
function navidadSheet(gray) {
  if (!sheetImg) { sheetImg = new Image(); sheetImg.src = NAVIDAD_PNG; }
  if (!(sheetImg.naturalWidth || sheetImg.width)) return null;
  if (!gray) return sheetImg;
  if (!sheetGray) {
    const c = Object.assign(document.createElement('canvas'), { width: sheetImg.naturalWidth, height: sheetImg.naturalHeight });
    const x = c.getContext('2d'); x.drawImage(sheetImg, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height), a = d.data;
    for (let i = 0; i < a.length; i += 4) { const v = Math.round(a[i] * 0.3 + a[i + 1] * 0.59 + a[i + 2] * 0.11); a[i] = a[i + 1] = a[i + 2] = v; }
    x.putImageData(d, 0, 0); sheetGray = c;
  }
  return sheetGray;
}
const frame = (key) => NAVIDAD_META.frames[key];

const R = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };

// Nieve acumulada sobre los bordes (en coordenadas del mundo; solo lo que se ve).
export function drawSnowCaps(g, level, camX, camY = 0) {
  for (const k of snowCaps(level)) {
    if (k.x + k.w < camX - 4 || k.x > camX + W + 4) continue;
    if (k.y < camY - 8 || k.y > camY + H + 8) continue; // v12: niveles altos
    R(g, '#f4f6fb', k.x, k.y - 2, k.w, 3);
    R(g, '#c9d3e6', k.x, k.y + 1, k.w, 1);
    if ((k.x / 16) % 3 === 0) R(g, '#f4f6fb', k.x + 5, k.y - 3, 6, 1);   // montoncito
  }
}

// Nieve que cae (pantalla).
export function drawSnow(g, t) {
  for (const f of snowFlakes(t)) {
    R(g, '#ffffff', f.x, f.y, f.r, f.r);
    if (f.r === 2) R(g, '#c9d3e6', f.x + 2, f.y + 1, 1, 1);
  }
}

// Guirnalda de luces bajo el marcador. En Noche, blanca y gris. Sin destellos: no parpadea.
const COLORES = ['#ff5a4f', '#ffcf7a', '#4fd07a', '#7ad0ff'];
const GRISES = ['#ffffff', '#c8c8c8', '#9a9a9a', '#e6e6e6'];
export function drawGarland(g, t, { gray = false, flashes = true, y0 = 31 } = {}) {
  const cols = gray ? GRISES : COLORES;
  const at = (x) => y0 + Math.round(3 + 2 * Math.sin(x / 26));
  for (let x = 0; x < W; x += 2) R(g, gray ? '#5a5a5a' : '#2c5a2c', x, at(x), 2, 1);   // cable
  for (let i = 0, x = 6; x < W; i++, x += 14) {
    const on = !flashes || (Math.floor(t * 1.5) + i) % 3 !== 0;   // parpadeo lento (≤ 1,5 cambios por segundo)
    const c = cols[i % cols.length], y = at(x) + 1;
    R(g, '#1b1226', x - 1, y, 4, 5);
    R(g, on ? c : '#4a4060', x, y + 1, 2, 3);
    if (on) R(g, '#ffffff', x, y + 1, 1, 1);
  }
}

// Gorro navideño de diseño propio, sobre la cabeza de Pepe (x = centro, y = pies).
export function drawXmasHat(g, x, y, flip, { gray = false, crouch = false } = {}) {
  const img = navidadSheet(gray), f = frame('gorro0');
  if (img) {
    // Sprite 20×14: el borde asienta en la frente (pies−40) y el cono cae hacia atrás; flip lo espeja.
    g.save(); g.translate(Math.round(x), Math.round(y - (crouch ? 49 : 54)));
    if (flip) g.scale(-1, 1);
    g.drawImage(img, f.x, f.y, f.w, f.h, -f.ax, 0, f.w, f.h);
    g.restore();
    return;
  }
  drawXmasHatRects(g, x, y, flip, { gray, crouch });
}
function drawXmasHatRects(g, x, y, flip, { gray = false, crouch = false } = {}) {
  const red = gray ? '#d8d8d8' : '#d8312b', dark = gray ? '#8a8a8a' : '#8e1426', white = '#f4f6fb', d = flip ? -1 : 1;
  const top = y - (crouch ? 45 : 50);
  // Gorro: cono caído hacia atrás con pompón y borde blanco.
  R(g, '#1b1226', x - 7, top + 3, 14, 6);
  R(g, red, x - 6, top + 2, 12, 5);
  R(g, red, x - 4 - 2 * d, top, 8, 3);
  R(g, dark, x - 1 - 6 * d - (d < 0 ? 2 : 0), top + 1, 4, 3);
  R(g, white, x - 8 * d - (d < 0 ? 2 : 0) - 1, top + 3, 3, 3);   // pompón
  R(g, '#1b1226', x - 8, top + 7, 16, 4);
  R(g, white, x - 7, top + 7, 14, 3);                              // borde
  // Sin bufanda: Pepe ya lleva su pañuelo rojo (arte oficial de CR) y no se tapa.
}

// Árbol navideño del Museo (x = centro, y = suelo). Dos frames: las esferas alternan
// encendidas al ritmo del parpadeo lento de la guirnalda (≤ 1,5 cambios por segundo).
export function drawTree(g, x, y, t, flashes = true) {
  const img = navidadSheet(false);
  if (img) {
    const f = frame(flashes && Math.floor(t * 1.5) % 2 ? 'arbol1' : 'arbol0');
    g.drawImage(img, f.x, f.y, f.w, f.h, Math.round(x) - f.ax, Math.round(y) - f.ay, f.w, f.h);
    return;
  }
  drawTreeRects(g, x, y, t, flashes);
}
function drawTreeRects(g, x, y, t, flashes = true) {
  const greens = ['#1d5a28', '#2f8a3e', '#3fa64e'];
  R(g, '#5a3a22', x - 3, y - 8, 6, 8);
  for (let i = 0; i < 4; i++) {
    const w = 34 - i * 8, ty = y - 14 - i * 9;
    R(g, '#1b1226', x - w / 2 - 1, ty - 1, w + 2, 11);
    R(g, greens[i % 3], x - w / 2, ty, w, 9);
    R(g, '#f4f6fb', x - w / 2, ty, w, 1);                         // nieve en cada piso
  }
  for (let i = 0; i < 9; i++) {
    const on = !flashes || (Math.floor(t * 1.5) + i) % 3 !== 0;
    const bx = x - 12 + ((i * 7) % 24), by = y - 12 - ((i * 5) % 30);
    R(g, on ? COLORES[i % 4] : '#4a4060', bx, by, 2, 2);
  }
  // Estrella.
  R(g, '#ffcf7a', x - 1, y - 54, 3, 7); R(g, '#ffcf7a', x - 3, y - 52, 7, 3);
}

// Rótulo de portada.
export function drawXmasBanner(g, txt) {   // txt = la función text() de draw.js
  const y = 6;
  R(g, '#1b1226', W / 2 - 62, y - 1, 124, 13);
  R(g, '#2f8a3e', W / 2 - 61, y, 122, 11);
  R(g, '#d8312b', W / 2 - 61, y, 122, 2);
  txt(g, 'EDICIÓN NAVIDEÑA', W / 2, y + 3, { align: 'center', color: '#ffffff' });
}
