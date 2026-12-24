// T13.5 (F25): hojas nuevas de Gemini: Director con todas sus poses, batería de Jota y público del concierto.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as DIRECTOR from '../src/data/atlas-director.js';
import * as BATERIA from '../src/data/atlas-bateria.js';
import * as PUBLICO from '../src/data/atlas-publico.js';
import { resolveFrame } from '../src/render/atlas.js';

test('T13.5 el Director tiene 4 pasos, preparar y dar el puñetazo propios, y la misma estatura al andar', () => {
  const F = DIRECTOR.FRAMES;
  for (const n of ['walk0', 'walk1', 'walk2', 'walk3', 'wind', 'atk', 'hurt', 'down']) {
    assert.ok(F[n], `falta ${n}`);
    assert.deepEqual(resolveFrame('director', n), F[n], `${n} no debe ser un alias`);
  }
  const idle = (F.idle0[3] + F.idle1[3]) / 2;
  for (const n of ['walk0', 'walk1', 'walk2', 'walk3']) assert.ok(Math.abs(F[n][3] - idle) <= 4, `${n} mide ${F[n][3]} y de pie ${idle}`);
});

test('T13.5 batería: quieta y en pleno golpe, del tamaño de un músico sentado', () => {
  for (const n of ['kit0', 'kit1']) {
    const [, , w, h] = BATERIA.FRAMES[n];
    assert.ok(h >= 34 && h <= 50 && w >= 40 && w <= 80, `${n}: ${w}×${h}`);
  }
});

test('T13.5 público: 8 siluetas cortadas a la misma altura', () => {
  const names = Object.keys(PUBLICO.FRAMES).filter((n) => n.startsWith('fan'));
  assert.equal(names.length, 8);
  for (const n of names) assert.equal(PUBLICO.FRAMES[n][5], PUBLICO.FRAMES[n][3] - 1, `${n}: ancla en la base`);
});

import * as MANAGER from '../src/data/atlas-manager.js';
test('T13.5 Tony tiene saltos, patada, agarre, rodillazo y lanzamientos propios, a la estatura de la banda', () => {
  const F = MANAGER.FRAMES;
  for (const n of ['jump0', 'air', 'grab', 'knee', 'throw0', 'shoot0']) {
    assert.ok(F[n], `falta ${n}`);
    assert.deepEqual(resolveFrame('tony', n), F[n], `Tony: ${n} no debe ser un alias`);
  }
  assert.deepEqual(resolveFrame('manager', 'shoot0'), F.shoot0, 'el Manager lanza el contrato con su pose');
  assert.ok(Math.abs(F.shoot0[3] - F.idle0[3]) <= 6, `lanzar mide ${F.shoot0[3]} y de pie ${F.idle0[3]}`);
});
