// 친구의 카트: 받은 자세를 이어 그린다. 화면 없이도 돌아간다
import { Cart } from './sim.js';
import { G } from './path.js';
const r2 = (x, k = 100) => Math.round(x * k) / k, num = (x) => typeof x === 'number' && Number.isFinite(x), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), MODE = ['rail', 'air', 'crash'];
// 내 모습을 짧게 적는다. c: 카트, a: 사람(0 내 카트, 1 걷기, 2 친구 카트, 3 죽음)
export function pack(sim, lean = 0) {
  const c = sim.cart, m = sim.me, v3 = (v) => [r2(v.x), r2(v.y), r2(v.z)];
  return { t: r2(sim.t, 1000), k: sim.cp, g: Math.round(sim.lead), f: sim.done ? 1 : 0,
    c: c.gone ? [3] : c.mode === 'rail' ? [0, c.path, r2(c.s), r2(c.v), r2(c.tip), r2(c.lean), c.boost > 0 ? 1 : 0, sim.ghost > 0 ? 1 : 0, m.go && !m.host ? r2(m.set, 10) : 0] : [MODE.indexOf(c.mode), ...v3(c.pos), ...v3(c.vel), ...c.q.toArray().map((x) => r2(x, 1000))],
    a: m.dead ? [3] : m.host ? [2, m.host.id, lean] : m.on === 'foot' ? [1, ...v3(m.pos), r2(m.yaw), r2(Math.hypot(m.vel.x, m.vel.z), 10), m.ground ? 1 : 0] : [0] };
}
export class Friend extends Cart {
  constructor(sim, id) { super(sim, 0, 1, 0); Object.assign(this, { id, friend: true, last: -1e9, idle: 1e9, a: [3], cp: 0, g: 0, fin: 0, ts: 1, tv: 0, tt: 0, tl: 0, gone: true, hit: 0, hr: 0, ht: 0, ghost: 1, set: 0, foot: null }); }
  recv(d) {
    const sim = this.sim, C = sim.C, c = d?.c, a = d?.a; if (!num(d?.t) || !Array.isArray(c) || !Array.isArray(a) || !c.every(num) || !a.every((x) => num(x) || typeof x === 'string' && x.length < 60)) return; if (d.t <= this.last && d.t > this.last - 5) return; // 늦게 온 것은 버린다
    this.last = d.t; this.idle = 0; this.cp = clamp(d.k | 0, 0, C.cps.length - 1); this.g = clamp(+d.g || 0, 0, C.end.s); this.fin = d.f ? 1 : 0; const died = a[0] === 3 && this.a[0] !== 3 && this.last > -1e8 && this.seen; this.seen = true; this.a = a; const was = this.gone ? '' : this.mode, age = clamp(sim.t - d.t, 0, .6);
    if (a[0] === 1 && !(a.length >= 7 && a.slice(1).every(num))) this.a = [3];
    if (c[0] === 0 && c.length >= 8) { this.set = clamp(+c[8] || 0, -40, 95); const w = clamp(c[1] | 0, 0, C.paths.length - 1), n = C.paths[w].n; this.tv = clamp(c[3], -40, 95); this.ts = clamp(c[2] + this.tv * age, .5, n - .5); this.tt = clamp(c[4], -1, 1); this.tl = clamp(c[5], -1.4, 1.4); this.boost = c[6] ? 1 : 0; this.ghost = c[7] ? 1 : 0; if (was !== 'rail' || w !== this.path || Math.abs(this.ts - this.s) > 14) { this.path = w; this.s = this.ts; this.v = this.tv; this.tip = this.tt; this.mode = 'rail'; this.gone = false; this.sync(); } }
    else if ((c[0] === 1 || c[0] === 2) && c.length >= 11) { this.mode = MODE[c[0]]; this.gone = false; this.pos.set(c[1], c[2], c[3]); this.vel.set(clamp(c[4], -99, 99), clamp(c[5], -99, 99), clamp(c[6], -99, 99)); this.q.set(c[7], c[8], c[9], c[10]).normalize(); this.pos.addScaledVector(this.vel, age); if (this.mode === 'crash' && was === 'rail') sim.emit('derail', this); }
    else if (c[0] === 3) this.gone = true;
    if (died) sim.emit('out', this);
  }
  step(dt) {
    this.idle += dt; if (this.gone) return; const ease = (k) => 1 - Math.exp(-dt * k);
    if (this.mode === 'rail') { if (this.idle > 1.2) this.tv *= Math.exp(-dt * 1.5); const n = this.P.n; this.ts = clamp(this.ts + this.tv * dt, .5, n - .5); this.v += (this.tv - this.v) * ease(12); this.s = clamp(this.s + this.v * dt + (this.ts - this.s) * ease(7), .5, n - .5); this.tip += (this.tt - this.tip) * ease(14); this.lean += (this.tl - this.lean) * ease(10); this.wheel += this.v * dt / .42; this.sync(dt); }
    else { this.vel.y -= (this.sim.C.zoneAt(this.g).g || G) * dt; this.pos.addScaledVector(this.vel, dt); if (this.mode === 'crash') { const k = dt * 3; this.q.x += k * this.q.w * .5; this.q.normalize(); } }
  }
}
