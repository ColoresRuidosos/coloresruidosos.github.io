// v12 · Mundo 4 «Psalmos», fase 1: cámara Y, sombra aliada con placas/rejas/haces, caídas sin
// castigo, Chambelán en solitario, nivel 4-1 «La Nave» completable con bot y registro del mundo
// (completo desde v13: 4-1, 4-2 y 4-3; ver tests/v13-psalmos-coro-esquina.test.js).
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { createCamera, stepCamera, followCameraY } from '../src/engine/camera.js';
import { createGame, stepGame, defeat } from '../src/game/game.js';
import { TILE, H, PSALMOS } from '../src/game/constants.js';
import { WORLD_4 } from '../src/data/world4.js';
import { ERA_FACTS_W4, CHAPTERS_W4, LEVEL_CARDS_W4 } from '../src/data/psalmos-story.js';
import { PENSAMIENTOS, RECUERDOS } from '../src/data/historia.js';
import { createSave } from '../src/engine/save.js';
import { doorState, worldCleared, checkUnlocks, museumExhibits, costumeFor } from '../src/game/progress.js';
import { makePsalmosBot } from './bot.js';
import { drawPsalmosWorld } from '../src/render/draw-psalmos.js';
import { PSALMOS_META } from '../src/data/psalmos-atlas.js';

const idle = { left: false, right: false, jump: false, mic: false, special: false };
const run = (g, n, btn = idle) => { for (let i = 0; i < n; i++) stepGame(g, btn); return g; };
const mem = () => { const m = {}; return { getItem: (k) => m[k] ?? null, setItem: (k, v) => { m[k] = v; } }; };

describe('cámara Y (v12)', () => {
  test('niveles de 14 tiles: camY siempre 0 (compatibilidad total)', () => {
    const cam = createCamera(500, 4000, 1, 112, 14 * TILE);
    assert.equal(cam.y, 0);
    for (const y of [0, 60, 112, 200, 224]) { stepCamera(cam, 500, 4000, 1, y, 14 * TILE); assert.equal(cam.y, 0); }
    assert.equal(followCameraY(200, H), 0);
  });

  test('nivel alto: se coloca al cargar y se queda en los bordes (clamp a levelHeight-H)', () => {
    const levelH = 42 * TILE;
    assert.equal(createCamera(100, 960, 1, 620, levelH).y, levelH - H, 'abajo del todo');
    assert.equal(createCamera(100, 960, 1, 40, levelH).y, 0, 'arriba del todo');
    const cam = createCamera(100, 960, 1, 620, levelH);
    for (let i = 0; i < 600; i++) stepCamera(cam, 100, 960, 1, 620 - i, levelH);
    assert.equal(cam.y, 0, 'subiendo hasta la vidriera, la cámara llega al techo y no pasa');
  });

  test('zona muerta vertical: saltos y peldaños cortos no mueven la cámara', () => {
    const cam = createCamera(100, 960, 1, 400, 42 * TILE);
    const y0 = cam.y;
    for (const y of [380, 420, 400, 365, 415]) stepCamera(cam, 100, 960, 1, y, 42 * TILE);
    assert.equal(cam.y, y0);
    // Salir de la banda por arriba: la cámara sube con Pepe sin quedarse atrás.
    let y = 400;
    for (let i = 0; i < 120; i++) { y -= 2; stepCamera(cam, 100, 960, 1, y, 42 * TILE); }
    assert.ok(y - cam.y >= H * 0.3 && y - cam.y <= H * 0.45, `Pepe en pantalla: ${y - cam.y}`);
  });

  test('respawn lejano: encuadre directo, sin barrer el nivel', () => {
    const cam = createCamera(100, 960, 1, 620, 42 * TILE);
    stepCamera(cam, 100, 960, 1, 120, 42 * TILE);
    assert.ok(Math.abs(cam.y - followCameraY(120, 42 * TILE)) <= H * 0.2, `camY=${cam.y}`);
  });
});

describe('sombra aliada (v12)', () => {
  const map = ['....................', '..P......ppp....r...', '####################'].join('\n');

  test('copia a Pepe con 0,8 s de retraso (búfer determinista)', () => {
    const g = createGame(map, {}, { psalmos: true });
    const xs = [];
    for (let i = 0; i < 120; i++) { stepGame(g, { ...idle, right: true }); xs.push(g.player.x + g.player.w / 2); }
    assert.ok(Math.abs(g.psalmos.shadow.x - xs[xs.length - 1 - PSALMOS.delay]) < 0.01,
      `sombra ${g.psalmos.shadow.x} vs Pepe hace ${PSALMOS.delay} fotogramas ${xs[xs.length - 1 - PSALMOS.delay]}`);
  });

  test('pisa la placa y abre la reja; la reja aguanta un poco y se cierra detrás', () => {
    const g = createGame(map, {}, { psalmos: true });
    const gate = g.psalmos.gates[0];
    assert.equal(gate.open, false);
    assert.equal(g.level.grid[1][16], '#', 'cerrada: sólida');
    // Pepe corre, espera en la reja y su sombra llega a la placa.
    let opened = false;
    for (let i = 0; i < 60 * 6 && !opened; i++) { stepGame(g, { ...idle, right: true }); opened = gate.open; }
    assert.ok(opened, 'la sombra abrió la reja');
    assert.equal(g.level.grid[1][16], '.', 'abierta: se puede pasar');
    run(g, 60 * 3, { ...idle, right: true });
    assert.ok(g.player.x > 16 * TILE, 'Pepe cruzó');
    run(g, 60 * 4);
    assert.equal(gate.open, false, 'sin placa pisada, la reja se cierra tras el margen');
  });

  test('la reja nunca se cierra encima de Pepe', () => {
    const g = createGame(map, {}, { psalmos: true });
    const gate = g.psalmos.gates[0];
    gate.open = true; gate.timer = 0.01;
    g.level.grid[1] = g.level.grid[1].replace('#', '.'); // reja abierta…
    g.player.x = 16 * TILE; // …y Pepe dentro cuando se le acaba el margen
    run(g, 30);
    assert.equal(gate.open, true);
    g.player.x = 18 * TILE;
    run(g, 30);
    assert.equal(gate.open, false);
  });

  test('en un haz de vidriera la sombra se disuelve y no pisa placas', () => {
    const beamMap = ['....................', '..P...vvv.ppp...r...', '####################'].join('\n');
    const g = createGame(beamMap, {}, { psalmos: true });
    let dissolved = false, plateWhileDissolved = false;
    for (let i = 0; i < 60 * 4; i++) {
      stepGame(g, { ...idle, right: true });
      if (!g.psalmos.shadow.active) { dissolved = true; if (g.psalmos.plates[0].pressed) plateWhileDissolved = true; }
    }
    assert.ok(dissolved, 'la sombra se disolvió en la luz');
    assert.equal(plateWhileDissolved, false);
    assert.ok(g.psalmos.shadow.active, 'al salir el rastro del haz, reaparece');
  });
});

describe('caídas y checkpoints en el ascenso (v12)', () => {
  test('caer fuera de la catedral regresa al checkpoint del piso sin perder corazón', () => {
    const rows = ['..........', '..P...C...', '#####.....', '..........', '..........'].join('\n');
    const g = createGame(rows, {}, { psalmos: true });
    run(g, 90, { ...idle, right: true }); // toca el checkpoint y se cae por el hueco
    assert.equal(g.hearts, 3);
    assert.equal(g.status, 'play');
    assert.ok(Math.abs(g.checkpoint.x - 6.5 * TILE) < 1, 'checkpoint tocado');
    assert.ok(g.player.y < 3 * TILE, 'de vuelta arriba, no en el foso');
    // El rastro de la sombra empieza en el checkpoint, no cruza el nivel sola.
    assert.ok(Math.abs(g.psalmos.shadow.x - g.checkpoint.x) < 40);
  });

  test('el checkpoint solo avanza hacia arriba: caer a un piso anterior no lo regresa', () => {
    const g = createGame(WORLD_4[0].map, {}, { psalmos: true });
    const [c1, c2] = g.level.checkpoints; // piso 3 (derecha) y piso 2, en orden de lectura
    g.player.x = c2.x - g.player.w / 2; g.player.y = c2.y - g.player.h;
    run(g, 2);
    assert.equal(g.checkpoint.y, c2.y);
    g.player.x = c1.x - g.player.w / 2; g.player.y = c1.y - g.player.h; // más arriba: sí avanza
    run(g, 2);
    assert.equal(g.checkpoint.y, c1.y);
    g.player.x = c2.x - g.player.w / 2; g.player.y = c2.y - g.player.h; // abajo otra vez: no regresa
    run(g, 2);
    assert.equal(g.checkpoint.y, c1.y);
  });

  test('fuera de Psalmos, caer sigue costando un corazón', () => {
    const g = createGame('.P......\n##....##\n........');
    g.player.x = 3 * TILE; g.player.y = 5 * TILE;
    run(g, 90);
    assert.equal(g.hearts, 2);
  });
});

describe('Chambelán (v12)', () => {
  test('vals predecible: paso, paso y giro quieto; se vence de un golpe', () => {
    const g = createGame('.P......j...........\n####################', {}, { psalmos: true });
    const e = g.enemies[0];
    assert.equal(e.kind, 'chambelan');
    const speeds = new Set();
    let spun = false;
    for (let i = 0; i < 60 * 4; i++) { stepGame(g, idle); speeds.add(Math.round(Math.abs(e.vx))); if (e.spin) spun = true; }
    assert.ok(spun, 'tiene su giro quieto');
    assert.ok(speeds.has(0) && [...speeds].some((v) => v > 30), `velocidades del vals: ${[...speeds]}`);
    defeat(g, e);
    assert.equal(e.alive, false);
  });
});

describe('nivel 4-1 «La Nave» (v12)', () => {
  const L = WORLD_4[0];

  test('mapa 60×42 con arranque horizontal, placas/rejas emparejadas y puerta arriba', () => {
    const g = createGame(L.map, {}, { psalmos: true });
    assert.equal(g.level.w, 60);
    assert.equal(g.level.h, 42);
    assert.ok(g.level.player.y > 39 * TILE, 'arranca abajo, en la nave');
    assert.ok(g.level.goal.y < 5 * TILE, 'la puerta está arriba, en la vidriera');
    assert.equal(g.psalmos.plates.length, 2);
    assert.equal(g.psalmos.gates.length, 2);
    for (const gate of g.psalmos.gates) assert.ok(gate.plate, 'cada reja tiene su placa');
    // Emparejado por orden de lectura: placa y reja del mismo piso.
    for (const gate of g.psalmos.gates) {
      const gateFeet = (Math.max(...gate.tiles.map((t) => t.ty)) + 1) * TILE;
      assert.equal(gate.plate.y + TILE, gateFeet, 'placa y reja a la misma altura');
    }
    assert.deepEqual(g.enemies.map((e) => e.kind).sort(), ['camisa', 'camisa', 'chambelan', 'titular', 'titular']);
    assert.equal(g.pieces.length, 7);
    assert.ok(g.level.checkpoints.length >= 3);
    assert.ok(g.items.filter((i) => i.kind === 'carta').length >= 3, 'cartas de ayuda');
    assert.ok(PENSAMIENTOS.psalmos.length >= g.level.checkpoints.length, 'un pensamiento por checkpoint');
  });

  test('el bot lo completa subiendo, sin perder corazones', () => {
    const g = createGame(L.map, {}, { psalmos: true });
    const bot = makePsalmosBot();
    for (let i = 0; i < 60 * 120 && g.status === 'play'; i++) stepGame(g, bot(g));
    assert.equal(g.status, 'won', `x=${Math.round(g.player.x)} pies=${Math.round(g.player.y + g.player.h)}`);
    assert.equal(g.hearts, 3);
  });
});

describe('registro del mundo (v12)', () => {
  test('puerta cerrada hasta terminar Alba; el mundo se completa con 4-1, 4-2 y 4-3 (v13)', () => {
    const s = createSave(mem());
    assert.equal(doorState(s, 'psalmos'), 'locked');
    s.data.worlds.alba = { cleared: ['3-1', '3-2', '3-3'], best: {} };
    assert.equal(doorState(s, 'psalmos'), 'open');
    assert.equal(worldCleared(s, 'psalmos'), false);
    // Quien completó el 4-1 provisional conserva su marca, pero el mundo ya no está completo.
    s.data.worlds.psalmos = { cleared: ['4-1'], best: {} };
    assert.equal(worldCleared(s, 'psalmos'), false);
    s.data.worlds.psalmos = { cleared: ['4-1', '4-2', '4-3'], best: {} };
    assert.equal(worldCleared(s, 'psalmos'), true);
    assert.equal(doorState(s, 'giallo'), 'soon', 'la siguiente sala sigue próximamente');
  });

  test('al completar Psalmos: traje azul, pieza Vidriera en el Museo y recuerdo', () => {
    const s = createSave(mem());
    assert.equal(costumeFor(s, 'psalmos'), 'psalmos', 'traje automático azul');
    assert.deepEqual(checkUnlocks(s, { world: 'psalmos', levelId: '4-3', worldDone: true }), ['psalmos']);
    s.data.worlds.psalmos = { cleared: ['4-1', '4-2', '4-3'], best: {} };
    const vidriera = museumExhibits(s).find((e) => e.kind === 'vidriera');
    assert.ok(vidriera && vidriera.unlocked, 'la Vidriera cuelga en el Museo');
    assert.ok(RECUERDOS.psalmos && RECUERDOS.psalmos.year === 2019);
  });

  test('cada dato sale una sola vez entre capítulos, Titulares y tarjetas', () => {
    const ids = [
      ...Object.values(CHAPTERS_W4).flatMap((c) => c.uses ?? []),
      ...ERA_FACTS_W4.map((f) => f.id),
      ...Object.values(LEVEL_CARDS_W4).flatMap((c) => c.facts.map((f) => f.id)),
    ];
    assert.deepEqual(ids.filter((id, i) => ids.indexOf(id) !== i), []);
    for (const f of [...ERA_FACTS_W4, ...Object.values(LEVEL_CARDS_W4).flatMap((c) => c.facts)]) {
      assert.ok(f.source?.length > 3, f.id);
    }
  });
});

describe('dibujo al cargar 4-1 (regresión: bucle congelado sin Pepe)', () => {
  test('drawPsalmosWorld con el rastro vacío no lanza (tarjeta de capítulo)', () => {
    const g = createGame(WORLD_4[0].map, {}, { psalmos: 'aliada' });
    assert.equal(g.psalmos.buffer.length, 0, 'recién cargado, aún sin pasos');
    const ctx = new Proxy({}, {
      get: (o, k) => (k in o ? o[k] : () => {}),
      set: (o, k, v) => { o[k] = v; return true; },
    });
    const art = { sombra: { img: { naturalWidth: 10, width: 10 }, meta: PSALMOS_META.sombra }, props: null };
    assert.doesNotThrow(() => drawPsalmosWorld(ctx, g, 0, '4-1', art));
  });
});
