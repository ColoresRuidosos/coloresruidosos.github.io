// F25 Pulido visual: nadie amontonado, HUD dentro de sus tarjetas, banda del concierto dentro de pantalla.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, tick } from '../src/sim/world.js';
import { botInput } from '../src/sim/bot.js';
import { HERO_IDS } from '../src/sim/moves.js';
import { W } from '../src/sim/constants.js';
import { markerOffsets, drawHud } from '../src/render/view.js';
import { bandLayout } from '../src/render/ritmo.js';

test('T13.1 con 4 bots, los músicos no se amontonan y siguen superando los niveles', () => {
  for (const lv of [0, 1, 2, 3]) {
    const players = HERO_IDS.map((h, i) => ({ slot: i, hero: h }));
    const w = createWorld({ seed: 2, levelIdx: lv, players });
    let pairs = 0, n = 0;
    while (!w.done && !w.over && w.tick < 60 * 120) {
      tick(w, players.map((p) => botInput(w, p.slot)));
      const hs = w.fighters.filter((f) => f.team === 'p' && !f.out && f.state !== 'dead');
      for (let i = 0; i < hs.length; i++) for (let j = i + 1; j < hs.length; j++) {
        n++; if (Math.abs(hs[i].x - hs[j].x) < 14 && Math.abs(hs[i].y - hs[j].y) < 6) pairs++;
      }
    }
    assert.ok(w.done, `nivel ${lv} superado`);
    assert.ok(pairs / n < 0.2, `nivel ${lv}: ${(pairs / n * 100).toFixed(0)} % de parejas pegadas`);
  }
});

test('T13.1 las marcas de jugador que coinciden se separan', () => {
  const offs = markerOffsets([{ x: 100, top: 40 }, { x: 101, top: 41 }, { x: 102, top: 40 }, { x: 200, top: 40 }]);
  assert.equal(offs.length, 4);
  const pos = offs.map((o, i) => [[100, 101, 102, 200][i] + o.dx, [40, 41, 40, 40][i] + o.dy]);
  for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) {
    assert.ok(Math.abs(pos[i][0] - pos[j][0]) >= 8 || Math.abs(pos[i][1] - pos[j][1]) >= 5, `marcas ${i} y ${j} separadas`);
  }
  assert.deepEqual(offs[3], { dx: 0, dy: 0 }, 'una marca sola no se mueve');
});

function fakeCtx(log) {
  const noop = () => {};
  return new Proxy({ getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(Math.max(1, w * h * 4)) }), fillRect: (x, y, w, h) => log.push([x, y, w, h]), drawImage: (...a) => { const n = a.length; log.push(n >= 9 ? [a[5], a[6], a[7], a[8]] : n >= 5 ? [a[1], a[2], a[3], a[4]] : [a[1], a[2], 1, 1]); } },
    { get: (o, k) => (k in o ? o[k] : noop), set: () => true });
}

test('T13.2 el marcador con un potenciador activo no pinta fuera de las tarjetas', () => {
  const w = createWorld({ seed: 1, levelIdx: 0, players: HERO_IDS.map((h, i) => ({ slot: i, hero: h })) });
  for (const f of w.fighters) f.power = { kind: 'ampli', t: 300 };
  const log = [];
  globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => fakeCtx([]) }) };   // retratos por código
  drawHud(fakeCtx(log), w);
  const below = log.filter(([, y, , h]) => y + h > 30 && y < 180);
  assert.deepEqual(below, [], 'nada por debajo de la tarjeta (alto 28)');
});

test('T13.2 la banda del concierto cabe entera en pantalla', () => {
  for (const n of [1, 2, 3, 4, 5]) {
    const xs = bandLayout(Array.from({ length: n }, (_, i) => ({ slot: i, type: [...HERO_IDS, 'tony'][i] })));
    assert.equal(xs.length, n);
    for (const x of xs) assert.ok(x >= 26 && x <= W - 26, `con ${n}: x=${x}`);
  }
});
