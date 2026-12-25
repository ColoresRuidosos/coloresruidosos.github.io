// F27 Prueba de falso 3D: coordenadas, cámara y empaquetado.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { toScene, cameraFor, visibleWidthAt, DEPTH_K, MID } from '../src/render/view3d-math.js';
import { W, FLOOR_TOP, FLOOR_BOTTOM } from '../src/sim/constants.js';

test('T15.1 coordenadas: X = x, altura = z, profundidad = y estirada ×DEPTH_K desde el fondo (más abajo = más cerca)', () => {
  assert.ok(DEPTH_K >= 2, 'la profundidad se estira para que se note');
  const p = toScene(100, FLOOR_TOP + 10, 20);
  assert.equal(p.x, 100); assert.equal(p.y, 20);
  assert.ok(Math.abs(p.z - (FLOOR_TOP + 10 * DEPTH_K)) < 1e-9);
  assert.ok(toScene(0, FLOOR_BOTTOM, 0).z > toScene(0, FLOOR_TOP, 0).z);
  assert.equal(MID, toScene(0, (FLOOR_TOP + FLOOR_BOTTOM) / 2, 0).z);
});

test('T15.1 la cámara mira desde arriba lo bastante para que los carriles se distingan (≥ 25°)', () => {
  const c = cameraFor(0);
  const pitch = Math.atan2(c.pos.y - c.target.y, c.pos.z - c.target.z) * 180 / Math.PI;
  assert.ok(pitch >= 25 && pitch <= 45, `inclinación ${pitch.toFixed(1)}°`);
});

test('T15.1 la cámara ve el mismo ancho que el 2D a media profundidad y sigue a camX', () => {
  const c0 = cameraFor(0), c1 = cameraFor(300);
  const w = visibleWidthAt(c0, MID);
  assert.ok(Math.abs(w - W) / W < 0.08, `ancho visible ${w.toFixed(0)}`);
  assert.equal(c1.pos.x - c0.pos.x, 300);
  assert.equal(c0.target.x, W / 2);
  assert.ok(c0.pos.y > 0 && c0.pos.z > FLOOR_BOTTOM, 'desde arriba y delante');
});

test('T15.1 el juego 2D no lleva Three.js; 3d.html sí', () => {
  if (!existsSync('dist/3d.html')) return;   // sin compilar: lo cubren los tests de navegador
  assert.ok(!readFileSync('dist/index.html', 'utf8').includes('WebGLRenderer'));
  assert.ok(readFileSync('dist/3d.html', 'utf8').length > readFileSync('dist/index.html', 'utf8').length);
  assert.ok(existsSync('dist/3d-sin-red.html'));
});
