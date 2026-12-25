// Cajas y papeleras (F25): pixel art por código con volumen (tablas, sombra, tapa y brillo), a la altura de los fondos.
// (x, y) = centro de la base sobre el suelo.
const OUT = '#1a1018';
const r = (ctx, c, x, y, w, h) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };

export function drawCrate(ctx, x, y) {
  r(ctx, 'rgba(0,0,0,0.35)', x - 12, y - 1, 25, 3);                 // sombra de contacto
  r(ctx, OUT, x - 11, y - 25, 22, 25);
  r(ctx, '#b07a42', x - 10, y - 24, 20, 23);                         // cara
  for (const yy of [y - 17, y - 9]) { r(ctx, '#6e4522', x - 10, yy, 20, 1); r(ctx, '#c99258', x - 10, yy + 1, 20, 1); }   // juntas de tablas
  r(ctx, '#9a6634', x - 7, y - 21, 3, 1); r(ctx, '#9a6634', x + 2, y - 13, 4, 1); r(ctx, '#9a6634', x - 4, y - 5, 3, 1);   // veta
  // marco: postes, travesaño de arriba y de abajo
  r(ctx, '#8c5a2c', x - 10, y - 24, 3, 23); r(ctx, '#8c5a2c', x + 7, y - 24, 3, 23);
  r(ctx, '#8c5a2c', x - 10, y - 24, 20, 3); r(ctx, '#8c5a2c', x - 10, y - 4, 20, 3);
  r(ctx, '#d9a464', x - 10, y - 24, 20, 1); r(ctx, '#d9a464', x - 10, y - 24, 1, 23);   // luz de arriba a la izquierda
  r(ctx, '#5a3a1c', x + 9, y - 23, 1, 22); r(ctx, '#5a3a1c', x - 9, y - 2, 19, 1);      // sombra
  // tirante en diagonal, escalonado
  for (let i = 0; i < 7; i++) { r(ctx, '#8c5a2c', x - 7 + i * 2, y - 6 - i * 2, 3, 2); r(ctx, '#d9a464', x - 7 + i * 2, y - 6 - i * 2, 2, 1); }
  // clavos
  for (const [dx, dy] of [[-9, -23], [8, -23], [-9, -3], [8, -3]]) r(ctx, '#3a2a1a', x + dx, y + dy, 1, 1);
}

export function drawBin(ctx, x, y) {
  r(ctx, 'rgba(0,0,0,0.35)', x - 9, y - 1, 19, 3);
  r(ctx, OUT, x - 8, y - 19, 16, 19);                                // cuerpo
  r(ctx, '#6f8f9c', x - 7, y - 18, 14, 17);
  r(ctx, '#4d6b77', x - 7, y - 18, 2, 17); r(ctx, '#4d6b77', x + 4, y - 18, 3, 17);     // volumen del cilindro
  r(ctx, '#89a9b5', x - 4, y - 18, 2, 17); r(ctx, '#c4dbe3', x - 3, y - 17, 1, 15);     // brillo
  for (const yy of [y - 14, y - 7]) { r(ctx, '#3f5a66', x - 7, yy, 14, 1); r(ctx, '#9dbbc6', x - 7, yy + 1, 14, 1); }   // aros
  r(ctx, '#3f5a66', x - 7, y - 2, 14, 1);
  r(ctx, OUT, x - 9, y - 22, 18, 4);                                 // tapa
  r(ctx, '#8fb0bc', x - 8, y - 21, 16, 2); r(ctx, '#d3e6ec', x - 8, y - 21, 16, 1); r(ctx, '#4d6b77', x + 4, y - 20, 4, 1);
  r(ctx, OUT, x - 3, y - 25, 6, 3); r(ctx, '#6f8f9c', x - 2, y - 24, 4, 1);              // asa
}

export const CHIP_COLOR = { caja: ['#b07a42', '#8c5a2c'], papelera: ['#6f8f9c', '#c4dbe3'] };
