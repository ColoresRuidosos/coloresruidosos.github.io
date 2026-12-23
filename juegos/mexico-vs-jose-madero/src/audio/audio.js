// Audio 100 % original: tema chiptune generado por código + efectos sintetizados.
// (No se usa música de José Madero: requeriría licencia del editor. Ver specs/spec.md.)
const midi = (n) => 440 * 2 ** ((n - 69) / 12);

// Tema rockero en Mi menor, 140 bpm: Em | C | G | D.
function renderTheme(sr) {
  const bpm = 140, beat = 60 / bpm, bar = beat * 4, bars = 8, n = Math.round(bars * bar * sr);
  const out = new Float32Array(n);
  const chords = [[40, [64, 67, 71]], [36, [60, 64, 67]], [43, [67, 71, 74]], [38, [62, 66, 69]]];
  const lead = [0, 2, 1, 2, 0, -1, 2, 1, 0, 1, 2, 3, 2, 1, 0, -1];
  let lfsr = 1, phB = 0, phL = 0;
  const noise = () => { const b = (lfsr ^ (lfsr >> 1)) & 1; lfsr = (lfsr >> 1) | (b << 14); return lfsr & 1 ? 1 : -1; };
  for (let i = 0; i < n; i++) {
    const t = i / sr, b = Math.floor(t / bar) % bars, inBar = t - Math.floor(t / bar) * bar;
    const [bass, tones] = chords[b % 4];
    const e = Math.floor(inBar / (beat / 2)), tIn = inBar - e * (beat / 2);
    phB += midi(bass + (e % 2 ? 12 : 0)) / sr;
    let s = (1 - 4 * Math.abs((phB % 1) - 0.5)) * 0.22;
    const idx = b >= 4 ? lead[(e + b * 8) % 16] : (e % 2 ? -1 : e % 3);
    if (idx >= 0) {
      const note = idx === 3 ? tones[0] + 12 : tones[idx] + 12;
      phL += midi(note) / sr;
      s += ((phL % 1) < 0.25 ? 1 : -1) * 0.09 * Math.max(0, 1 - tIn / (beat * 0.55));
    }
    const bt = Math.floor(inBar / beat), tb = inBar - bt * beat;
    if (bt % 2 === 0 && tb < 0.1) s += Math.sin(2 * Math.PI * (55 + 90 * (1 - tb / 0.1)) * tb) * 0.3 * (1 - tb / 0.1);
    if (bt % 2 === 1 && tb < 0.09) s += noise() * 0.1 * (1 - tb / 0.09);
    if (tIn < 0.02) s += noise() * 0.035;
    out[i] = Math.tanh(s * 1.1) * 0.8;
  }
  return out;
}

// v13 · Temas propios de Psalmos (originales, como todo el audio del juego): órgano de
// catedral en La menor a 92 bpm para el ascenso, y arpegio tenso a 132 bpm para La Sombra.
// El patrón de audio era un solo tema en bucle; `setMood` cambia el bucle sin romper nada
// (mismo gain, mismo interruptor de música).
function renderPsalmosTheme(sr, boss = false) {
  const bpm = boss ? 132 : 92, beat = 60 / bpm, bar = beat * (boss ? 4 : 3), bars = 8;
  const n = Math.round(bars * bar * sr);
  const out = new Float32Array(n);
  // Am | F | C | G (ascenso) · Am | Am | F | E (jefa, con sensible)
  const chords = boss
    ? [[45, [57, 60, 64]], [45, [57, 60, 64]], [41, [53, 57, 60]], [40, [52, 56, 59]]]
    : [[45, [57, 60, 64]], [41, [53, 57, 60]], [48, [60, 64, 67]], [43, [55, 59, 62]]];
  const arp = boss ? [0, 1, 2, 1, 0, 2, 1, 2] : [0, 1, 2, 1, 2, 0];
  const phases = [0, 0, 0, 0];
  let phB = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr, b = Math.floor(t / bar) % bars, inBar = t - Math.floor(t / bar) * bar;
    const [bass, tones] = chords[b % 4];
    const step = boss ? beat / 2 : beat / 2;
    const e = Math.floor(inBar / step), tIn = inBar - e * step;
    // Órgano: acorde sostenido con armónicos suaves y ataque lento.
    let s = 0;
    const swell = Math.min(1, inBar / (beat * 0.8)) * Math.min(1, (bar - inBar) / (beat * 0.5) + 0.25);
    tones.forEach((note, k) => {
      phases[k] += midi(note) / sr;
      s += Math.sin(2 * Math.PI * phases[k]) * 0.055 + Math.sin(4 * Math.PI * phases[k]) * 0.018;
    });
    phB += midi(bass - 12) / sr;
    s += Math.sin(2 * Math.PI * phB) * 0.11;
    s *= swell;
    // Campanita / arpegio: la vidriera (ascenso) o la sombra que copia (jefa).
    const idx = arp[e % arp.length];
    const note = tones[idx] + 12;
    const bell = Math.sin(2 * Math.PI * midi(note) * tIn) * Math.exp(-tIn * (boss ? 7 : 4));
    s += bell * (boss ? 0.075 : 0.06);
    if (boss && e % 4 === 0 && tIn < 0.09) s += Math.sin(2 * Math.PI * (60 + 70 * (1 - tIn / 0.09)) * tIn) * 0.22 * (1 - tIn / 0.09);
    out[i] = Math.tanh(s * 1.15) * 0.8;
  }
  return out;
}

// Render puro por ambiente (testeable en Node): 'base' | 'psalmos' | 'psalmos-jefe'.
export function renderMood(mood, sr) {
  if (mood === 'psalmos') return renderPsalmosTheme(sr, false);
  if (mood === 'psalmos-jefe') return renderPsalmosTheme(sr, true);
  return renderTheme(sr);
}

export function createAudio() {
  let ctx = null, music = null, musicGain = null, musicOn = true, gain = null, mood = 'base', moodWanted = 'base';
  const ensure = () => {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    gain = ctx.createGain(); gain.gain.value = 0.5; gain.connect(ctx.destination);
    return ctx;
  };
  const tone = (type, f0, f1, dur, vol = 0.25) => {
    if (!ensure()) return;
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(gain); o.start(t); o.stop(t + dur);
  };
  const SFX = {
    jump: () => tone('square', 320, 640, 0.12, 0.12),
    mic: () => tone('sawtooth', 900, 300, 0.1, 0.08),
    hook: () => tone('square', 600, 1200, 0.08, 0.1),
    release: () => tone('square', 500, 900, 0.1, 0.1),
    stomp: () => tone('square', 400, 120, 0.12, 0.16),
    defeat: () => { tone('square', 660, 660, 0.06, 0.1); setTimeout(() => tone('square', 990, 990, 0.1, 0.1), 60); },
    piece: () => { tone('square', 988, 988, 0.05, 0.1); setTimeout(() => tone('square', 1319, 1319, 0.12, 0.1), 50); },
    hurt: () => tone('sawtooth', 300, 80, 0.3, 0.16),
    flash: () => tone('square', 2400, 1800, 0.06, 0.06),
    dash: () => tone('sawtooth', 200, 500, 0.15, 0.08),
    checkpoint: () => tone('triangle', 523, 1046, 0.25, 0.2),
    won: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone('square', f, f, 0.15, 0.12), i * 110)),
    // v5 · Carmesí
    guitar: () => [330, 392, 494, 659, 784, 988].forEach((f, i) => setTimeout(() => { tone('sawtooth', f, f * 1.01, 0.16, 0.12); tone('square', f / 2, f / 2, 0.16, 0.06); }, i * 55)),
    powerup: () => [523, 784, 1046].forEach((f, i) => setTimeout(() => tone('square', f, f, 0.08, 0.1), i * 60)),
    heal: () => [659, 880].forEach((f, i) => setTimeout(() => tone('triangle', f, f, 0.12, 0.18), i * 80)),
    dive: () => tone('square', 1200, 300, 0.25, 0.06),
    charge: () => tone('sawtooth', 200, 1400, 0.8, 0.07),
    beam: () => tone('sawtooth', 1600, 400, 0.4, 0.09),
    exposed: () => tone('square', 900, 700, 0.15, 0.08),
    clank: () => tone('square', 180, 160, 0.08, 0.12),
    bosshit: () => { tone('sawtooth', 300, 60, 0.25, 0.2); setTimeout(() => tone('square', 900, 900, 0.06, 0.1), 40); },
    bossdown: () => [784, 659, 784, 1046, 1318].forEach((f, i) => setTimeout(() => tone('square', f, f, 0.18, 0.13), i * 140)),
    bossintro: () => tone('triangle', 60, 40, 1.2, 0.25),
    bossland: () => { tone('sawtooth', 120, 30, 0.45, 0.3); tone('square', 70, 40, 0.3, 0.2); },
    bosscard: () => [[220, 277, 330], [208, 262, 311]].forEach((ch, i) => setTimeout(() => ch.forEach((f) => tone('sawtooth', f, f, 0.4, 0.07)), i * 260)),
    fight: () => [392, 523, 659, 784].forEach((f, i) => setTimeout(() => tone('square', f, f, 0.12, 0.12), i * 70)),
    // v10 · Alba: efectos suaves (paseo, nada suena a daño)
    pasaje: () => [523, 659, 784].forEach((f, i) => setTimeout(() => tone('triangle', f, f, 0.3, 0.12), i * 120)),
    recuerdo: () => tone('triangle', 440, 330, 0.3, 0.1),
    disuelve: () => tone('triangle', 880, 1320, 0.15, 0.08),
    sit: () => tone('triangle', 392, 330, 0.25, 0.1),
    rayo: () => [784, 988, 1175].forEach((f, i) => setTimeout(() => tone('triangle', f, f, 0.15, 0.12), i * 70)),
    rebobina: () => tone('triangle', 660, 330, 0.5, 0.08),
    despedida: () => [392, 494, 587, 784].forEach((f, i) => setTimeout(() => tone('triangle', f, f, 0.4, 0.12), i * 220)),
    gameover: () => [392, 330, 262].forEach((f, i) => setTimeout(() => tone('triangle', f, f, 0.25, 0.2), i * 180)),
    // v12 · Psalmos: la placa que pisa la sombra y la reja que se abre
    plate: () => tone('triangle', 330, 262, 0.12, 0.14),
    gate: () => { tone('square', 196, 196, 0.1, 0.1); setTimeout(() => tone('triangle', 523, 784, 0.2, 0.14), 80); },
    // v13 · Psalmos 4-2/4-3: empujón de la sombra, furia y cadena, campana y fusión
    empujon: () => tone('triangle', 220, 140, 0.14, 0.12),
    sombraMic: () => tone('sawtooth', 600, 240, 0.1, 0.05),
    // Camisa de fuerza («Padre Nuestro»): correas que aprietan, forcejeo y escape.
    captura: () => { tone('sawtooth', 220, 110, 0.25, 0.16); setTimeout(() => tone('square', 147, 147, 0.18, 0.12), 90); },
    forcejeo: () => tone('square', 500 + Math.random() * 300, 300, 0.05, 0.07),
    escape: () => [392, 523, 659, 784].forEach((f, i) => setTimeout(() => tone('square', f, f, 0.09, 0.11), i * 55)),
    atrapado: () => tone('sawtooth', 196, 65, 0.5, 0.18),
    furia: () => { tone('sawtooth', 392, 392, 0.09, 0.12); setTimeout(() => tone('sawtooth', 587, 587, 0.14, 0.12), 80); },
    cadena: () => { tone('square', 1568, 1568, 0.05, 0.08); setTimeout(() => tone('square', 1175, 1175, 0.07, 0.08), 50); },
    aviso: () => tone('triangle', 880, 880, 0.12, 0.08),
    picado: () => tone('sawtooth', 1400, 300, 0.3, 0.08),
    manos: () => tone('triangle', 164, 98, 0.4, 0.14),
    campana: () => { tone('sine', 1319, 1318, 0.7, 0.16); tone('sine', 2637, 2636, 0.4, 0.05); },
    luz: () => [659, 880, 1319].forEach((f, i) => setTimeout(() => tone('triangle', f, f, 0.3, 0.1), i * 90)),
    fusion: () => [523, 659, 784, 1046, 1319].forEach((f, i) => setTimeout(() => tone('triangle', f, f, 0.5, 0.11), i * 180)),
    // v12 · Psalmos: el campanero (do, mi, sol, do agudo; timbre de campana: fundamental + armónico)
    bell0: () => { tone('triangle', 523, 523, 0.7, 0.2); tone('sine', 1308, 1300, 0.5, 0.06); },
    bell1: () => { tone('triangle', 659, 659, 0.7, 0.2); tone('sine', 1648, 1640, 0.5, 0.06); },
    bell2: () => { tone('triangle', 784, 784, 0.7, 0.2); tone('sine', 1960, 1950, 0.5, 0.06); },
    bell3: () => { tone('triangle', 1047, 1047, 0.7, 0.2); tone('sine', 2617, 2600, 0.5, 0.06); },
    desafina: () => { tone('sawtooth', 300, 220, 0.45, 0.12); tone('sawtooth', 311, 230, 0.45, 0.1); },
    ronda: () => [784, 1047].forEach((f, i) => setTimeout(() => tone('square', f, f, 0.09, 0.08), 250 + i * 80)),
    premio: () => [523, 659, 784, 1047, 1319].forEach((f, i) => setTimeout(() => tone('square', f, f, 0.1, 0.1), 500 + i * 70)),
  };
  const startMusic = () => {
    const data = renderMood(moodWanted, ctx.sampleRate);
    const buf = ctx.createBuffer(1, data.length, ctx.sampleRate);
    buf.copyToChannel(data, 0);
    if (music) { try { music.stop(); } catch { /* ya parado */ } music.disconnect(); }
    music = ctx.createBufferSource(); music.buffer = buf; music.loop = true;
    musicGain ??= ctx.createGain();
    musicGain.gain.value = 0.55;
    music.connect(musicGain); musicGain.connect(gain); music.start();
    mood = moodWanted;
  };
  return {
    unlock() {
      if (!ensure()) return;
      if (ctx.state === 'suspended') ctx.resume();
      if (!music && musicOn) startMusic();
    },
    // Cambia el tema en bucle (Psalmos y su jefa tienen el suyo). Sin contexto aún,
    // queda anotado y suena al desbloquear el audio.
    setMood(next) {
      moodWanted = next;
      if (ctx && music && musicOn && mood !== next) startMusic();
    },
    toggleMusic() {
      musicOn = !musicOn;
      if (gain) gain.gain.value = musicOn ? 0.5 : 0;
      return musicOn;
    },
    play(events) { if (musicOn) for (const e of events) SFX[e]?.(); },
  };
}
