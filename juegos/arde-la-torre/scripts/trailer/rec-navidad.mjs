// Tráiler navideño (T11.2, 25 dic) y de todo lo nuevo (TRAILER_VARIANT=todo, con el adelanto 3D): graba escenas con ?navidad. Antes: npm run build.
//   TRAILER_DIR=… node scripts/trailer/rec-navidad.mjs   → <dir>/raw/<escena>/*.webm y marks.json
//   TRAILER_DIR=… TRAILER_VARIANT=navidad python3 -I scripts/trailer/build.py
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
import { resolve } from 'path';
const GAME = resolve(new URL('.', import.meta.url).pathname, '..', '..');
const OUT = resolve(process.env.TRAILER_DIR || resolve(GAME, 'dist', 'trailer'), 'raw') + '/';
const BASE = 'file://' + resolve(GAME, 'dist', 'index.html');
const SIZE = { width: 1920, height: 1080 };
const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const marks = {};
const tap = async (pg, k) => { await pg.keyboard.down(k); await pg.waitForTimeout(90); await pg.keyboard.up(k); await pg.waitForTimeout(250); };
async function scene(name, url, ready, wait, dur, act) {
  const ctx = await b.newContext({ viewport: SIZE, recordVideo: { dir: OUT + name, size: SIZE } });
  const t0 = Date.now();
  const pg = await ctx.newPage();
  await pg.goto(url);
  if (ready) await pg.waitForFunction(ready, null, { timeout: 90000 });
  if (act) await act(pg);
  await pg.waitForTimeout(wait);
  marks[name] = (Date.now() - t0) / 1000;
  await pg.waitForTimeout(dur * 1000 + 300);
  await ctx.close();
  console.log(name, marks[name]);
}
const N = '?nonet&navidad&tony';
const BASE3D = 'file://' + resolve(GAME, 'dist', '3d.html');   // F27: adelanto del parking en 3D
const only = process.argv[2];
const S = [
  ['titulo', BASE + N, null, 1500, 5],
  ['seleccion', BASE + N, () => window.__arde && window.__arde.screen === 'titulo', 200, 4, async (pg) => {
    await tap(pg, 'KeyF'); await tap(pg, 'KeyF'); await tap(pg, 'KeyA');          // J1: Tony
    await tap(pg, 'KeyK'); await tap(pg, 'KeyK');                                  // J2: se une
  }],
  ['nivel1', BASE + N + '&auto=4&bot&seed=21&nivel=1&heroes=tony,antonio,pepe,dani', () => window.__arde.screen === 'juego', 3000, 7],
  ['nivel3', BASE + N + '&auto=4&bot&seed=13&nivel=3&heroes=antonio,pepe,dani,jota',
    () => window.__arde.screen === 'juego' && window.__arde.world.fighters.some((f) => f.type === 'director' && f.entered), 800, 5],
  ['sorpresa', BASE + N + '&auto=4&bot&seed=7&nivel=4&heroes=antonio,pepe,dani,jota',
    () => window.__arde.screen === 'juego' && window.__arde.world.fighters.some((f) => f.type === 'presidente' && f.entered), 0, 7, async (pg) => {
      await pg.waitForTimeout(1500);
      await pg.evaluate(() => { const w = window.__arde.world; for (const f of w.fighters) if (f.team === 'e') { f.hp = 0; f.state = 'dead'; f.removed = true; } w.pending = []; });
    }],
  ['nivel3d', BASE3D + N + '&auto=4&bot&seed=21&nivel=1&heroes=tony,antonio,pepe,dani', () => window.__arde.screen === 'juego' && window.__arde.view3d.active, 2500, 7],
  ['concierto', BASE + N + '&auto=4&bot&concierto&heroes=antonio,pepe,dani,jota',
    () => window.__arde.screen === 'concierto' && window.__arde.concert.started, 14000, 10],
];
for (const s of S) if (!only || s[0] === only) await scene(...s);
await b.close();
import('fs').then((fs) => fs.writeFileSync(OUT + `marks${only ? '-' + only : ''}.json`, JSON.stringify(marks)));
