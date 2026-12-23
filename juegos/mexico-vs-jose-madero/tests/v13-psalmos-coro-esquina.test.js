// v13 · Mundo 4 «Psalmos», fases 3-4: 4-2 «El Coro» (sombra que empuja sin dañar y copia el
// micrófono, haces como refugio, puzle de la placa, Codependientes con furia y cadena,
// Chambelanes en formación sincronizada, ganchos en candelabros) y 4-3 «La Esquina» (La Sombra:
// no se le pega, guiarla a los haces, campana, 3 aperturas, encoge y se funde con Pepe).
// Registro completo: progreso de 3 niveles, pieza/traje/identidad al completar 4-3, Giallo
// sigue próximamente, historia con datos verificados una sola vez y temas chiptune propios.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { createGame, stepGame, defeat, hitBoss } from '../src/game/game.js';
import { TILE, SOMBRA } from '../src/game/constants.js';
import { WORLD_4 } from '../src/data/world4.js';
import { ERA_FACTS_W4, CHAPTERS_W4, LEVEL_CARDS_W4 } from '../src/data/psalmos-story.js';
import { PENSAMIENTOS, RECUERDOS } from '../src/data/historia.js';
import { WORLD_SCENES, SCENE_NAMES } from '../src/data/cinematicas.js';
import { createSave } from '../src/engine/save.js';
import { doorState, worldCleared, checkUnlocks, museumExhibits, identity, startLevelIndex } from '../src/game/progress.js';
import { renderMood } from '../src/audio/audio.js';
import { makePsalmosBot, makeSombraBot } from './bot.js';

const idle = { left: false, right: false, jump: false, mic: false, special: false };
const run = (g, n, btn = idle) => { for (let i = 0; i < n; i++) stepGame(g, btn); return g; };
const mem = () => { const m = {}; return { getItem: (k) => m[k] ?? null, setItem: (k, v) => { m[k] = v; } }; };
const [L41, L42, L43] = WORLD_4;

describe('sombra que empuja (4-2)', () => {
  const map = ['........................', '..P.....................', '########################'].join('\n');

  test('si te toca te empuja sin dañar: el peligro es caerte, no perder corazón', () => {
    const g = createGame(map, {}, { psalmos: 'empuja' });
    run(g, 50, { ...idle, right: true });   // corre y se para: su sombra le alcanza
    const x0 = g.player.x;
    let pushed = false;
    for (let i = 0; i < 120 && !pushed; i++) {
      stepGame(g, idle);
      if (g.events.includes('empujon')) pushed = true;
    }
    assert.ok(pushed, 'la sombra empujó a Pepe');
    assert.equal(g.hearts, 3, 'sin daño');
    assert.equal(g.hurts, 0);
    assert.ok(Math.abs(g.player.vx) > 100 || g.player.x !== x0, 'empujón físico de verdad');
  });

  test('copia también el micrófono con retraso, y el suyo empuja', () => {
    const g = createGame(map, {}, { psalmos: 'empuja' });
    run(g, 10, { ...idle, right: true });
    stepGame(g, { ...idle, mic: true });    // Pepe lanza el micro
    let shadowMic = false, shoved = false;
    for (let i = 0; i < 60 * 3; i++) {
      stepGame(g, idle);                    // Pepe quieto: el micro copiado le llega
      if (g.events.includes('sombraMic')) shadowMic = true;
      if (g.events.includes('empujon')) shoved = true;
    }
    assert.ok(shadowMic, 'la sombra copió el lanzamiento');
    assert.ok(shoved, 'el micrófono copiado empujó a Pepe');
    assert.equal(g.hearts, 3);
  });

  test('en 4-1 (aliada) no empuja ni copia el micrófono', () => {
    const g = createGame(map, {}, { psalmos: 'aliada' });
    run(g, 50, { ...idle, right: true });
    stepGame(g, { ...idle, mic: true });
    let events = [];
    for (let i = 0; i < 180; i++) { stepGame(g, idle); events.push(...g.events); }
    assert.ok(!events.includes('empujon') && !events.includes('sombraMic'));
  });

  test('el haz es refugio: dentro de la luz la sombra se disuelve y no empuja', () => {
    const beamMap = ['........................', '..P......vvvv...........', '########################'].join('\n');
    const g = createGame(beamMap, {}, { psalmos: 'empuja' });
    // Pepe corre al haz y se queda dentro; su rastro entra en la luz y se disuelve.
    for (let i = 0; i < 60 * 2 && g.player.x < 10 * TILE; i++) stepGame(g, { ...idle, right: true });
    let dissolved = false, pushed = false;
    for (let i = 0; i < 180; i++) {
      stepGame(g, idle);
      if (!g.psalmos.shadow.active) dissolved = true;
      if (g.events.includes('empujon')) pushed = true;
    }
    assert.ok(dissolved, 'la sombra se disolvió en el haz');
    assert.equal(pushed, false, 'a salvo en la luz');
  });

  test('puzle de la placa: dejarla en la placa, cruzar la reja y subir sin ella (haz tras la reja)', () => {
    const g = createGame(L42.map, {}, { psalmos: 'empuja' });
    assert.equal(g.psalmos.plates.length, 1);
    assert.equal(g.psalmos.gates.length, 1);
    assert.ok(g.psalmos.gates[0].plate, 'la reja tiene su placa');
    // Tras la reja (x24) hay un haz (x27-28) en el mismo piso: ahí se disuelve.
    const beamXs = g.level.beams.filter((b) => b.ty >= 29 && b.ty <= 35).map((b) => b.tx);
    assert.ok(beamXs.includes(27) && beamXs.includes(28), 'haz de refugio tras la reja');
  });
});

describe('Codependientes: furia y cadena (4-2)', () => {
  test('hay que vencer a los dos: el primero enfurece al otro, que corre tras Pepe', () => {
    const g = createGame('.P..........y................\n#############################', {}, { psalmos: 'empuja' });
    const e = g.enemies[0];
    run(g, 30);
    defeat(g, e);
    assert.equal(e.alive, true);
    assert.equal(e.furia, true);
    const x0 = e.x;
    run(g, 90); // pasado el aturdimiento, corre hacia Pepe (a la izquierda)
    assert.ok(e.x < x0 - 30, `persigue arrastrando la cadena: ${Math.round(x0)} -> ${Math.round(e.x)}`);
    defeat(g, e);
    assert.equal(e.alive, false, 'el segundo golpe vence a la pareja');
  });

  test('la cadena bloquea el micrófono lanzado entre ellos; por encima sí les da', () => {
    // Pepe un tile por debajo de su plataforma: el micro sale a la altura de la cadena.
    const rows = ['....................', '....................', '.............y......', '..P..........####...', '####################'].join('\n');
    const g = createGame(rows, {}, { psalmos: 'aliada' });
    const e = g.enemies[0];
    e.stun = 99; // quietos para apuntar (la cadena es lo que se prueba)
    g.player.x = e.x - 80; // pies en el suelo, un tile bajo la plataforma de ellos
    g.player.facing = 1;
    run(g, 5);
    stepGame(g, { ...idle, mic: true });
    let cadena = false;
    for (let i = 0; i < 40; i++) { stepGame(g, idle); if (g.events.includes('cadena')) cadena = true; }
    assert.ok(cadena, 'la cadena detuvo el micrófono');
    assert.equal(e.alive, true);
    assert.equal(e.furia, undefined, 'ni siquiera les rozó');
    // A su misma altura el micro va a la cabeza, por encima de la cadena.
    g.player.y = e.y + e.h - g.player.h;
    g.player.x = e.x - 70;
    run(g, 5);
    stepGame(g, { ...idle, mic: true });
    run(g, 40);
    assert.equal(e.furia, true, 'a la cabeza sí: cae el primero');
  });

  test('en furia la cadena ya no bloquea: el micro vence al que queda', () => {
    const g = createGame('.P..........y................\n#############################', {}, { psalmos: 'empuja' });
    const e = g.enemies[0];
    defeat(g, e);
    run(g, 10); // que pase el parón de impacto
    e.stun = 0; e.x = g.player.x + 70; e.vx = 0;
    g.player.facing = 1;
    stepGame(g, { ...idle, mic: true });
    run(g, 40);
    assert.equal(e.alive, false);
  });
});

describe('Chambelanes en formación (4-2)', () => {
  test('tres sincronizados: mismo giro a la vez y patrulla en formación', () => {
    const g = createGame(L42.map, {}, { psalmos: 'empuja' });
    const form = g.enemies.filter((e) => e.kind === 'chambelan');
    assert.equal(form.length, 3);
    let allSpin = false, allStep = false;
    for (let i = 0; i < 60 * 4; i++) {
      stepGame(g, idle);
      if (form.every((e) => e.spin)) allSpin = true;
      if (form.every((e) => !e.spin && Math.abs(e.vx) > 10)) allStep = true;
      // La formación se mantiene: nadie se aleja de su casa más que el tramo del vals.
      for (const e of form) assert.ok(Math.abs(e.x - e.home.x) <= 46, 'en formación');
    }
    assert.ok(allSpin, 'giran a la vez: la puerta rítmica se abre en el giro');
    assert.ok(allStep, 'y pisan a la vez');
  });
});

describe('nivel 4-2 «El Coro» (v13)', () => {
  test('mapa 40×56: ascenso franco, checkpoints por piso, gancho, piezas y cartas/púa', () => {
    const g = createGame(L42.map, {}, { psalmos: L42.psalmos });
    assert.equal(g.level.w, 40);
    assert.equal(g.level.h, 56);
    assert.ok(g.level.player.y > 53 * TILE, 'arranca abajo');
    assert.ok(g.level.goal.y < 5 * TILE, 'la puerta está arriba');
    assert.ok(g.level.checkpoints.length >= 5, 'checkpoint por piso');
    assert.ok(g.level.hooks.length >= 1, 'candelabro-gancho para el tramo largo');
    assert.deepEqual(g.enemies.map((e) => e.kind).sort(),
      ['camisa', 'camisa', 'camisa', 'chambelan', 'chambelan', 'chambelan', 'codependientes', 'codependientes', 'titular']);
    assert.equal(g.pieces.length, 4);
    assert.ok(g.items.filter((i) => i.kind === 'carta').length >= 3, 'cartas de ayuda');
    assert.ok(g.items.some((i) => i.kind === 'pua'), 'púa de guitarra');
    assert.ok(g.items.some((i) => i.kind === 'amp'), 'amplificador');
  });

  test('el bot lo completa subiendo, sin perder corazones', () => {
    const g = createGame(L42.map, {}, { psalmos: L42.psalmos });
    const bot = makePsalmosBot('4-2');
    for (let i = 0; i < 60 * 180 && g.status === 'play'; i++) stepGame(g, bot(g));
    assert.equal(g.status, 'won', `x=${Math.round(g.player.x)} pies=${Math.round(g.player.y + g.player.h)}`);
    assert.equal(g.hearts, 3);
    assert.ok(g.pieces.filter((p) => p.taken).length >= 3, 'y recoge casi todas las piezas');
  });

  test('caer en el ascenso regresa al checkpoint sin perder corazón', () => {
    const g = createGame(L42.map, {}, { psalmos: 'empuja' });
    const c = g.level.checkpoints[2];
    g.player.x = c.x - g.player.w / 2; g.player.y = c.y - g.player.h;
    run(g, 2);
    assert.equal(g.checkpoint.y, c.y);
    g.player.y = g.level.h * TILE + 80; // fuera de la catedral
    run(g, 3);
    assert.equal(g.hearts, 3);
    assert.ok(Math.abs(g.player.y + g.player.h - c.y) < 4, 'de vuelta en su piso');
  });
});

describe('jefa La Sombra (4-3 «La Esquina»)', () => {
  const arena = () => createGame(L43.map, {}, { psalmos: L43.psalmos });
  const skipIntro = (g) => { for (let i = 0; i < 60 * 6 && g.intro; i++) stepGame(g, { ...idle, jump: i % 2 === 0 }); };

  test('arena vertical 30×28 con figura fetal, vidriera, campanas y haces dormidos', () => {
    const g = arena();
    assert.equal(g.level.w, 30);
    assert.equal(g.level.h, 28);
    assert.ok(g.psalmos.fetal, 'la figura fetal en la esquina');
    assert.equal(g.psalmos.bells.length, 2, 'campanas en las repisas');
    assert.equal(g.psalmos.dormant.length, 2, 'haces dormidos que se encienden por apertura');
    assert.equal(g.boss.kind, 'sombra');
    assert.equal(g.psalmos.shadow.active, false, 'sin sombra seguidora: ella es La Sombra');
    assert.equal(g.pieces.length, 1);
  });

  test('cinemática de entrada saltable; después copia a Pepe', () => {
    const g = arena();
    assert.ok(g.intro, 'empieza con su cinemática');
    skipIntro(g);
    assert.equal(g.intro, null, 'saltable con A');
    assert.equal(g.boss.state, 'copia');
    // Copia los desplazamientos a gran escala: si Pepe va a la izquierda, ella también.
    const x0 = g.boss.x;
    run(g, 60, { ...idle, left: true });
    assert.ok(g.boss.x < x0 - 10, 'le copia hacia la izquierda');
  });

  test('a La Sombra no se le pega: ni micrófono, ni pisotón, ni Solo la dañan', () => {
    const g = arena();
    skipIntro(g);
    const b = g.boss;
    assert.equal(hitBoss(g, b), false);
    assert.equal(hitBoss(g, b, true), false, 'ni con el Solo de guitarra');
    assert.equal(b.aperturas, 0);
    assert.equal(b.alive, true);
    // Pisotón: rebota sin dañarla.
    g.player.x = b.x + b.w / 2 - g.player.w / 2;
    g.player.y = b.y - g.player.h - 2;
    g.player.vy = 200;
    stepGame(g, idle);
    assert.ok(g.player.vy < 0, 'rebota');
    assert.equal(b.aperturas, 0);
  });

  test('guiarla al haz: el picado en la luz la deja expuesta y la campana abre más luz', () => {
    const g = arena();
    skipIntro(g);
    const b = g.boss, p = g.player;
    // Pepe se pone en el haz izquierdo y se aparta cuando el picado está marcado.
    p.x = 7.5 * TILE - p.w / 2; p.y = 26 * TILE - p.h; p.vx = 0; p.vy = 0;
    let exposed = false;
    for (let i = 0; i < 60 * 12 && !exposed; i++) {
      const btn = b.state === 'aviso' || b.state === 'picado' ? { ...idle, right: true } : idle;
      stepGame(g, btn);
      if (b.state === 'expuesta') exposed = true;
    }
    assert.ok(exposed, 'cayó en el haz y quedó expuesta');
    // Campana sin exposición no abre luz; expuesta, sí (y enciende un haz dormido).
    const bell = g.psalmos.bells[0];
    p.x = 5 * TILE - p.w / 2; p.y = 21 * TILE - p.h; p.facing = -1; p.vx = 0; p.vy = 0;
    stepGame(g, { ...idle, mic: true });
    run(g, 30);
    assert.equal(b.aperturas, 1, 'primera apertura');
    assert.ok(g.psalmos.dormant[0].on, 'se encendió el primer haz dormido');
  });

  test('la campana sin exposición no abre luz', () => {
    const g = arena();
    skipIntro(g);
    const b = g.boss, p = g.player;
    p.x = 5 * TILE - p.w / 2; p.y = 21 * TILE - p.h; p.facing = -1; p.vx = 0; p.vy = 0;
    stepGame(g, { ...idle, mic: true });
    run(g, 30);
    assert.equal(b.aperturas, 0);
  });

  test('manos de sombra: dañan si te quedas encima; el modo asistido se respeta', () => {
    const g = createGame(L43.map, {}, { psalmos: 'jefe', assist: true });
    skipIntro(g);
    const b = g.boss, p = g.player;
    b.phase = 2; b.cycle = 1; b.state = 'copia'; b.t = 99; // siguiente ataque: manos
    p.x = 15 * TILE - p.w / 2; p.y = 26 * TILE - p.h; p.vx = 0; p.vy = 0;
    let manos = false;
    for (let i = 0; i < 60 * 4; i++) {
      stepGame(g, idle); // quieto sobre la marca
      if (b.state === 'manos') manos = true;
    }
    assert.ok(manos, 'brotaron las manos');
    assert.ok(g.hurts > 0, 'le tocaron');
    assert.equal(g.hearts, 3, 'asistido: no pierde corazones');
  });

  test('el bot la guía a la luz 3 veces: se encoge, se funde y cae la pieza Vidriera', () => {
    const g = arena();
    const bot = makeSombraBot();
    let sawEncoge = false;
    for (let i = 0; i < 60 * 180 && g.status === 'play'; i++) {
      stepGame(g, bot(g));
      if (g.boss.state === 'encoge') sawEncoge = true;
    }
    assert.equal(g.status, 'won', `estado=${g.boss.state} aperturas=${g.boss.aperturas}`);
    assert.ok(sawEncoge, 'se encogió hasta fundirse con Pepe');
    assert.equal(g.boss.aperturas, SOMBRA.aperturas);
    assert.equal(g.disco.kind, 'vidriera');
    assert.equal(g.disco.taken, true, 'recogió la pieza Vidriera');
    assert.ok(g.hearts >= 1);
  });
});

describe('registro completo de Psalmos (v13)', () => {
  test('progreso: 4-1 provisional conservado, continúa en 4-2; completo tras 4-3', () => {
    const s = createSave(mem());
    s.data.worlds.alba = { cleared: ['3-1', '3-2', '3-3'], best: {} };
    s.data.worlds.psalmos = { cleared: ['4-1'], best: {} }; // del provisional de la fase 1
    assert.equal(startLevelIndex(s, 'psalmos', WORLD_4), 1, 'continúa en 4-2');
    assert.equal(worldCleared(s, 'psalmos'), false);
    assert.equal(identity(s), 1, 'solo Alba cuenta todavía');
    s.data.worlds.psalmos.cleared.push('4-2', '4-3');
    assert.equal(worldCleared(s, 'psalmos'), true);
    assert.equal(identity(s), 2, 'identidad al completar 4-3');
    assert.equal(doorState(s, 'giallo'), 'soon', 'Giallo sigue próximamente');
  });

  test('pieza Vidriera y traje azul solo al completar el mundo (4-3)', () => {
    const s = createSave(mem());
    s.data.worlds.psalmos = { cleared: ['4-1', '4-2'], best: {} };
    assert.equal(museumExhibits(s).find((e) => e.kind === 'vidriera').unlocked, false);
    assert.deepEqual(checkUnlocks(s, { world: 'psalmos', levelId: '4-2', worldDone: false }), []);
    s.data.worlds.psalmos.cleared.push('4-3');
    assert.equal(museumExhibits(s).find((e) => e.kind === 'vidriera').unlocked, true);
    assert.deepEqual(checkUnlocks(s, { world: 'psalmos', levelId: '4-3', worldDone: true }), ['psalmos']);
  });

  test('historia completa por nivel: capítulos, tarjetas y datos verificados una sola vez', () => {
    for (const id of ['4-1', '4-2', '4-3']) {
      assert.ok(CHAPTERS_W4[id]?.lines.length >= 4, `capítulo ${id}`);
      assert.ok(LEVEL_CARDS_W4[id]?.facts.length >= 1, `tarjeta ${id}`);
    }
    const ids = [
      ...Object.values(CHAPTERS_W4).flatMap((c) => c.uses ?? []),
      ...ERA_FACTS_W4.map((f) => f.id),
      ...Object.values(LEVEL_CARDS_W4).flatMap((c) => c.facts.map((f) => f.id)),
    ];
    assert.deepEqual([...ids].sort(), ['P1', 'P2', 'P3', 'P4', 'P5', 'P6'], 'seis datos, ni uno inventado');
    for (const f of [...ERA_FACTS_W4, ...Object.values(LEVEL_CARDS_W4).flatMap((c) => c.facts)]) {
      assert.ok(f.source?.length > 3, f.id);
    }
    assert.ok(RECUERDOS.psalmos.year === 2019);
    const checkpoints = WORLD_4.reduce((n, l) => n + createGame(l.map, {}, { psalmos: l.psalmos }).level.checkpoints.length, 0);
    assert.ok(PENSAMIENTOS.psalmos.length >= checkpoints, 'un pensamiento por checkpoint del mundo');
  });

  test('escenas de entrada y salida del mundo, ficción marcada y dibujables', () => {
    for (const part of ['intro', 'outro']) {
      const ps = WORLD_SCENES.psalmos[part];
      assert.equal(ps.length, 2, part);
      for (const p of ps) {
        assert.ok(SCENE_NAMES.includes(p.scene), p.scene);
        assert.equal(p.kind, 'ficcion');
        for (const l of p.lines) assert.ok(l.length <= 44, l);
      }
    }
  });

  test('piezas del mundo dentro del patrón (12-13) y temas chiptune propios', () => {
    const total = WORLD_4.reduce((n, l) => n + (l.map.match(/\*/g) || []).length, 0);
    assert.ok(total >= 12 && total <= 13, `piezas: ${total}`);
    for (const mood of ['psalmos', 'psalmos-jefe']) {
      const a = renderMood(mood, 8000), b = renderMood(mood, 8000);
      assert.ok(a.length > 8000 * 8, `${mood}: bucle largo`);
      assert.deepEqual([...a.slice(0, 64)], [...b.slice(0, 64)], `${mood}: determinista`);
      assert.ok(Math.max(...a.map(Math.abs)) > 0.1, `${mood}: suena`);
      assert.notDeepEqual([...a.slice(0, 64)], [...renderMood('base', 8000).slice(0, 64)], `${mood}: distinto del tema base`);
    }
  });
});
