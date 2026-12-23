// v12/v13 · Dibujo del Mundo 4 «Psalmos». Arte nb3 (src/data/psalmos-atlas.js) —
// sombra suelta derivada de las poses de Pepe, Chambelán, Codependientes, La Sombra
// (jefa) y props de catedral (vidriera, placa, reja, banco, candelabro, figura fetal).
// Los haces de luz, la campana y las manos de sombra van por código (translúcidos) y
// cada pieza conserva su dibujo por código como respaldo si el atlas aún no ha cargado.
// La lógica vive en src/game/psalmos.js.
import { TILE, W, CAPTURA } from '../game/constants.js';
import { text, sprite } from './draw.js';
import { textWidth } from './font.js';

const R = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
const BEAM_COLORS = ['rgba(255,207,122,0.20)', 'rgba(122,208,255,0.20)', 'rgba(255,122,170,0.18)'];
const ready = (sheet) => sheet?.img && (sheet.img.naturalWidth || sheet.img.width);
const frameOf = (sheet, anim, t, fps) => {
  const a = sheet.meta.anims[anim];
  return a[Math.floor(t * fps) % a.length];
};
// Dibuja un fotograma estirado a un rectángulo (placas, rejas, bancos).
function stretch(g, sheet, key, x, y, w, h) {
  const f = sheet.meta.frames[key];
  g.drawImage(sheet.img, f.x, f.y, f.w, f.h, Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

// Pieza del mundo: la vidrierita nb3 girando; respaldo por código (Museo, HUD).
export function drawVidrieraPiece(g, x, y, t = 0, r = 6, art = null) {
  if (ready(art?.props)) {
    const w = Math.max(3, Math.round(Math.abs(Math.cos(t * 3 + x)) * r * 2));
    stretch(g, art.props, 'pieza', x - w / 2, y - r, w, r * 2);
    return;
  }
  const w = Math.max(3, Math.round(Math.abs(Math.cos(t * 3 + x)) * r));
  R(g, '#141c30', x - w - 1, y - r - 2, w * 2 + 2, r * 2 + 3);
  const panes = ['#2a5aa8', '#d8312b', '#ffcf7a', '#3aa88a', '#7a3b8f', '#7ad0ff'];
  for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) {
    R(g, panes[(j * 2 + i) % panes.length], x - w + i * w, y - r + j * Math.ceil((r * 2) / 3), w - (i ? 0 : 1), Math.ceil((r * 2) / 3) - 1);
  }
  R(g, '#ffffff', x - w + 1, y - r + 1, 2, 2);
}

// Ventana de vidriera en la pared, donde nace cada haz (respaldo por código).
function vidrieraCode(g, x, y) {
  R(g, '#10182c', x - 2, y - 34, 36, 50);
  const panes = ['#2a5aa8', '#d8312b', '#ffcf7a', '#3aa88a'];
  for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) {
    R(g, panes[(i + j * 2) % panes.length], x + i * 11, y - 32 + j * 12, 10, 11);
  }
  R(g, '#10182c', x, y - 34, 32, 3);
  g.fillStyle = '#10182c'; g.beginPath(); g.arc(x + 16, y - 34, 18, Math.PI, 0); g.fill();
  g.fillStyle = '#7ad0ff'; g.beginPath(); g.arc(x + 16, y - 34, 14, Math.PI, 0); g.fill();
  R(g, '#10182c', x + 15, y - 48, 2, 14);
}

function sign(g, x, y, lines) {
  const w = Math.max(...lines.map((l) => textWidth(l))) + 14, h = lines.length * 11 + 10;
  R(g, '#141c30', x - 2, y - 2, w + 4, h + 4);
  R(g, '#efe8d4', x, y, w, h);
  lines.forEach((l, i) => text(g, l, x + 7, y + 5 + i * 11, { color: i ? '#2a5aa8' : '#141c30', shadow: null }));
  R(g, '#141c30', x + w / 2 - 2, y + h + 2, 4, 26);
}

// Bancos-plataforma: el sprite de banco nb3 sobre cada tramo de semisólidos '='.
function drawBenches(g, game, art) {
  if (!ready(art?.props)) return;
  const grid = game.level.grid;
  for (let ty = 0; ty < grid.length; ty++) {
    let tx = 0;
    while (tx < grid[ty].length) {
      if (grid[ty][tx] !== '=') { tx++; continue; }
      let end = tx;
      while (end < grid[ty].length && grid[ty][end] === '=') end++;
      // El respaldo del banco queda sobre la superficie: se pisa el asiento.
      stretch(g, art.props, 'banco', tx * TILE - 2, ty * TILE - 9, (end - tx) * TILE + 4, 24);
      tx = end;
    }
  }
}

// Dentro de la cámara (coordenadas del mundo): haces, placas, rejas, carteles y la sombra.
export function drawPsalmosWorld(g, game, t, levelId = '', art = null) {
  const ps = game.psalmos;
  if (!ps) return;
  // Haces de luz: cada tile tiñe su cuadrado; la escalera se lee como un rayo diagonal.
  // Con cada apertura de la campana la luz crece un poco (4-3 amanece por dentro).
  const luz = game.boss?.kind === 'sombra' ? game.boss.aperturas : 0;
  for (const { tx, ty } of game.level.beams) {
    g.fillStyle = BEAM_COLORS[(tx + ty) % BEAM_COLORS.length];
    g.fillRect(tx * TILE, ty * TILE, TILE, TILE);
    if (luz) { g.fillStyle = `rgba(255,240,200,${0.05 * luz})`; g.fillRect(tx * TILE, ty * TILE, TILE, TILE); }
  }
  // Haces dormidos: apenas un contorno hasta que la campana los enciende.
  for (const d of ps.dormant) {
    if (d.on) {
      for (const { tx, ty } of d.tiles) {
        g.fillStyle = BEAM_COLORS[(tx + ty) % BEAM_COLORS.length];
        g.fillRect(tx * TILE, ty * TILE, TILE, TILE);
      }
    } else {
      g.strokeStyle = 'rgba(122,208,255,0.25)'; g.lineWidth = 1;
      for (const { tx, ty } of d.tiles) g.strokeRect(tx * TILE + 0.5, ty * TILE + 0.5, TILE - 1, TILE - 1);
    }
  }
  for (const cluster of ps.beamClusters) {
    const top = cluster.reduce((a, b) => (b.ty < a.ty ? b : a));
    if (ready(art?.props)) sprite(g, art.props, 'vidriera', top.tx * TILE + 16, top.ty * TILE + 16);
    else vidrieraCode(g, top.tx * TILE, top.ty * TILE + 16);
  }
  drawBenches(g, game, art);
  // Placas: la placa de piedra nb3; pisada, se hunde y brilla el borde.
  for (const plate of ps.plates) {
    const sink = plate.pressed ? 2 : 0;
    if (ready(art?.props)) {
      stretch(g, art.props, 'placa', plate.x, plate.y + 8 + sink, plate.w, 8 - sink);
    } else {
      R(g, '#141c30', plate.x - 1, plate.y + 10 + sink, plate.w + 2, 6 - sink);
      R(g, plate.pressed ? '#ffcf7a' : '#4a5a80', plate.x, plate.y + 10 + sink, plate.w, 3);
      R(g, '#2a3a5e', plate.x + 2, plate.y + 13 + sink, plate.w - 4, 2);
      for (let x = plate.x + 6; x < plate.x + plate.w - 4; x += 12) R(g, '#141c30', x, plate.y + 11 + sink, 5, 2);
    }
    if (plate.pressed) R(g, 'rgba(255,207,122,0.85)', plate.x, plate.y + 7 + sink, plate.w, 2);
  }
  // Rejas: la reja nb3 estirada al hueco; abierta, sube y deja ver el paso.
  for (const gate of ps.gates) {
    const tx = Math.min(...gate.tiles.map((c) => c.tx)), ty = Math.min(...gate.tiles.map((c) => c.ty));
    const x = tx * TILE, y = ty * TILE, h = (Math.max(...gate.tiles.map((c) => c.ty)) - ty + 1) * TILE;
    const lift = gate.open ? h - 12 : 0;
    g.save();
    g.beginPath(); g.rect(x - 2, y - 4, TILE + 4, h + 4); g.clip();
    if (ready(art?.props)) {
      stretch(g, art.props, 'reja', x - 1, y - lift, TILE + 2, h);
    } else {
      for (let bx = x + 1; bx < x + TILE; bx += 5) R(g, '#1c2438', bx, y - lift, 3, h);
      for (let by = y + 6; by < y + h; by += 18) R(g, '#39466a', x, by - lift, TILE, 3);
      for (let bx = x + 1; bx < x + TILE; bx += 5) R(g, '#7ad0ff', bx, y - lift, 1, h);
    }
    g.restore();
    R(g, '#141c30', x - 3, y - 6, TILE + 6, 5);
    R(g, gate.open ? '#ffcf7a' : '#39466a', x + 5, y - 5, 6, 3);
  }
  if (levelId === '4-1') {
    sign(g, 56, 548, ['TU SOMBRA TE SIGUE', 'CON UN PASO DE RETRASO.', 'PISA LAS PLACAS POR TI.']);
    sign(g, 300, 548, ['LA LUZ DE LA VIDRIERA', 'DETIENE A TU SOMBRA.']);
    sign(g, 430, 288, ['LAS CORREAS DE SOMBRA', 'TE QUIEREN ATRAPAR.', 'SI TE AGARRAN: ALTERNA', 'IZQUIERDA Y DERECHA.']);
  }
  if (levelId === '4-2') {
    sign(g, 40, 796, ['AQUÍ TU SOMBRA EMPUJA', 'Y COPIA TU MICRÓFONO.', 'EN LA LUZ SE DISUELVE.']);
    sign(g, 196, 508, ['DÉJALA EN LA PLACA', 'Y SUBE SIN ELLA.']);
  }
  if (levelId === '4-3') drawEsquina(g, game, t, art);
  for (const bell of ps.bells) drawBell(g, bell, t, game);
  drawShadow(g, game, t, art);
}

// La sombra suelta: silueta de Pepe (atlas derivado de sus poses) con ojos blancos.
// La animación sale del rastro: si Pepe corría/saltaba hace 0,8 s, ella también.
// En un haz se disuelve: solo quedan unas motas de luz donde estaría.
function drawShadow(g, game, t, art) {
  const s = game.psalmos.shadow;
  if (!s.active) {
    for (let i = 0; i < 6; i++) {
      const a = t * 2 + i * 1.05;
      R(g, 'rgba(255,240,200,0.8)', s.x + Math.cos(a) * 8, s.y - 18 + Math.sin(a * 1.7) * 12, 2, 2);
    }
    return;
  }
  if (!ready(art?.sombra)) return drawShadowCode(g, game, t);
  const buf = game.psalmos.buffer;
  // 🐞 Al cargar el nivel (tarjeta de capítulo) y tras reaparecer en checkpoint el rastro
  // está vacío y el mundo ya se dibuja: sin guarda, buf[0].x lanzaba y mataba el bucle
  // (catedral y letrero visibles, Pepe nunca aparecía y ningún control respondía).
  const a = buf[0], b = buf[Math.min(6, buf.length - 1)] ?? a;
  const dx = a && b ? b.x - a.x : 0, dy = a && b ? b.y - a.y : 0;
  let key;
  if (dy < -3) key = 'jump0';
  else if (dy > 3) key = 'jump1';
  else if (Math.abs(dx) > 2) key = frameOf(art.sombra, 'run', t, 10);
  else key = frameOf(art.sombra, 'idle', t, 4);
  g.save();
  // Halo de luz de vidriera a sus pies y contorno cian: sin esto la silueta casi
  // negra se perdía contra la catedral azul y parecía que la sombra no existía.
  g.globalAlpha = 0.35;
  g.fillStyle = '#7ad0ff';
  g.beginPath(); g.ellipse(s.x, s.y - 2, 16, 5, 0, 0, Math.PI * 2); g.fill();
  g.globalAlpha = 0.95;
  g.shadowColor = 'rgba(122,208,255,0.95)';
  g.shadowBlur = 7;
  sprite(g, art.sombra, key, s.x, s.y, s.facing < 0);
  sprite(g, art.sombra, key, s.x, s.y, s.facing < 0);
  g.restore();
  drawShadowMic(g, game);
}

// El micrófono que la sombra copia con retraso (4-2): cable oscuro, empuja sin dañar.
function drawShadowMic(g, game) {
  const s = game.psalmos.shadow;
  if (!s.mic || !s.active) return;
  const tipX = s.mic.x + s.mic.dir * s.mic.len;
  g.strokeStyle = '#0c1226'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(s.mic.x, s.mic.y); g.lineTo(tipX, s.mic.y); g.stroke();
  R(g, '#0c1226', tipX - 4, s.mic.y - 4, 8, 8);
  R(g, '#7ad0ff', tipX - 2, s.mic.y - 2, 2, 2);
}

// Respaldo por código de la sombra (fase 1), por si el atlas no ha cargado.
function drawShadowCode(g, game, t) {
  const s = game.psalmos.shadow, d = s.facing;
  const buf = game.psalmos.buffer;
  const moving = buf.length > 1 && Math.abs(buf.at(-1).x - buf[0].x) > 6;
  const swing = moving ? Math.round(Math.sin(t * 11) * 5) : 0;
  g.save();
  g.globalAlpha = 0.88;
  const ink = '#0c1226', ink2 = '#1a2444';
  R(g, ink, s.x - 6 + swing, s.y - 16, 5, 16);
  R(g, ink, s.x + 2 - swing, s.y - 16, 5, 16);
  R(g, ink, s.x - 7, s.y - 34, 14, 20);
  R(g, ink2, s.x - 7, s.y - 34, 4, 20);
  R(g, ink, s.x - 11 - swing, s.y - 32, 4, 16);
  R(g, ink, s.x + 7 + swing, s.y - 32, 4, 16);
  g.fillStyle = ink; g.beginPath(); g.arc(s.x, s.y - 40, 8, 0, Math.PI * 2); g.fill();
  R(g, ink, s.x - 8, s.y - 48, 16, 5);
  R(g, ink, s.x + (d > 0 ? 4 : -9), s.y - 44, 5, 4);
  R(g, '#ffffff', s.x + d * 3 - 3, s.y - 42, 2, 3);
  R(g, '#ffffff', s.x + d * 3 + 2, s.y - 42, 2, 3);
  g.restore();
}

// Chambelán nb3: vals de 4 tiempos sincronizado con su ciclo (paso, paso, giro).
// En el giro levanta los brazos y canta el compás: ahí se le pisa.
export function drawChambelan(g, game, e, t, art = null) {
  if (!e.alive && e.deadT > 0.8) return;
  const cx = e.x + e.w / 2, feet = e.y + e.h, flip = e.facing < 0;
  if (ready(art?.chambelan)) {
    g.save();
    if (!e.alive) g.globalAlpha = Math.max(0, Math.min(1, 1.6 - e.deadT * 2));
    const key = !e.alive ? 'ko0'
      : e.spin ? frameOf(art.chambelan, 'giro', t, 6)
      : art.chambelan.meta.anims.vals[Math.floor((e.t % 1.2) / 0.3) % 4];
    sprite(g, art.chambelan, key, cx, feet, flip);
    g.restore();
  } else {
    drawChambelanCode(g, e, t);
  }
  if (e.alive && e.spin) {
    const word = '¡UN, DOS, TRES!', bw = textWidth(word) + 6, top = Math.round(e.y) - 18;
    R(g, '#1b1226', cx - bw / 2 - 1, top - 1, bw + 2, 12);
    R(g, '#ffffff', cx - bw / 2, top, bw, 10);
    text(g, word, cx, top + 1, { color: '#2a5aa8', align: 'center', shadow: null });
  }
}

// Respaldo por código del Chambelán (fase 1).
function drawChambelanCode(g, e, t) {
  const cx = e.x + e.w / 2, feet = e.y + e.h, d = e.facing;
  g.save();
  if (!e.alive) g.globalAlpha = Math.max(0, Math.min(1, 1.6 - e.deadT * 2));
  const step = e.spin ? 0 : Math.round(Math.sin(t * 7) * 4);
  const tilt = e.spin ? Math.round(Math.sin(t * 14) * 2) : 0;
  R(g, '#1c2438', cx - 6 + step, feet - 15, 5, 15);
  R(g, '#1c2438', cx + 2 - step, feet - 15, 5, 15);
  R(g, '#0c1226', cx - 7 + step + d * 2, feet - 2, 7, 2);
  R(g, '#0c1226', cx + 1 - step + d * 2, feet - 2, 7, 2);
  R(g, '#2a5aa8', cx - 8 + tilt, feet - 34, 16, 20);
  R(g, '#1e4480', cx - 8 + tilt, feet - 18, 16, 4);
  R(g, '#ffcf7a', cx - 9 + tilt, feet - 35, 6, 3);
  R(g, '#ffcf7a', cx + 3 + tilt, feet - 35, 6, 3);
  R(g, '#efe8d4', cx - 2 + tilt, feet - 33, 4, 10);
  R(g, '#d8312b', cx - 3 + tilt, feet - 34, 6, 3);
  if (e.spin) {
    R(g, '#2a5aa8', cx - 13 + tilt, feet - 42, 4, 12);
    R(g, '#2a5aa8', cx + 9 + tilt, feet - 42, 4, 12);
    R(g, '#ffffff', cx - 13 + tilt, feet - 45, 4, 4);
    R(g, '#ffffff', cx + 9 + tilt, feet - 45, 4, 4);
  } else {
    R(g, '#2a5aa8', cx + d * 8 - 2 + tilt, feet - 32, 10 * d, 4);
    R(g, '#ffffff', cx + d * 17 - 2 + tilt, feet - 33, 4, 4);
    R(g, '#2a5aa8', cx - d * 10 - 2 + tilt, feet - 32, 4, 12);
    R(g, '#ffffff', cx - d * 10 - 2 + tilt, feet - 21, 4, 4);
  }
  g.fillStyle = '#f0c8a0'; g.beginPath(); g.arc(cx + tilt, feet - 40, 7, 0, Math.PI * 2); g.fill();
  R(g, '#2a1c14', cx - 7 + tilt, feet - 47, 14, 5);
  R(g, '#1b1226', cx + d * 3 - 1 + tilt, feet - 41, 2, 2);
  g.restore();
}

// Codependientes nb3 (letra 'y'): pareja chibi unida por la cadena dorada. Hay que vencer
// a los dos: al caer uno, el otro se enfurece y corre arrastrando la cadena (chispas).
export function drawCodependientes(g, game, e, t, art = null) {
  if (!e.alive && e.deadT > 0.9) return;
  const cx = e.x + e.w / 2, feet = e.y + e.h, flip = e.facing < 0;
  if (ready(art?.codependientes)) {
    g.save();
    if (!e.alive) g.globalAlpha = Math.max(0, Math.min(1, 1.6 - e.deadT * 2));
    const key = !e.alive
      ? art.codependientes.meta.anims.ko[e.deadT < 0.4 ? 0 : 1]
      : frameOf(art.codependientes, e.furia ? 'furia' : 'walk', t, e.furia ? 10 : 7);
    sprite(g, art.codependientes, key, cx, feet, flip);
    g.restore();
  }
  if (!e.alive) return;
  if (e.furia) {
    // La cadena arrastrando detrás, con chispas en el suelo.
    const backX = cx - e.facing * 26;
    g.strokeStyle = '#c8963c'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(cx - e.facing * 8, feet - 18);
    g.quadraticCurveTo(backX, feet - 4, backX - e.facing * 16, feet - 1); g.stroke();
    if (Math.floor(t * 12) % 2) R(g, '#ffcf7a', backX - e.facing * 16, feet - 3, 2, 2);
    const word = '¡NO ME DEJES!', bw = textWidth(word) + 6, top = Math.round(e.y) - 18;
    R(g, '#1b1226', cx - bw / 2 - 1, top - 1, bw + 2, 12);
    R(g, '#ffffff', cx - bw / 2, top, bw, 10);
    text(g, word, cx, top + 1, { color: '#d8312b', align: 'center', shadow: null });
  } else {
    // La cadena entre los dos, a la altura de las muñecas: ahí el micrófono no pasa.
    g.strokeStyle = 'rgba(200,150,60,0.9)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(e.x + 8, e.y + 16);
    g.quadraticCurveTo(cx, e.y + 24, e.x + e.w - 8, e.y + 16); g.stroke();
  }
}

// Candelabro-gancho: el aro del candelabro nb3 es el punto de enganche.
export function drawCandelabroHook(g, h, t, art, flashes = true) {
  if (!ready(art?.props)) return false;
  R(g, '#3a2a1a', h.x - 1, h.y - 90, 2, 62);
  sprite(g, art.props, 'candelabro', h.x, h.y + 8);
  if (flashes && Math.floor(t * 4) % 2) {
    g.strokeStyle = 'rgba(255,207,122,0.9)'; g.lineWidth = 1;
    g.beginPath(); g.arc(h.x, h.y, 7, 0, Math.PI * 2); g.stroke();
  }
  return true;
}

// Campana de la vidriera pequeña (4-3): se toca con el micrófono cuando La Sombra está
// expuesta en un haz; cada toque abre más luz. Brilla en la ventana de exposición.
function drawBell(g, bell, t, game) {
  const expuesta = game.boss?.kind === 'sombra' && game.boss.state === 'expuesta';
  const swing = bell.ringT > 0 ? Math.sin(bell.ringT * 22) * 0.35 * bell.ringT : Math.sin(t * 1.6 + bell.x) * 0.05;
  R(g, '#3a2a1a', bell.x - 1, bell.y - 34, 2, 22); // cuerda
  g.save();
  g.translate(Math.round(bell.x), Math.round(bell.y - 12));
  g.rotate(swing);
  R(g, '#1b1226', -8, -3, 16, 15);
  R(g, expuesta && Math.floor(t * 6) % 2 ? '#ffe9a8' : '#c8963c', -7, -2, 14, 12);
  R(g, '#8a6420', -7, 6, 14, 3);
  R(g, '#ffcf7a', -4, -2, 3, 9);
  R(g, '#1b1226', -2, 10, 4, 4); // badajo
  g.restore();
  if (expuesta) {
    g.save(); g.globalAlpha = 0.35 + 0.2 * Math.sin(t * 8); g.fillStyle = '#fff2c0';
    g.beginPath(); g.arc(bell.x, bell.y, 18, 0, Math.PI * 2); g.fill(); g.restore();
    text(g, '¡B!', bell.x, bell.y - 44, { color: '#ffcf7a', align: 'center' });
  }
}

// La esquina de la portada (4-3): figura fetal abajo y vidriera enorme arriba, que inunda
// de luz por fases con cada apertura. Sin copiar la portada: es la esquina del juego.
function drawEsquina(g, game, t, art) {
  const W = game.level.w * TILE;
  const aperturas = game.boss?.kind === 'sombra' ? game.boss.aperturas : 0;
  // Vidriera enorme centrada arriba.
  if (ready(art?.props)) {
    stretch(g, art.props, 'vidriera', W / 2 - 48, 8, 96, 192);
  } else {
    vidrieraCode(g, W / 2 - 16, 64);
  }
  // Resplandor que crece con la luz abierta.
  g.save();
  g.globalAlpha = 0.10 + aperturas * 0.09;
  g.fillStyle = '#fff2c0';
  g.beginPath();
  g.moveTo(W / 2 - 44, 16); g.lineTo(W / 2 + 44, 16);
  g.lineTo(W / 2 + 130, game.level.h * TILE); g.lineTo(W / 2 - 130, game.level.h * TILE);
  g.closePath(); g.fill();
  g.restore();
  // Figura fetal en la esquina.
  const f = game.psalmos.fetal;
  if (f) {
    if (ready(art?.props)) sprite(g, art.props, 'fetal', f.x, f.y);
    else {
      g.fillStyle = '#141c30';
      g.beginPath(); g.ellipse(f.x, f.y - 9, 19, 10, 0, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.arc(f.x - 12, f.y - 14, 7, 0, Math.PI * 2); g.fill();
    }
  }
}

// Jefa La Sombra (atlas nb3): float / picado / expuesta / encoge-fusión. En la cinemática
// de entrada se separa de la figura fetal y sube hasta su sitio; al final se encoge y se
// funde con Pepe (la escala la manda la lógica). Manos de sombra y marca del picado, por código.
export function drawSombraBoss(g, game, t, art = null) {
  const b = game.boss;
  if (!b || b.kind !== 'sombra') return;
  // Marca del picado: dónde va a caer (guíala al haz y apártate).
  if (b.alive && b.state === 'aviso' && b.target) {
    const pulse = 14 + Math.sin(t * 18) * 3;
    g.save(); g.globalAlpha = 0.75; g.strokeStyle = '#ff7a7a'; g.lineWidth = 2;
    g.beginPath(); g.ellipse(b.target.x, b.target.y - 2, pulse, 5, 0, 0, Math.PI * 2); g.stroke();
    g.restore();
    text(g, '!', b.target.x, b.target.y - 26, { color: '#ff7a7a', align: 'center' });
  }
  // Manos de sombra desde el suelo: aviso (sombra en el suelo) y brote.
  for (const hand of b.hands ?? []) {
    const aviso = hand.t < 0.65;
    g.save();
    g.globalAlpha = aviso ? 0.45 : 0.92;
    g.fillStyle = '#0c1226';
    g.beginPath(); g.ellipse(hand.x, hand.y - 2, aviso ? 13 : 11, 4, 0, 0, Math.PI * 2); g.fill();
    if (!aviso) {
      const k = Math.min(1, (hand.t - 0.65) / 0.16);
      const hgt = 44 * k;
      R(g, '#0c1226', hand.x - 6, hand.y - hgt, 12, hgt);
      for (let i = -1; i <= 1; i++) R(g, '#0c1226', hand.x + i * 6 - 2, hand.y - hgt - 9, 4, 10);
      R(g, '#ffffff', hand.x - 4, hand.y - hgt + 8, 2, 3);
      R(g, '#ffffff', hand.x + 3, hand.y - hgt + 8, 2, 3);
    }
    g.restore();
  }
  if (!b.alive) return;
  let cx = b.x + b.w / 2, feet = b.y + b.h, scale = b.scale ?? 1;
  if (game.intro) {
    // Se separa de la figura fetal: interpola de la esquina a su sitio flotante.
    const k = Math.max(0, Math.min(1, 1 - game.intro.drop / 190));
    cx = b.fetal.x + (cx - b.fetal.x) * k;
    feet = b.fetal.y + (feet - b.fetal.y) * k;
    scale = 0.45 + 0.55 * k;
  }
  const flip = b.facing < 0;
  if (ready(art?.jefe)) {
    const anim = b.state === 'picado' || b.state === 'aviso' ? 'picado'
      : b.state === 'expuesta' || b.state === 'suelo' ? 'expuesta'
      : b.state === 'encoge' ? 'encoge' : 'float';
    const key = anim === 'encoge'
      ? art.jefe.meta.anims.encoge[Math.min(3, Math.floor(b.t / 3.4 * 4))]
      : frameOf(art.jefe, anim, t, anim === 'float' ? 5 : 8);
    const f = art.jefe.meta.frames[key];
    g.save();
    if (b.state === 'expuesta') g.globalAlpha = 0.92;
    g.translate(Math.round(cx), Math.round(feet));
    g.scale((flip ? -1 : 1) * scale, scale);
    g.drawImage(art.jefe.img, f.x, f.y, f.w, f.h, -f.ax, -f.ay, f.w, f.h);
    g.restore();
  } else {
    // Respaldo por código: niño volador de cuento en silueta (capa y gorro puntiagudo).
    g.save(); g.globalAlpha = 0.94;
    const ink = '#0c1226', d = flip ? -1 : 1, hgt = 84 * scale;
    R(g, ink, cx - 10 * scale, feet - hgt * 0.62, 20 * scale, hgt * 0.62);
    g.fillStyle = ink;
    g.beginPath(); g.moveTo(cx - d * 8 * scale, feet - hgt * 0.6);
    g.lineTo(cx - d * 34 * scale, feet - hgt * 0.18); g.lineTo(cx - d * 6 * scale, feet - hgt * 0.3);
    g.closePath(); g.fill();
    g.beginPath(); g.arc(cx, feet - hgt * 0.74, 13 * scale, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.moveTo(cx - 12 * scale, feet - hgt * 0.82);
    g.lineTo(cx + d * 4 * scale, feet - hgt); g.lineTo(cx + 12 * scale, feet - hgt * 0.8);
    g.closePath(); g.fill();
    R(g, '#ffffff', cx + d * 4 * scale - 4, feet - hgt * 0.76, 3, 4);
    R(g, '#ffffff', cx + d * 4 * scale + 3, feet - hgt * 0.76, 3, 4);
    g.restore();
  }
  if (b.state === 'expuesta') {
    text(g, '¡EXPUESTA!', cx, b.y - 16, { color: '#ffcf7a', align: 'center' });
  }
}

// v13.1 · «Las correas» (en el código, kind 'camisa'; «Padre Nuestro»): un nudo de correas
// de sombra con hebillas, sin cara ni cuerpo humano (regla: no convertir trastornos
// mentales en enemigos). Se dibuja por código: el atlas de la figura humana ya no se usa.
const STRAP = '#1b2547', STRAP_HI = '#34477e', EDGE = '#7ad0ff', BUCKLE = '#d9d6c8', BUCKLE_SH = '#8a8778';
function strap(g, pts, w) {
  g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(pts[0], pts[1]); g.bezierCurveTo(pts[2], pts[3], pts[4], pts[5], pts[6], pts[7]);
  g.strokeStyle = EDGE; g.lineWidth = w + 2; g.stroke();
  g.strokeStyle = STRAP; g.lineWidth = w; g.stroke();
  g.strokeStyle = STRAP_HI; g.lineWidth = 1; g.stroke();
}
function buckle(g, x, y) {
  R(g, BUCKLE_SH, x - 3, y - 3, 7, 7);
  R(g, BUCKLE, x - 3, y - 3, 6, 6);
  R(g, STRAP, x - 1, y - 1, 2, 2);
}
export function drawCamisa(g, game, e, t) {
  if (!e.alive && e.deadT > 0.8) return;
  const cx = e.x + e.w / 2, feet = e.y + e.h;
  const ph = e.t ?? t;
  g.save();
  if (!e.alive) g.globalAlpha = Math.max(0, Math.min(1, 1.6 - e.deadT * 2));
  // Sombra suave en el piso.
  g.globalAlpha *= 0.4; g.fillStyle = '#000';
  g.beginPath(); g.ellipse(cx, feet - 1, 13, 3, 0, 0, Math.PI * 2); g.fill();
  g.globalAlpha /= 0.4;
  if (!e.alive || e.stun > 0) {
    // Aturdidas: las correas caen flojas en el suelo, en un montón.
    strap(g, [cx - 14, feet - 3, cx - 6, feet - 12, cx + 4, feet + 1, cx + 14, feet - 5], 4);
    strap(g, [cx - 10, feet - 8, cx - 2, feet - 1, cx + 6, feet - 14, cx + 11, feet - 2], 4);
    buckle(g, cx + 2, feet - 7);
    if (e.stun > 0) for (let i = 0; i < 3; i++) {   // estrellitas
      const a = t * 4 + i * 2.1;
      R(g, '#ffcf7a', cx + Math.cos(a) * 10, feet - 20 + Math.sin(a) * 3, 2, 2);
    }
    g.restore();
    return;
  }
  const grab = e.state === 'grab';
  const sway = Math.sin(ph * 5.2) * 2, hop = Math.abs(Math.sin(ph * 5.2)) * 2; // tumbo
  const base = feet - 2 - hop, top = feet - 38 - hop, x = cx + sway;
  // Tres correas entrelazadas que se retuercen (nudo vertical).
  for (let i = 0; i < 3; i++) {
    const o = Math.sin(ph * 3 + i * 2.1) * 6;
    strap(g, [x - 8 + i * 8, base, x + o, base - 14, x - o, top + 12, x - 6 + i * 6, top], 4);
  }
  // Cabos sueltos que buscan a Pepe (hacia donde mira); al atrapar se estiran.
  const dir = e.facing < 0 ? -1 : 1, reach = grab ? 16 : 8 + Math.sin(ph * 7) * 3;
  strap(g, [x, top + 10, x + dir * 6, top + 4, x + dir * (reach - 4), top + 16, x + dir * reach, top + 10], 3);
  strap(g, [x, top + 22, x + dir * 5, top + 28, x + dir * (reach - 6), top + 20, x + dir * (reach + 2), top + 24], 3);
  buckle(g, x, top + 4); buckle(g, x + 1, top + 20); buckle(g, x + dir * reach, top + 10);
  g.restore();
}

// Pepe atrapado: las correas le envuelven el pecho y los brazos (bandas con contorno y hebillas).
export function drawCorreasPepe(g, cx, feet, t) {
  const tight = Math.round(Math.sin(t * 9));
  for (const [y, k] of [[feet - 30, 0], [feet - 22, 1], [feet - 15, 2]]) {
    const w = 24 - k * 2 + tight;
    R(g, EDGE, cx - w / 2 - 1, y - 1, w + 2, 6);
    R(g, STRAP, cx - w / 2, y, w, 4);
    R(g, STRAP_HI, cx - w / 2, y, w, 1);
  }
  // Correa cruzada en diagonal y hebillas.
  g.save(); g.lineCap = 'round';
  g.strokeStyle = EDGE; g.lineWidth = 5; g.beginPath(); g.moveTo(cx - 10, feet - 33); g.lineTo(cx + 10, feet - 12); g.stroke();
  g.strokeStyle = STRAP; g.lineWidth = 3; g.stroke();
  g.restore();
  buckle(g, cx + 6, feet - 28); buckle(g, cx - 5, feet - 20);
}

// Panel compacto del escape: va en la mitad de la pantalla donde NO está Pepe
// (abajo si Pepe está arriba; arriba, bajo el marcador, si está abajo).
export const CAPTURA_PANEL = { w: 170, h: 42 };
export function capturaPanelY(pepeScreenY) {
  return pepeScreenY < 112 ? 224 - CAPTURA_PANEL.h - 8 : 32;
}
// Parpadeo del título: nada con Destellos en NO; con SÍ, como mucho 3 cambios por segundo.
export function capturaBlink(t, flashes) {
  return flashes ? Math.floor(t * 3) % 2 : 0;
}

// Minijuego de escape (HUD): barra de forcejeo, tiempo que se acaba e indicación de alternar.
export function drawCaptura(g, game, t, opts = {}) {
  const c = game.captura;
  if (!c) return;
  const p = game.player, camY = opts.camY ?? 0;
  const { w: bw, h: bh } = CAPTURA_PANEL, bx = Math.round((W - bw) / 2);
  const by = capturaPanelY(p.y + p.h / 2 - camY);
  g.save(); g.globalAlpha = 0.94;
  R(g, '#141c30', bx - 2, by - 2, bw + 4, bh + 4);
  R(g, '#efe8d4', bx, by, bw, bh);
  g.restore();
  const blink = capturaBlink(t, opts.flashes !== false);
  text(g, '¡ALTERNA ◀ ▶ PARA SOLTARTE!', W / 2, by + 3, { color: blink ? '#d8312b' : '#141c30', align: 'center', shadow: null });
  // Flechas que marcan el siguiente lado a tocar.
  const next = c.last === 'left' ? 'right' : 'left';
  text(g, '◀', bx + 4, by + 13, { color: next === 'left' ? '#d8312b' : '#b9b4a4', shadow: null });
  text(g, '▶', bx + bw - 11, by + 13, { color: next === 'right' ? '#d8312b' : '#b9b4a4', shadow: null });
  // Barra de forcejeo y tiempo restante (roja al final).
  const iw = bw - 30, ix = bx + 15;
  R(g, '#141c30', ix, by + 13, iw, 9);
  R(g, '#3aa88a', ix + 1, by + 14, Math.round((iw - 2) * Math.min(1, c.barra / CAPTURA.need)), 7);
  const left = Math.max(0, 1 - c.t / CAPTURA.limit);
  R(g, '#141c30', ix, by + 24, iw, 4);
  R(g, left < 0.3 ? '#d8312b' : '#ffcf7a', ix + 1, by + 25, Math.round((iw - 2) * left), 2);
  text(g, 'LAS CORREAS APRIETAN…', W / 2, by + 31, { color: '#2a5aa8', align: 'center', shadow: null });
}
