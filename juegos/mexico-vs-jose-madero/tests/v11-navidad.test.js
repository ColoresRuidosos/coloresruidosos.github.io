// v11 (spec §3.0f R): especial navideño del 1 de diciembre al 6 de enero en Carmesí, Noche, el Museo y la portada.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isChristmas, navidadOn, snowFlakes, snowCaps, NAVIDAD_WORLDS } from '../src/game/navidad.js';
import { createGame } from '../src/game/game.js';
import { WORLD_1 } from '../src/data/world1.js';
import { WORLD_2 } from '../src/data/world2.js';
import { createSave, defaults, SAVE_KEY } from '../src/engine/save.js';
import { OPTION_ITEMS } from '../src/render/draw-menus.js';
import { W, H, TILE } from '../src/game/constants.js';

const d = (s) => new Date(`${s}T12:00:00`);
const memory = (init = {}) => { const m = { ...init }; return { getItem: (k) => m[k] ?? null, setItem: (k, v) => { m[k] = v; } }; };

test('temporada: del 1 de diciembre al 6 de enero, ambos incluidos', () => {
  assert.equal(isChristmas(d('2026-11-30')), false);
  assert.equal(isChristmas(d('2026-12-01')), true);
  assert.equal(isChristmas(d('2026-12-24')), true);
  assert.equal(isChristmas(d('2027-01-06')), true);
  assert.equal(isChristmas(d('2027-01-07')), false);
  assert.equal(isChristmas(d('2027-06-15')), false);
  assert.equal(isChristmas(new Date('2026-12-01T00:00:01')), true, 'primer minuto del 1 dic');
  assert.equal(isChristmas(new Date('2027-01-06T23:59:00')), true, 'último minuto del 6 ene');
});

test('navidadOn: temporada, opción y mundo', () => {
  const dic = d('2026-12-15'), jun = d('2027-06-15');
  assert.equal(navidadOn(dic, { navidad: true }, 'carmesi'), true);
  assert.equal(navidadOn(dic, { navidad: true }, 'noche'), true);
  assert.equal(navidadOn(dic, { navidad: true }, 'museo'), true);
  assert.equal(navidadOn(dic, { navidad: true }, 'titulo'), true);
  assert.equal(navidadOn(dic, { navidad: true }, 'alba'), false, 'Alba tiene su vestuario');
  assert.equal(navidadOn(dic, { navidad: false }, 'carmesi'), false, 'la opción lo apaga');
  assert.equal(navidadOn(jun, { navidad: true }, 'carmesi'), false, 'fuera de temporada');
  assert.deepEqual([...NAVIDAD_WORLDS].sort(), ['carmesi', 'museo', 'noche', 'titulo']);
});

test('copos: deterministas, dentro de la pantalla, pocos y cayendo', () => {
  const a = snowFlakes(3.2), b = snowFlakes(3.2), c = snowFlakes(3.4);
  assert.deepEqual(a, b);
  assert.ok(a.length >= 20 && a.length <= 60, `${a.length} copos`);
  for (const f of a) assert.ok(f.x >= 0 && f.x < W && f.y >= 0 && f.y < H && f.r >= 1 && f.r <= 2, JSON.stringify(f));
  const fell = a.filter((f, i) => c[i].y > f.y || c[i].y < 10).length;   // bajan (o vuelven a empezar arriba)
  assert.ok(fell >= a.length * 0.9);
});

test('nieve acumulada: en cada nivel de Carmesí y Noche, solo sobre bordes con aire encima', () => {
  for (const l of [...WORLD_1, ...WORLD_2]) {
    const g = createGame(l.map, {}, { lantern: l.lantern });
    const caps = snowCaps(g.level);
    assert.ok(caps.length > 20, `${l.id}: ${caps.length} bordes`);
    for (const k of caps.slice(0, 200)) {
      const t = g.level.tileAt(k.x / TILE, k.y / TILE);
      assert.ok(t === '#' || t === '=', `${l.id}: ${t}`);
      assert.ok(!['#', '='].includes(g.level.tileAt(k.x / TILE, k.y / TILE - 1)), `${l.id}: tiene algo encima`);
    }
  }
});

test('opción «ESPECIAL NAVIDEÑO»: por defecto SÍ, también en partidas viejas; en el menú antes de la guía', () => {
  assert.equal(defaults().options.navidad, true);
  assert.equal(createSave(memory({ [SAVE_KEY]: JSON.stringify({ v: 1, options: { flashes: false } }) })).data.options.navidad, true);
  const i = OPTION_ITEMS.findIndex((x) => x.key === 'navidad');
  assert.ok(i >= 0 && i < OPTION_ITEMS.findIndex((x) => x.key === 'guia'));
  assert.match(OPTION_ITEMS[i].name, /NAVIDEÑO/);
  assert.match(OPTION_ITEMS[i].help, /DICIEMBRE/);
  assert.match(OPTION_ITEMS[i].help, /ENERO/);
});

test('atlas navideño: árbol 40×56 en 2 frames de parpadeo y gorro 20×14 con ancla centrada', async () => {
  const { NAVIDAD_META, NAVIDAD_PNG } = await import('../src/data/navidad-atlas.js');
  assert.deepEqual(NAVIDAD_META.anims.arbol, ['arbol0', 'arbol1']);
  assert.deepEqual(NAVIDAD_META.anims.gorro, ['gorro0']);
  for (const k of ['arbol0', 'arbol1']) {
    const f = NAVIDAD_META.frames[k];
    assert.equal(f.w, 40); assert.equal(f.h, 56); assert.equal(f.ax, 20); assert.equal(f.ay, 56, 'ancla en el suelo');
  }
  const gorro = NAVIDAD_META.frames.gorro0;
  assert.equal(gorro.w, 20); assert.equal(gorro.h, 14); assert.equal(gorro.ax, 10);
  assert.match(NAVIDAD_PNG, /^data:image\/png;base64,/);
});
