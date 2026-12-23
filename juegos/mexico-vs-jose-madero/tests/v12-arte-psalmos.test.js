// v12 fase 2 · Arte nb3 de Psalmos: atlas (sombra, Chambelán, Codependientes,
// La Sombra jefe, props/fondo de catedral), traje azul y letra 'y'.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { PSALMOS_META, PSALMOS_PNG } from '../src/data/psalmos-atlas.js';
import { COSTUMES_META } from '../src/data/costumes-atlas.js';
import { parseLevel } from '../src/engine/tilemap.js';
import { createGame, stepGame, defeat } from '../src/game/game.js';

const idle = { left: false, right: false, jump: false, mic: false, special: false };

function checkGroup(id, expected) {
  const meta = PSALMOS_META[id];
  assert.ok(meta, id);
  for (const [anim, n] of Object.entries(expected)) {
    assert.equal(meta.anims[anim]?.length, n, `${id}.${anim}`);
    for (const k of meta.anims[anim]) assert.ok(meta.frames[k], `${id}.${k}`);
  }
  for (const [k, f] of Object.entries(meta.frames)) {
    assert.ok(f.w > 0 && f.h > 0, `${id}.${k} tamaño`);
    assert.ok(f.ax >= 0 && f.ax <= f.w, `${id}.${k} ancla x`);
    assert.equal(f.ay, f.h, `${id}.${k} ancla en los pies`);
  }
  return meta;
}

describe('atlas nb3 de Psalmos (v12 fase 2)', () => {
  test('el PNG del atlas es base64 con cabecera PNG', () => {
    const head = Buffer.from(PSALMOS_PNG.split(',')[1].slice(0, 24), 'base64');
    assert.deepEqual([...head.slice(1, 4)], [...Buffer.from('PNG')]);
  });

  test('sombra suelta: 48 px, idle 2 / run 8 / jump 2 (poses de Pepe en silueta)', () => {
    const m = checkGroup('sombra', { idle: 2, run: 8, jump: 2 });
    for (const k of m.anims.idle) assert.equal(m.frames[k].h, 48, k);
    for (const k of [...m.anims.run, ...m.anims.jump]) {
      assert.ok(m.frames[k].h >= 44 && m.frames[k].h <= 48, `${k}: ${m.frames[k].h}`);
    }
  });

  test('Chambelán: ~46 px, vals 4 / giro 2 / ko 1', () => {
    const m = checkGroup('chambelan', { vals: 4, giro: 2, ko: 1 });
    for (const k of [...m.anims.vals, ...m.anims.giro]) {
      assert.ok(m.frames[k].h >= 42 && m.frames[k].h <= 48, `${k}: ${m.frames[k].h}`);
    }
    assert.ok(m.frames.ko0.h < m.frames.vals0.h, 'el ko va sentado');
  });

  test('Codependientes: pareja ancha ~64×44, walk 4 / furia 2 / ko 2', () => {
    const m = checkGroup('codependientes', { walk: 4, furia: 2, ko: 2 });
    for (const k of m.anims.walk) {
      assert.ok(m.frames[k].h >= 40 && m.frames[k].h <= 46, `${k}: alto ${m.frames[k].h}`);
      assert.ok(m.frames[k].w >= 52 && m.frames[k].w <= 76, `${k}: ancho ${m.frames[k].w}`);
    }
  });

  test('La Sombra jefe: 72–88 px, float 4 / picado 2 / expuesta 2 / encoge 4 que mengua', () => {
    const m = checkGroup('jefe', { float: 4, picado: 2, expuesta: 2, encoge: 4 });
    for (const k of [...m.anims.float, ...m.anims.picado, ...m.anims.expuesta]) {
      const f = m.frames[k];
      assert.ok(Math.max(f.w, f.h) >= 78 && Math.max(f.w, f.h) <= 88, `${k}: ${f.w}×${f.h}`);
    }
    const ws = m.anims.encoge.map((k) => m.frames[k].w);
    assert.ok(ws.every((w, i) => i === 0 || w < ws[i - 1]), `encoge mengua: ${ws}`);
  });

  test('props y fondo de catedral con sus tamaños de juego', () => {
    const m = checkGroup('props', {});
    const want = { vidriera: [32, 64], reja: [16, 48], placa: [16, 8], fetal: [40, 24],
      pieza: [16, 16], piedra: [16, 16], banco: [48, 24], fondo: [640, 224] };
    for (const [k, [w, h]] of Object.entries(want)) {
      assert.deepEqual([m.frames[k].w, m.frames[k].h], [w, h], k);
    }
    for (const k of ['columna', 'candelabro', 'cirios']) assert.ok(m.frames[k], k);
  });

  test('traje azul de Pepe en costumes: idle/run×4/jump/throw a ~48 px', () => {
    for (const k of ['psalmos_idle', 'psalmos_run', 'psalmos_run0', 'psalmos_run1',
      'psalmos_run2', 'psalmos_run3', 'psalmos_jump', 'psalmos_throw']) {
      const f = COSTUMES_META.frames[k];
      assert.ok(f, k);
      assert.ok(f.h >= 42 && f.h <= 52, `${k}: alto ${f.h}`);
      assert.equal(f.ay, f.h, k);
    }
  });
});

describe('Codependientes en el mapa (v12 fase 2, furia v13)', () => {
  test("la letra 'y' los coloca; patrullan unidos y hay que vencer a los dos (furia)", () => {
    const L = parseLevel('....y.....\n##########');
    assert.deepEqual(L.enemies.map((e) => e.kind), ['codependientes']);
    const g = createGame('.P....y...........\n##################', {}, { psalmos: true });
    const e = g.enemies[0];
    const x0 = e.x;
    for (let i = 0; i < 90; i++) stepGame(g, idle);
    assert.notEqual(Math.round(e.x), Math.round(x0), 'patrulla');
    defeat(g, e);
    assert.equal(e.alive, true, 'el primero cae y el otro sigue');
    assert.equal(e.furia, true, 'el que queda se enfurece');
    defeat(g, e);
    assert.equal(e.alive, false, 'el segundo golpe vence a la pareja');
  });
});
