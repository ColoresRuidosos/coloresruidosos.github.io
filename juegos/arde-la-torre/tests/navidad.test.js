// F26 Modo navideño.
import test from 'node:test';
import assert from 'node:assert/strict';
import { christmasOn, headTop, snowField, stepSnow } from '../src/render/navidad.js';
import { loadOptions } from '../src/core/save.js';
import { W, H } from '../src/sim/constants.js';
import { PAUSE_ITEMS } from '../src/render/screens.js';

const d = (m, day) => new Date(2026, m - 1, day, 12);

test('T14.1 Navidad: sola del 1 de diciembre al 6 de enero; SÍ y NO mandan', () => {
  for (const x of [d(12, 1), d(12, 24), d(12, 31), d(1, 1), d(1, 6)]) assert.equal(christmasOn(x, 'auto'), true, x.toDateString());
  for (const x of [d(11, 30), d(1, 7), d(7, 15)]) assert.equal(christmasOn(x, 'auto'), false, x.toDateString());
  assert.equal(christmasOn(d(7, 15), 'si'), true);
  assert.equal(christmasOn(d(12, 24), 'no'), false);
});

test('T14.1 la opción navidad se guarda y por defecto es AUTO; está en la pausa', () => {
  const mem = (v) => ({ getItem: () => JSON.stringify(v) });
  assert.equal(loadOptions(mem({})).navidad, 'auto');
  assert.equal(loadOptions(mem({ navidad: 'no' })).navidad, 'no');
  assert.equal(loadOptions(mem({ navidad: 'raro' })).navidad, 'auto');
  assert.ok(PAUSE_ITEMS.includes('navidad'));
});

test('T14.2 la cabeza es el primer tramo ancho, no un brazo en alto', () => {
  const w = 20, h = 30, a = new Uint8Array(w * h);
  const fill = (x0, x1, y0, y1) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) a[y * w + x] = 255; };
  fill(2, 4, 0, 12);      // brazo en alto (2 px de ancho)
  fill(8, 16, 5, 14);     // cabeza (8 px)
  fill(5, 18, 14, 30);    // cuerpo
  const hd = headTop(a, w, h);
  assert.equal(hd.y, 5);
  assert.ok(Math.abs(hd.x - 11.5) <= 1, `x=${hd.x}`);
  assert.equal(hd.w, 8);
  assert.equal(headTop(new Uint8Array(w * h), w, h), null);
});

test('T14.2 nieve: determinista, dentro de pantalla y lenta', () => {
  const a = snowField(60, 7), b = snowField(60, 7);
  assert.deepEqual(a, b);
  const before = a.map((f) => f.y);
  stepSnow(a, 1);
  a.forEach((f, i) => {
    assert.ok(f.x >= -4 && f.x <= W + 4 && f.y >= -4 && f.y <= H + 4);
    const dy = (f.y - before[i] + H + 8) % (H + 8);
    assert.ok(dy > 0 && dy < 1, `cae ${dy} px por fotograma`);
  });
});

test('T14.2 un puño en alto (ancho pero corto, con el antebrazo fino debajo) no es la cabeza', () => {
  const w = 30, h = 40, a = new Uint8Array(w * h);
  const fill = (x0, x1, y0, y1) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) a[y * w + x] = 255; };
  fill(2, 9, 0, 5);       // puño de 7 px
  fill(4, 7, 5, 16);      // antebrazo de 3 px
  fill(14, 24, 8, 18);    // cabeza de 10 px
  fill(10, 28, 18, 40);   // cuerpo
  const hd = headTop(a, w, h);
  assert.equal(hd.y, 8);
  assert.ok(Math.abs(hd.x - 18.5) <= 1, `x=${hd.x}`);
});

test('T14.2 con el brazo entero en alto (ancho), se elige la cabeza que está sobre el cuerpo', () => {
  const w = 40, h = 50, a = new Uint8Array(w * h);
  const fill = (x0, x1, y0, y1) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) a[y * w + x] = 255; };
  fill(28, 36, 0, 20);    // brazo musculoso en alto, 8 px de ancho
  fill(14, 24, 10, 20);   // cabeza
  fill(10, 36, 20, 50);   // cuerpo
  const hd = headTop(a, w, h, 6, 7, 19);   // ancla (los pies) en x = 19
  assert.equal(hd.y, 10);
  assert.ok(Math.abs(hd.x - 18.5) <= 1, `x=${hd.x}`);
});

test('T14.4 gorros con punto fijo por personaje y pose (tabla), sin detectar la cabeza al jugar', async () => {
  const { GORROS } = await import('../src/data/gorros.js');
  const { headOf, resolveName } = await import('../src/render/atlas.js');
  const fighters = ['antonio', 'pepe', 'dani', 'jota', 'becario', 'comercial', 'guardia', 'contable', 'ejecutiva', 'jefeSeguridad', 'recepcionista', 'director', 'presidente', 'manager'];
  for (const t of fighters) {
    const { FRAMES } = await import(`../src/data/atlas-${t}.js`);
    for (const [n, [, , w, h, ox, oy]] of Object.entries(FRAMES)) {
      if (n === 'portrait') continue;
      assert.ok(n in GORROS[t], `${t}.${n} sin entrada`);
      const g = GORROS[t][n];
      if (!g) continue;
      assert.ok(g[0] + ox >= -6 && g[0] + ox <= w + 6 && g[1] + oy >= -2 && g[1] + oy < h, `${t}.${n} fuera del dibujo: ${g}`);
    }
  }
  // headOf lee la tabla (sin lienzo ni imagen cargada); Tony usa la hoja del Manager; las poses sustituidas usan la suya.
  assert.deepEqual(headOf('pepe', 'throw0'), { dx: GORROS.pepe.throw0[0], dy: GORROS.pepe.throw0[1], w: GORROS.pepe.throw0[2] });
  assert.deepEqual(headOf('tony', 'run0'), headOf('manager', resolveName('tony', 'run0')));
  assert.equal(headOf('dani', 'dj0'), null);
});
