import { W, H } from '../game/constants.js';

export const LEAD = 24; // px que la cámara mira por delante de Pepe
const LEAD_SPEED = 1.5; // px por fotograma: el margen se desliza al girar (🐞 v7.3: antes saltaba 48 px)
const FREE = 8; // px por fotograma que la cámara sigue sin suavizar (Pepe a tope va a 2,75)

// Encuadre ideal: Pepe un poco a la izquierda del centro, con `lead` de adelanto, sin salirse del nivel.
export function followCamera(camX, targetX, levelWidth, lead = 0) {
  const want = targetX - W * 0.42 + lead;
  return Math.round(Math.max(0, Math.min(levelWidth - W, want)));
}

// v12 · Eje Y (ascenso de Psalmos): Pepe un poco por debajo del centro, para ver el peldaño siguiente.
// Niveles de 14 tiles (224 px = alto de pantalla) → camY = 0 siempre: compatibilidad total.
export function followCameraY(targetY, levelHeight) {
  const want = targetY - H * 0.55;
  return Math.round(Math.max(0, Math.min(Math.max(0, levelHeight - H), want)));
}

// Cámara con estado: se coloca directamente al cargar un nivel...
// `targetY`/`levelHeight` son opcionales: sin ellos, camY queda en 0 (mundos horizontales).
export function createCamera(targetX, levelWidth, facing = 1, targetY = null, levelHeight = H) {
  const lead = facing * LEAD;
  return { x: followCamera(0, targetX, levelWidth, lead), lead, y: targetY == null ? 0 : followCameraY(targetY, levelHeight) };
}

// ...y después se desliza. `facing` 0 = sin adelanto (combate con el jefe).
// En Y hay zona muerta (36 %–64 % de la pantalla): saltos y peldaños cortos no mueven la cámara;
// solo se desplaza cuando Pepe sale de la banda, y se queda en los bordes del nivel.
export function stepCamera(cam, targetX, levelWidth, facing, targetY = null, levelHeight = H) {
  const goal = facing * LEAD;
  cam.lead += Math.max(-LEAD_SPEED, Math.min(LEAD_SPEED, goal - cam.lead));
  const want = followCamera(0, targetX, levelWidth, cam.lead);
  const d = want - cam.x;
  // Movimientos normales: exactos. Saltos grandes de encuadre: se reparten en varios fotogramas.
  cam.x = Math.abs(d) <= FREE ? want : Math.round(cam.x + Math.sign(d) * Math.max(FREE, Math.abs(d) * 0.12));
  if (targetY != null) {
    const top = cam.y + H * 0.36, bottom = cam.y + H * 0.64;
    let wantY = cam.y;
    if (targetY < top) wantY = targetY - H * 0.36;
    else if (targetY > bottom) wantY = targetY - H * 0.64;
    wantY = Math.round(Math.max(0, Math.min(Math.max(0, levelHeight - H), wantY)));
    const dy = wantY - cam.y;
    // Respawn en un checkpoint lejano: encuadre directo, sin barrer medio nivel con Pepe fuera de pantalla.
    cam.y = Math.abs(dy) > H * 0.9 ? wantY
      : Math.abs(dy) <= FREE ? wantY
      : Math.round(cam.y + Math.sign(dy) * Math.max(FREE, Math.abs(dy) * 0.12));
  }
  return cam.x;
}
