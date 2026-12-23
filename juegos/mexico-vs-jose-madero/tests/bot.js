import { TILE, MIC } from '../src/game/constants.js';

// Bot sencillo: corre a la derecha, salta obstáculos, huecos y enemigos, y lanza el micro a los ganchos.
export function bot(g) {
  const p = g.player, L = g.level;
  const ahead = p.x + p.w + 6, feet = p.y + p.h;
  const tx = Math.floor(ahead / TILE), tyFeet = Math.floor((feet - 1) / TILE);
  const wall = L.tileAt(tx, tyFeet) === '#' || L.tileAt(tx, tyFeet - 1) === '#';
  const gap = p.onGround && !['#', '='].includes(L.tileAt(Math.floor((p.x + p.w + 14) / TILE), tyFeet + 1));
  const spike = L.tileAt(Math.floor((p.x + p.w + 18) / TILE), tyFeet) === '^';
  const foe = g.enemies.some((e) => e.alive && e.x + e.w > p.x && e.x - p.x < 52 && Math.abs(e.y + e.h - feet) < 24);
  const hy = p.y + p.h - MIC.handY;
  const hook = g.level.hooks.find((h) => h.x > p.x && Math.hypot(h.x - p.x, h.y - hy) < MIC.range - 4 && Math.abs(h.y - hy) < MIC.aimY);
  const hand = { x: p.x + p.w / 2 + MIC.handX, y: p.y + p.h - MIC.handY };
  const target = g.enemies.find((e) => e.alive && e.x > hand.x - 4 && e.x - hand.x < MIC.range - 8 && hand.y >= e.y - 2 && hand.y <= e.y + e.h);
  // Hombre anfibio que avisa o salta justo delante: esperar a que vuelva al agua.
  const frog = g.enemies.some((e) => e.alive && e.kind === 'anfibio' && (e.state === 'warn' || e.state === 'jump') && e.x + e.w > p.x - 8 && e.x - (p.x + p.w) < 70);
  if (frog && p.onGround) return { left: false, right: false, jump: false, mic: !!target && g.mic.phase === 'idle' && g.frame % 2 === 0 };
  const jumpNow = p.onGround && (wall || gap || spike);
  const fire = g.mic.phase === 'idle' && ((!p.onGround && !!hook) || !!target);
  // Con la Ovación llena y enemigos cerca, el Solo de guitarra (como haría un jugador).
  const solo = g.ovacion >= 100 && foe && g.frame % 2 === 0;
  return { left: false, right: !target || g.mic.phase !== 'idle', jump: jumpNow || (!p.onGround && p.vy < 0) || (p.onGround && foe && !target), mic: fire && g.frame % 2 === 0, special: solo };
}

// Bot de jefe: guarda distancia, salta el rayo bajo, aguanta en el suelo con el alto
// y se acerca a golpear con el micrófono cuando el lente queda expuesto.
export function bossBot(g) {
  const p = g.player, b = g.boss;
  const btn = { left: false, right: false, jump: false, mic: false, special: false };
  if (!b || !b.alive) {
    if (g.disco) { const dx = g.disco.x - (p.x + p.w / 2); btn.right = dx > 2; btn.left = dx < -2; }
    return btn;
  }
  const pc = p.x + p.w / 2, bc = b.x + b.w / 2, dx = bc - pc, dist = Math.abs(dx) - b.w / 2;
  const toward = dx > 0 ? 'right' : 'left', away = dx > 0 ? 'left' : 'right';
  if (g.ovacion >= 100 && g.frame % 2 === 0) btn.special = true;
  if (b.state === 'exposed') {
    if (dist > MIC.range - 24) btn[toward] = true;
    else if (Math.sign(dx) !== p.facing) btn[toward] = true;
    else btn.mic = g.mic.phase === 'idle' && g.frame % 2 === 0;
  } else if (b.state === 'charge' || b.state === 'beam') {
    const low = b.beamKind === 'low';
    if (low && ((b.state === 'charge' && b.t > 0.74) || b.state === 'beam')) btn.jump = p.onGround ? b.state === 'charge' : p.vy < 0;
  } else if (dist < 70) {
    // Que no nos arrincone: si hay pared detrás, saltamos por encima.
    btn[away] = true;
    const wallBehind = away === 'left' ? p.x < 2 * TILE + 4 : p.x + p.w > (g.level.w - 2) * TILE - 4;
    if (wallBehind) { btn[away] = false; btn[toward] = true; btn.jump = p.onGround || p.vy < 0; }
  }
  return btn;
}

// Bot del Enmascarado (v8.1): esquiva cada ataque y golpea con el micrófono en las ventanas.
const VULN = new Set(['stun', 'landed', 'recover', 'clawRecover', 'summon']);
export function maskBot(g) {
  const p = g.player, b = g.boss;
  const btn = { left: false, right: false, jump: false, mic: false, special: false };
  const pc = p.x + p.w / 2, feet = p.y + p.h;
  if (!b || !b.alive) {
    if (g.disco) { const dx = g.disco.x - pc; btn.right = dx > 2; btn.left = dx < -2; }
    return btn;
  }
  const W = g.level.w * TILE, mid = W / 2;
  const bc = b.x + b.w / 2, dx = bc - pc, gap = Math.abs(dx) - (b.w + p.w) / 2;
  const toward = dx > 0 ? 'right' : 'left', away = dx > 0 ? 'left' : 'right';
  const keepJumping = !p.onGround && p.vy < 0;
  if (g.ovacion >= 100 && g.frame % 2 === 0) btn.special = true;
  // Lo que viene volando (ondas y máscaras): saltar cuando está a punto de llegar.
  let danger = false;
  for (const s of g.shots) {
    const sx = s.x + s.w / 2, coming = Math.sign(s.vx) === Math.sign(pc - sx), dist = Math.abs(sx - pc);
    if (!coming || dist > 90) continue;
    danger = true;
    // Máscara a la altura de la mano y a tiro: se rompe con el micrófono. Si no, se salta.
    const handY = feet - 29;
    if (s.kind === 'mask' && Math.abs(s.y + s.h / 2 - handY) < 14 && dist < 70 && Math.sign(sx - pc) === p.facing && g.mic.phase === 'idle') btn.mic = g.frame % 2 === 0;
    else if (dist / Math.max(1, Math.abs(s.vx)) < 0.22 && s.y + s.h > p.y && s.y < feet && p.onGround) btn.jump = true;
  }
  if (danger && !btn.jump && !btn.mic) {
    // Mirar hacia lo que viene, para poder romperlo.
    const s = g.shots.find((x) => x.kind === 'mask');
    if (s && Math.sign(s.x - pc) !== p.facing && p.onGround) btn[s.x > pc ? 'right' : 'left'] = true;
  }
  // Invitados que ha llamado: micrófono si están a tiro.
  const hand = { x: pc + p.facing * 18, y: feet - 29 };
  const guest = g.enemies.find((e) => e.alive && Math.abs(e.x + e.w / 2 - pc) < 80 && hand.y >= e.y - 2 && hand.y <= e.y + e.h);
  if (danger) {
    // (primero esquivar lo que viene volando)
  } else if (VULN.has(b.state) && !b.hitThisWindow) {
    if (gap > 46) btn[toward] = true;
    else if (Math.sign(dx) !== p.facing) btn[toward] = true;
    else btn.mic = g.mic.phase === 'idle' && g.frame % 2 === 0;
  } else if (b.state === 'dash' || b.state === 'redash') {
    const coming = Math.sign(b.vx) === -Math.sign(dx);
    if (coming && gap / Math.max(1, Math.abs(b.vx)) < 0.2 && gap > 0 && p.onGround) btn.jump = true;
  } else if (b.state === 'crouch' || b.state === 'leap') {
    // Cae donde estaba Pepe: huir hacia el lado contrario al jefe; contra la pared, pasar por debajo.
    const wallBehind = away === 'left' ? pc < 4 * TILE : pc > W - 4 * TILE;
    btn[wallBehind ? toward : away] = true;
  } else if (b.state === 'fade' || b.state === 'claw') {
    // Reaparece detrás: seguir hacia delante (hacia donde mira Pepe), salvo que haya pared.
    const dir = p.facing > 0 ? 'right' : 'left';
    const wall = p.facing > 0 ? pc > W - 3 * TILE : pc < 3 * TILE;
    btn[wall ? (p.facing > 0 ? 'left' : 'right') : dir] = true;
  } else if (guest && Math.sign(guest.x - pc) === p.facing) {
    btn.mic = g.mic.phase === 'idle' && g.frame % 2 === 0;
  } else if (gap < 60) {
    btn[away] = true;
    const wallBehind = away === 'left' ? p.x < 2 * TILE + 4 : p.x + p.w > W - 2 * TILE - 4;
    if (wallBehind) { btn[away] = false; btn[toward] = true; btn.jump = p.onGround; }
  } else if (Math.abs(mid - pc) > 40) btn[mid > pc ? 'right' : 'left'] = true;
  if (keepJumping) btn.jump = true;
  return btn;
}

// v10 · Bot de Alba (paseo): camina, salta huecos y muros, se sube a la Maldita Rueda cuando hay que pasar por arriba,
// esquiva los recuerdos del jefe (el rayo alto se deja pasar por encima) y camina contra el viento.
import { cabinTops } from '../src/game/alba.js';
export function albaBot(g) {
  const p = g.player, L = g.level, A = g.alba, pc = p.x + p.w / 2, feet = p.y + p.h;
  const btn = { left: false, right: true, jump: false, mic: false, special: false };
  const tyFeet = Math.floor((feet - 1) / TILE);
  const wallAt = (dx) => { const tx = Math.floor((pc + dx) / TILE); return L.tileAt(tx, tyFeet) === '#' || L.tileAt(tx, tyFeet - 1) === '#'; };
  // ¿Hay que subir por la noria? (muro alto delante y una noria cerca)
  const w = A.wheels.find((wh) => pc > wh.cx - 140 && pc < wh.cx + wh.r + 64);
  // Muro alto delante (más alto que un salto): se pasa por arriba, en la noria.
  const tallWall = !!w && [16, 32, 48, 64, 80, 96, 112].some((dx) => { const tx = Math.floor((pc + dx) / TILE); return L.tileAt(tx, tyFeet) === '#' && L.tileAt(tx, tyFeet - 3) === '#'; });
  if (A.ride && w) {
    const t = cabinTops(w)[A.ride.k];
    const out = t.x > w.cx + 18 && t.y < w.cy + 12 && w.dir > 0;
    return { ...btn, right: out, jump: out };
  }
  if (w && (tallWall || (A.boss && A.boss.phase === 2)) && p.onGround) {
    const dx = w.cx - pc;
    if (Math.abs(dx) > 4) return { ...btn, right: dx > 0, left: dx < 0 };
    // Saltar cuando una cabina de abajo llega por la derecha (abajo giran hacia la izquierda; al revés, al contrario).
    const cab = cabinTops(w).find((t) => (t.x - pc) * w.dir >= 2 && (t.x - pc) * w.dir <= 18 && t.y > feet - 62 && t.y < feet - 28);
    return { ...btn, right: false, jump: !!cab };
  }
  // En el aire subiendo a una cabina (salto bajo, junto al centro de la noria): sin moverse de lado.
  if (!p.onGround && w && Math.abs(pc - w.cx) < 30 && feet > w.cy) return { ...btn, right: false, jump: p.vy < 0 };
  if (!p.onGround) return { ...btn, jump: p.vy < 0 };
  const gap = !['#', '='].includes(L.tileAt(Math.floor((p.x + p.w + 14) / TILE), tyFeet + 1));
  let jump = wallAt(p.w / 2 + 6) || gap;
  // Recuerdos del jefe: saltar lo que viene a ras de suelo; el rayo alto se deja pasar.
  for (const s of A.boss?.shots ?? []) {
    const d = s.x - (p.x + p.w);
    if (d > 0 && d < 40 && s.kind !== 'rayoAlto' && s.y + s.h > p.y + 8) jump = true;
  }
  return { ...btn, jump };
}

// v12/v13 · Bot de Psalmos: sigue la ruta de pisos del nivel (puntos sobre cada plataforma),
// salta los peldaños, dispara el micro a quien se cruce (y se gira si la furia le viene por
// detrás), se cuelga de los candelabros-gancho y espera en cada reja cerrada a que su sombra
// llegue a la placa. Si se cae a un piso anterior, retrocede al punto que le toca.
export const PSALMOS_ROUTES = {
  '4-1': [
    [10, 40], [20, 40], [35, 40], [41, 40], [45, 40], [52, 40], [52, 37], [48, 34], [43, 31],
    [32, 31], [21, 31], [17, 31], [10, 28], [7, 25], [13, 22], [30, 22], [48, 22], [48, 19],
    [50, 16], [43, 13], [28, 13], [20, 10], [15, 7], [9, 4], [6, 4],
  ],
  '4-2': [
    [10, 54], [19, 54], [25, 54], [35, 51], [32, 48], [27, 45], [18, 45], [6, 45], [3, 42],
    [7, 39], [12, 36], [19, 36], [27, 36], [35, 33], [32, 30], [27, 27], [20, 27], [16, 27],
    [12, 27], [6, 27], [3, 24], [7, 21], [12, 18], [19, 18], [27, 18], [35, 15], [23, 9],
    [16, 9], [11, 6], [5, 4],
  ],
};
export function makePsalmosBot(levelId = '4-1') {
  const route = PSALMOS_ROUTES[levelId].map(([tx, ty]) => ({ x: tx * TILE + TILE / 2, y: ty * TILE }));
  let i = 0;
  return (g) => {
    // Atrapado por la camisa: alternar ◀ ▶ como un humano (cada 4 frames).
    if (g.captura) {
      const left = Math.floor(g.frame / 4) % 2 === 0;
      return { left, right: !left, jump: false, mic: false, special: false };
    }
    const p = g.player, pc = p.x + p.w / 2, feet = p.y + p.h;
    const btn = { left: false, right: false, jump: false, mic: false, special: false };
    while (i < route.length - 1 && p.onGround && Math.abs(route[i].x - pc) < 14 && Math.abs(route[i].y - feet) < 18) i++;
    // Caída a un piso anterior (por debajo del punto anterior de la ruta, no una subida
    // legítima a un punto alto): volver al primer punto que queda a la altura de Pepe.
    if (p.onGround && i > 0 && feet > route[i - 1].y + 40 && route[i].y < feet - 64) {
      let back = -1;
      for (let k = i; k >= 0; k--) if (Math.abs(route[k].y - feet) < 18) { back = k; break; }
      if (back >= 0 && back < i) i = back;
    }
    const target = route[i], dx = target.x - pc, dy = target.y - feet;
    // Reja cerrada justo delante: esperar a la sombra (ella viene pisando la placa).
    const gateAhead = g.psalmos?.gates.some((gate) => !gate.open
      && gate.tiles.some(({ tx, ty }) => Math.abs(tx * TILE + 8 - pc) < 30 && Math.abs((ty + 1) * TILE - feet) < 20));
    const hand = { x: pc + p.facing * MIC.handX, y: feet - MIC.handY };
    const foe = g.enemies.find((e) => e.alive && Math.sign(e.x + e.w / 2 - pc) === p.facing
      && Math.abs(e.x + e.w / 2 - hand.x) < MIC.range - 8 && hand.y >= e.y - 2 && hand.y <= e.y + e.h);
    if (foe && g.mic.phase === 'idle') btn.mic = g.frame % 2 === 0;
    // La furia de los Codependientes viene por detrás: girarse y vencer al que queda.
    const furia = g.enemies.find((e) => e.alive && e.furia && Math.abs(e.x + e.w / 2 - pc) < 96
      && Math.abs(e.y + e.h - feet) < 40);
    if (furia && p.onGround && !foe) {
      const dir = Math.sign(furia.x + furia.w / 2 - pc) || 1;
      if (dir !== p.facing) { btn[dir > 0 ? 'right' : 'left'] = true; return btn; }
      if (Math.abs(furia.x + furia.w / 2 - pc) > 34) btn[dir > 0 ? 'right' : 'left'] = true;
      if (g.mic.phase === 'idle') btn.mic = g.frame % 2 === 0;
      return btn;
    }
    if (gateAhead && Math.abs(dx) > 14 && p.onGround && !foe) return btn;
    if (Math.abs(dx) > 6) btn[dx > 0 ? 'right' : 'left'] = true;
    const tyFeet = Math.floor((feet - 1) / TILE);
    const aheadTx = Math.floor((pc + Math.sign(dx || 1) * (p.w / 2 + 6)) / TILE);
    const wall = g.level.tileAt(aheadTx, tyFeet) === '#' || g.level.tileAt(aheadTx, tyFeet - 1) === '#';
    const gap = p.onGround && Math.abs(dx) > 20
      && !['#', '='].includes(g.level.tileAt(Math.floor((pc + Math.sign(dx) * 22) / TILE), tyFeet + 1));
    if (p.onGround && ((dy < -20 && Math.abs(dx) < 72) || wall || gap)) btn.jump = true;
    if (!p.onGround && p.vy < 0) btn.jump = true;
    // Candelabro-gancho a tiro en el aire, camino del punto destino: colgarse.
    if (!p.onGround && g.mic.phase === 'idle' && dy < -10) {
      const hook = g.level.hooks.find((h) => Math.sign(h.x - pc) === Math.sign(dx || 1)
        && Math.hypot(h.x - hand.x, h.y - hand.y) < MIC.range - 2 && Math.abs(h.y - hand.y) <= MIC.aimY);
      if (hook && Math.sign(hook.x - pc) === p.facing) btn.mic = g.frame % 2 === 0;
    }
    // Freno en el aire: sobre el banco destino, soltar y corregir para no pasarse de largo.
    if (!p.onGround && dy < -10 && Math.abs(dx) < 12 && Math.abs(p.vx) > 40) {
      btn.left = p.vx > 0; btn.right = p.vx < 0;
    }
    return btn;
  };
}

// v13 · Bot de La Sombra (4-3): se pone en un haz, se aparta cuando el picado está marcado,
// y con ella expuesta sube a la repisa y toca la campana con el micrófono. Esquiva las manos
// de sombra y, tras la fusión, recoge la pieza Vidriera.
export function makeSombraBot() {
  const beamX = [7.5 * TILE, 21.5 * TILE];       // centros de los haces del suelo
  const safeX = [11.5 * TILE, 17.5 * TILE];      // fuera del haz, lejos del picado
  const bellRoute = [
    [{ x: 9.5 * TILE, y: 24 * TILE }, { x: 5 * TILE, y: 21 * TILE }],
    [{ x: 20.5 * TILE, y: 24 * TILE }, { x: 25 * TILE, y: 21 * TILE }],
  ];
  let side = 0, bellStep = 0, wasExpuesta = false;
  return (g) => {
    const p = g.player, pc = p.x + p.w / 2, feet = p.y + p.h;
    const btn = { left: false, right: false, jump: false, mic: false, special: false };
    const goTo = (x, y = null) => {
      const dx = x - pc;
      if (Math.abs(dx) > 5) btn[dx > 0 ? 'right' : 'left'] = true;
      const tyFeet = Math.floor((feet - 1) / TILE);
      const aheadTx = Math.floor((pc + Math.sign(dx || 1) * (p.w / 2 + 6)) / TILE);
      const wall = g.level.tileAt(aheadTx, tyFeet) === '#' || g.level.tileAt(aheadTx, tyFeet - 1) === '#';
      if (p.onGround && (wall || (y !== null && y < feet - 20 && Math.abs(dx) < 64))) btn.jump = true;
      if (!p.onGround && p.vy < 0) btn.jump = true;
      return Math.abs(dx) <= 8 && (y === null || Math.abs(y - feet) < 18);
    };
    if (g.intro) { btn.jump = g.intro.t > 0.6 && g.frame % 2 === 0; return btn; } // saltar la cinemática
    const b = g.boss;
    if (!b || !b.alive) {
      if (g.disco && !g.disco.taken) goTo(g.disco.x);
      return btn;
    }
    if (b.state === 'expuesta') {
      if (!wasExpuesta) { wasExpuesta = true; bellStep = 0; }
      const route = bellRoute[side];
      if (bellStep < route.length) {
        if (goTo(route[bellStep].x, route[bellStep].y) && p.onGround) bellStep++;
      } else {
        // De cara a la campana: micrófono.
        const bell = g.psalmos.bells[side];
        const dir = Math.sign(bell.x - pc) || 1;
        if (dir !== p.facing) btn[dir > 0 ? 'right' : 'left'] = true;
        else if (g.mic.phase === 'idle') btn.mic = g.frame % 2 === 0;
      }
      return btn;
    }
    wasExpuesta = false;
    if (b.state === 'aviso' || b.state === 'picado' || b.state === 'suelo') {
      goTo(safeX[side]); // apartarse del punto marcado
      return btn;
    }
    if (b.state === 'manos') {
      const hand = (b.hands ?? []).find((h) => Math.abs(h.x - pc) < 56);
      if (hand) goTo(pc + (pc < hand.x ? -72 : 72));
      return btn;
    }
    if (b.state === 'encoge') { goTo(b.x + b.w / 2); return btn; }
    // copia / recupera: bajar al suelo y ponerse en el haz (alternando lado por apertura).
    side = b.aperturas % 2;
    if (feet < 26 * TILE - 4) { goTo(15 * TILE); return btn; } // bajar de la repisa al centro
    goTo(beamX[side]);
    return btn;
  };
}
