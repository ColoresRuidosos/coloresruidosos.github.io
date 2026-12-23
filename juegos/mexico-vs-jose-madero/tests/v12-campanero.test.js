// v12 (spec §3.0f S, minijuego «El campanero»): repetir melodías de 4 campanas, cada vez más largas.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createCampanero, stepCampanero, campaneroResult, noteDur, BUTTON_BELL, CAMPANERO } from '../src/game/campanero.js';

const DT = 1 / 60;
const none = { left: false, right: false, mic: false, jump: false, special: false };
const BELL_BUTTON = Object.fromEntries(Object.entries(BUTTON_BELL).map(([k, v]) => [v, k]));
// Avanza hasta que toque responder (escucha la melodía), devolviendo los eventos.
function listen(s) { const ev = []; for (let i = 0; i < 60 * 20 && s.phase !== 'play'; i++) ev.push(...stepCampanero(s, none, DT)); return ev; }
function press(s, bell) { return stepCampanero(s, { ...none, [BELL_BUTTON[bell]]: true }, DT); }
function playRound(s) { listen(s); const ev = []; for (const b of [...s.seq]) ev.push(...press(s, b)); return ev; }

test('cada campana tiene su botón: ◀ ▶ B A', () => {
  assert.deepEqual(BUTTON_BELL, { left: 0, right: 1, mic: 2, jump: 3 });
});

test('la melodía es determinista con la semilla, de 4 campanas, y empieza con 1 nota', () => {
  const a = createCampanero(7), b = createCampanero(7), c = createCampanero(8);
  assert.deepEqual(a.seq, b.seq);
  assert.equal(a.seq.length, 1);
  assert.ok(a.seq.every((n) => n >= 0 && n < 4));
  for (let i = 0; i < 5; i++) { playRound(a); playRound(c); }
  assert.notDeepEqual(a.seq, c.seq, 'otra semilla, otra melodía');
});

test('primero se escucha (suenan las campanas en orden) y luego es tu turno', () => {
  const s = createCampanero(3);
  for (let r = 0; r < 3; r++) {
    const ev = listen(s);
    assert.deepEqual(ev.filter((e) => e.startsWith('bell')), s.seq.map((n) => `bell${n}`));
    assert.equal(s.phase, 'play');
    for (const b of [...s.seq]) press(s, b);
  }
});

test('repetir bien suma una nota y una ronda; la melodía nueva conserva la anterior', () => {
  const s = createCampanero(11);
  const before = [...s.seq];
  const ev = playRound(s);
  assert.ok(ev.includes('ronda'));
  assert.equal(s.rounds, 1);
  assert.equal(s.seq.length, 2);
  assert.deepEqual(s.seq.slice(0, 1), before);
});

test('fallar: «desafina», termina sin quitar nada y guarda cuántas rondas hiciste', () => {
  const s = createCampanero(5);
  playRound(s); playRound(s);
  listen(s);
  const wrong = (s.seq[0] + 1) % 4;
  const ev = press(s, wrong);
  assert.ok(ev.includes('desafina'));
  assert.equal(s.phase, 'fail');
  for (let i = 0; i < 60 * 3 && s.phase !== 'done'; i++) stepCampanero(s, none, DT);
  assert.equal(s.phase, 'done');
  assert.deepEqual(campaneroResult(s), { rounds: 2, heart: false, ovacion: false, mayor: false });
});

test('acelera con cada ronda, con tope', () => {
  assert.ok(noteDur(1) > noteDur(4));
  assert.ok(noteDur(4) > noteDur(7));
  assert.equal(noteDur(30), CAMPANERO.minNote);
  assert.ok(noteDur(1) <= 0.6 && CAMPANERO.minNote >= 0.25);
});

test('premios: corazón en la ronda 3, Ovación en la 5 y «campanero mayor» al ganar la 8', () => {
  const s = createCampanero(21);
  const evs = [];
  for (let r = 1; r <= CAMPANERO.rounds; r++) evs.push(...playRound(s));
  assert.equal(s.phase, 'won');
  for (let i = 0; i < 60 * 4 && s.phase !== 'done'; i++) stepCampanero(s, none, DT);
  assert.equal(s.phase, 'done');
  assert.deepEqual(campaneroResult(s), { rounds: 8, heart: true, ovacion: true, mayor: true });
  assert.equal(evs.filter((e) => e === 'premio').length, 3, 'avisa cada premio (3, 5 y 8)');
  const t = createCampanero(21); for (let r = 0; r < 3; r++) playRound(t);
  assert.deepEqual(campaneroResult(t), { rounds: 3, heart: true, ovacion: false, mayor: false });
});

test('★ sale en cualquier momento; mientras suena la melodía, los botones no cuentan', () => {
  const s = createCampanero(9);
  stepCampanero(s, { ...none, left: true, right: true, mic: true, jump: true }, DT);   // durante la escucha
  assert.equal(s.phase, 'listen');
  stepCampanero(s, { ...none, special: true }, DT);
  assert.equal(s.phase, 'done');
  assert.equal(campaneroResult(s).rounds, 0);
});
