// v12 (spec §3.0f S): minijuego «El campanero». Las 4 campanas tocan una melodía y hay que repetirla.
// Melodías sorteadas de una escala de 4 notas (do, mi, sol, do agudo): originales. Sin tiempo límite para responder.
export const CAMPANERO = {
  rounds: 8,          // se gana al completar la ronda 8
  maxNote: 0.6,       // s por nota en la ronda 1…
  minNote: 0.28,      // …hasta este tope
  step: 0.045,        // aceleración por ronda
  lit: 0.65,          // fracción de la nota en que la campana se ve encendida
  pause: 0.7,         // s de silencio antes de cada melodía
  failTime: 1.5, wonTime: 2.5,
  heartAt: 3, ovacionAt: 5,
};
export const BUTTON_BELL = { left: 0, right: 1, mic: 2, jump: 3 };
export const BELL_NOTES = [523.25, 659.25, 783.99, 1046.5];   // do5, mi5, sol5, do6

export const noteDur = (len) => Math.max(CAMPANERO.minNote, CAMPANERO.maxNote - CAMPANERO.step * (len - 1));

function mulberry(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export function createCampanero(seed = 1) {
  const rnd = mulberry(seed);
  return { rnd, seq: [Math.floor(rnd() * 4)], phase: 'listen', t: 0, idx: 0, rounds: 0, lit: -1, litT: 0, heard: 0 };
}

// pr = botones recién pulsados en este paso ({ left, right, mic, jump, special }). Devuelve los eventos de sonido.
export function stepCampanero(s, pr, dt) {
  const ev = [];
  if (s.phase === 'done') return ev;
  if (pr.special) { s.phase = 'done'; s.lit = -1; return ev; }
  s.t += dt;
  s.litT = Math.max(0, s.litT - dt);
  if (s.phase === 'listen') {
    const d = noteDur(s.seq.length), k = (s.t - CAMPANERO.pause) / d;
    const i = Math.floor(k);
    if (k >= 0 && i < s.seq.length) {
      if (i >= s.heard) { ev.push(`bell${s.seq[i]}`); s.heard = i + 1; }
      s.lit = k - i < CAMPANERO.lit ? s.seq[i] : -1;
    } else if (k >= s.seq.length) { s.phase = 'play'; s.t = 0; s.idx = 0; s.lit = -1; }
    return ev;
  }
  if (s.phase === 'play') {
    if (s.litT <= 0) s.lit = -1;
    const btn = Object.keys(BUTTON_BELL).find((b) => pr[b]);
    if (btn === undefined) return ev;
    const bell = BUTTON_BELL[btn];
    ev.push(`bell${bell}`); s.lit = bell; s.litT = 0.25;
    if (bell !== s.seq[s.idx]) { ev.push('desafina'); s.phase = 'fail'; s.t = 0; return ev; }
    if (++s.idx < s.seq.length) return ev;
    s.rounds++; ev.push('ronda');
    if ([CAMPANERO.heartAt, CAMPANERO.ovacionAt, CAMPANERO.rounds].includes(s.rounds)) ev.push('premio');
    if (s.rounds >= CAMPANERO.rounds) { s.phase = 'won'; s.t = 0; return ev; }
    s.seq.push(Math.floor(s.rnd() * 4));
    s.phase = 'listen'; s.t = 0; s.heard = 0;
    return ev;
  }
  if ((s.phase === 'fail' && s.t >= CAMPANERO.failTime) || (s.phase === 'won' && s.t >= CAMPANERO.wonTime)) { s.phase = 'done'; s.lit = -1; }
  return ev;
}

export function campaneroResult(s) {
  return { rounds: s.rounds, heart: s.rounds >= CAMPANERO.heartAt, ovacion: s.rounds >= CAMPANERO.ovacionAt, mayor: s.rounds >= CAMPANERO.rounds };
}
