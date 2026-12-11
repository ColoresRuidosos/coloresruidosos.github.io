// v12 (spec §3.0f S): pantalla del minijuego «El campanero» (por código). Se juega igual sin sonido.
import { W, H } from '../game/constants.js';
import { CAMPANERO } from '../game/campanero.js';

const R = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
const LABELS = ['◀', '▶', 'B', 'A'];
const KEYS = ['←', '→', 'X', 'Z'];

function bell(g, cx, top, n, lit, t, flashes) {
  const swing = lit ? Math.round(Math.sin(t * 14) * 3) : 0;
  R(g, '#5a4632', cx - 1, top - 30, 2, 30);                       // cuerda
  const x = cx + swing, y = top;
  const body = lit ? '#ffd34a' : '#b98a3c', shade = lit ? '#e0a92a' : '#7a5a26', ink = '#1b1226';
  if (lit && flashes) { g.save(); g.globalAlpha = 0.25; R(g, '#ffe9a0', x - 24, y - 6, 48, 50); g.restore(); }
  R(g, ink, x - 9, y - 2, 18, 6); R(g, body, x - 8, y - 1, 16, 5);          // corona
  R(g, ink, x - 14, y + 3, 28, 26); R(g, body, x - 13, y + 4, 26, 24);      // cuerpo
  R(g, shade, x + 5, y + 6, 6, 21);
  R(g, ink, x - 17, y + 27, 34, 5); R(g, body, x - 16, y + 28, 32, 3);      // boca
  R(g, ink, x - 3, y + 31, 6, 5); R(g, lit ? '#fff3c4' : '#8a6a30', x - 2, y + 31, 4, 4);   // badajo
}

export function drawCampanero(g, s, t, txt, { flashes = true, touch = false, best = 0 } = {}) {
  // Campanario azul de noche: arcos de piedra y viga.
  R(g, '#0d1636', 0, 0, W, H);
  for (let i = 0; i < 5; i++) { R(g, '#14224d', 8 + i * 64, 18, 48, 120); R(g, '#1c2f66', 14 + i * 64, 24, 36, 108); R(g, '#0d1636', 18 + i * 64, 30, 28, 96); }
  R(g, '#3a2a1c', 0, 56, W, 8); R(g, '#5a4632', 0, 56, W, 2);
  txt(g, 'EL CAMPANERO', W / 2, 6, { scale: 2, align: 'center', color: '#ffd34a' });
  const len = s.seq.length;
  txt(g, `RONDA ${Math.min(len, CAMPANERO.rounds)}/${CAMPANERO.rounds} · RÉCORD ${best}`, W / 2, 26, { align: 'center', color: '#9fb4ff' });
  // Las 4 campanas, con su número y su botón.
  for (let n = 0; n < 4; n++) {
    const cx = 52 + n * 72;
    bell(g, cx, 94, n, s.lit === n, t, flashes);
    txt(g, String(n + 1), cx, 140, { align: 'center', color: s.lit === n ? '#ffd34a' : '#e6e9f0' });
    R(g, '#1b1226', cx - 11, 152, 22, 14); R(g, s.lit === n ? '#ffd34a' : '#2a3a72', cx - 10, 153, 20, 12);
    txt(g, touch ? LABELS[n] : KEYS[n], cx, 156, { align: 'center', color: s.lit === n ? '#1b1226' : '#ffffff', shadow: null });
  }
  // Estado.
  const msg = s.phase === 'listen' ? 'ESCUCHA…'
    : s.phase === 'play' ? `¡TU TURNO! ${s.idx}/${len}`
    : s.phase === 'fail' ? '¡DESAFINASTE!'
    : s.phase === 'won' ? '¡CAMPANERO MAYOR!' : '';
  const col = s.phase === 'fail' ? '#ff9a5a' : s.phase === 'won' ? '#ffd34a' : '#ffffff';
  txt(g, msg, W / 2, 178, { scale: 2, align: 'center', color: col });
  const prize = s.rounds >= CAMPANERO.ovacionAt ? 'PREMIO: ♥ + OVACIÓN LLENA' : s.rounds >= CAMPANERO.heartAt ? 'PREMIO: ♥' : `RONDA ${CAMPANERO.heartAt}: ♥ · RONDA ${CAMPANERO.ovacionAt}: OVACIÓN`;
  txt(g, prize, W / 2, 198, { align: 'center', color: '#9fb4ff' });
  txt(g, touch ? '★ SALIR' : 'C / ★ SALIR', W / 2, 212, { align: 'center', color: '#8a93a8' });
}
