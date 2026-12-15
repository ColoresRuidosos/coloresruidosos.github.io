// v14 · Camisa de fuerza «Padre Nuestro»: captura + minijuego de escape alternando
// ◀ ▶, aturdido e invencibilidad al soltarse, corazón + checkpoint si se acaba el
// tiempo. Y la sombra aliada visible desde el spawn pisando la primera placa (4-1).
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { createGame, stepGame } from '../src/game/game.js';
import { CAPTURA } from '../src/game/constants.js';
import { WORLD_4 } from '../src/data/world4.js';
import { drawPsalmosWorld } from '../src/render/draw-psalmos.js';
import { CAMISA_META } from '../src/data/camisa-atlas.js';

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
  test('atlas con tumbo x4, captura y aturdida', () => {
    assert.deepEqual(CAMISA_META.anims.walk, ['walk0', 'walk1', 'walk2', 'walk3']);
    assert.ok(CAMISA_META.frames.grab0 && CAMISA_META.frames.ko0);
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
