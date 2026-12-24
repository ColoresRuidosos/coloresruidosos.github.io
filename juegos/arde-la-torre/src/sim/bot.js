// Bot para tests y ajuste (T2.8): se alinea en el carril con el enemigo más cercano y pega.
// skill: 1 = bueno; 0 = inactivo (no toca nada).
import { FLOOR_TOP, FLOOR_BOTTOM, W } from './constants.js';
import { NEUTRAL } from './fighter.js';

const sgn = (v, dead) => (v > dead ? 1 : v < -dead ? -1 : 0);

export function botInput(world, slot, skill = 1) {
  const inp = decide(world, slot, skill);
  // F25: si va pegado a un compañero de número menor, se aparta por el carril.
  const me = world.fighters.find((f) => f.team === 'p' && f.slot === slot && !f.removed);
  if (!me || me.out || inp.golpe || inp.especial || inp.salto) return inp;
  const o = world.fighters.find((f) => f !== me && f.team === 'p' && f.slot < slot && !f.removed && !f.out &&
    Math.abs(f.x - me.x) < 14 && Math.abs(f.y - me.y) < 6);
  if (!o) return inp;
  let dy = me.y > o.y || (me.y === o.y && slot % 2) ? 1 : -1;
  if (me.y + dy * 6 > FLOOR_BOTTOM || me.y + dy * 6 < FLOOR_TOP) dy = -dy;
  return { ...inp, y: dy };
}

function decide(world, slot, skill) {
  const me = world.fighters.find((f) => f.team === 'p' && f.slot === slot && !f.removed);
  if (!me || skill <= 0) return NEUTRAL;
  const t = world.tick;
  const pulse = t % 4 < 2;
  if (me.out) return { ...NEUTRAL, golpe: pulse };
  if (me.state === 'grab') return { ...NEUTRAL, golpe: pulse };

  // Batalla final: rescatar a un compañero caído (F16) y encender amplificadores si el jefe tiene escudo (F15).
  if (world.level.final) {
    const down = world.fighters.find((o) => o !== me && o.team === 'p' && o.state === 'dead' && !o.out && o.t < 170);
    if (down) {
      const near = Math.abs(down.x - me.x) <= 20 && Math.abs(down.y - me.y) <= 6;
      return near ? { ...NEUTRAL, golpe: true } : goTo(me, down.x - 12, down.y, {});
    }
    const boss = world.fighters.find((f) => f.type === 'presidente' && f.shield);
    if (boss) {
      let amp = null, ad = Infinity;
      for (const a of world.props) {
        if (a.kind !== 'amp' || a.lit) continue;
        const d = Math.abs(a.x - me.x) + Math.abs(a.y - me.y) * 2 + (a.claimed && a.claimed !== slot ? 200 : 0);
        if (d < ad) { ad = d; amp = a; }
      }
      if (amp) {
        amp.claimed = amp.claimed || slot;
        const side = me.x <= amp.x ? -1 : 1, gx = amp.x + side * 18;
        if (Math.abs(me.x - gx) < 6 && Math.abs(me.y - amp.y) <= 4) {
          if (Math.sign(amp.x - me.x) !== me.face) return { ...NEUTRAL, x: Math.sign(amp.x - me.x) };
          return { ...NEUTRAL, golpe: pulse };
        }
        return goTo(me, gx, amp.y, {});
      }
    }
  }
  // Objetos cerca: si tiene poca vida, a por la comida.
  const food = world.items.find((it) => (it.kind === 'bocadillo' || it.kind === 'cafe') && me.hp < me.maxHp * 0.7 &&
    it.x > world.camX + 12 && it.x < world.camX + W - 12);
  const enemies = world.fighters.filter((f) => f.team === 'e' && !f.removed && f.state !== 'dead');
  // F25: los compañeros cuentan para no ir todos a por el mismo enemigo ni ponerse en el mismo sitio.
  const mates = world.fighters.filter((o) => o !== me && o.team === 'p' && !o.removed && !o.out && o.state !== 'dead');
  const busy = (e) => mates.filter((o) => Math.abs(o.x - e.x) < 30 && Math.abs(o.y - e.y) < 8).length;
  let target = null, bd = Infinity;
  for (const e of enemies) {
    const d = Math.abs(e.x - me.x) + Math.abs(e.y - me.y) * 2.5 + busy(e) * 70;
    if (d < bd) { bd = d; target = e; }
  }
  if (food && (!target || bd > 80)) return goTo(me, food.x, food.y, { golpe: Math.abs(food.x - me.x) < 10 && Math.abs(food.y - me.y) < 6 && pulse });

  if (!target) {
    // Nadie: avanzar hacia la derecha por el centro.
    const gy = (FLOOR_TOP + FLOOR_BOTTOM) / 2 + (slot - 1.5) * 12;
    return { ...NEUTRAL, x: world.camX + W - 40 - slot * 24 > me.x ? 1 : 0, y: sgn(gy - me.y, 3) };
  }
  // Rodeado: especial (si le queda vida).
  const close = enemies.filter((e) => Math.abs(e.x - me.x) < 44 && Math.abs(e.y - me.y) < 10).length;
  if (close >= 3 && me.hp > me.maxHp * 0.3 && me.state !== 'special') return { ...NEUTRAL, especial: pulse };

  // Hueco libre junto al objetivo: su lado, el otro, o un poco por delante o detrás en el carril.
  const near = me.x <= target.x ? -1 : 1, off = target.def.w / 2 + 14;
  const taken = (x, y) => mates.some((o) => Math.abs(o.x - x) < 14 && Math.abs(o.y - y) < 6);
  const spots = [[near, 0], [-near, 0], [near, -5], [near, 5], [-near, -5], [-near, 5]]
    .map(([sd, dy]) => [target.x + sd * off, target.y + dy]);
  const [gx, gy] = spots.find(([x, y]) => !taken(x, y)) || spots[0];
  const dx = target.x - me.x, ady = Math.abs(target.y - me.y);
  const inRange = Math.abs(dx) < 36 && ady <= 6 && Math.abs(me.y - gy) <= 2 && !mates.some((o) => o.slot < me.slot && Math.abs(o.x - me.x) < 12 && Math.abs(o.y - me.y) < 6) && target.z < 30;
  if (inRange) {
    // Mirar hacia el enemigo y pegar.
    const faceOk = Math.sign(dx) === me.face || dx === 0;
    if (!faceOk) return { ...NEUTRAL, x: Math.sign(dx) };
    return { ...NEUTRAL, golpe: pulse };
  }
  // Evitar quedarse en el carril de una embestida o de un proyectil: alinearse a distancia.
  return goTo(me, gx, gy, {});
}

function goTo(me, gx, gy, extra) {
  return { ...NEUTRAL, x: sgn(gx - me.x, 3), y: sgn(gy - me.y, 2), ...extra };
}
