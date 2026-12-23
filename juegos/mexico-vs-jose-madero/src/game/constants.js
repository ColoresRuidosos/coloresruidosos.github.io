// Unidades: píxeles lógicos y segundos. Paso fijo de 60 Hz.
export const W = 320, H = 224, TILE = 16, DT = 1 / 60;

export const P = {
  w: 14, h: 40, // sprite oficial de 48 px (art/source/pepe-sheet.jpg)
  accel: 1100, airAccel: 800, friction: 1300, maxRun: 165, // v5: más rápido
  gravity: 1400, jumpVel: 430, jumpCut: 150, maxFall: 420,
  coyote: 6, buffer: 6, // frames
  stompBounce: 300, invuln: 1.5, knockback: 160,
};

export const MIC = { range: 76, outSpeed: 520, backSpeed: 620, pull: 360, hookRadius: 12, releaseVx: 220, releaseVy: 300, aimY: 48, handX: 18, handY: 29 };
export const FREEZE = 0.6; // s que congela el flash del Paparazzi

// v5 · Ritmo y puntuación (spec §3.0d).
export const HITSTOP = 4; // fotogramas de parón al vencer a un enemigo
export const COMBO_WINDOW = 2; // s entre enemigos para mantener el combo
export const POINTS = 100; // × combo
export const OVATION = { max: 100, perHit: 12 }; // × combo
export const GUITAR = { reach: 176, invuln: 1, fx: 0.8 }; // px a cada lado de Pepe («en pantalla»)
export const AMP = { time: 10, mult: 2 };
// v8.3 · Título del juego (⏳ el usuario decide el definitivo): una entrada por línea de la portada.
export const GAME_TITLE = ['MÉXICO', 'VS.', 'JOSÉ MADERO'];
// v8.3 · Pose de festejo al vencer a un jefe (s).
export const VICTORY = { time: 3, skip: 0.5 };
// v8.2 · Más ayudas (spec §3.0f H).
export const PUA = { time: 15, speed: 300, range: 200, w: 8, h: 6 }; // Púa de guitarra
export const STAR = { time: 8 }; // Antifaz de la fiesta: invencible
export const DROP_EVERY = 6; // cada 6 enemigos vencidos cae una carta

export const ENEMY = {
  titular: { w: 18, h: 30, speed: 30 },
  paparazzi: { w: 18, h: 40, speed: 22, sight: 120, aim: 0.7, flash: 0.25, cool: 1.2 },
  reportero: { w: 18, h: 42, speed: 20, sight: 140, windup: 0.25, dash: 0.7, dashSpeed: 170, rest: 0.7 },
  // v5 · Carmesí (voladores: no les afecta la gravedad)
  rumor: { w: 22, h: 18, speed: 40, amp: 10, sight: 28, dive: 260, climb: 90, fly: true },
  traidor: { w: 16, h: 24, sight: 150, aim: 0.6, lunge: 230, lungeT: 0.55, rest: 0.8, back: 60, fly: true },
  // v7 · Noche (spec §3.0f E)
  // v8.1 · Invitados disfrazados de la fiesta (spec §3.0f G). `speed2` y demás «2»: sin disfraz.
  gigante: { w: 22, h: 44, speed: 18, speed2: 40, sight: 160, costumeHits: 2, push: 2 },
  invisible: { w: 16, h: 40, speed: 28, speed2: 60, sight: 220 },
  anfibio: { w: 18, h: 30, speed: 0, speed2: 0, sight: 56, warn: 0.45, jumpV: 560, rest: 1.2, rest2: 0.6, hide: 8 },
  llorona: { w: 18, h: 36, speed: 22, speed2: 40, sight: 220, cry: 64, slow: 1.0, cool: 2.5, fly: true },
  charro: { w: 18, h: 42, speed: 22, speed2: 34, sight: 140, windup: 0.3, dash: 0.7, dashSpeed: 180, dashSpeed2: 240, rest: 0.7 },
  murcielago: { w: 16, h: 12, sight: 40, swoop: 1.3, depth: 72, speed: 110, rest: 1.0, fly: true },
  // v12 · Psalmos: Chambelán en solitario, vals predecible (paso-paso-giro; se vence pisando entre giros).
  chambelan: { w: 16, h: 38, speed: 44, vals: 1.8 },
  // Codependientes: pareja unida por la cadena (sprite ancho 64×44). Hay que vencer a los
  // dos: el primer golpe tumba a uno y el otro se enfurece y corre arrastrando la cadena.
  codependientes: { w: 44, h: 36, speed: 26, furiaSpeed: 98, sight: 230 },
  // Camisa de fuerza («Padre Nuestro»): se acerca a tumbos y si te toca te atrapa;
  // el minijuego de alternar ◀ ▶ decide si te sueltas (ver CAPTURA en game.js).
  camisa: { w: 18, h: 42, speed: 24, chase: 58, sight: 150 },
  fantasma: { w: 18, h: 22, speed: 26, sight: 220, fly: true },
};

// v7 · Farol de Noche: radio de luz en px; se gasta en `duration` s y nunca baja de `min`.
export const LANTERN = { max: 96, min: 40, duration: 40 };
// v7 · Jefe El Enmascarado del Lago ⏳ (provisional, spec §3.0f E).
// Jefe El Enmascarado (spec §3.0f G, v8.1): repertorio de ataques. Tiempos en s, velocidades en px/s.
export const MASK = {
  w: 28, h: 50, hp: 8, phase2: 4, hurtT: 0.3, spot: 3, walk: 40, idle: 0.6, blackout: 0.6,
  lurk: 0.8, lurk2: 0.55, dash: 230, dash2: 270, dashMax: 3, stun: 1.0, // embestida
  crouch: 0.35, leapH: 90, landed: 0.8, wave: 160, waveLife: 0.9, // salto encima + ondas
  aim: 0.5, maskSpeed: 150, recover: 0.8, // máscaras
  fade: 0.6, claw: 0.3, clawReach: 26, clawRecover: 0.6, // niebla
  summon: 1.0, // invitados (fase 2)
};

// Jefe Cámara Flash-Bot (spec §3.0d).
export const BOSS = {
  w: 60, h: 56, hp: 6, phase2: 3,
  walk: 1.6, speed: 40, speed2: 70,
  charge: 0.8, beam: 0.4, exposed: 2.0, hurtT: 0.35, retreat: 150, retreatT: 1.0,
  beamLow: 14, beamHigh: 54, beamH: 12, // altura del centro del rayo sobre el suelo y grosor
};

// Cinemática de entrada del jefe (spec §3.0d): tiempos en segundos.
export const INTRO = { total: 4.5, skip: 0.5, walk: 1.3, walkDist: 96, dropStart: 1.4, dropEnd: 1.9, dropH: 190, card: 2.1, fight: 3.7 };

// v10 · Mundo 3 «Alba», paseo sin daño (spec §3.0f Q).
export const ALBA = {
  still: 3, drag: 20,               // la nostalgia: tras 3 s quieto, te arrastra a 20 px/s
  recuerdoSpeed: 30, recuerdoPush: 48, recuerdoSee: 220, sepia: 0.4,   // polaroids que te regresan 48 px
  wheelSpeed: 0.6, wheelR: 56, cabins: 4, cabinW: 22,                  // la Maldita Rueda
  luzTime: 10,                      // Luz del Alba: las plataformas de luz duran 10 s
  pasajeT: 5, sitT: 1,              // pasaje en pantalla 5 s; sentarse tras 1 s quieto en una banca
  // v10.2 · Jefe «La Nostalgia»: recuerdos de los jefes anteriores en sepia y más lentos (×0,7).
  boss: {
    throwEvery: 2.2, beamSpeed: 140, dashSpeed: 150, maskSpeed: 110, lead: 120,
    rays: [96, 224, 352],             // rayos de sol de la fase 1 (px desde el inicio de la arena)
    reverseEvery: 4, reverseFor: 2, warn: 0.6,   // fase 2: la noria se invierte
    wind: 40, walk: 400,              // fase 3: viento en contra y lo que hay que caminar
    bye: 4, lineT: 3,                 // despedida y frases en pantalla
  },
};

// v12 · Mundo 4 «Psalmos»: la sombra copia a Pepe con 0,8 s de retraso (48 fotogramas a 60 Hz,
// búfer determinista), pisa placas que abren rejas (la reja aguanta `linger` s tras soltarse la placa)
// y se disuelve dentro de los haces de las vidrieras. Caer regresa al checkpoint sin perder corazón.
// Fase 3 (4-2 «El Coro»): la sombra también copia el micrófono y empuja sin dañar (el peligro es
// caerse); los haces son el refugio donde se disuelve.
export const PSALMOS = { delay: 48, linger: 2, push: 235, pushCool: 0.35, micPush: 270 };
// Minijuego de escape de la camisa: alternancias para llenar la barra y tiempo límite.
// v13.1: 8 alternancias en 5 s con desgaste 0,12/s: a 2 por segundo te sueltas con margen.
export const CAPTURA = { need: 8, limit: 5, decay: 0.12, stun: 3, invuln: 1.6 };

// v13 · Jefa «La Sombra» (4-3 «La Esquina», acción suave con final de paseo): no se le pega.
// Copia los desplazamientos de Pepe a gran escala, ataca en picado y con manos de sombra; si el
// picado cae en un haz queda expuesta y el micrófono a la campana abre más luz. Con 3 aperturas
// se encoge y se funde con Pepe. Tiempos en s, velocidades en px/s.
export const SOMBRA = {
  w: 56, h: 84, aperturas: 3, hurtT: 0.3,
  copia: 2.4, copia2: 1.9, copia3: 1.5,      // flota copiando a Pepe antes de atacar
  aviso: 0.75, aviso3: 0.6,                   // telegrafía el picado (marca en el suelo)
  picado: 430, suelo: 0.85,                   // velocidad del picado y tiempo en el suelo si falla
  expuesta: 5.5,                              // en el haz: ventana para tocar la campana
  manosAviso: 0.65, manos: 0.55, manosCada: 2, // manos de sombra desde el suelo
  encoge: 3.4,                                // fusión final
};
