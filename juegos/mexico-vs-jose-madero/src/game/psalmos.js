// v12/v13 · Mundo 4 «Psalmos»: la sombra que copia, las placas, las rejas, los haces de
// vidriera y la jefa La Sombra. La sombra copia las posiciones (y el micrófono) de Pepe con
// PSALMOS.delay fotogramas de retraso (búfer determinista, sin física propia: es literalmente
// Pepe hace 0,8 s). Modos por nivel:
//   'aliada' (4-1): ayuda, pisa las placas que abren las rejas.
//   'empuja' (4-2): también pisa placas, pero si te toca te empuja sin dañar y copia tus
//     ataques con retraso; el peligro es caerte. En un haz se disuelve: es el refugio.
//   'jefe'   (4-3): no hay sombra seguidora (ella es La Sombra); quedan los haces y la campana.
import { TILE, DT, PSALMOS, SOMBRA, MIC } from './constants.js';

// Agrupa tiles contiguos (placas 'p' en fila, rejas 'r' en columna, haces) en una sola pieza.
function cluster(tiles) {
  const rest = new Map(tiles.map((t) => [`${t.tx},${t.ty}`, t]));
  const out = [];
  for (const t of tiles) {
    if (!rest.has(`${t.tx},${t.ty}`)) continue;
    const group = [], queue = [t];
    rest.delete(`${t.tx},${t.ty}`);
    while (queue.length) {
      const c = queue.pop();
      group.push(c);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const n = rest.get(`${c.tx + dx},${c.ty + dy}`);
        if (n) { rest.delete(`${n.tx},${n.ty}`); queue.push(n); }
      }
    }
    out.push(group);
  }
  return out;
}

export function createPsalmos(level, mode = 'aliada') {
  const plates = cluster(level.plates).map((tiles) => {
    const tx = Math.min(...tiles.map((t) => t.tx)), ty = Math.min(...tiles.map((t) => t.ty));
    return { tiles, x: tx * TILE, y: ty * TILE, w: (Math.max(...tiles.map((t) => t.tx)) - tx + 1) * TILE, h: TILE, pressed: false };
  });
  const gates = cluster(level.gates).map((tiles, i) => ({ tiles, plate: plates[i] ?? null, open: false, timer: 0 }));
  return {
    mode,
    shadow: { x: level.player.x, y: level.player.y, facing: 1, active: mode !== 'jefe', pushCool: 0, mic: null },
    buffer: [],
    plates, gates,
    beams: new Set(level.beams.map((t) => `${t.tx},${t.ty}`)),
    beamClusters: cluster(level.beams), // para dibujar la vidriera de la que nace cada haz
    // Haces dormidos 'u': cada apertura de luz enciende el siguiente grupo (4-3).
    dormant: cluster(level.dormantBeams ?? []).map((tiles) => ({ tiles, on: false })),
    bells: (level.bells ?? []).map((b) => ({ ...b, ringT: 0 })),
    fetal: level.fetal ?? null,
  };
}

// Al reaparecer en un checkpoint el rastro empieza de cero: la sombra no cruza el nivel sola
// ni pisa placas a distancia mientras Pepe ya está en otro piso.
export function resetShadow(g) {
  const p = g.player, s = g.psalmos.shadow;
  g.psalmos.buffer = [];
  s.x = p.x + p.w / 2; s.y = p.y + p.h; s.facing = p.facing; s.active = g.psalmos.mode !== 'jefe';
  s.pushCool = 0; s.mic = null;
}

const inBeamAt = (ps, x, feetY) => {
  // Centro del cuerpo o pies dentro de un tile de haz: la luz la disuelve.
  const cx = Math.floor(x / TILE), feet = Math.floor((feetY - 1) / TILE), mid = Math.floor((feetY - 20) / TILE);
  return ps.beams.has(`${cx},${feet}`) || ps.beams.has(`${cx},${mid}`);
};

// Empujón sin daño (4-2): la sombra te aparta; si estás en un banco estrecho, el peligro es caer.
function shove(g, dir, power) {
  const p = g.player;
  p.vx = dir * power;
  if (p.onGround) p.vy = -90; // pequeño salto: se nota el empujón y no te arrastra por el suelo
  p.hooked = null;
  g.events.push('empujon');
}

export function stepPsalmos(g) {
  const ps = g.psalmos, p = g.player, s = ps.shadow;
  // El rastro guarda también el lanzamiento del micrófono: en 4-2 ella lo copia con retraso.
  const micNow = g.mic.phase === 'out' && g.mic.len <= MIC.outSpeed * DT + 1;
  ps.buffer.push({ x: p.x + p.w / 2, y: p.y + p.h, facing: p.facing, mic: micNow });
  if (ps.buffer.length > PSALMOS.delay + 1) ps.buffer.shift();
  const past = ps.buffer[0];
  const prevX = s.x;
  s.x = past.x; s.y = past.y; s.facing = past.facing;
  s.active = ps.mode !== 'jefe' && !inBeamAt(ps, s.x, s.y);
  s.pushCool = Math.max(0, s.pushCool - DT);
  for (const bell of ps.bells) bell.ringT = Math.max(0, bell.ringT - DT);

  if (ps.mode === 'empuja') {
    // Micrófono copiado: sale de su mano cuando el rastro llega al lanzamiento de Pepe.
    if (s.active && past.mic && !s.mic) {
      s.mic = { x: s.x + s.facing * MIC.handX, y: s.y - MIC.handY, dir: s.facing, len: 0 };
      g.events.push('sombraMic');
    }
    if (s.mic) {
      s.mic.len += MIC.outSpeed * DT;
      const tipX = s.mic.x + s.mic.dir * s.mic.len, tipY = s.mic.y;
      if (s.active && tipX > p.x - 2 && tipX < p.x + p.w + 2 && tipY > p.y - 2 && tipY < p.y + p.h + 2) {
        shove(g, s.mic.dir, PSALMOS.micPush);
        s.mic = null;
      } else if (s.mic.len >= MIC.range || !s.active) s.mic = null;
    }
    // Contacto: te empuja en la dirección en la que ella viene (o alejándote de ella).
    const overlap = s.active && Math.abs(s.x - (p.x + p.w / 2)) < 13
      && s.y > p.y + 6 && s.y - 40 < p.y + p.h;
    if (overlap && s.pushCool <= 0 && g.invuln <= 0) {
      const dir = Math.sign(p.x + p.w / 2 - s.x) || Math.sign(s.x - prevX) || s.facing;
      shove(g, dir, PSALMOS.push);
      s.pushCool = PSALMOS.pushCool;
    }
  }

  for (const plate of ps.plates) {
    const was = plate.pressed;
    plate.pressed = s.active && s.x > plate.x - 4 && s.x < plate.x + plate.w + 4
      && s.y > plate.y && s.y <= plate.y + plate.h + 2;
    if (plate.pressed && !was) g.events.push('plate');
  }
  for (const gate of ps.gates) {
    if (gate.plate?.pressed) gate.timer = PSALMOS.linger;
    else gate.timer = Math.max(0, gate.timer - DT);
    // Nunca se cierra encima de Pepe: aguanta abierta hasta que sale de la reja.
    const pepeInside = gate.tiles.some(({ tx, ty }) =>
      p.x < (tx + 1) * TILE && p.x + p.w > tx * TILE && p.y < (ty + 1) * TILE && p.y + p.h > ty * TILE);
    const open = gate.timer > 0 || pepeInside;
    if (open && !gate.open) g.events.push('gate');
    gate.open = open;
    const c = open ? '.' : '#';
    for (const { tx, ty } of gate.tiles) {
      if (g.level.grid[ty][tx] !== c) g.level.grid[ty] = g.level.grid[ty].slice(0, tx) + c + g.level.grid[ty].slice(tx + 1);
    }
  }
}

// ── Jefa «La Sombra» (4-3 «La Esquina») ─────────────────────────────────────
// Acción suave con final de paseo: a La Sombra no se le pega. Se separa de la figura fetal,
// copia los desplazamientos de Pepe a gran escala y ataca en picado (y con manos de sombra
// desde el suelo). Si guías su picado a un haz de vidriera queda expuesta unos segundos:
// entonces el micrófono a la campana abre más luz. Con 3 aperturas se encoge y se funde
// con Pepe, y cae la pieza Vidriera. Nadie se queda solo en la esquina.
export function createSombraBoss(spawn, level) {
  const fetal = level.fetal ?? spawn;
  return {
    kind: 'sombra', x: spawn.x - SOMBRA.w / 2, y: spawn.y - SOMBRA.h, w: SOMBRA.w, h: SOMBRA.h,
    vx: 0, vy: 0, hp: SOMBRA.aperturas, maxHp: SOMBRA.aperturas, aperturas: 0, phase: 1,
    state: 'copia', t: 0, facing: -1, hurtT: 0, alive: true, deadT: 0,
    home: { x: spawn.x, y: spawn.y }, fetal: { ...fetal },
    target: null, hands: [], cycle: 0, scale: 1, hinted: false,
  };
}

// A La Sombra no se le hace daño con golpes (ni con el Solo): solo la luz.
export function hitSombra(g, b) {
  if (!b.alive) return false;
  g.events.push('clank');
  if (!b.hinted) {
    b.hinted = true;
    g.floats.push({ x: b.x + b.w / 2, y: b.y - 6, text: 'LA LUZ, NO LOS GOLPES', t: 1.8 });
  }
  return false;
}

// Micrófono (o púa) a la campana: solo abre luz si La Sombra está expuesta en un haz.
export function ringBell(g, bell) {
  const b = g.boss;
  bell.ringT = 0.8;
  if (!b || b.kind !== 'sombra' || !b.alive) { g.events.push('campana'); return true; }
  if (b.state !== 'expuesta') {
    g.events.push('campana');
    g.floats.push({ x: bell.x, y: bell.y - 16, text: 'PRIMERO, EL HAZ', t: 1.2 });
    return true;
  }
  b.aperturas++;
  b.hp = SOMBRA.aperturas - b.aperturas;
  b.phase = Math.min(3, b.aperturas + 1);
  g.score += 500;
  g.events.push('campana', 'luz');
  g.floats.push({ x: bell.x, y: bell.y - 16, text: `¡MÁS LUZ! ${b.aperturas}/${SOMBRA.aperturas}`, t: 1.6 });
  // Cada apertura enciende el siguiente haz dormido: la catedral amanece por dentro.
  const dormido = g.psalmos?.dormant.find((d) => !d.on);
  if (dormido) {
    dormido.on = true;
    for (const { tx, ty } of dormido.tiles) g.psalmos.beams.add(`${tx},${ty}`);
  }
  if (b.aperturas >= SOMBRA.aperturas) {
    b.state = 'encoge'; b.t = 0; b.hands = [];
    g.events.push('fusion');
  } else {
    b.state = 'recupera'; b.t = 0;
  }
  return true;
}

const overlap = (a, c) => a.x < c.x + c.w && a.x + a.w > c.x && a.y < c.y + c.h && a.y + a.h > c.y;
const copiaTime = (b) => [SOMBRA.copia, SOMBRA.copia2, SOMBRA.copia3][b.phase - 1] ?? SOMBRA.copia3;

export function stepSombraBoss(g, b, hurt, prevBottom) {
  if (!b.alive) { b.deadT += DT; return; }
  b.t += DT;
  b.hurtT = Math.max(0, b.hurtT - DT);
  const p = g.player, pc = p.x + p.w / 2, feet = p.y + p.h;
  const bc = b.x + b.w / 2, bFeet = b.y + b.h;
  const arenaW = g.level.w * TILE;
  b.facing = Math.sign(pc - bc) || b.facing;

  if (b.state === 'copia') {
    // Copia los desplazamientos de Pepe a gran escala, flotando sobre su piso.
    const tx = arenaW / 2 + (pc - arenaW / 2) * 1.18;
    const ty = Math.max(3 * TILE, feet - 168);
    b.x += (tx - bc) * Math.min(1, DT * 2.2);
    b.y += (ty - bFeet) * Math.min(1, DT * 2.2);
    b.x = Math.max(TILE, Math.min(arenaW - TILE - b.w, b.x));
    if (b.t >= copiaTime(b)) {
      b.cycle++;
      if (b.phase >= 2 && b.cycle % SOMBRA.manosCada === 0) {
        // Manos de sombra: brotan donde está Pepe (y a un lado), con aviso en el suelo.
        b.state = 'manos'; b.t = 0;
        b.hands = [0, b.phase >= 3 ? (pc < arenaW / 2 ? 64 : -64) : 0]
          .filter((dx, i) => i === 0 || dx)
          .map((dx) => ({ x: Math.max(2 * TILE, Math.min(arenaW - 2 * TILE, pc + dx)), y: feet, t: 0 }));
        g.events.push('manos');
      } else {
        b.state = 'aviso'; b.t = 0;
        b.target = { x: pc, y: feet }; // el picado cae donde estás: guíala al haz y apártate
        g.events.push('aviso');
      }
    }
  } else if (b.state === 'aviso') {
    // Se eleva y tiembla sobre el punto marcado.
    b.y -= 46 * DT;
    b.x += (b.target.x - bc) * Math.min(1, DT * 3);
    if (b.t >= (b.phase >= 3 ? SOMBRA.aviso3 : SOMBRA.aviso)) {
      b.state = 'picado'; b.t = 0;
      g.events.push('picado');
    }
  } else if (b.state === 'picado') {
    const dx = b.target.x - bc, dy = b.target.y - bFeet;
    const d = Math.hypot(dx, dy) || 1;
    const step = SOMBRA.picado * DT;
    if (d <= step) {
      b.x += dx; b.y += dy;
      // ¿Cayó dentro de un haz? Queda expuesta: a tocar la campana.
      const enHaz = g.psalmos && inBeamAt(g.psalmos, b.target.x, b.target.y);
      b.state = enHaz ? 'expuesta' : 'suelo';
      b.t = 0;
      g.shake = Math.max(g.shake, enHaz ? 0.18 : 0.3);
      g.events.push(enHaz ? 'expuesta' : 'bossland');
      if (enHaz) g.floats.push({ x: bc, y: b.y - 8, text: '¡EXPUESTA! ¡LA CAMPANA!', t: 1.8 });
    } else {
      b.x += (dx / d) * step; b.y += (dy / d) * step;
    }
  } else if (b.state === 'suelo') {
    if (b.t >= SOMBRA.suelo) { b.state = 'recupera'; b.t = 0; }
  } else if (b.state === 'expuesta') {
    if (b.t >= SOMBRA.expuesta) { b.state = 'recupera'; b.t = 0; }
  } else if (b.state === 'recupera') {
    const ty = Math.max(3 * TILE, feet - 168);
    b.y += (ty - bFeet) * Math.min(1, DT * 2.6);
    if (Math.abs(ty - bFeet) < 10 || b.t > 1.6) { b.state = 'copia'; b.t = 0; }
  } else if (b.state === 'manos') {
    let done = true;
    for (const hand of b.hands) {
      hand.t += DT;
      if (hand.t < SOMBRA.manosAviso + SOMBRA.manos) done = false;
      // La mano brota tras el aviso: si Pepe sigue encima, le hace daño (modo asistido respetado).
      if (hand.t >= SOMBRA.manosAviso && hand.t < SOMBRA.manosAviso + SOMBRA.manos) {
        const box = { x: hand.x - 11, y: hand.y - 44, w: 22, h: 44 };
        if (overlap(p, box)) hurt(g, hand.x);
      }
    }
    if (done) { b.hands = []; b.state = 'copia'; b.t = 0; }
  } else if (b.state === 'encoge') {
    // Se encoge hasta el tamaño de Pepe y se funde con él: final de paseo.
    const k = Math.min(1, b.t / SOMBRA.encoge);
    b.scale = 1 - k * 0.45;
    b.x += (pc - bc) * Math.min(1, DT * (0.8 + k * 2.4));
    b.y += (feet - bFeet) * Math.min(1, DT * (0.8 + k * 2.4));
    if (b.t >= SOMBRA.encoge) {
      b.alive = false; b.state = 'dead'; b.deadT = 0;
      g.score += 5000;
      g.events.push('bossdown');
      g.floats.push({ x: pc, y: p.y - 14, text: 'NADIE SE QUEDA SOLO EN LA ESQUINA', t: 2.6 });
      g.disco = { kind: 'vidriera', x: pc, y: feet - 14, taken: false };
    }
  }

  // Contacto: en picado o flotando hace daño (patrón de jefes); expuesta en la luz, no.
  // Pisarla rebota sin dañarla: a La Sombra no se le pega.
  if (b.alive && b.state !== 'encoge' && overlap(p, b)) {
    if (p.vy > 0 && prevBottom <= b.y + 10) {
      p.vy = -300; p.jumping = false;
      hitSombra(g, b);
    } else if (b.state !== 'expuesta') {
      hurt(g, bc);
    }
  }
}
