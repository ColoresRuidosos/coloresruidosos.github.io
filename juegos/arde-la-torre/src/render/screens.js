// Pantallas (F11): título, sala con QR, viñeta de nivel, pausa con opciones, fin del juego, final y resultado.
import { W, H } from '../sim/constants.js';
import { HEROES, HERO_IDS, EXTRA_HEROES } from '../sim/moves.js';
import { SLOT_COLORS } from '../input/slots.js';
import { drawText } from './text.js';
import { drawQR } from './qr.js';
import { drawMenuFigure, drawPortrait, headOf, hasAtlas } from './atlas.js';
import { JPG as TITULO } from '../data/fondo-titulo.js';
import { getBackground } from './backgrounds.js';
import { isChristmas, drawHat, drawSnowAt } from './navidad.js';

const BG = '#0e0b1a';

// Silueta de una torre de oficinas blanca con franjas verticales (evocada, sin logos).
function tower(ctx, x, top, w, t) {
  ctx.fillStyle = '#d9d6cf'; ctx.fillRect(x, top, w, H - top);
  ctx.fillStyle = '#b9b5ab'; for (let i = 3; i < w; i += 5) ctx.fillRect(x + i, top + 6, 2, H - top - 30);
  ctx.fillStyle = '#16122a'; for (let i = 0; i < 5; i++) ctx.fillRect(x + 4 + i * (w - 8) / 5, H - 24, (w - 8) / 5 - 3, 24);   // arcos de la base
  for (let y = top + 10; y < H - 30; y += 7) for (let i = 4; i < w - 2; i += 5) if (((y * 7 + i * 13 + Math.floor(t / 90)) % 11) === 0) { ctx.fillStyle = '#ffcf6a'; ctx.fillRect(x + i - 1, y, 2, 3); }
  // fuego de escenario en la azotea
  for (let i = 0; i < 8; i++) { const hh = 4 + ((t * 2 + i * 13) % 12); ctx.fillStyle = i % 2 ? '#ffd23f' : '#ff6a2a'; ctx.fillRect(x + 4 + i * (w - 8) / 8, top - hh, 2, hh); }
}

// Ilustración del título (Gemini, art/source/fondos/titulo.png); mientras carga, el dibujo por código.
let titleImg = null;
function titleImage() {
  if (typeof Image === 'undefined') return null;
  if (!titleImg) { titleImg = new Image(); titleImg.src = TITULO; }
  return titleImg.complete && titleImg.naturalWidth ? titleImg : null;
}

function titleSparks(ctx, t) {   // chispas de la pirotecnia de la azotea (lentas, sin destellos)
  for (let i = 0; i < 10; i++) {
    const side = i % 2 ? 1 : -1, k = ((t * 0.6 + i * 9) % 30) / 30;
    ctx.fillStyle = `rgba(255,${190 + (i % 3) * 20},90,${1 - k})`;
    ctx.fillRect(Math.round(W / 2 + side * (52 + (i % 3) * 6) + side * k * 6), Math.round(84 - k * 26), 1, 2);
  }
}

export const TITLE_MENU_Y = H - 44;      // fila de HISTORIA; SOLO EL CONCIERTO va 13 px más abajo (main.js lo usa para los toques)

export function drawTitle(ctx, t, sel = 0) {
  const img = titleImage();
  if (img) {
    ctx.drawImage(img, 0, 0, W, H);
    titleSparks(ctx, t);
    ctx.fillStyle = 'rgba(10,6,20,0.35)'; ctx.fillRect(0, 0, W, 60);
  } else {
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#07071a'); g.addColorStop(0.7, '#3a1240'); g.addColorStop(1, '#a23a3a');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 60; i++) { ctx.fillStyle = '#fff8'; ctx.fillRect((i * 97) % W, (i * 53) % 110, 1, 1); }
  ctx.fillStyle = '#120a1e'; for (let x = 0; x < W; x += 14) { const h = 20 + ((x * 37) % 40); ctx.fillRect(x, H - h, 13, h); }
  tower(ctx, W / 2 - 30, 70, 60, t);
  }
  drawText(ctx, 'ARDE LA TORRE', W / 2, 16, { color: '#ffd23f', scale: 4, align: 'center', shadow: '#a3242c' });
  drawText(ctx, 'HOMENAJE NO OFICIAL · @COLORESRUIDOSOS', W / 2, 50, { color: '#fff', align: 'center' });
  // los cuatro músicos
  HERO_IDS.forEach((id, i) => {
    const x = i < 2 ? 50 + i * 50 : W - 100 + (i - 2) * 50;
    drawMenuFigure(ctx, id, 0, 'idle', Math.floor(t / 24) % 2, x, H - 18, HEROES[id].h, i >= 2 ? -1 : 1);
    if (isChristmas() && hasAtlas(id)) { const f = i >= 2 ? -1 : 1, hd = headOf(id, `idle${Math.floor(t / 24) % 2}`); if (hd) drawHat(ctx, x + f * hd.dx, H - 18 + hd.dy + 2, hd.w, f); }
  });
  if (isChristmas()) {   // F26
    drawSnowAt(ctx, t);
    drawText(ctx, '¡FELIZ NAVIDAD!', W / 2, 62, { color: '#fff', scale: 2, align: 'center', shadow: '#a3161f' });
  }
  // F19: menú con dos modos
  ctx.fillStyle = 'rgba(10,6,20,0.78)'; ctx.fillRect(W / 2 - 64, TITLE_MENU_Y - 5, 128, 40);
  ['HISTORIA', 'SOLO EL CONCIERTO'].forEach((txt, i) => {
    const on = i === sel, y = TITLE_MENU_Y + i * 13;
    if (on) { ctx.fillStyle = '#a3242c'; ctx.fillRect(W / 2 - 60, y - 2, 120, 11); }
    drawText(ctx, on ? `▶ ${txt}` : txt, W / 2, y, { color: on ? '#ffd23f' : '#cfc9e0', align: 'center' });
  });
  if (Math.floor(t / 30) % 2 === 0) drawText(ctx, 'GOLPE O TOCA UNA OPCIÓN', W / 2, H - 11, { color: '#8a8698', align: 'center' });
}

// ---- Selección de músico: cuatro ascensores de la torre (idea de «cabinas que se abren»; aspecto propio) ----
const doors = [0, 0, 0, 0];                          // 0 = cerradas, 1 = abiertas (se animan solas)
const STAT_MAX = (() => {
  const v = [...HERO_IDS, ...EXTRA_HEROES].map((id) => { const h = HEROES[id]; return [h.combo.reduce((a, m) => a + m.dmg, 0), h.speed, h.hp]; });
  return [0, 1, 2].map((k) => Math.max(...v.map((x) => x[k])));
})();
const statsOf = (id) => { const h = HEROES[id]; return [h.combo.reduce((a, m) => a + m.dmg, 0), h.speed, h.hp].map((v, k) => v / STAT_MAX[k]); };

function hazard(ctx, x, y, w, h, off = 0) {
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.fillStyle = '#1b1b1b'; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#e8b81f';
  for (let i = -h; i < w + h; i += 8) { ctx.beginPath(); ctx.moveTo(x + i + off, y + h); ctx.lineTo(x + i + 4 + off, y + h); ctx.lineTo(x + i + 4 + h + off, y); ctx.lineTo(x + i + h + off, y); ctx.fill(); }
  ctx.restore();
}

function cabin(ctx, i, x, y, w, h, s, t) {
  const target = s ? 1 : 0;
  doors[i] += (target - doors[i]) * 0.12;
  if (Math.abs(target - doors[i]) < 0.01) doors[i] = target;
  const col = SLOT_COLORS[i];
  // indicador de planta encima de la puerta
  ctx.fillStyle = '#2a2530'; ctx.fillRect(x, y, w, 14);
  ctx.fillStyle = '#0c0a10'; ctx.fillRect(x + w / 2 - 16, y + 2, 32, 10);
  drawText(ctx, `J${i + 1}`, x + w / 2 - 2, y + 4, { color: s ? (s.ready ? '#3fdc7a' : col) : '#4a4560', align: 'center', shadow: null });
  ctx.fillStyle = s && s.ready ? '#3fdc7a' : '#3a3540';
  ctx.beginPath(); ctx.moveTo(x + w / 2 + 10, y + 10); ctx.lineTo(x + w / 2 + 13, y + 5); ctx.lineTo(x + w / 2 + 16, y + 10); ctx.fill();
  // marco de acero
  const fy = y + 16, fh = h - 16;
  ctx.fillStyle = '#8f949c'; ctx.fillRect(x, fy, w, fh);
  ctx.fillStyle = '#b9bec6'; ctx.fillRect(x, fy, 2, fh); ctx.fillStyle = '#5d626a'; ctx.fillRect(x + w - 2, fy, 2, fh);
  const ix = x + 3, iy = fy + 3, iw = w - 6, ih = fh - 6;
  // interior: cabina de madera y latón con foco
  const g = ctx.createLinearGradient(0, iy, 0, iy + ih); g.addColorStop(0, '#3a2418'); g.addColorStop(1, '#1a0f0a');
  ctx.fillStyle = g; ctx.fillRect(ix, iy, iw, ih);
  ctx.fillStyle = 'rgba(255,220,150,0.10)'; ctx.beginPath(); ctx.moveTo(ix + iw / 2 - 6, iy); ctx.lineTo(ix + iw / 2 + 6, iy); ctx.lineTo(ix + iw, iy + ih); ctx.lineTo(ix, iy + ih); ctx.fill();
  ctx.fillStyle = '#b08a3a'; ctx.fillRect(ix, iy + ih - 14, iw, 2);   // pasamanos de latón
  if (s) {
    const def = HEROES[s.hero];
    // retrato grande: ocupa todo el ancho de la cabina (v2, 15 nov: sin el cuerpo cortado debajo)
    const ps = iw - 2;
    ctx.fillStyle = col; ctx.fillRect(ix, iy + 1, iw, ps + 2);
    ctx.fillStyle = '#120c18'; ctx.fillRect(ix + 1, iy + 2, ps, ps);
    drawPortrait(ctx, s.hero, s.palette, def.h, ix + 1, iy + 2, ps);
    if (!s.ready && s.kind !== 'movil' && Math.floor(t / 20) % 2) {
      drawText(ctx, '◀', ix + 1, iy + ps / 2, { color: '#ffd23f' }); drawText(ctx, '▶', ix + iw - 6, iy + ps / 2, { color: '#ffd23f' });
    }
    drawText(ctx, def.name, ix + iw / 2, iy + ps + 6, { color: '#fff', align: 'center' });
    // estadísticas
    ['FUE', 'VEL', 'VIDA'].forEach((lab, k) => {
      const yy = iy + ps + 17 + k * 8, v = statsOf(s.hero)[k];
      drawText(ctx, lab, ix + 2, yy, { color: '#cfc9e0', shadow: null });
      ctx.fillStyle = '#0c0a10'; ctx.fillRect(ix + 26, yy + 1, iw - 29, 5);
      ctx.fillStyle = col; ctx.fillRect(ix + 27, yy + 2, Math.round((iw - 31) * v), 3);
    });
    // especial (en líneas cortas para que quepa)
    const yy = iy + ps + 43;
    drawText(ctx, 'ESPECIAL', ix + iw / 2, yy, { color: '#8a8698', align: 'center', shadow: null });
    const words = def.special.split(' '), lines = [];
    for (const w of words) { const l = lines[lines.length - 1]; if (l && (l + ' ' + w).length <= 9) lines[lines.length - 1] = `${l} ${w}`; else lines.push(w); }
    lines.slice(0, 2).forEach((l, k) => drawText(ctx, l, ix + iw / 2, yy + 9 + k * 7, { color: '#ffd23f', align: 'center', shadow: null }));
    const status = s.away ? 'SIN SEÑAL' : s.ready ? '¡LISTO!' : s.kind === 'movil' ? 'ELIGIENDO' : '¿LISTO?';   // ≤ 10 letras: cabe en la cabina
    ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(ix, iy + ih - 11, iw, 11);
    drawText(ctx, status, ix + iw / 2, iy + ih - 9, { color: s.ready ? '#3fdc7a' : '#ffd23f', align: 'center', shadow: null });
  }
  // puertas correderas con franja de peligro
  const half = iw / 2, open = doors[i] * (half - 2);
  for (const side of [-1, 1]) {
    const dw = half - open, dx = side < 0 ? ix : ix + iw - dw;
    if (dw <= 0.5) continue;
    ctx.fillStyle = '#a7acb4'; ctx.fillRect(dx, iy, dw, ih);
    for (let k = 3; k < dw; k += 4) { ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.fillRect(dx + k, iy, 1, ih); }
    hazard(ctx, dx, iy + ih * 0.42, dw, 12, side < 0 ? 0 : 3);
    ctx.fillStyle = '#5d626a'; ctx.fillRect(side < 0 ? dx + dw - 1 : dx, iy, 1, ih);
  }
  if (!s && doors[i] < 0.05) {
    drawText(ctx, `J${i + 1}`, x + w / 2, iy + 22, { color: col, scale: 2, align: 'center' });
    if (Math.floor(t / 30) % 2) { drawText(ctx, 'PULSA', x + w / 2, iy + ih * 0.42 + 22, { color: '#120c18', align: 'center', shadow: null }); drawText(ctx, 'GOLPE', x + w / 2, iy + ih * 0.42 + 31, { color: '#120c18', align: 'center', shadow: null }); }
  }
}

export function drawLobby(ctx, { t, qr, code, slots, countdown, netStatus }) {
  ctx.fillStyle = BG; ctx.fillRect(0, 0, W, H);
  for (let x = 0; x < W; x += 24) { ctx.fillStyle = 'rgba(255,255,255,0.025)'; ctx.fillRect(x, 0, 12, H); }
  drawText(ctx, 'ELIGE A TU MÚSICO', 6, 5, { color: '#ffd23f', scale: 2, shadow: '#a3242c' });
  // panel del QR (izquierda)
  ctx.fillStyle = '#1b1630'; ctx.fillRect(4, 24, 90, 162);
  if (qr) {
    const size = (qr.n + 4) * 2;
    drawQR(ctx, qr, 4 + Math.round((90 - size) / 2), 28, size);
    drawText(ctx, 'ESCANEA CON', 49, 28 + size + 4, { color: '#fff', align: 'center' });
    drawText(ctx, 'TU MÓVIL', 49, 28 + size + 13, { color: '#fff', align: 'center' });
    drawText(ctx, 'CÓDIGO', 49, 28 + size + 26, { color: '#8a8698', align: 'center' });
    drawText(ctx, code || '····', 49, 28 + size + 36, { color: '#ffd23f', scale: 2, align: 'center' });
    drawText(ctx, 'TODOS EN LA', 49, 28 + size + 54, { color: '#3fdc7a', align: 'center' });   // F10.6
    drawText(ctx, 'MISMA WIFI', 49, 28 + size + 63, { color: '#3fdc7a', align: 'center' });
  } else {
    const lines = String(netStatus || 'PREPARANDO|LA SALA…').split('|');   // líneas cortas: el panel mide 90 px
    lines.forEach((l, k) => drawText(ctx, l.trim(), 49, 40 + k * 10, { color: '#8a8698', align: 'center' }));
    drawText(ctx, 'JUEGA CON', 49, 90, { color: '#fff', align: 'center' });
    drawText(ctx, 'TECLADO,', 49, 100, { color: '#fff', align: 'center' });
    drawText(ctx, 'MANDO O', 49, 110, { color: '#fff', align: 'center' });
    drawText(ctx, 'PANTALLA', 49, 120, { color: '#fff', align: 'center' });
    drawText(ctx, 'TÁCTIL', 49, 130, { color: '#fff', align: 'center' });
  }
  // los cuatro ascensores
  for (let i = 0; i < 4; i++) cabin(ctx, i, 100 + i * 71, 24, 66, 162, slots[i], t);
  // ayuda de controles
  drawText(ctx, 'GOLPE: UNIRSE Y LISTO · ◀ ▶: MÚSICO · SALTO: SALIR', W / 2, 192, { color: '#ffd23f', align: 'center' });
  drawText(ctx, 'J1 F G H · J2 K L Ñ · MANDO · ESC: MENÚ', W / 2, 203, { color: '#8a8698', align: 'center' });
  if (countdown > 0) {
    ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(0, H / 2 - 18, W, 36);
    drawText(ctx, `¡SUBIMOS EN ${Math.ceil(countdown / 60)}!`, W / 2, H / 2 - 7, { color: '#ffd23f', scale: 2, align: 'center' });
  }
}

export function drawIntro(ctx, level, t) {
  ctx.fillStyle = BG; ctx.fillRect(0, 0, W, H);
  const bg = getBackground(level);                     // F25: el fondo del nivel detrás, oscurecido y moviéndose despacio
  if (bg && bg.near) {
    const pan = Math.min(Math.max(0, bg.near.width - W), t * 0.25);
    if (bg.far) ctx.drawImage(bg.far, Math.round(-pan * 0.3), 0);
    ctx.drawImage(bg.near, Math.round(-pan), 0);
    ctx.fillStyle = 'rgba(8,6,16,0.6)'; ctx.fillRect(0, 0, W, H);
  }
  ctx.fillStyle = 'rgba(27,22,48,0.92)'; ctx.fillRect(24, 50, W - 48, 110);
  ctx.fillStyle = '#ffd23f'; ctx.fillRect(24, 50, W - 48, 2); ctx.fillRect(24, 158, W - 48, 2);
  drawText(ctx, level.title, W / 2, 66, { color: '#ffd23f', scale: 2, align: 'center' });
  const n = Math.floor(t / 2);
  let left = n;
  level.intro.forEach((line, i) => {
    const s = line.slice(0, Math.max(0, left)); left -= line.length;
    drawText(ctx, s, W / 2, 100 + i * 14, { color: '#fff', align: 'center' });
  });
  if (t > 60 && Math.floor(t / 30) % 2) drawText(ctx, 'GOLPE PARA SEGUIR', W / 2, 176, { color: '#8a8698', align: 'center' });
  drawText(ctx, 'FICCIÓN · HOMENAJE NO OFICIAL', W / 2, H - 12, { color: '#4a4560', align: 'center' });
}

export const PAUSE_ITEMS = ['continuar', 'sacudida', 'asistido', 'destellos', 'volumen', 'navidad', 'salir'];
export function drawPause(ctx, sel, opts) {
  ctx.fillStyle = 'rgba(6,4,12,0.9)'; ctx.fillRect(0, 0, W, H);
  const pw = 220, px = (W - pw) / 2, py = 52, ph = PAUSE_ITEMS.length * 16 + 14;   // F25: panel centrado
  ctx.fillStyle = '#1b1630'; ctx.fillRect(px, py, pw, ph);
  ctx.fillStyle = '#ffd23f'; ctx.fillRect(px, py, pw, 2); ctx.fillRect(px, py + ph - 2, pw, 2);
  drawText(ctx, 'PAUSA', W / 2, 18, { color: '#ffd23f', scale: 3, align: 'center', shadow: '#a3242c' });
  const yes = (b) => (b ? 'SÍ' : 'NO');
  const labels = {
    continuar: 'CONTINUAR', sacudida: `SACUDIDA DE PANTALLA: ${yes(opts.shake)}`, asistido: `MODO ASISTIDO: ${yes(opts.assisted)}`,
    destellos: `DESTELLOS: ${opts.flashes ? 'NORMALES' : 'REDUCIDOS'}`, volumen: `VOLUMEN: ${Math.round(opts.volume * 10)}/10`, navidad: `NAVIDAD: ${{ auto: 'AUTO', si: 'SÍ', no: 'NO' }[opts.navidad || 'auto']}`, salir: 'SALIR AL TÍTULO',
  };
  PAUSE_ITEMS.forEach((k, i) => {
    const y = py + 9 + i * 16, on = i === sel;
    if (on) { ctx.fillStyle = '#a3242c'; ctx.fillRect(px + 6, y - 3, pw - 12, 13); }
    drawText(ctx, on ? `▶ ${labels[k]} ◀` : labels[k], W / 2, y, { color: on ? '#ffd23f' : '#fff', align: 'center' });
  });
  drawText(ctx, '▲▼ ELIGE · ◀ ▶ CAMBIA · GOLPE ACEPTA', W / 2, H - 22, { color: '#8a8698', align: 'center' });
  drawText(ctx, 'ASISTIDO: −30 % DE DAÑO RECIBIDO Y VIDAS INFINITAS', W / 2, H - 11, { color: '#6a6580', align: 'center' });
}

export function drawBanner(ctx, text, sub, t) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 80, W, 50);
  drawText(ctx, text, W / 2, 90, { color: '#ffd23f', scale: 3, align: 'center' });
  if (sub && t > 30) drawText(ctx, sub, W / 2, 116, { color: '#fff', align: 'center' });
}

export function drawResults(ctx, { players, final, t, mode, unlocked }) {
  ctx.fillStyle = BG; ctx.fillRect(0, 0, W, H);
  drawText(ctx, final ? '¡CONCIERTO EN LA AZOTEA!' : 'FIN DEL JUEGO', W / 2, 12, { color: final ? '#ffd23f' : '#ff4d4d', scale: 2, align: 'center' });
  if (final) drawText(ctx, mode === 'concierto' ? 'LA TORRE PICASSO · ARDE BOGOTÁ' : 'SILENCIO S.A. NO PUDO APAGAR EL ROCK', W / 2, 32, { color: '#fff', align: 'center' });
  const best = (k) => players.reduce((a, p) => (!a || p[k] > a[k] ? p : a), null);
  const topKo = best('kos'), topFood = best('food');
  const n = players.length, cw = 88, gap = 5, x0 = Math.round((W - (n * cw + (n - 1) * gap)) / 2);   // F25: tarjetas centradas
  players.forEach((p, i) => {
    const x = x0 + i * (cw + gap), y = 46;
    ctx.fillStyle = '#1b1630'; ctx.fillRect(x, y, cw, 124);
    ctx.fillStyle = SLOT_COLORS[p.slot]; ctx.fillRect(x, y, cw, 2);
    drawPortrait(ctx, p.type, p.palette, HEROES[p.type].h, x + 24, y + 6, 40);
    ctx.fillStyle = SLOT_COLORS[p.slot]; ctx.fillRect(x + 24, y + 47, 40, 1);
    drawText(ctx, HEROES[p.type].name, x + 44, y + 51, { color: SLOT_COLORS[p.slot], align: 'center' });
    drawText(ctx, String(p.score).padStart(7, '0'), x + 44, y + 61, { color: '#fff', align: 'center' });
    if (mode === 'concierto') {
      drawText(ctx, `PRECISIÓN ${p.ritmo ?? 0}%`, x + 44, y + 76, { color: '#3fdc7a', align: 'center' });
      ctx.fillStyle = '#120c18'; ctx.fillRect(x + 10, y + 88, 68, 5);
      ctx.fillStyle = '#3fdc7a'; ctx.fillRect(x + 11, y + 89, Math.round(66 * Math.min(1, (p.ritmo ?? 0) / 100)), 3);
      return;
    }
    drawText(ctx, `TUMBADOS ${p.kos}`, x + 6, y + 74, { color: '#cfc9e0' });
    drawText(ctx, `BOCADILLOS ${p.food}`, x + 6, y + 84, { color: '#cfc9e0' });
    drawText(ctx, `CONTINÚES ${p.continues}`, x + 6, y + 94, { color: '#cfc9e0' });
    if (p.ritmo != null) drawText(ctx, `CONCIERTO ${p.ritmo}%`, x + 6, y + 104, { color: '#3fdc7a' });   // F17: precisión
    if (n > 1 && p === topKo && p.kos > 0) drawText(ctx, '★ TUMBADOS', x + 44, y + 114, { color: '#ffd23f', align: 'center' });
    else if (n > 1 && p === topFood && p.food > 0) drawText(ctx, '★ BOCADILLOS', x + 44, y + 114, { color: '#ffd23f', align: 'center' });
  });
  if (unlocked) {                                   // F24: ¡nuevo músico!
    ctx.fillStyle = '#a3242c'; ctx.fillRect(W / 2 - 110, H - 44, 220, 20);
    drawPortrait(ctx, unlocked, 0, HEROES[unlocked].h, W / 2 - 108, H - 43, 18);
    drawText(ctx, '¡NUEVO MÚSICO!', W / 2 + 12, H - 42, { color: '#ffd23f', align: 'center' });
    drawText(ctx, `${HEROES[unlocked].name}, ${HEROES[unlocked].role}`, W / 2 + 12, H - 33, { color: '#fff', align: 'center' });
  }
  if (t > 90 && Math.floor(t / 30) % 2) drawText(ctx, 'GOLPE: OTRA VEZ · ESC: MENÚ', W / 2, H - 22, { color: '#ffd23f', align: 'center' });
  drawText(ctx, 'HOMENAJE NO OFICIAL · @COLORESRUIDOSOS', W / 2, H - 10, { color: '#4a4560', align: 'center' });
}
