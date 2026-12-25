// Vista del juego (F11, plan §6): capas, sombras, actores ordenados por profundidad, efectos y HUD.
import { W, H, FLOOR_TOP } from '../sim/constants.js';
import { getSprite } from './sprites.js';
import { hasAtlas, frameName, drawFrame, drawPortrait, drawObject, headOf } from './atlas.js';
import { getBackground } from './backgrounds.js';
import { drawDrumKit } from './drums.js';
import { drawCrate, drawBin, CHIP_COLOR } from './props.js';
import { isChristmas, drawHat, drawSnowAt, drawLights, drawGift } from './navidad.js';
import { drawText } from './text.js';
import { SLOT_COLORS } from '../input/slots.js';
import { HEROES, POWERUPS } from '../sim/moves.js';

// ---- Estado del luchador → pose del sprite ----
export function spriteState(f) {
  const t = f.t;
  switch (f.state) {
    case 'walk': return ['walk', Math.floor(t / 8) % 4];
    case 'run': return ['run', Math.floor(t / 5) % 4];
    case 'jump': return [f.airAtk && f.airT < 16 ? 'air' : 'jump', 0];
    case 'attack': {
      const m = f.atk;
      if (m.weapon || m.knock) return [t < m.start ? 'wind' : 'swing', 0];
      return [f.combo % 2 ? 'punch2' : 'punch1', 0];
    }
    case 'dash': return ['dash', 0];
    case 'special': return ['special', Math.floor(t / 8) % 4];
    case 'grab': return [f.kneeT > 0 ? 'knee' : 'grab', 0];
    case 'grabbed': return ['grabbed', 0];
    case 'throwing': return ['throw', 0];
    case 'hurt': case 'fall': case 'thrown': return ['hurt', 0];
    case 'block': return ['block', 0];
    case 'down': case 'dead': return ['down', 0];
    case 'rise': return ['rise', 0];
    case 'ewind': return [f.ai && f.ai.move === 'grab' ? 'grab' : 'wind', 0];
    case 'eatk': return ['punch1', 0];
    case 'charge': return ['charge', Math.floor(t / 5) % 4];
    case 'victory': return ['victory', Math.floor(t / 20) % 2];
    default: return ['idle', Math.floor((t + (f.id * 7)) / 24) % 2];
  }
}

// ---- Efectos que nacen de los eventos de la simulación ----
export function createFx() {
  const parts = [];
  let shake = 0, msg = null;
  return {
    parts,
    get msg() { return msg; },
    get shake() { return shake; },
    push(world, events, opts) {
      for (const e of events) {
        if (e.type === 'hit') {
          parts.push({ k: 'spark', x: e.x, y: e.y, z: e.z, t: 0, life: 10, big: e.dmg >= 10 });
          if (opts.shake && e.dmg >= 10) shake = Math.max(shake, 4);
        } else if (e.type === 'block') parts.push({ k: 'block', x: e.x, y: e.y, z: e.z, t: 0, life: 10 });
        else if (e.type === 'land') { parts.push({ k: 'dust', x: e.x, y: e.y, z: 0, t: 0, life: 14 }); if (opts.shake) shake = Math.max(shake, 2); }
        else if (e.type === 'special') parts.push({ k: 'sp', hero: e.hero, slot: e.slot, x: e.x, y: e.y, z: 0, t: 0, life: 36 });
        else if (e.type === 'break') for (let i = 0; i < 6; i++) parts.push({ k: 'chip', c: (CHIP_COLOR[e.kind] || CHIP_COLOR.caja)[i % 2], x: e.x, y: e.y, z: 10, vx: (i - 2.5) * 0.7, vz: 2 + (i % 3), t: 0, life: 24 });
        else if (e.type === 'pickup') parts.push({ k: 'pick', x: e.x, y: e.y, z: 20, t: 0, life: 30, kind: e.kind });
        else if (e.type === 'shield') msg = { text: '¡ENCIENDE LOS AMPLIFICADORES!', sub: 'TRES GOLPES A CADA UNO', t: 0, life: 210 };
        else if (e.type === 'shieldBreak') msg = { text: '¡VOLUMEN AL MÁXIMO!', sub: '¡AHORA, A POR ÉL!', t: 0, life: 150 };
        else if (e.type === 'enraged') msg = { text: '¡EL PRESIDENTE SE ENFADA!', sub: '', t: 0, life: 120 };
        else if (e.type === 'surprise') msg = { text: '¡SORPRESA!', sub: `${e.who || 'EL MANAGER'}: ${e.line}`, t: 0, life: 200 };
        else if (e.type === 'managerOk') msg = { text: 'TONY: ¡ESO ES!', sub: '¡A TOCAR!', t: 0, life: 150 };
        else if (e.type === 'rescue') msg = { text: '¡ARRIBA!', sub: '', t: 0, life: 60 };
        else if (e.type === 'shieldHit') parts.push({ k: 'block', x: e.x, y: e.y, z: e.z, t: 0, life: 8 });
      }
    },
    step() {
      for (const p of parts) { p.t++; if (p.k === 'chip') { p.x += p.vx; p.z = Math.max(0, p.z + p.vz); p.vz -= 0.3; } if (p.k === 'pick') p.z += 0.5; }
      for (let i = parts.length - 1; i >= 0; i--) if (parts[i].t >= parts[i].life) parts.splice(i, 1);
      if (shake > 0) shake -= 0.5;
      if (msg && ++msg.t >= msg.life) msg = null;
    },
    clear() { parts.length = 0; shake = 0; msg = null; },
  };
}

// ---- Objetos y cajas ----
function drawAmp(ctx, p, x, y, t) {
  ctx.fillStyle = '#120c18'; ctx.fillRect(x - 13, y - 31, 26, 31);
  ctx.fillStyle = '#2a2530'; ctx.fillRect(x - 12, y - 30, 24, 29);
  ctx.fillStyle = '#4a4552'; ctx.fillRect(x - 12, y - 30, 24, 5);
  ctx.fillStyle = p.lit ? '#ffb347' : '#15121c';
  ctx.beginPath(); ctx.arc(x, y - 13, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = p.lit ? '#fff1c1' : '#3a3540'; ctx.beginPath(); ctx.arc(x, y - 13, 3, 0, Math.PI * 2); ctx.fill();
  for (let k = 0; k < 3; k++) { ctx.fillStyle = k < p.hits ? (p.lit ? '#3fdc7a' : '#ffd23f') : '#120c18'; ctx.fillRect(x - 8 + k * 6, y - 28, 4, 2); }
  if (p.lit) {   // notas que salen (movimiento lento, sin destellos)
    for (let k = 0; k < 2; k++) { const ph = ((t + k * 30) % 60) / 60; drawText(ctx, '♥', x - 6 + k * 8, y - 36 - ph * 14, { color: '#ffd23f', shadow: null }); }
  } else drawText(ctx, '!', x, y - 42, { color: '#ff4d4d', align: 'center' });
}

export function drawProp(ctx, p, x, y, t = 0) {
  if (p.broken) return;
  if (p.kind === 'amp') { drawAmp(ctx, p, x, y, t); return; }
  if (isChristmas()) {   // F26: envueltos para regalo
    if (p.kind === 'caja') drawGift(ctx, x, y, 21, 22, '#c8202a', '#3fdc7a');
    else drawGift(ctx, x, y, 15, 19, '#1f7a3a', '#ffd23f');
  } else if (p.kind === 'caja') drawCrate(ctx, x, y);
  else drawBin(ctx, x, y);
}

const ITEM_DRAW = {
  bocadillo: (c, x, y) => { c.fillStyle = '#120c18'; c.fillRect(x - 9, y - 7, 18, 7); c.fillStyle = '#e0a84a'; c.fillRect(x - 8, y - 6, 16, 5); c.fillStyle = '#f2e3b3'; c.fillRect(x - 6, y - 4, 12, 1); c.fillStyle = '#d9a640'; c.fillRect(x - 4, y - 5, 2, 1); c.fillRect(x + 2, y - 5, 2, 1); },
  cafe: (c, x, y) => { c.fillStyle = '#120c18'; c.fillRect(x - 5, y - 9, 10, 9); c.fillStyle = '#f4f4f0'; c.fillRect(x - 4, y - 8, 8, 7); c.fillStyle = '#6b3a1e'; c.fillRect(x - 4, y - 8, 8, 2); c.fillStyle = '#ddd'; c.fillRect(x + 4, y - 6, 2, 3); },
  grapadora: (c, x, y) => { c.fillStyle = '#120c18'; c.fillRect(x - 8, y - 6, 16, 6); c.fillStyle = '#c33'; c.fillRect(x - 7, y - 5, 14, 2); c.fillStyle = '#333'; c.fillRect(x - 7, y - 3, 14, 2); },
  extintor: (c, x, y) => { c.fillStyle = '#120c18'; c.fillRect(x - 5, y - 18, 10, 18); c.fillStyle = '#d42a2a'; c.fillRect(x - 4, y - 16, 8, 15); c.fillStyle = '#222'; c.fillRect(x - 2, y - 18, 5, 3); },
  silla: (c, x, y) => { c.fillStyle = '#120c18'; c.fillRect(x - 8, y - 20, 16, 20); c.fillStyle = '#2b2b33'; c.fillRect(x - 7, y - 19, 4, 12); c.fillRect(x - 7, y - 9, 14, 3); c.fillStyle = '#777'; c.fillRect(x - 1, y - 6, 2, 5); c.fillRect(x - 6, y - 2, 12, 1); },
  pua: (c, x, y, t) => { c.fillStyle = '#120c18'; c.beginPath(); c.moveTo(x - 6, y - 12); c.lineTo(x + 6, y - 12); c.lineTo(x, y - 1); c.fill(); c.fillStyle = t % 40 < 20 ? '#ffd23f' : '#ffe98a'; c.beginPath(); c.moveTo(x - 5, y - 11); c.lineTo(x + 5, y - 11); c.lineTo(x, y - 2); c.fill(); },
  // Potenciadores (F7): dibujos provisionales hasta tener la hoja «objetos» de Gemini.
  ampli: (c, x, y) => { c.fillStyle = '#120c18'; c.fillRect(x - 8, y - 14, 16, 14); c.fillStyle = '#2b2630'; c.fillRect(x - 7, y - 13, 14, 12); c.fillStyle = '#d9b21f'; c.fillRect(x - 7, y - 13, 14, 2); c.fillStyle = '#555060'; c.beginPath(); c.arc(x, y - 6, 4, 0, Math.PI * 2); c.fill(); c.fillStyle = '#120c18'; c.fillRect(x - 1, y - 7, 2, 2); },
  pedal: (c, x, y) => { c.fillStyle = '#120c18'; c.fillRect(x - 6, y - 12, 12, 12); c.fillStyle = '#d42a2a'; c.fillRect(x - 5, y - 11, 10, 10); c.fillStyle = '#ddd'; c.fillRect(x - 3, y - 10, 2, 2); c.fillRect(x + 1, y - 10, 2, 2); c.fillStyle = '#888'; c.fillRect(x - 3, y - 5, 6, 3); },
  suerte: (c, x, y, t) => { c.fillStyle = '#120c18'; c.beginPath(); c.moveTo(x - 6, y - 12); c.lineTo(x + 6, y - 12); c.lineTo(x, y - 1); c.fill(); c.fillStyle = '#3fdc7a'; c.beginPath(); c.moveTo(x - 5, y - 11); c.lineTo(x + 5, y - 11); c.lineTo(x, y - 2); c.fill(); c.fillStyle = t % 60 < 30 ? '#eaffea' : '#bff5c8'; c.fillRect(x - 2, y - 9, 2, 2); c.fillRect(x, y - 9, 2, 2); c.fillRect(x - 1, y - 10, 2, 2); c.fillRect(x - 1, y - 8, 2, 2); },
  pase: (c, x, y) => { c.fillStyle = '#d42a2a'; c.fillRect(x - 1, y - 18, 2, 6); c.fillStyle = '#120c18'; c.fillRect(x - 6, y - 13, 12, 13); c.fillStyle = '#f4f4f0'; c.fillRect(x - 5, y - 12, 10, 11); c.fillStyle = '#ffd23f'; c.fillRect(x - 5, y - 12, 10, 3); c.fillStyle = '#8a8698'; c.fillRect(x - 3, y - 7, 6, 1); c.fillRect(x - 3, y - 4, 4, 1); },
};
const PICK_TEXT = { pua: '+1000', bocadillo: '♥', cafe: '♥', ampli: '¡AMPLI! ×1,5', pedal: '¡PEDAL!', suerte: '¡SUERTE!', pase: '+1 VIDA' };
const POWER_COLOR = { ampli: '#ffd23f', pedal: '#ff6a2a', suerte: '#3fdc7a' };
export function drawItem(ctx, kind, x, y, t = 0) { if (drawObject(ctx, kind, x, y)) return; (ITEM_DRAW[kind] || ITEM_DRAW.cafe)(ctx, Math.round(x), Math.round(y), t); }

export function drawShot(ctx, s, x, y) {
  const yy = Math.round(y - s.z);
  if (s.kind === 'telefono') { ctx.fillStyle = '#120c18'; ctx.fillRect(x - 6, yy - 4, 12, 7); ctx.fillStyle = '#e8e2d0'; ctx.fillRect(x - 5, yy - 3, 10, 5); ctx.fillStyle = '#333'; ctx.fillRect(x - 3, yy - 1, 6, 1); }
  else if (s.kind === 'contrato') { ctx.fillStyle = '#120c18'; ctx.fillRect(x - 6, yy - 5, 12, 10); ctx.fillStyle = '#f4f0e0'; ctx.fillRect(x - 5, yy - 4, 10, 8); ctx.fillStyle = '#8a8698'; ctx.fillRect(x - 3, yy - 2, 6, 1); ctx.fillRect(x - 3, yy, 5, 1); ctx.fillStyle = '#a3242c'; ctx.fillRect(x + 1, yy + 2, 3, 1); }
  else if (s.kind === 'disco') { ctx.fillStyle = '#120c18'; ctx.beginPath(); ctx.arc(x, yy, 6, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#d9b21f'; ctx.beginPath(); ctx.arc(x, yy, 5, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#120c18'; ctx.fillRect(x - 1, yy - 1, 2, 2); }
  else { ctx.fillStyle = '#d8d8e0'; ctx.fillRect(x - 3, yy - 1, 6, 2); ctx.fillStyle = '#fff'; ctx.fillRect(x - 3, yy - 1, 2, 1); }
}

// ---- Efectos ----
export function drawFx(ctx, p, cam, opts) {
  const x = Math.round(p.x - cam), y = Math.round(p.y - p.z);
  const k = p.t / p.life;
  if (p.k === 'spark') {   // F25: estrella de impacto (rayos que se abren), sin aros de puntos
    const big = p.big ? 1.4 : 1, len = Math.round((4 + p.t * 1.2) * big), gap = Math.round((1 + p.t * 0.8) * big);
    const hot = opts.flashes === false ? '#ffd23f' : (p.t < 3 ? '#fff' : '#ffd23f');
    ctx.fillStyle = '#ff6a2a';
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      for (let i = gap; i < gap + len; i++) ctx.fillRect(x + dx * i - (dy ? 1 : 0), y + dy * i - (dx ? 1 : 0), dx ? 1 : 3, dy ? 1 : 3);
    }
    ctx.fillStyle = hot;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let i = gap; i < gap + len - 1; i++) ctx.fillRect(x + dx * i, y + dy * i, 1, 1);
    const d = Math.round(len * 0.6);
    for (const [dx, dy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) for (let i = gap; i < gap + d; i++) ctx.fillRect(x + dx * i, y + dy * i, 1, 1);
    if (p.t < 5) { ctx.fillStyle = '#fff'; ctx.fillRect(x - 2, y - 1, 5, 3); ctx.fillRect(x - 1, y - 2, 3, 5); }
  } else if (p.k === 'block') {
    ctx.fillStyle = '#9fd6ff'; for (let i = 0; i < 4; i++) ctx.fillRect(x - 6 + i * 4, y - 6 + (i % 2) * 3, 2, 2);
  } else if (p.k === 'dust') {
    ctx.fillStyle = `rgba(210,200,180,${0.6 * (1 - k)})`;
    ctx.fillRect(x - 10 - p.t, y - 2, 6, 3); ctx.fillRect(x + 4 + p.t, y - 2, 6, 3);
  } else if (p.k === 'chip') {
    ctx.fillStyle = '#1a1018'; ctx.fillRect(x - 1, y - 1, 4, 4); ctx.fillStyle = p.c || '#8a5f30'; ctx.fillRect(x, y, 2, 2);
  } else if (p.k === 'pick') {
    drawText(ctx, PICK_TEXT[p.kind] || '★', x, y - 20, { color: '#ffd23f', align: 'center' });
  } else if (p.k === 'sp') {
    const col = SLOT_COLORS[p.slot] || '#fff';
    if (p.hero === 'antonio') { // ondas del grito
      for (let i = 0; i < 3; i++) { const r = 8 + ((p.t * 3 + i * 12) % 60); ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x + 10, y - 44, r, -0.6, 0.6); ctx.stroke(); }
      for (let i = 0; i < 3; i++) { const r = 8 + ((p.t * 3 + i * 12) % 60); ctx.beginPath(); ctx.arc(x - 10, y - 44, r, Math.PI - 0.6, Math.PI + 0.6); ctx.stroke(); }
    } else if (p.hero === 'pepe' && p.t > 10) {
      ctx.fillStyle = col; const r = (p.t - 10) * 2.4; ctx.fillRect(x - r, y - 2, 6, 3); ctx.fillRect(x + r - 6, y - 2, 6, 3); ctx.fillStyle = '#fff8'; ctx.fillRect(x - r, y - 4, r * 2, 1);
    } else {
      ctx.fillStyle = col; for (let i = 0; i < 5; i++) { const a = p.t * 0.25 + i * 1.256; drawText(ctx, '♥', x + Math.cos(a) * 26 - 2, y - 30 + Math.sin(a) * 12, { color: col, shadow: null }); }
    }
  }
}

// F25: marcas de jugador que coinciden se separan en horizontal (+9, −9, +18…).
export function markerOffsets(list) {
  const placed = [];
  return list.map((m) => {
    let dx = 0;
    for (let k = 1; placed.some((p) => Math.abs(p[0] - (m.x + dx)) < 8 && Math.abs(p[1] - m.top) < 5) && k < 9; k++) dx = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 9;
    placed.push([m.x + dx, m.top]);
    return { dx, dy: 0 };
  });
}

// ---- HUD (F11): una tarjeta por jugador arriba; barra del jefe abajo ----
export function drawHud(ctx, world, extra = {}) {
  for (let slot = 0; slot < 4; slot++) {
    const x = 2 + slot * 95, y = 2;
    const p = world.fighters.find((f) => f.team === 'p' && f.slot === slot);
    ctx.fillStyle = 'rgba(10,8,20,0.72)'; ctx.fillRect(x, y, 92, 26);
    ctx.fillStyle = SLOT_COLORS[slot]; ctx.fillRect(x, y, 92, 2);
    if (!p) {
      drawText(ctx, `J${slot + 1}`, x + 4, y + 6, { color: SLOT_COLORS[slot] });
      drawText(ctx, extra.joinHint || 'ÚNETE', x + 20, y + 6, { color: '#8a8698' });
      drawText(ctx, extra.code ? `SALA ${extra.code}` : '', x + 20, y + 15, { color: '#8a8698' });
      continue;
    }
    drawPortrait(ctx, p.type, p.palette, p.def.h, x + 1, y + 3, 22);
    drawText(ctx, HEROES[p.type].name, x + 25, y + 4, { color: SLOT_COLORS[slot] });
    // vida
    ctx.fillStyle = '#120c18'; ctx.fillRect(x + 25, y + 13, 64, 5);
    const frac = Math.max(0, p.hp / p.maxHp);
    ctx.fillStyle = frac > 0.5 ? '#3fdc7a' : frac > 0.25 ? '#ffd23f' : '#ff4d4d'; ctx.fillRect(x + 26, y + 14, Math.round(62 * frac), 3);
    if (p.out) drawText(ctx, p.contT > 0 ? `CONTINUAR ${Math.ceil(p.contT / 60)}` : 'FUERA', x + 25, y + 19, { color: '#ff4d4d' });
    else if (p.away) drawText(ctx, 'SIN MANDO…', x + 25, y + 19, { color: '#ffd23f' });
    else {
      drawText(ctx, `♥${p.lives}`, x + 25, y + 19, { color: '#ff4d4d' });
      drawText(ctx, String(p.score).padStart(6, '0'), x + 89, y + 19, { color: '#cfc9e0', align: 'right' });
    }
    if (p.power && !p.out) {   // F7/F25: potenciador activo dentro de la tarjeta: icono sobre el retrato y barra abajo
      const col = POWER_COLOR[p.power.kind] || '#fff';
      ctx.fillStyle = 'rgba(10,8,20,0.85)'; ctx.fillRect(x + 13, y + 15, 12, 12);
      ctx.fillStyle = col; ctx.fillRect(x + 13, y + 15, 12, 1);
      ctx.save(); ctx.translate(x + 19, y + 26); ctx.scale(0.55, 0.55); drawItem(ctx, p.power.kind, 0, 0); ctx.restore();
      ctx.fillStyle = col; ctx.fillRect(x + 26, y + 25, Math.max(1, Math.round(62 * p.power.t / POWERUPS[p.power.kind].ticks)), 2);
    }
  }
  const boss = world.fighters.find((f) => f.team === 'e' && f.def.boss && f.state !== 'dead');
  if (boss) {
    ctx.fillStyle = 'rgba(10,8,20,0.72)'; ctx.fillRect(60, H - 15, W - 120, 13);
    drawText(ctx, boss.def.name, 64, H - 13, { color: '#ffd23f' });
    ctx.fillStyle = '#120c18'; ctx.fillRect(64, H - 5, W - 128, 3);
    ctx.fillStyle = '#ff4d4d'; ctx.fillRect(64, H - 5, Math.round((W - 128) * Math.max(0, boss.hp / boss.maxHp)), 3);
  }
}

export function drawWorld(ctx, world, fx, opts = {}) {
  const bg = getBackground(world.level);
  const sh = fx && fx.shake > 0 && opts.shake !== false ? Math.round(Math.sin(world.tick * 1.7) * fx.shake) : 0;
  const elevatorBob = world.level.elevator && world.waitT > 0 && !world.waveActive ? Math.round(Math.sin(world.tick * 0.9)) : 0;
  const cam = Math.round(world.camX);
  ctx.save();
  ctx.translate(sh, elevatorBob);
  if (bg.far) ctx.drawImage(bg.far, Math.round(-cam * 0.3), 0);
  ctx.drawImage(bg.near, -cam, 0);
  // pirotecnia de escenario en la azotea
  if (bg.fireAt) for (const fxX of bg.fireAt) {
    const x = fxX - cam; if (x < -20 || x > W + 20) continue;
    for (let i = 0; i < 5; i++) { const hh = 10 + ((world.tick * 3 + i * 17) % 22); ctx.fillStyle = i % 2 ? '#ffd23f' : '#ff6a2a'; ctx.fillRect(x + 2 + i * 2, FLOOR_TOP - 30 - hh, 2, hh); }
  }

  if (isChristmas()) drawLights(ctx, world.tick, opts.flashes !== false, 31, 96);   // F26: guirnalda al fondo
  const actors = [];
  for (const p of world.props) if (!p.broken) actors.push({ y: p.y, draw: () => drawProp(ctx, p, Math.round(p.x - cam), Math.round(p.y), world.tick) });
  for (const it of world.items) actors.push({ y: it.y - 1, draw: () => drawItem(ctx, it.kind, it.x - cam, it.y, world.tick) });
  for (const f of world.fighters) {
    if (f.removed || (f.team === 'p' && f.out)) continue;
    actors.push({ y: f.y + (f.state === 'grabbed' ? 0.1 : 0), f });
  }
  for (const s of world.shots) actors.push({ y: s.y + 0.2, draw: () => drawShot(ctx, s, Math.round(s.x - cam), Math.round(s.y)) });
  // sombras primero
  for (const a of actors) if (a.f && !(a.f.team === 'e' && a.f.state === 'dead' && a.f.t > 20)) {
    const f = a.f, w = f.def.w * 0.9 * Math.max(0.5, 1 - f.z / 120);
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(Math.round(f.x - cam), Math.round(f.y), w, 3, 0, 0, Math.PI * 2); ctx.fill();
  }
  actors.sort((a, b) => a.y - b.y);
  const heroes = world.fighters.filter((f) => f.team === 'p' && !f.removed && !f.out && !f.away).sort((a, b) => a.slot - b.slot);
  const markDx = new Map(markerOffsets(heroes.map((f) => ({ x: f.x, top: f.y - f.z - f.def.h }))).map((o, i) => [heroes[i], o.dx]));
  for (const a of actors) {
    if (a.draw) { a.draw(); continue; }
    const f = a.f;
    const blink = (f.invul > 0 && f.state !== 'special' && Math.floor(world.tick / 4) % 2 === 0) || (f.state === 'dead' && f.team === 'e' && f.type !== 'manager' && f.t > 20 && f.t % 4 < 2);
    if (blink) continue;
    let face = f.face;
    if (f.state === 'special' && f.hero === 'dani') face = Math.floor(f.t / 5) % 2 ? -face : face;   // el «solo» gira
    const x = Math.round(f.x - cam), y = Math.round(f.y - f.z);
    let drawnH = 0;
    if (hasAtlas(f.type)) drawnH = drawFrame(ctx, f.type, f.palette || 0, frameName(f), x, y, face);   // sprites finales
    if (!drawnH) {                                                                                       // provisionales
      const [st, fr] = spriteState(f);
      const spr = getSprite(f.type, f.palette || 0, st, fr, f.def.h, f.hero);
      ctx.save();
      ctx.translate(x, y);
      if (face < 0) ctx.scale(-1, 1);
      if (f.state === 'down' || f.state === 'dead') { ctx.translate(-f.def.h * 0.45, -4); ctx.rotate(-Math.PI / 2); ctx.translate(0, f.def.h * 0.1); }
      else if (f.state === 'fall' || f.state === 'thrown') ctx.rotate(-0.9);
      ctx.drawImage(spr.canvas, -spr.ox, -spr.oy);
      ctx.restore();
    }
    if (drawnH && isChristmas() && !['down', 'dead', 'fall', 'thrown'].includes(f.state)) {   // F26: gorro
      const hd = headOf(f.type, frameName(f));
      if (hd) drawHat(ctx, x + face * hd.dx, y + hd.dy + 2, hd.w, face);
    }
    if (f.type === 'jota' && f.state === 'special') {   // F22: el «REDOBLE» se toca en su batería
      const k = f.t % 6 / 6;
      drawDrumKit(ctx, x + face * 26, y + 2, face, f.t >= f.def.sp.from && f.t <= f.def.sp.to ? 1 - k : 0);
    }
    const topY = y - Math.max(f.def.h, drawnH && f.state !== 'down' && f.state !== 'dead' ? drawnH : 0);
    if (f.shield) {   // cancelador de ruido (F15): halo fijo, sin destellos
      ctx.strokeStyle = 'rgba(170,190,220,0.7)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(x, y - f.def.h / 2, f.def.w + 10, f.def.h / 2 + 10, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(170,190,220,0.25)'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.ellipse(x, y - f.def.h / 2, f.def.w + 14, f.def.h / 2 + 14, 0, 0, Math.PI * 2); ctx.stroke();
    }
    if (f.power) {   // F7: aura del potenciador (sin destellos rápidos)
      const col = POWER_COLOR[f.power.kind];
      if (f.power.kind === 'suerte') {
        ctx.globalAlpha = 0.55 + 0.25 * Math.sin(world.tick * 0.08);   // brillo lento, sin destellos
        ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x, y - f.def.h / 2, f.def.w + 8, f.def.h / 2 + 8, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.globalAlpha = 1;
      } else {
        ctx.fillStyle = col;
        for (let k = 0; k < 3; k++) { const yy = y - ((world.tick * 0.7 + k * 20) % 60); ctx.fillRect(x - f.def.w / 2 - 3 + k * (f.def.w / 2 + 3), Math.round(yy), 2, 2); }
        if (f.power.kind === 'pedal' && f.state === 'attack' && f.t >= f.atk.start && f.t < f.atk.start + f.atk.active + 4) {
          const r = f.atk.reach[1] + 6 + (f.t - f.atk.start) * 3;
          ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y - 36, r, f.face > 0 ? -0.5 : Math.PI - 0.5, f.face > 0 ? 0.5 : Math.PI + 0.5); ctx.stroke();
        }
      }
    }
    if (f.state === 'stun') for (let k = 0; k < 3; k++) {
      const a = world.tick * 0.08 + k * 2.1;
      drawText(ctx, '★', x + Math.cos(a) * 14 - 2, topY - 4 + Math.sin(a) * 4, { color: '#ffd23f', shadow: null });
    }
    if (f.team === 'p' && f.state === 'dead' && world.level.final && !f.out && f.t < 180) {
      drawText(ctx, '¡LEVÁNTALO!', x, y - 34, { color: '#ffd23f', align: 'center' });
      ctx.fillStyle = '#120c18'; ctx.fillRect(x - 16, y - 24, 32, 4);
      ctx.fillStyle = '#3fdc7a'; ctx.fillRect(x - 15, y - 23, Math.round(30 * Math.min(1, (f.rescue || 0) / 30)), 2);
    }
    if (f.team === 'p' && !f.away) {   // marca del jugador
      ctx.fillStyle = SLOT_COLORS[f.slot];
      const mx = x - 3 + (markDx.get(f) || 0), my = topY - 8;
      ctx.fillStyle = '#120c18'; ctx.fillRect(mx - 1, my - 1, 9, 4); ctx.fillRect(mx + 1, my + 2, 5, 3);
      ctx.fillStyle = SLOT_COLORS[f.slot]; ctx.fillRect(mx, my, 7, 2); ctx.fillRect(mx + 2, my + 2, 3, 1);
      if (f.weapon) drawItem(ctx, f.weapon.kind, x + f.face * 10, y - 22);
    }
    if (f.team === 'p' && f.away) drawText(ctx, '…', x, topY - 10, { color: '#ffd23f', align: 'center' });
  }
  if (fx) for (const p of fx.parts) drawFx(ctx, p, cam, opts);
  if (isChristmas()) drawSnowAt(ctx, world.tick);   // F26
  ctx.restore();

  drawWorldOverlay(ctx, world, fx);
}

// Avisos encima del mundo (mensajes y «¡ADELANTE!»); los usa también el falso 3D (F27).
export function drawWorldOverlay(ctx, world, fx) {
  if (fx && fx.msg) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 34, W, fx.msg.sub ? 30 : 20);
    drawText(ctx, fx.msg.text, W / 2, 37, { color: '#ffd23f', scale: 2, align: 'center' });
    if (fx.msg.sub) drawText(ctx, fx.msg.sub, W / 2, 54, { color: '#fff', align: 'center' });
  }
  // ¡ADELANTE! (parpadeo lento, < 3 Hz)
  if (world.goT > 0 && !world.level.elevator && Math.floor(world.goT / 20) % 2 === 0) drawText(ctx, '¡ADELANTE! ▶', W - 10, 96, { color: '#ffd23f', scale: 2, align: 'right' });
  if (world.level.elevator && world.waitT > 0 && !world.waveActive && world.waveIdx > 0) drawText(ctx, 'SUBIENDO…', W / 2, 96, { color: '#ffd23f', scale: 2, align: 'center' });
}
