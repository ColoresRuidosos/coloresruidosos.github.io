import { TILE } from '../game/constants.js';

// Niveles como texto: '#' sólido, '=' semisólido, '^' pinchos, 'H' gancho, '*' pieza,
// 'P' Pepe, 'T' Titular, 'F' Paparazzi, 'R' Reportero, 'C' checkpoint, 'G' puerta (meta).
// v5: 'V' Rumor Volador, 'M' Micrófono Traidor, 'B' jefe, 'A' Amplificador, '+' Carta de fan. Un carácter = 16×16 px.
// v7 (Noche): 'W' Murciélago (vampiro), 'O' Fantasma, 'E' jefe Enmascarado, 'L' lata de aceite.
// v8.2 (ayudas): 'J' Púa de guitarra, 'Z' Antifaz de la fiesta.
// v8.1 (disfrazados): 'K' Gigante cosido, 'N' Hombre invisible, 'U' Hombre anfibio, 'Q' La Llorona, 'X' Charro Negro.
// v10 (Alba): '~' plataforma de luz, 'I' recuerdo, 'D' noria, '@' Luz del Alba, 'S' atril, 'b' banca, 'n' jefe La Nostalgia.
// v12 (Psalmos): 'j' Chambelán, 'p' placa de presión (la pisa la sombra), 'r' reja (sólida cerrada),
// 'v' haz de vidriera (zona de luz: la sombra no entra), 'y' Codependientes (pareja con cadena).
// v13 (Psalmos 4-2/4-3): 's' jefa La Sombra, 'f' figura fetal de la esquina, 'c' campana que se
// toca con el micrófono para abrir más luz, 'u' haz dormido (se enciende con cada apertura).
// Placas y rejas contiguas forman una sola pieza y se emparejan por orden de lectura del mapa:
// la 1.ª placa abre la 1.ª reja, etc.
export function parseLevel(text) {
  const rows = text.split('\n');
  const h = rows.length, w = Math.max(...rows.map((r) => r.length));
  const L = { w, h, grid: [], player: null, enemies: [], pieces: [], hooks: [], checkpoints: [], items: [], boss: null, goal: null,
    lights: [], recuerdos: [], wheels: [], pasajes: [], bancas: [], nostalgia: null, plates: [], gates: [], beams: [], dormantBeams: [], bells: [], fetal: null };
  rows.forEach((row, ty) => {
    let out = '';
    for (let tx = 0; tx < w; tx++) {
      const c = row[tx] ?? '.';
      const feet = { x: tx * TILE + TILE / 2, y: (ty + 1) * TILE };
      const center = { x: tx * TILE + TILE / 2, y: ty * TILE + TILE / 2 };
      if (c === 'P') L.player = feet;
      else if (c === 'T') L.enemies.push({ ...feet, kind: 'titular' });
      else if (c === 'F') L.enemies.push({ ...feet, kind: 'paparazzi' });
      else if (c === 'R') L.enemies.push({ ...feet, kind: 'reportero' });
      else if (c === 'V') L.enemies.push({ ...feet, kind: 'rumor' });
      else if (c === 'M') L.enemies.push({ ...feet, kind: 'traidor' });
      else if (c === 'K') L.enemies.push({ ...feet, kind: 'gigante' });
      else if (c === 'N') L.enemies.push({ ...feet, kind: 'invisible' });
      else if (c === 'U') L.enemies.push({ ...feet, kind: 'anfibio' });
      else if (c === 'Q') L.enemies.push({ ...feet, kind: 'llorona' });
      else if (c === 'X') L.enemies.push({ ...feet, kind: 'charro' });
      else if (c === 'W') L.enemies.push({ ...feet, kind: 'murcielago' });
      else if (c === 'O') L.enemies.push({ ...feet, kind: 'fantasma' });
      else if (c === 'B') L.boss = { ...feet, kind: 'flash' };
      else if (c === 'E') L.boss = { ...feet, kind: 'mask' };
      else if (c === 'L') L.items.push({ ...center, kind: 'aceite' });
      else if (c === 'J') L.items.push({ ...center, kind: 'pua' });
      else if (c === 'Z') L.items.push({ ...center, kind: 'antifaz' });
      else if (c === 'A') L.items.push({ ...center, kind: 'amp' });
      else if (c === '+') L.items.push({ ...center, kind: 'carta' });
      else if (c === '*') L.pieces.push(center);
      else if (c === 'H') L.hooks.push(center);
      else if (c === 'C') L.checkpoints.push(feet);
      else if (c === 'G') L.goal = feet;
      // v10 · Alba: '~' plataforma de luz, 'I' recuerdo, 'D' Maldita Rueda (centro), '@' Luz del Alba, 'S' atril, 'b' banca, 'n' jefe.
      else if (c === '~') L.lights.push({ tx, ty });
      else if (c === 'I') L.recuerdos.push(center);
      else if (c === 'D') L.wheels.push(center);
      else if (c === '@') L.items.push({ ...center, kind: 'luz' });
      else if (c === 'S') L.pasajes.push(feet);
      else if (c === 'b') L.bancas.push(feet);
      else if (c === 'n') L.nostalgia = feet;
      // v12 · Psalmos: la reja nace cerrada (sólida en la rejilla; psalmos.js la abre y cierra).
      else if (c === 'j') L.enemies.push({ ...feet, kind: 'chambelan' });
      else if (c === 'y') L.enemies.push({ ...feet, kind: 'codependientes' });
      else if (c === 'k') L.enemies.push({ ...feet, kind: 'camisa' }); // camisa de fuerza (Padre Nuestro)
      else if (c === 'p') L.plates.push({ tx, ty });
      else if (c === 'r') L.gates.push({ tx, ty });
      else if (c === 'v') L.beams.push({ tx, ty });
      else if (c === 's') L.boss = { ...feet, kind: 'sombra' };
      else if (c === 'f') L.fetal = feet;
      else if (c === 'c') L.bells.push(center);
      else if (c === 'u') L.dormantBeams.push({ tx, ty });
      out += '#=^'.includes(c) ? c : c === 'r' ? '#' : '.';
    }
    L.grid.push(out);
  });
  L.tileAt = (tx, ty) => tileAt(L, tx, ty);
  return L;
}

export function tileAt(L, tx, ty) {
  if (tx < 0 || tx >= L.w) return '#';
  if (ty < 0 || ty >= L.h) return '.';
  return L.grid[ty][tx];
}

const solid = (c) => c === '#';

function overlapsSolid(L, b) {
  const x0 = Math.floor(b.x / TILE), x1 = Math.floor((b.x + b.w - 1e-6) / TILE);
  const y0 = Math.floor(b.y / TILE), y1 = Math.floor((b.y + b.h - 1e-6) / TILE);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (solid(tileAt(L, tx, ty))) return { tx, ty };
  return null;
}

// Mueve un cuerpo AABB con pasos de ≤ 4 px (sin atravesar nada). Devuelve contactos.
export function moveBody(L, b, dx, dy) {
  const res = { hitX: false, ground: false, ceiling: false };
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 4));
  const sx = dx / steps, sy = dy / steps;
  for (let i = 0; i < steps; i++) {
    if (sx) {
      b.x += sx;
      const hit = overlapsSolid(L, b);
      if (hit) {
        b.x = sx > 0 ? hit.tx * TILE - b.w : (hit.tx + 1) * TILE;
        res.hitX = true;
      }
    }
    if (sy) {
      const prevBottom = b.y + b.h;
      b.y += sy;
      const hit = overlapsSolid(L, b);
      if (hit) {
        if (sy > 0) { b.y = hit.ty * TILE - b.h; res.ground = true; }
        else { b.y = (hit.ty + 1) * TILE; res.ceiling = true; }
      } else if (sy > 0) {
        // Semisólidas: solo frenan al caer desde encima.
        const x0 = Math.floor(b.x / TILE), x1 = Math.floor((b.x + b.w - 1e-6) / TILE);
        const ty = Math.floor((b.y + b.h - 1e-6) / TILE);
        for (let tx = x0; tx <= x1; tx++) {
          if (tileAt(L, tx, ty) === '=' && prevBottom <= ty * TILE + 1e-6) {
            b.y = ty * TILE - b.h;
            res.ground = true;
            break;
          }
        }
      }
    }
  }
  // Apoyado sin moverse: comprobar suelo justo debajo.
  if (!res.ground && dy >= 0) {
    const probe = { ...b, y: b.y + 1 };
    if (overlapsSolid(L, probe)) res.ground = true;
    else {
      const ty = Math.floor((b.y + b.h) / TILE);
      if (Math.abs(ty * TILE - (b.y + b.h)) < 1e-6) {
        const x0 = Math.floor(b.x / TILE), x1 = Math.floor((b.x + b.w - 1e-6) / TILE);
        for (let tx = x0; tx <= x1; tx++) if (tileAt(L, tx, ty) === '=') res.ground = true;
      }
    }
  }
  return res;
}

// x donde cabe un objeto (±margin px) a la altura y sin tocar bloques sólidos: si cae dentro de una pared,
// se desplaza hacia `toward` hasta encontrar hueco (recompensas de los jefes; 🐞 v7.2).
export function freeX(L, x, y, toward, margin = 12) {
  const ty = Math.floor(y / TILE);
  const free = (cx) => [cx - margin, cx, cx + margin].every((px) => tileAt(L, Math.floor(px / TILE), ty) !== '#');
  const step = Math.sign(toward - x) || 1;
  for (let i = 0; i < 2000 && !free(x); i++) x += step;
  return x;
}
