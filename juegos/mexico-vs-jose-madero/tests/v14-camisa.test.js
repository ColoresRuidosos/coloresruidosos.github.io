// v14 · Camisa de fuerza «Padre Nuestro»: captura + minijuego de escape alternando
// ◀ ▶, aturdido e invencibilidad al soltarse, corazón + checkpoint si se acaba el
// tiempo. Y la sombra aliada visible desde el spawn pisando la primera placa (4-1).
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { createGame, stepGame } from '../src/game/game.js';
import { CAPTURA } from '../src/game/constants.js';
import { WORLD_4 } from '../src/data/world4.js';
import { drawPsalmosWorld, drawCamisa, capturaPanelY, capturaBlink } from '../src/render/draw-psalmos.js';
import { gameOverLines } from '../src/render/draw.js';
import { readFileSync } from 'node:fs';

const idle = { left: false, right: false, jump: false, mic: false, special: false };
const map = ['........................', '..P....k................', '########################'].join('\n');
const nuevo = () => createGame(map, {}, { psalmos: 'aliada' });
function capturar(g) {
  const e = g.enemies[0];
  g.player.x = e.x; g.player.y = e.y + e.h - g.player.h;
  stepGame(g, idle);
  assert.ok(g.captura, 'la camisa atrapa al tocar a Pepe');
  return e;
}
// Alternar a ritmo humano táctil: un toque cada ~0,15 s (9 frames), soltando entre toques.
function alternar(g, segundos, cada = 9) {
  let lado = 'left';
  for (let i = 0; i < segundos * 60 && g.captura; i++) {
    const btn = { ...idle };
    if (i % cada === 0) { btn[lado] = true; lado = lado === 'left' ? 'right' : 'left'; }
    stepGame(g, btn);
  }
}

describe('camisa de fuerza (v14)', () => {
  test('v13.1: «las correas» se dibujan por código (sin figura humana del atlas) al caminar, atrapar y aturdidas', () => {
    for (const st of [{ state: 'walk' }, { state: 'grab' }, { state: 'walk', stun: 2 }]) {
      const calls = [];
      const ctx = new Proxy({}, { get: (o, k) => (k in o ? o[k] : (...a) => calls.push(k)), set: (o, k, v) => ((o[k] = v), true) });
      const e = { x: 100, y: 100, w: 18, h: 42, alive: true, facing: -1, t: 1.3, ...st };
      drawCamisa(ctx, {}, e, 1.3, { camisa: { img: { complete: true, naturalWidth: 10 } } });
      assert.ok(calls.length > 8, 'se dibuja');
      assert.ok(!calls.includes('drawImage'), 'sin el sprite de la figura humana');
    }
  });

  test('v13.1: escape afinado (5 s, desgaste 0,12/s): libre a 2 alternancias por segundo', () => {
    assert.equal(CAPTURA.limit, 5);
    assert.equal(CAPTURA.decay, 0.12);
    const g = nuevo();
    capturar(g);
    alternar(g, CAPTURA.limit, 30);   // un toque cada 0,5 s = 2 alternancias por segundo
    assert.equal(g.captura, null, 'se soltó a 2/s');
    assert.equal(g.hearts, 3);
  });

  test('se acerca a tumbos cuando ve a Pepe', () => {
    const g = nuevo();
    const e = g.enemies[0], x0 = e.x;
    for (let i = 0; i < 60; i++) stepGame(g, idle);
    assert.equal(e.state, 'chase');
    assert.ok(e.x < x0 - 10, `se acercó: ${x0} -> ${e.x}`);
  });

  test('escape alternando a ritmo humano: libre, invencible y camisa aturdida', () => {
    const g = nuevo();
    const e = capturar(g);
    const hearts = g.hearts;
    alternar(g, CAPTURA.limit);
    assert.equal(g.captura, null, 'se soltó antes del límite');
    assert.equal(g.hearts, hearts, 'sin perder corazón');
    assert.ok(g.invuln > 0, 'invencibilidad breve');
    assert.ok(e.stun > 0, 'camisa aturdida');
    assert.ok(e.alive, 'la camisa no muere: se sienta aturdida');
  });

  test('mantener un solo lado no suma: sin alternancia no hay escape', () => {
    const g = nuevo();
    capturar(g);
    for (let i = 0; i < 120; i++) stepGame(g, { ...idle, left: i % 2 === 0 });
    assert.ok(g.captura, 'sigue atrapado');
    assert.ok(g.captura.barra < 2, `barra=${g.captura.barra}`);
  });

  test('si se acaba el tiempo: corazón y respawn en checkpoint, sin softlock', () => {
    const g = nuevo();
    capturar(g);
    const hearts = g.hearts;
    for (let i = 0; i < (CAPTURA.limit + 0.5) * 60 && g.captura; i++) stepGame(g, idle);
    assert.equal(g.captura, null, 'el minijuego siempre resuelve');
    assert.equal(g.hearts, hearts - 1);
    assert.ok(Math.abs(g.player.x + g.player.w / 2 - g.checkpoint.x) < 20, 'de vuelta en el checkpoint');
  });

  test('pisarla la vence como a cualquier enemigo (no captura desde arriba)', () => {
    const g = nuevo();
    const e = g.enemies[0];
    g.player.x = e.x; g.player.y = e.y - g.player.h - 2; g.player.vy = 200;
    stepGame(g, idle);
    assert.equal(g.captura, null);
    assert.equal(e.alive, false);
  });

  test('v13.1: al empezar el 4-2, quieto 8 s, Pepe conserva sus 3 corazones', () => {
    const L = WORLD_4[1];
    const g = createGame(L.map, {}, { psalmos: L.psalmos });
    for (let i = 0; i < 60 * 8; i++) stepGame(g, idle);
    assert.equal(g.hearts, 3);
  });

  test('v13.1: textos en español de México, sin «camisa» en pantalla', () => {
    const src = ['src/render/draw-psalmos.js', 'src/game/game.js'].map((f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')).join('\n');
    assert.doesNotMatch(src, /ALTERNÁ/);
    for (const m of src.matchAll(/'([^'\n]*[A-ZÁÉÍÓÚÑ]{3}[^'\n]*)'/g)) assert.doesNotMatch(m[1], /CAMISA/, m[1]);
    assert.match(src, /¡ALTERNA ◀ ▶ PARA SOLTARTE!/);
    assert.match(src, /LAS CORREAS APRIETAN/);
    assert.match(src, /¡LAS CORREAS TE ATRAPARON!/);
  });

  test('v13.1: el panel de escape va en la mitad de la pantalla donde NO está Pepe', () => {
    const H = 224, PANEL = 42;
    for (const py of [40, 90]) { const y = capturaPanelY(py); assert.ok(y >= H / 2, `Pepe arriba (${py}) → panel abajo (${y})`); assert.ok(y + PANEL <= H); }
    for (const py of [150, 200]) { const y = capturaPanelY(py); assert.ok(y + PANEL <= py - 40 || y + PANEL <= H / 2, `Pepe abajo (${py}) → panel arriba (${y})`); assert.ok(y >= 30, 'bajo el marcador'); }
  });

  test('v13.1: el título no parpadea sin destellos y con destellos cambia como mucho 3 veces por segundo', () => {
    const off = new Set(); for (let t = 0; t < 2; t += 1 / 60) off.add(capturaBlink(t, false));
    assert.equal(off.size, 1);
    let changes = 0, prev = capturaBlink(0, true);
    for (let t = 1 / 60; t < 1; t += 1 / 60) { const v = capturaBlink(t, true); if (v !== prev) changes++; prev = v; }
    assert.ok(changes >= 1 && changes <= 3, `${changes} cambios en 1 s`);
  });

  test('v13.1: el game over de Psalmos tiene su propio texto (no el de los Titulares)', () => {
    assert.deepEqual(gameOverLines({ psalmos: {} }), ['LA OSCURIDAD', 'GANÓ ESTA VEZ…']);
    assert.deepEqual(gameOverLines({}), ['LOS TITULARES', 'GANARON ESTA VEZ…']);
  });

  test('camisas colocadas en 4-1 (2) y 4-2 (3), ninguna en 4-3', () => {
    const cuenta = (m) => (m.match(/k/g) || []).length;
    assert.equal(cuenta(WORLD_4[0].map), 2);
    assert.equal(cuenta(WORLD_4[1].map), 3);
    assert.equal(cuenta(WORLD_4[2].map), 0);
  });
});

describe('sombra visible y primera placa (regresión)', () => {
  test('tras N pasos la sombra sigue a Pepe, está activa y se dibuja sin error', () => {
    const g = createGame(WORLD_4[0].map, {}, { psalmos: 'aliada' });
    const right = { ...idle, right: true };
    for (let i = 0; i < 150; i++) stepGame(g, right);
    const s = g.psalmos.shadow;
    assert.ok(s.active, 'sombra activa (no disuelta)');
    assert.ok(s.x > 100 && s.x < g.player.x, `sombra detrás de Pepe: ${s.x} vs ${g.player.x}`);
    // Dibujo con contexto falso: registra que se pintó algo en la zona de la sombra.
    const calls = [];
    const ctx = new Proxy({}, { get: (o, k) => o[k] ?? ((...a) => calls.push([k, ...a])), set: () => true });
    ctx.canvas = { width: 320, height: 224 };
    drawPsalmosWorld(ctx, g, 1, '4-1', null);
    assert.ok(calls.length > 20, 'el mundo se dibuja');
  });

  test('jugador humano que corre a la reja y espera: la sombra pisa la placa y abre', () => {
    const g = createGame(WORLD_4[0].map, {}, { psalmos: 'aliada' });
    const right = { ...idle, right: true };
    let abrio = false;
    for (let i = 0; i < 60 * 10; i++) {
      stepGame(g, right);
      if (g.psalmos.gates.some((gate) => gate.open)) { abrio = true; break; }
    }
    assert.ok(abrio, 'la primera reja se abre con la sombra en la placa');
    assert.ok(g.psalmos.plates.some((p) => p.pressed) || g.events.includes('gate') || abrio);
  });
});
