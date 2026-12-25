// Prueba de falso 3D «HD-2D» (F27): el nivel del parking en una escena 3D sencilla con los sprites de siempre.
// Solo va en 3d.html (src/main-3d.js). La simulación no cambia: esto únicamente dibuja.
import * as THREE from 'three';
import { W, H, FLOOR_TOP, FLOOR_BOTTOM } from '../sim/constants.js';
import { cameraFor, MID, sceneZ } from './view3d-math.js';
import { getBackground } from './backgrounds.js';
import { drawFrame, frameName, headOf, hasAtlas } from './atlas.js';
import { drawProp, drawItem, drawShot, drawFx, drawWorldOverlay } from './view.js';
import { drawDrumKit } from './drums.js';
import { isChristmas, drawHat } from './navidad.js';
import { SLOT_COLORS } from '../input/slots.js';

const LEVELS_3D = ['parking'];
const WALL_Z = FLOOR_TOP - 8, WALL_H = 190, NEAR_Z = sceneZ(FLOOR_BOTTOM) + 70;
const SPR_W = 192, SPR_H = 160, AX = 96, AY = 150;          // lienzo de cada actor y su ancla (los pies)
const BAY = 160;                                            // distancia entre columnas y fluorescentes

const canvas2d = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
function texOf(c, repeat = false) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  return t;
}

// Columna de hormigón con franjas amarillas y negras abajo.
function pillarTexture() {
  const c = canvas2d(32, 128), g = c.getContext('2d');
  g.fillStyle = '#8f8c84'; g.fillRect(0, 0, 32, 128);
  for (let i = 0; i < 60; i++) { g.fillStyle = i % 2 ? '#7d7a73' : '#a29f96'; g.fillRect((i * 13) % 32, (i * 29) % 100, 2, 1); }
  g.fillStyle = '#6d6a64'; g.fillRect(0, 0, 3, 128);
  g.fillStyle = '#1b1b1b'; g.fillRect(0, 96, 32, 32);
  g.fillStyle = '#e8b81f';
  for (let i = -32; i < 64; i += 10) { g.beginPath(); g.moveTo(i, 128); g.lineTo(i + 5, 128); g.lineTo(i + 37, 96); g.lineTo(i + 32, 96); g.fill(); }
  return texOf(c);
}

function buildScene(level) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0a0c16);
  scene.fog = new THREE.Fog(0x0a0c16, 340, 900);
  const L = level.width + W;
  const bg = getBackground(level).near;
  // Pared del fondo: la parte de arriba de la ilustración del parking (sin su suelo pintado).
  const wallC = canvas2d(bg.width, 128); wallC.getContext('2d').drawImage(bg, 0, 0, bg.width, 128, 0, 0, bg.width, 128);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(L, WALL_H), new THREE.MeshLambertMaterial({ map: texOf(wallC) }));
  wall.position.set(L / 2, WALL_H / 2, WALL_Z); scene.add(wall);
  // Suelo: el hormigón de la ilustración, estirado en profundidad.
  const floorC = canvas2d(bg.width, 80); floorC.getContext('2d').drawImage(bg, 0, 136, bg.width, 80, 0, 0, bg.width, 80);
  const depth = NEAR_Z + 60 - WALL_Z;
  const ftex = texOf(floorC, true); ftex.repeat.set(1, Math.max(1, Math.round(depth / 110)));
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(L, depth), new THREE.MeshLambertMaterial({ map: ftex }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(L / 2, 0, WALL_Z + depth / 2); scene.add(floor);
  // Línea amarilla del borde del aparcamiento, al fondo.
  const line = new THREE.Mesh(new THREE.PlaneGeometry(L, 3), new THREE.MeshLambertMaterial({ color: 0xc9a227 }));
  line.rotation.x = -Math.PI / 2; line.position.set(L / 2, 0.2, FLOOR_TOP - 2); scene.add(line);
  // Fluorescentes del techo (la cámara queda por encima del techo, así que solo se ve su luz).
  const lamps = [];
  for (let x = BAY / 2; x < L; x += BAY) for (const z of [MID - 10, NEAR_Z - 30]) lamps.push({ x, z });
  // Columnas al fondo y, delante, bolardos bajos amarillos y negros (dan profundidad sin tapar a nadie).
  const pmat = new THREE.MeshLambertMaterial({ map: pillarTexture() });
  for (let x = 0; x < L; x += BAY) {
    const back = new THREE.Mesh(new THREE.BoxGeometry(20, WALL_H, 20), pmat); back.position.set(x, WALL_H / 2, WALL_Z + 12); scene.add(back);
  }
  const bmat = new THREE.MeshLambertMaterial({ map: pillarTexture() });
  bmat.map.repeat.set(1, 0.25); bmat.map.offset.set(0, 0); bmat.map.wrapT = THREE.RepeatWrapping;
  for (let x = 40; x < L; x += 80) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 14, 8), bmat); b.position.set(x, 7, sceneZ(FLOOR_BOTTOM) + 30); scene.add(b);
  }
  // Luz: ambiente fría y 4 focos que siguen a la cámara, colocados en los fluorescentes más cercanos.
  scene.add(new THREE.AmbientLight(0x9aa4d0, 1.7));
  scene.add(new THREE.HemisphereLight(0xcfe8ff, 0x1a1420, 0.5));
  const spots = Array.from({ length: 4 }, () => { const l = new THREE.PointLight(0xe0ffe8, 3.2, 260, 0.5); scene.add(l); return l; });
  return { scene, lamps, spots, L };
}

// Nieve en 3D (F26 + F27).
function buildSnow(scene) {
  const n = 500, pos = new Float32Array(n * 3), seed = [];
  for (let i = 0; i < n; i++) { seed.push(Math.random()); pos[i * 3] = Math.random() * W * 1.6; pos[i * 3 + 1] = Math.random() * WALL_H; pos[i * 3 + 2] = WALL_Z + Math.random() * (NEAR_Z + 40 - WALL_Z); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: true, fog: true }));
  scene.add(pts);
  return { pts, pos, seed, n };
}

// Un actor (luchador, objeto, proyectil): plano con su propio lienzo de textura y una sombra en el suelo.
function makeActor(scene, shadowR = 0) {
  const c = canvas2d(SPR_W, SPR_H), g = c.getContext('2d', { willReadFrequently: false }); g.imageSmoothingEnabled = false;
  const tex = texOf(c);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(SPR_W, SPR_H), new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide }));
  scene.add(mesh);
  let shadow = null;
  if (shadowR) {
    shadow = new THREE.Mesh(new THREE.CircleGeometry(1, 16), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.38, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2; scene.add(shadow);
  }
  return { c, g, tex, mesh, shadow, seen: 0 };
}
function place(a, x, y, z) {
  a.mesh.position.set(x, z + SPR_H / 2 - (SPR_H - AY), sceneZ(y));
  a.tex.needsUpdate = true;
}

export function createView3d() {
  const gl = canvas2d(W, H);
  let renderer = null;
  try { renderer = new THREE.WebGLRenderer({ canvas: gl, antialias: false, alpha: false, powerPreference: 'low-power' }); }
  catch { return { active: false, draw: () => false }; }       // sin WebGL: se queda en 2D
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const camera = new THREE.PerspectiveCamera(40, W / H, 1, 1400);
  let built = null, snow = null, frameNo = 0;
  const actors = new Map();
  const v = new THREE.Vector3();
  const view = { active: false, draw };

  function actorFor(key, shadowR) {
    let a = actors.get(key);
    if (!a) { a = makeActor(built.scene, shadowR); actors.set(key, a); }
    a.seen = frameNo; a.mesh.visible = true;
    return a;
  }

  function draw(ctx, world, fx, opts = {}) {
    const level = world.level;
    if (!LEVELS_3D.includes(level.id)) { view.active = false; return false; }
    if (!built || built.id !== level.id) {
      for (const a of actors.values()) { built.scene.remove(a.mesh); if (a.shadow) built.scene.remove(a.shadow); }
      actors.clear();
      built = { id: level.id, ...buildScene(level) }; snow = null;
    }
    frameNo++;
    // cámara (con la sacudida de pantalla si está activada)
    const cam = cameraFor(Math.round(world.camX));
    const sh = fx && fx.shake > 0 && opts.shake !== false ? Math.sin(world.tick * 1.7) * fx.shake : 0;
    camera.position.set(cam.pos.x + sh, cam.pos.y, cam.pos.z); camera.lookAt(cam.target.x + sh, cam.target.y, cam.target.z);
    // focos en los fluorescentes más cercanos a la cámara
    const near = built.lamps.slice().sort((a, b) => Math.abs(a.x - cam.target.x) - Math.abs(b.x - cam.target.x)).slice(0, built.spots.length);
    built.spots.forEach((l, i) => { const p = near[i]; if (p) l.position.set(p.x, 120, p.z); });
    // nieve
    if (isChristmas()) {
      if (!snow) snow = buildSnow(built.scene);
      snow.pts.visible = true;
      for (let i = 0; i < snow.n; i++) {
        let y = snow.pos[i * 3 + 1] - (0.25 + snow.seed[i] * 0.4);
        if (y < 0) y += WALL_H;
        snow.pos[i * 3 + 1] = y;
        snow.pos[i * 3] = cam.target.x - W * 0.8 + ((snow.seed[i] * 997 + i * 13.7) % (W * 1.6)) + Math.sin(y * 0.05 + i) * 3;
      }
      snow.pts.geometry.attributes.position.needsUpdate = true;
    } else if (snow) snow.pts.visible = false;

    // luchadores
    for (const f of world.fighters) {
      if (f.removed || (f.team === 'p' && f.out)) continue;
      const a = actorFor(`f${f.id}`, f.def.w * 0.9);
      const g = a.g; g.clearRect(0, 0, SPR_W, SPR_H);
      const blink = (f.invul > 0 && f.state !== 'special' && Math.floor(world.tick / 4) % 2 === 0) ||
        (f.state === 'dead' && f.team === 'e' && f.type !== 'manager' && f.t > 20 && f.t % 4 < 2);
      let face = f.face;
      if (f.state === 'special' && f.hero === 'dani') face = Math.floor(f.t / 5) % 2 ? -face : face;
      let hgt = 0;
      if (!blink && hasAtlas(f.type)) {
        const name = frameName(f);
        hgt = drawFrame(g, f.type, f.palette || 0, name, AX, AY, face);
        if (hgt && isChristmas() && !['down', 'dead', 'fall', 'thrown'].includes(f.state)) {
          const hd = headOf(f.type, name); if (hd) drawHat(g, AX + face * hd.dx, AY + hd.dy + 2, hd.w, face);
        }
        if (f.type === 'jota' && f.state === 'special') drawDrumKit(g, AX + face * 26, AY + 2, face, f.t % 6 / 6);
        if (f.team === 'p' && !f.away && hgt) {   // marca del jugador
          const mx = AX - 3, my = AY - hgt - 10;
          g.fillStyle = '#120c18'; g.fillRect(mx - 1, my - 1, 9, 4); g.fillRect(mx + 1, my + 2, 5, 3);
          g.fillStyle = SLOT_COLORS[f.slot]; g.fillRect(mx, my, 7, 2); g.fillRect(mx + 2, my + 2, 3, 1);
        }
      }
      place(a, f.x, f.y, f.z);
      const r = f.def.w * 0.9 * Math.max(0.5, 1 - f.z / 120);
      a.shadow.visible = !(f.team === 'e' && f.state === 'dead' && f.t > 20);
      a.shadow.scale.set(r, 3.5 * 1.6, 1); a.shadow.position.set(f.x, 0.3, sceneZ(f.y));
    }
    // cajas, papeleras, objetos y proyectiles
    for (const p of world.props) {
      if (p.broken) continue;
      const a = actorFor(`p${p.id}`, 0);
      a.g.clearRect(0, 0, SPR_W, SPR_H); drawProp(a.g, p, AX, AY, world.tick); place(a, p.x, p.y, 0);
    }
    for (const it of world.items) {
      const a = actorFor(`i${it.id}`, 0);
      a.g.clearRect(0, 0, SPR_W, SPR_H); drawItem(a.g, it.kind, AX, AY, world.tick); place(a, it.x, it.y, 0);
    }
    for (const s of world.shots) {
      const a = actorFor(`s${s.id}`, 0);
      a.g.clearRect(0, 0, SPR_W, SPR_H); drawShot(a.g, { ...s, z: 0 }, AX, AY); place(a, s.x, s.y, s.z);
    }
    for (const [k, a] of actors) if (a.seen !== frameNo) { a.mesh.visible = false; if (a.shadow) a.shadow.visible = false; if (frameNo - a.seen > 600) { built.scene.remove(a.mesh); if (a.shadow) built.scene.remove(a.shadow); actors.delete(k); } }

    renderer.render(built.scene, camera);
    ctx.drawImage(gl, 0, 0, W, H);
    // chispas y efectos, proyectados a la pantalla
    if (fx) for (const p of fx.parts) {
      v.set(p.x, p.z, sceneZ(p.y)).project(camera);
      drawFx(ctx, { ...p, x: Math.round((v.x + 1) / 2 * W), y: Math.round((1 - v.y) / 2 * H), z: 0 }, 0, opts);
    }
    drawWorldOverlay(ctx, world, fx);
    view.active = true;
    return true;
  }
  return view;
}

globalThis.ARDE_VIEW3D = createView3d;
