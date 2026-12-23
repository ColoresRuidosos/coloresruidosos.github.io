// Historia del Mundo 4 «Psalmos» (v12/v13). Ficción del juego salvo los datos P1–P6, ya
// verificados en spec §3.5 / CONTEXTO.md (Psalmos: 6 sep 2019; adelantado por filtraciones;
// iba a tratar el lado oscuro de Peter Pan; «Codependientes» con Cami; n.º 1 en México —
// fuentes: Wikipedia, Intolerancia Diario, El Informador). Sin datos inventados del disco:
// ni producción ni sencillos más allá de los títulos que ya dan nombre a los enemigos.
// Cada dato sale una sola vez: P1, P2 y P6 al vencer a los Titulares, P3–P5 en las tarjetas.
// P6 «Padre Nuestro» (pre-sencillo 17 may 2019, video de paciente de blanco): verificado por Edgar.

export const ERA_FACTS_W4 = [
  { id: 'P1', text: 'PSALMOS SE ADELANTÓ POR FILTRACIONES ANTES DE SU SALIDA OFICIAL.', source: 'WIKIPEDIA ES · INTOLERANCIA DIARIO' },
  { id: 'P2', text: 'PSALMOS FUE NÚMERO 1 EN VENTAS EN MÉXICO.', source: 'WIKIPEDIA ES · WIKIPEDIA EN' },
  { id: 'P6', text: 'PADRE NUESTRO FUE EL PRE-SENCILLO DE PSALMOS (17 DE MAYO DE 2019); EN EL VIDEO, PEPE VISTE DE BLANCO COMO PACIENTE DE HOSPITAL PSIQUIÁTRICO.', source: 'DATO VERIFICADO DEL DISCO' },
];

export const CHAPTERS_W4 = {
  '4-1': { title: 'LA NAVE', uses: [], lines: ['2019. UNA CATEDRAL AZUL.', 'SU SOMBRA SE LE DESPEGÓ', 'DE LOS PIES.', '', 'PARA SUBIR A LA VIDRIERA', 'TENDRÁ QUE CAMINAR CON ELLA.'] },
  '4-2': { title: 'EL CORO', uses: [], lines: ['EL CORO ESTÁ MÁS ARRIBA.', 'SU SOMBRA YA NO SOLO AYUDA:', 'EMPUJA, Y COPIA SU MICRÓFONO.', '', 'EN LA LUZ DE LA VIDRIERA', 'SE DISUELVE. AHÍ, A SALVO.'] },
  '4-3': { title: 'LA ESQUINA', uses: [], lines: ['ARRIBA HAY UNA ESQUINA', 'Y UNA FIGURA ENCOGIDA.', 'SU SOMBRA SE SEPARA DE ELLA.', '', 'A LA SOMBRA NO SE LE PEGA:', 'SE LA GUÍA A LA LUZ.'] },
};

export const LEVEL_CARDS_W4 = {
  '4-1': { facts: [
    { id: 'P3', text: 'PSALMOS IBA A TRATAR «EL LADO OSCURO DE PETER PAN».', source: 'WIKIPEDIA ES · INTOLERANCIA DIARIO' },
  ] },
  '4-2': { facts: [
    { id: 'P4', text: '«CODEPENDIENTES» ES UN SENCILLO DE PSALMOS CON CAMI.', source: 'WIKIPEDIA · INTOLERANCIA DIARIO · EL INFORMADOR' },
  ] },
  '4-3': { facts: [
    { id: 'P5', text: 'PSALMOS SALIÓ EL 6 DE SEPTIEMBRE DE 2019.', source: 'WIKIPEDIA · INTOLERANCIA DIARIO · EL INFORMADOR' },
  ] },
};
