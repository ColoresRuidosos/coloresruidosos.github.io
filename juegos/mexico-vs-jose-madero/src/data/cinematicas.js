// v8.3 · Escenas al empezar y al terminar cada mundo (spec §3.0f I). Mismo formato que el prólogo:
// `kind` 'dato' (con fuente) o 'ficcion'. No repiten datos de los Titulares ni de las tarjetas (regla v7.3).
export const SCENE_NAMES = ['estadio', 'arena', 'titulares', 'museo', 'puertas', 'puerta', 'calle', 'disco', 'pepe', 'invitacion', 'baile'];

export const WORLD_SCENES = {
  carmesi: {
    intro: [
      { scene: 'puerta', world: 'carmesi', kind: 'ficcion', lines: ['LA PRIMERA PUERTA ES ROJA,', 'COMO UNA ROSA.', 'DETRÁS SE OYE UNA CIUDAD DE NOCHE.'] },
      { scene: 'calle', kind: 'ficcion', lines: ['UNA CALLE ROJA A MEDIANOCHE.', 'PEPE SIENTE QUE ALGO EMPIEZA AQUÍ.'] },
    ],
    outro: [
      { scene: 'disco', kind: 'ficcion', lines: ['EL TEATRO SE VACÍA.', 'EN EL ESCENARIO QUEDAN UN DISCO DE ORO', 'Y UNA ROSA.'] },
      { scene: 'pepe', world: 'carmesi', kind: 'ficcion', lines: ['PEPE RECUERDA DE DÓNDE VIENE.', 'LA PUERTA NEGRA YA ESTÁ ABIERTA.'] },
    ],
  },
  noche: {
    intro: [
      { scene: 'puerta', world: 'noche', kind: 'ficcion', lines: ['LA PUERTA NEGRA DA A UNA CALLE', 'EN BLANCO Y NEGRO.'] },
      { scene: 'invitacion', kind: 'ficcion', lines: ['EN LA MANO, UNA INVITACIÓN SIN NOMBRE:', '«BAILE DE DISFRACES.', 'VEN COMO QUIERAS SER.»'] },
    ],
    outro: [
      { scene: 'baile', kind: 'ficcion', lines: ['VUELVE LA LUZ Y SIGUE EL BAILE.', 'YA NADIE LLEVA MÁSCARA.'] },
      { scene: 'pepe', world: 'noche', kind: 'ficcion', lines: ['PEPE TAMBIÉN SE QUITA LA SUYA.', 'DOS DISCOS. FALTAN SEIS.'] },
    ],
  },
  // v10.5 · Alba: ilustraciones de Gemini por id (a1–a4); si faltan, se dibuja la escena por código.
  alba: {
    intro: [
      { id: 'a1', scene: 'puerta', world: 'alba', kind: 'ficcion', lines: ['LA PUERTA BLANCA DA A LA SALIDA DE LA FIESTA.', 'ADENTRO SIGUE LA MÚSICA; AFUERA, EL SILENCIO.', 'EL CIELO EMPIEZA A ACLARAR.'] },
      { id: 'a2', scene: 'calle', kind: 'ficcion', lines: ['EN EL CAMINO FLOTAN FOTOS', 'DE TODO LO QUE YA VIVIÓ.', 'CADA UNA LE PIDE QUE SE QUEDE.'] },
    ],
    outro: [
      { id: 'a3', scene: 'disco', kind: 'ficcion', lines: ['SALE EL SOL.', 'LA NOSTALGIA SE DESPIDE SONRIENDO.'] },
      { id: 'a4', scene: 'pepe', world: 'alba', kind: 'ficcion', lines: ['PEPE SE TOMA UNA FOTO DEL PRESENTE.', 'TRES DISCOS. FALTAN CINCO.'] },
    ],
  },
  // v13.1 · Psalmos: ilustraciones propias por id (s1–s4, compuestas con el fondo catedral
  // y los sprites del atlas; scripts/paneles_psalmos.py). Si faltan, escena por código.
  psalmos: {
    intro: [
      { id: 's1', scene: 'puerta', world: 'psalmos', kind: 'ficcion', lines: ['LA PUERTA AZUL DA A UNA CATEDRAL', 'EN PENUMBRA, CON VIDRIERAS', 'DE COLORES.'] },
      { id: 's2', scene: 'pepe', world: 'psalmos', kind: 'ficcion', lines: ['AL ENTRAR, SU SOMBRA', 'SE LE DESPEGA DE LOS PIES', 'Y ECHA A CAMINAR CON ÉL.'] },
    ],
    outro: [
      { id: 's3', scene: 'disco', kind: 'ficcion', lines: ['LA VIDRIERA INUNDA LA ESQUINA', 'DE LUZ. LA SOMBRA SE ENCOGE', 'Y VUELVE A SUS PIES.'] },
      { id: 's4', scene: 'pepe', world: 'psalmos', kind: 'ficcion', lines: ['NADIE SE QUEDA SOLO', 'EN LA ESQUINA.', 'CUATRO DISCOS. FALTAN CUATRO.'] },
    ],
  },
};
