// Falso 3D (F27): cuentas sin Three.js (para poder probarlas en Node).
import { W, H, FLOOR_TOP, FLOOR_BOTTOM } from '../sim/constants.js';

// La profundidad del suelo (74 px en 2D) se estira en la escena para que los carriles se noten con la cámara inclinada.
export const DEPTH_K = 2.4;
export const sceneZ = (y) => FLOOR_TOP + (y - FLOOR_TOP) * DEPTH_K;
// Coordenadas del juego → escena: X = x, altura = z, profundidad = y (más abajo en pantalla = más cerca de la cámara).
export const toScene = (x, y, z) => ({ x, y: z, z: sceneZ(y) });

export const FOV = 40, ASPECT = W / H;
export const MID = sceneZ((FLOOR_TOP + FLOOR_BOTTOM) / 2);
const PITCH = 30 * Math.PI / 180, LOOK_H = 28;
// Distancia a la que el ancho visible es W: W = 2·d·tan(fov/2)·aspecto.
const DIST = W / (2 * Math.tan((FOV * Math.PI) / 360) * ASPECT);

export function cameraFor(camX) {
  const cx = camX + W / 2;
  return { fov: FOV, pos: { x: cx, y: LOOK_H + DIST * Math.sin(PITCH), z: MID + DIST * Math.cos(PITCH) }, target: { x: cx, y: LOOK_H, z: MID } };
}

// Ancho que se ve a la profundidad `z` (a la altura de la mirada).
export function visibleWidthAt(cam, z) {
  const d = Math.hypot(cam.pos.y - cam.target.y, cam.pos.z - z);
  return 2 * d * Math.tan((cam.fov * Math.PI) / 360) * ASPECT;
}
