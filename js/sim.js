// 카트, 사람, 장애물의 움직임. 화면과 따로 돌아가서 node 로도 시험할 수 있다
import * as THREE from '../vendor/three.module.min.js';
import { G, SOLID, GAP, GUIDED, newFrame } from './path.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), frac = (x) => x - Math.floor(x), smooth = (u) => (u = clamp(u, 0, 1)) * u * (3 - 2 * u), UP = V(0, 1, 0);
export const GO = 3.6, LIM = .93, LEAN = .46, VMAX = 36, MOTOR = 11.5, BRAKE = 16, NOTCH = 5 / 3.6;
const a1 = V(), a2 = V(), a3 = V(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), m1 = new THREE.Matrix4();
export const basisQ = (r, u, t, q = new THREE.Quaternion()) => q.setFromRotationMatrix(m1.makeBasis(a3.copy(r).negate(), u, t)); // 모형은 +z 가 앞, +x 가 왼쪽

// ---------- 장애물: 시각 t 의 자세만으로 정해진다 ----------
const KINDS = {
  press: { gate: 1, init(o) { o.box = [box(2.6, 2.4, 2.6)]; }, pose(o, t) { const u = frac(t / o.T + o.ph / o.T); o.h = u < .52 ? 8 : u < .6 ? 8 - 8 * ((u - .52) / .08) ** 2 : u < .74 ? 0 : 8 * smooth((u - .74) / .26); o.shake = u > .36 && u < .52; o.hit = u >= .6 && u < .74; place(o.box[0], o.F, 0, o.h + 2.45, 0); } },
  ball: { init(o) { o.len = o.axe ? 11 : 12; o.box = [ball(o.axe ? 1.9 : o.soft ? 1.5 : 2)]; }, pose(o, t) { o.a = 1.02 * Math.sin(o.w * t + o.ph); const b = o.box[0]; b.p.copy(o.F.p).addScaledVector(o.F.u, o.len + 1.5 - Math.cos(o.a) * o.len).addScaledVector(o.F.r, Math.sin(o.a) * o.len); b.v.copy(o.F.r).multiplyScalar(Math.cos(o.w * t + o.ph) * o.w * o.len); } },
  fan: { init(o) { o.R = 7.4; o.box = Array.from({ length: o.n }, () => box(.55, o.R / 2 - .4, .35)); }, pose(o, t) { o.a = o.w * t; o.box.forEach((b, i) => { const a = o.a + i * Math.PI * 2 / o.n; a1.copy(o.F.u).multiplyScalar(Math.cos(a)).addScaledVector(o.F.r, Math.sin(a)); a2.crossVectors(o.F.t, a1); b.p.copy(o.F.p).addScaledVector(o.F.u, o.R - .5).addScaledVector(a1, o.R / 2 + .4); basisQ(a2, a1, o.F.t, b.q); b.v.copy(a2).multiplyScalar(-o.w * o.R); }); } },
  train: { init(o) { o.box = [o.whale ? box(2.5, 2.6, o.len * .4) : box(1.7, 2.3, o.len / 2)]; o.D = o.F.r.clone().setY(0).normalize().multiplyScalar(o.dir); o.box[0].q.setFromRotationMatrix(m1.makeBasis(a1.crossVectors(UP, o.D), UP, o.D)); }, pose(o, t) { const u = frac((t + o.ph) / o.T) * o.T, sp = o.sp || 62, x = (u - o.T * .6) * sp; o.x = x; o.warn = u > o.T * .6 - o.len / 2 / sp - 1.5 && x < o.len / 2 + 3; o.box[0].p.copy(o.F.p).addScaledVector(o.D, x); o.box[0].p.y += 2.5; o.box[0].v.copy(o.D).multiplyScalar(sp); } },
  mouth: { init(o) { o.box = [box(5, 3, 1.4)]; }, pose(o, t) { const u = frac((t + o.ph) / o.T); o.open = u < .62 ? 1 : u < .7 ? 1 - ((u - .62) / .08) ** 2 : u < .8 ? 0 : smooth((u - .8) / .2); o.hit = u >= .7 && u < .8; place(o.box[0], o.F, 0, 3 + o.open * 8, 0); } },
  ram: { init(o) { o.box = [box(3.4, 1.6, 1.7)]; }, pose(o, t) { const u = frac((t + o.ph) / o.T); o.x = u < .5 ? 0 : u < .57 ? ((u - .5) / .07) ** 2 : u < .72 ? 1 : 1 - smooth((u - .72) / .28); o.warn = u > .34 && u < .5; o.hit = o.x > .95; place(o.box[0], o.F, o.side * (9.2 - o.x * 7.6), 1.8, 0); o.box[0].v.copy(o.F.r).multiplyScalar(u > .5 && u < .57 ? -o.side * 60 : 0); } },
  pill: { init(o) { o.box = [ball(1.7)]; }, pose(o, t) { const b = o.box[0], x = Math.sin(o.w * t + o.ph); b.p.copy(o.F.p).addScaledVector(o.F.r, x * 7).addScaledVector(o.F.u, .6 + Math.abs(Math.cos(o.w * t + o.ph)) * 1.2); b.v.copy(o.F.r).multiplyScalar(Math.cos(o.w * t + o.ph) * o.w * 7); } },
  jet: { init(o) { o.box = [box(1.5, 5, 1.4)]; }, pose(o, t) { const u = frac((t + o.ph) / o.T); o.warn = u > .3 && u < .48; o.on = u >= .48 && u < .76; o.x = o.on ? Math.min(1, (u - .48) / .05, (.76 - u) / .06) : 0; const b = o.box[0]; b.off = o.x < .5; place(b, o.F, 0, 3.4, 0); b.v.copy(o.F.u).multiplyScalar(26); } }, // 아래에서 솟구치는 기둥
  boulder: { init(o) { o.box = [ball(o.r * .8)]; o.G = newFrame(); }, pose(o, t) { const b = o.box[0]; if (o.t0 == null) { b.off = true; o.at = o.from; return; } const e = t - o.t0, s = o.from + Math.min(e, 3) ** 2 * o.v / 6 + Math.max(0, e - 3) * o.v; o.at = s; b.off = s > o.end + 26 || s < o.from; o.path0.frame(Math.min(s, o.end), o.G); b.p.copy(o.G.p).addScaledVector(o.G.u, o.r); if (s > o.end) { const k = (s - o.end) / o.v; b.p.addScaledVector(o.G.t, s - o.end); b.p.y -= 11 * k * k; } b.v.copy(o.G.t).multiplyScalar(o.v); } },
  blink: { pose(o, t) { const u = frac((t + o.ph) / o.T); o.on = u < o.duty; o.left = o.on ? o.duty - u : 0; o.warn = o.on && o.left * o.T < .8; } },
  fall: { pose(o, t) { o.front = o.t0 == null ? -1e9 : o.a + (t - o.t0 - 1.6) * o.v; } },
};
function box(x, y, z) { return { h: V(x, y, z), p: V(), q: new THREE.Quaternion(), v: V() }; }
function ball(r) { return { r, p: V(), v: V() }; }
function place(b, F, r, u, t) { b.p.copy(F.p).addScaledVector(F.r, r).addScaledVector(F.u, u).addScaledVector(F.t, t); basisQ(F.r, F.u, F.t, b.q); }
export function touch(b, p, r) { if (b.off) return false; if (b.r) return b.p.distanceToSquared(p) < (b.r + r) ** 2; a1.subVectors(p, b.p).applyQuaternion(q1.copy(b.q).invert()); const x = Math.max(0, Math.abs(a1.x) - b.h.x), y = Math.max(0, Math.abs(a1.y) - b.h.y), z = Math.max(0, Math.abs(a1.z) - b.h.z); return x * x + y * y + z * z < r * r; }
export function initObs(C) { C.soft = C.obs.filter((o) => o.type === 'blink' || o.type === 'fall'); C.hard = C.obs.filter((o) => o.type !== 'blink' && o.type !== 'fall'); for (const o of C.obs) { o.at0 = C.prog(o.path, o.s); o.path0 = C.paths[o.path]; o.F = o.path0.frame(o.s, newFrame()); o.k = KINDS[o.type]; o.t0 = null; o.k.init?.(o); o.k.pose(o, 0); } }
export const pose = (o, t) => o.k.pose(o, t);

// ---------- 카트 ----------
export class Cart {
  constructor(sim, path, s, v = 0) { this.sim = sim; this.F = newFrame(); this.pos = V(); this.vel = V(); this.q = new THREE.Quaternion(); this.spin = V(); this.skin = 0; this.put(path, s, v); }
  put(path, s, v = 0) { Object.assign(this, { path, s, v, mode: 'rail', tip: 0, tipV: 0, hot: 0, by: 0, bv: 0, pj: 0, pv: 0, ji: null, lean: 0, neg: 0, age: 0, air: 0, wheel: 0, gas: 0, brake: 0, boost: 0, gone: false }); this.sync(); return this; }
  get P() { return this.sim.C.paths[this.path]; }
  get prog() { return this.sim.C.prog(this.path, this.s); }
  sync(dt = 0) { const F = this.P.frame(this.s, this.F); this.pos.copy(F.p); basisQ(F.r, F.u, F.t, q2); if (dt) this.q.slerp(q2, 1 - Math.exp(-dt * Math.max(30, Math.abs(this.v) * 1.3))); else this.q.copy(q2); }
  eject(vel, mode = 'air') { const F = this.F; this.mode = mode; this.air = 0; this.vel.copy(vel || a1.copy(F.t).multiplyScalar(this.v)); if (mode === 'crash') this.spin.set((Math.random() - .5) * 9, (Math.random() - .5) * 6, (Math.random() - .5) * 11); }
  step(dt, inp) {
    const sim = this.sim, C = sim.C; this.age += dt; const zone = C.zoneAt(this.prog), g = zone.g; this.gas = inp.gas ? 1 : 0; this.brake = inp.brake || inp.set != null && this.v > inp.set + 1.2 ? 1 : 0; this.bv += (-this.by * 420 - this.bv * 17) * dt; this.by += this.bv * dt; this.pv += (-this.pj * 300 - this.pv * 15) * dt; this.pj += this.pv * dt; this.lean += clamp(inp.lean - this.lean, -dt * 6, dt * 6); this.boost = Math.max(0, this.boost - dt);
    if (this.mode === 'rail') {
      const P = this.P, F = this.F, kind = P.kind[Math.min(P.n, Math.ceil(this.s))], main = this.path === 0;
      if (kind === GUIDED) { const c = C.cannon, k = main && this.s < c.end + 80 ? .72 : 1; this.v = Math.max(5, this.v - G * k * F.t.y * dt); if (main && this.s > c.end) this.v += (24 - this.v) * dt * 1.2; }
      else {
        let a = -g * F.t.y; const ice = zone.ice ? .4 : 1, low = g < 15 ? .8 : 1;
        if (inp.gas) a += MOTOR * low * (ice < 1 ? .75 : 1) * (1 - clamp(this.v / VMAX, 0, 1) ** 2);
        if (inp.brake) { if (this.v > .3) a -= Math.min(BRAKE * ice, this.v / dt); else a -= MOTOR * .6 * (1 - clamp(-this.v / 9, 0, 1)); }
        const f = .5 + (zone.wet && this.pos.y < C.water ? .0024 : .0008) * this.v * this.v; if (inp.set != null) { a += clamp((inp.set - this.v) * 5 + g * F.t.y + Math.sign(this.v) * f, -BRAKE * ice, MOTOR * low * (ice < 1 ? .75 : 1) * (inp.set > 0 ? 1 - clamp(this.v / VMAX, 0, 1) ** 2 : 1)); if (!inp.set && Math.abs(this.v) < .15 && Math.abs(g * F.t.y) < BRAKE * ice) { a = 0; this.v = 0; } }
        if (inp.set != null && !this.v && !inp.set) a = 0; else if (Math.abs(this.v) > .05) a -= Math.sign(this.v) * f; else if (!inp.gas && !inp.brake && Math.abs(a) < 1.2) { a = 0; this.v = 0; }
        this.v += a * dt;
        for (const b of C.boosts) if (b.path === this.path && this.s > b.a && this.s < b.b && this.v < b.v && this.v > 0) { this.v = Math.min(b.v, this.v + 90 * dt); if (!this.boost) sim.emit('boost', this); this.boost = .5; }
        if (main && this.s > C.fake.s - 34 && this.s < C.fake.drop) this.v += clamp(C.fake.v - this.v, -45 * dt, 12 * dt); // 카펫이 카트를 잡아끈다
        if (main && this.s > C.end.stop) { const left = C.end.s - 8 - this.s; this.v = Math.min(this.v, Math.sqrt(Math.max(0, 2 * 40 * left))); }
      }
      // 기울기: 옆으로 받는 힘이 버틸 수 있는 만큼을 넘으면 한쪽 바퀴가 뜬다
      const v2 = this.v * this.v, wx = this.wx = main && kind !== GUIDED ? C.windAt(this.s, sim.t) * g : 0, lat = F.k.dot(F.r) * v2 + g * F.r.y + wx, up = F.k.dot(F.u) * v2 + g * F.u.y; this.latG = lat / g; this.upG = up / g;
      if (kind !== GUIDED) {
        const eff = lat - this.lean * LEAN * g; this.load = Math.abs(eff) / Math.max(up, g * .3) / LIM; this.hot = Math.max(0, this.hot - dt * 1.6); if (wx && this.load > 1) { this.hot = Math.max(this.hot, .3); this.tipV += Math.sign(eff) * (this.load - 1) * 30 * dt; }
        const calm = 1 - clamp(this.hot * 4, 0, 1); this.tipV += (-this.tip * 34 * calm - this.tipV * (1.5 + 5.5 * calm)) * dt; this.tip += this.tipV * dt; if (Math.abs(this.tip) > .85) { this.derail(); return; }
        this.neg = up < -g * .12 ? this.neg + dt : 0; if (this.neg > .05) { this.eject(); sim.emit('lift', this); return; }
      } else { this.tip *= .95; this.tipV = 0; this.load = 0; }
      let ns = this.s + this.v * dt; this.wheel += this.v * dt / .42;
      if (main) { const f = C.forks.find((q) => this.s < q.a && ns >= q.a); if (f && this.lean * f.side > .25) { this.path = f.alt; ns -= f.a; sim.emit('fork', this); } }
      else { const f = C.forks[this.path - 1]; if (ns >= f.n - .6) { this.path = 0; ns = f.b + ns - f.n + .6; } else if (ns < 0) { this.path = 0; ns = f.a + ns; } }
      if (kind !== GUIDED && this.joints(this.s, ns, g)) return;
      if (ns < 1) { ns = 1; this.v = Math.abs(this.v) * .3; } if (ns > this.P.n - .5) { ns = this.P.n - .5; this.v = 0; }
      if (kind !== GUIDED && this.P.kind[Math.ceil(ns)] === GUIDED && this.path === 0) sim.emit(ns < C.cannon.end ? 'cannon' : 'trap', this);
      this.s = ns; this.sync(dt); if (!sim.solid(this.path, this.s)) { this.eject(); if (this.v < 8) this.vel.addScaledVector(F.t, 1); sim.emit('leap', this); }
      return;
    }
    this.air += dt; const y0 = a2.copy(this.pos); this.vel.y -= g * dt; this.pos.addScaledVector(this.vel, dt);
    if (this.mode === 'air') {
      a1.copy(this.vel).normalize(); const r = V().crossVectors(a1, UP); if (r.lengthSq() > .02) { r.normalize(); const u = V().crossVectors(r, a1); this.q.slerp(basisQ(r, u, a1), 1 - Math.exp(-2.4 * dt)); }
      if (this.air > .1) this.land(y0);
    } else { q1.set(this.spin.x * dt / 2, this.spin.y * dt / 2, this.spin.z * dt / 2, 0).multiply(this.q); this.q.set(this.q.x + q1.x, this.q.y + q1.y, this.q.z + q1.z, this.q.w + q1.w).normalize(); const h = sim.floorAt(this.pos, 1.5); if (h != null && this.pos.y < h + .5 && this.vel.y < 0) { this.pos.y = h + .5; this.vel.set(this.vel.x * .6, -this.vel.y * .35, this.vel.z * .6); this.spin.multiplyScalar(.6); sim.emit('clank', this); } }
    if (this.pos.y < sim.C.floorAt(this.prog) - 4 || this.air > 14) this.gone = true;
  }
  // 이음매를 넘는다. 빠를수록, 많이 꺾일수록 바퀴가 턱에 세게 걸린다
  joints(s0, s1, g) {
    const P = this.P, lo = Math.min(s0, s1), hi = Math.max(s0, s1), J = P.J; if (hi - lo > 6) return false; let i = this.ji ?? 0; if (i >= J.length || J[i].s > lo) i = 0; while (i < J.length && J[i].s <= lo) i++; this.ji = Math.max(0, i - 1);
    for (; i < J.length && J[i].s <= hi; i++) { const j = J[i], v = Math.abs(this.v), jolt = v * Math.hypot(j.lat, j.ver);
      this.bv += clamp(-this.v * j.ver * .5, -2.6, 2.6) * (j.tight ? .2 : 1) - Math.min(.5, v * .012); this.pv += clamp(-v * j.ver * .5, -3, 3) * (j.tight ? .1 : 1);
      if (j.tight) { this.sim.emit('joint', this, { v, jolt: 0 }); continue; }
      let over = -1, side = 0; if (j.lip) { const r = v / j.lip; over = r * r - 1; side = j.side; if (over > 0) this.bv += Math.min(3, 1 + over * 2); }
      else if (Math.abs(j.lat) > .02) { const k = a3.copy(P.K[j.s]).add(P.K[Math.max(0, j.s - 2)]).add(P.K[Math.min(P.n, j.s + 2)]).divideScalar(3), F = this.F, eff = k.dot(F.r) * v * v + g * F.r.y + (this.wx || 0) - this.lean * LEAN * g, up = Math.max(k.dot(F.u) * v * v + g * F.u.y, g * .3); over = Math.abs(eff) / up / LIM - 1; side = Math.sign(eff); this.tipV += Math.sign(eff) * Math.min(.35, Math.max(0, over + 1) * .3); }
      this.sim.emit('joint', this, { v, jolt, over, lip: j.lip });
      if (over > 0) { this.hot = Math.max(this.hot, over); this.tipV += side * (.8 + Math.min(over, 1.5) * 5); this.v *= .985; if (over > .85) { this.tip = side * .5; this.derail(); return true; } } }
    return false;
  }
  derail() { const F = this.F, k = Math.sign(this.tip) || 1; this.sim.emit('derail', this); this.eject(V().copy(F.t).multiplyScalar(this.v * .92).addScaledVector(F.r, -k * 5).addScaledVector(F.u, 3 + Math.min(6, Math.abs(this.v) * .16)), 'crash'); }
  land() { // 위에서 내려와 선로에 닿으면 다시 올라탄다
    const sim = this.sim, C = sim.C; let best = null, bd = 9; C.grid.near(this.pos, 3, (w, i) => { if (!sim.solid(w, i)) return; const d = C.paths[w].P[i].distanceToSquared(this.pos); if (d < bd) { bd = d; best = [w, i]; } }); if (!best) return;
    const [w, i] = best, P = C.paths[w]; a1.subVectors(this.pos, P.P[i]); const y = a1.dot(P.U[i]), x = a1.dot(P.R[i]), z = a1.dot(P.T[i]), vn = this.vel.dot(P.U[i]), vt = this.vel.dot(P.T[i]); if (y > .25 || y < -1.3 || vn > 0) return;
    if (Math.abs(x) > 1.7) { if (Math.abs(x) < 2.6) { sim.emit('derail', this); this.eject(V().copy(this.vel).multiplyScalar(.6).addScaledVector(P.R[i], Math.sign(x) * 5), 'crash'); } return; }
    if (vn < -27 || vt < -4) { sim.emit('derail', this); this.eject(V().copy(this.vel).reflect(P.U[i]).multiplyScalar(.5), 'crash'); return; }
    const air = this.air; this.path = w; this.s = clamp(i + z, .5, P.n - .5); this.v = vt; this.mode = 'rail'; this.neg = 0; this.tip = clamp(-x * .12, -.3, .3); this.tipV = 0; this.sync(); this.hit = -vn; sim.emit('land', this, { air, vn: -vn });
  }
  body(out) { const u = a1.set(0, 1.05, 0).applyQuaternion(this.q), f = a2.set(0, 0, 1).applyQuaternion(this.q); out[0].copy(this.pos).add(u).addScaledVector(f, .85); out[1].copy(this.pos).add(u).addScaledVector(f, -.85); return out; }
}

// ---------- 전체 ----------
export class Sim {
  constructor(C) { this.C = C; this.t = 0; this.q = []; initObs(C); this.me = { on: 'cart', pos: V(), vel: V(), yaw: 0, ground: false, wait: 0, dead: 0, cause: '', set: 0, go: false }; this.cp = 0; this.time = 0; this.deaths = 0; this.run = false; this.done = false; this.cart = null; this.others = []; this.trolls = []; this.sph = [V(), V()]; this.online = false; this.friends = []; this.id = ''; this.slot = 0; this.lead = 0; this.ghost = 0; this.shk = 0; this.sl = 0; this.spawnAt(0); }
  get seat() { return this.me.host || this.cart; } // 지금 타고 있는 카트
  at(k) { return this.C.cps[k].s0 + 9 + this.slot * 4.4; }
  riders(id) { return this.friends.filter((f) => f.a[0] === 2 && f.a[1] === id); }
  emit(type, who, o = {}) { this.q.push({ type, who, ...o }); }
  drain() { const q = this.q; this.q = []; return q; }
  solid(w, s) { const P = this.C.paths[w], i = Math.round(s); if (P.kind[Math.max(0, Math.min(P.n, i))] === GAP) return false; for (const o of this.C.soft) if (o.path === w && s > o.a && s < o.b && (o.type === 'blink' ? !o.on : s < o.front)) return false; return true; }
  floorAt(p, up = .7) { // 발밑 높이. 발판이나 선로
    let h = null; for (const b of this.C.solids) { const dx = p.x - b.x, dz = p.z - b.z, x = dx * b.c - dz * b.n, z = dx * b.n + dz * b.c; if (Math.abs(x) < b.hx && Math.abs(z) < b.hz && b.top <= p.y + up && b.top > p.y - 60 && (h == null || b.top > h)) h = b.top; }
    this.C.grid.near(p, 3.4, (w, i) => { const P = this.C.paths[w]; if (P.U[i].y < .45 || !this.solid(w, i)) return; a1.subVectors(p, P.P[i]); if (Math.abs(a1.dot(P.R[i])) > 1.75 || Math.abs(a1.dot(P.T[i])) > .8) return; const y = P.P[i].y - (a1.x * P.U[i].x + a1.z * P.U[i].z) / P.U[i].y; if (y <= p.y + up && (h == null || y > h)) h = y; }); return h;
  }
  spawnAt(k) { // 저장 지점에서 새 카트로
    this.cp = k; const s = this.at(k); this.me.host = null; this.ghost = 2.5; if (this.cart) this.cart.put(0, s, 0); else this.cart = new Cart(this, 0, s, 0); this.me.on = 'cart'; this.me.dead = 0; this.me.wait = 0; this.me.set = 0; this.me.go = false; for (const o of this.C.obs) if (o.trig != null) { o.t0 = null; pose(o, this.t); }
    this.others = []; this.trolls = this.C.spots.filter((x) => x.type === 'troll').map((x) => { const F = this.C.main.frame(x.s, newFrame()); return { ...x, F, state: 'wait', t: 0, pos: F.p.clone().addScaledVector(F.r, x.side * 4.6).addScaledVector(F.u, .5), act: '', shake: 0, last: 0 }; }); this.slow = this.C.spots.filter((x) => x.type === 'slow').map((x) => ({ ...x, used: false })); this.trap = false; this.fire = 0; this.emit('spawn', this.cart); }
  restart() { this.time = 0; this.deaths = 0; this.done = false; this.run = false; this.spawnAt(0); }
  die(cause, vel) { if (this.me.dead || this.done) return; this.me.dead = 1e-6; this.me.cause = cause; this.deaths++; if (this.me.on === 'cart') { const c = this.seat; this.me.vel.copy(vel || this.velOf(c)); this.me.pos.copy(c.pos).addScaledVector(a1.set(0, 1, 0).applyQuaternion(c.q), 1); } this.emit('die', this.cart, { cause }); }
  velOf(c) { return c.mode === 'rail' ? V().copy(c.F.t).multiplyScalar(c.v) : c.vel; }
  hopOff(inp = {}) { const m = this.me, c = this.seat; if (m.on !== 'cart' || m.dead) return; m.host = null; m.on = 'foot'; m.wait = 1; const u = a1.set(0, 1, 0).applyQuaternion(c.q).clone(); m.pos.copy(c.pos).addScaledVector(u, 1.1); m.vel.copy(this.velOf(c)).multiplyScalar(.8).addScaledVector(u, 8.5); m.ground = false; if (Math.abs(c.v || 0) < 4 && !inp.mx && !inp.mz) { const F = c.F, y = c.pos.y, x = [3, -3].find((x) => { const h = this.floorAt(c.pos.clone().addScaledVector(F.r, x), 1.5); return h != null && Math.abs(h - y) < 2; }); m.vel.addScaledVector(x ? F.r : F.t, x ? Math.sign(x) * 10 : -10); } this.emit('hop', c); }
  step(dt, inp) {
    const C = this.C, m = this.me; let c = this.cart; this.t += dt; if (this.online) { if (!this.done) this.time = Math.max(0, this.t - GO); } else if (this.run && !this.done) this.time += dt; this.ghost = Math.max(0, this.ghost - dt); for (const f of this.friends) f.step(dt);
    const lead = this.lead = m.on === 'cart' ? this.seat.prog : this.near(m.pos), here = (o) => Math.abs(o.at0 - lead) < 420 || o.trig != null && o.t0 != null;
    for (const o of C.obs) { if (o.trig != null && o.t0 == null && !m.dead && lead > o.trig && lead < o.trig + 60) { o.t0 = this.t; this.emit(o.type, null, { o }); } if (here(o)) pose(o, this.t); }
    if (m.dead) { m.dead += dt; if (m.dead > 1.9) { this.spawnAt(this.cp); return; } }
    // 내 카트
    let ci = { gas: 0, brake: 0, lean: 0 }; if (m.on === 'cart' && !m.dead && !m.host) { if (this.online && this.t < GO) inp = { dial: inp.dial, lean: inp.lean, up: inp.up, down: inp.down }; ci = { gas: inp.gas, brake: inp.brake, lean: inp.lean || 0 }; if (inp.dial) { this.dial(inp); ci.set = m.go ? m.set : 0; } if (this.online) { if (this.t < GO) m.go = false; this.guests(dt, ci); } if (inp.gas || m.go) this.run = true; if (this.fire) ci = { gas: 0, brake: 0, lean: 0 }; for (const k of this.trolls) if (k.state === 'ride') { if (k.act === 'gas') { ci.gas = 1; ci.brake = 0; } else if (k.act === 'stop') { ci.gas = 0; ci.brake = 1; } } if (inp.dial && this.trolls.some((k) => k.state === 'ride')) { ci.gas = ci.brake = 0; } if (this.done) ci = { gas: c.s < C.end.s - 12 ? 1 : 0, brake: 0, lean: 0 }; }
    if (this.fire > 0) { this.fire -= dt; c.v = 0; if (this.fire <= 0) { this.fire = 0; c.v = C.cannon.v; c.s = Math.ceil(C.cannon.s + 11); this.emit('boom', c); } } else {
      c.step(dt, ci); if (m.on === 'cart' && !m.host && !m.dead && c.mode === 'rail' && c.path === 0 && !this.done && c.s > C.cannon.s + 8 && c.s < C.cannon.s + 10.5 && c.v > 0) { this.fire = 1.5; c.v = 0; this.emit('load', c); } }
    if (m.host) this.guest(inp); else if (m.on === 'cart') { if (c.mode === 'crash') this.die('derail'); if (inp.jump && !m.dead && !this.done && !this.fire && P0(C, c) !== GUIDED) this.hopOff(inp); }
    if (m.on === 'cart' && !m.dead) { const q = this.seat, z = C.cpAt(q.prog); if (z.i > this.cp && q.mode === 'rail') { this.cp = z.i; this.emit('cp', q, { k: z.i }); } if (!m.host && q.pos.y < C.floorAt(q.prog)) this.die('fall'); if (!this.done && q.path === 0 && q.s > C.end.stop + 20) { this.done = true; this.emit('win', q); } }
    if (m.on === 'foot') this.walk(dt, inp); this.npc(dt, inp, lead); if (this.friends.length) this.bumps(dt);
    // 부딪힘
    const list = [c, ...this.others]; for (const k of list) { if (k.gone || k.mode === 'crash') continue; k.body(this.sph); const kp = k.prog; for (const o of C.hard) { if (Math.abs(o.at0 - kp) > 60 && (o.type !== 'boulder' || o.t0 == null)) continue; for (const b of o.box) if (touch(b, this.sph[0], 1) || touch(b, this.sph[1], 1)) this.smash(k, o, b); } }
    if (m.on === 'foot' && !m.dead) for (const o of C.hard) if (Math.abs(o.at0 - lead) < 90 || o.t0 != null) for (const b of o.box) if (touch(b, a2.copy(m.pos).setY(m.pos.y + 1).clone(), .6)) { m.vel.copy(b.v || UP).multiplyScalar(.5).setY(9); this.die('smash', m.vel); }
  }
  dial(inp) { // 운전판: 위아래로 한 칸씩, 가운데 단추로 출발과 정지
    const m = this.me; if (inp.toggle) { m.go = !m.go; if (m.go && !m.set) m.set = NOTCH * 8; this.emit('dial', this.cart, { on: m.go }); }
    if (inp.up || inp.down) { const n = Math.round(m.set / NOTCH) + (inp.up ? 1 : -1), was = m.set; m.set = clamp(n * NOTCH, -NOTCH * 5, VMAX); if (inp.up && !m.go) { m.go = true; m.set = Math.max(m.set, NOTCH); } if (m.set !== was) this.emit('dial', this.cart, { step: inp.up ? 1 : -1 }); }
  }
  smash(k, o, b) {
    const mine = k === this.cart && !this.me.host, F = k.F, gate = o.type === 'press' || o.type === 'mouth' || o.type === 'ram'; if (gate && o.hit && k.mode === 'rail' && k.v < 9) { if (b.p.clone().sub(k.pos).dot(F.t) > 1.2) { k.v = -Math.max(2, Math.abs(k.v) * .5); k.s -= .15; this.emit('bump', k, { v: 4 }); return; } if (b.p.clone().sub(k.pos).dot(F.t) < -1.2) { k.v = Math.max(3, k.v); k.s += .15; return; } }
    this.emit('smash', k, { o }); const vel = this.velOf(k).clone(); if (o.type === 'press' || o.type === 'mouth') vel.multiplyScalar(-.25).setY(4); else if (o.type === 'boulder') vel.copy(b.v).multiplyScalar(1.25).setY(12); else vel.multiplyScalar(.4).addScaledVector(b.v, .7).setY(9);
    if (mine && this.me.on === 'cart') this.die(o.type, vel); k.eject(vel, 'crash');
  }
  near(p) { let b = null, d = 1e9; this.C.grid.near(p, 30, (w, i) => { const e = this.C.paths[w].P[i].distanceToSquared(p); if (e < d) { d = e; b = this.C.prog(w, i); } }); if (b != null) this.lastNear = b; return this.lastNear ?? 0; }
  walk(dt, inp) {
    const m = this.me, C = this.C, c = this.cart; if (m.dead) { m.vel.y -= G * dt; m.pos.addScaledVector(m.vel, dt); return; }
    m.wait = Math.max(0, m.wait - dt); const sp = 9, w = a1.set(inp.mx || 0, 0, inp.mz || 0); if (w.lengthSq() > 1) w.normalize(); const k = m.ground ? 14 : 3; m.vel.x += (w.x * sp - m.vel.x) * Math.min(1, k * dt); m.vel.z += (w.z * sp - m.vel.z) * Math.min(1, k * dt); if (w.lengthSq() > .02) m.yaw = Math.atan2(w.x, w.z);
    const s = this.near(m.pos), z = C.zoneAt(s), cz = C.cpAt(s); if (inp.jump && m.ground) { m.vel.y = 10.5; m.ground = false; this.emit('step', null, { jump: 1 }); } m.vel.y -= z.g * dt * (m.vel.y > 0 ? 1 : 1.2);
    m.pos.addScaledVector(m.vel, dt); const h = this.floorAt(m.pos, m.vel.y <= 0 ? .7 + Math.max(0, -m.vel.y) * dt : .1); if (h != null && m.pos.y <= h + .02 && m.vel.y <= .1) { m.pos.y = h; m.vel.y = 0; m.ground = true; } else if (h == null || m.pos.y > h + .35) m.ground = false; else if (m.ground) m.pos.y = h;
    if (m.pos.y < C.floorAt(s)) { this.die('fall'); return; } if (cz.i > this.cp && m.ground) { this.cp = cz.i; this.emit('cp', null, { k: cz.i }); }
    if (!m.wait && !c.gone && c.mode === 'rail' && m.pos.distanceToSquared(c.pos) < 5.3) { m.on = 'cart'; m.go = false; m.set = 0; this.emit('sit', c); return; }
    if (!m.wait) for (const f of this.friends) if (!f.gone && f.idle < 2.5 && f.mode === 'rail' && m.pos.distanceToSquared(f.pos) < 5.3 && this.board(f)) return;
    const p = C.pads?.[this.cp]; if (p && m.ground && m.pos.distanceToSquared(p) < 3 && (c.gone || c.mode !== 'rail' || Math.abs(c.s - this.at(this.cp)) > 6)) { c.put(0, this.at(this.cp), 0); this.emit('newcart', c); }
  }
  npc(dt, inp, lead) {
    const C = this.C, c = this.cart, mine = this.me.on === 'cart' && !this.me.host && !this.me.dead && c.mode === 'rail';
    if (!this.online) for (const x of this.slow) if (!x.used && lead > x.s - 70 && lead < x.s) { x.used = true; const k = new Cart(this, 0, x.s, x.v); k.bot = x; k.skin = 1 + Math.floor(x.s) % 6; k.npc = true; this.others.push(k); this.emit('npc', k); }
    for (const k of this.others) { const at = k.s, tipped = k.load > .7; k.step(dt, { gas: k.v < k.bot.v && !k.shoved, brake: k.v > k.bot.v + 3 && !k.shoved || (k.s > k.bot.end - 20 && !k.shoved), lean: 0 }); if (k.shoved) k.shoved = Math.max(0, k.shoved - dt);
      if (k.mode === 'rail' && c.mode === 'rail' && k.path === c.path && Math.abs(k.s - c.s) < 3.5) { const back = c.s < k.s, rel = back ? c.v - k.v : k.v - c.v; if (rel > 0) { const j = rel * .85; if (back) { k.v += j; c.v -= j * .5; } else { c.v += j * .5; k.v -= j; } k.shoved = 1.5; this.emit('bump', k, { v: rel, npc: 1 }); if (rel > 11 && back) { k.eject(V().copy(k.F.t).multiplyScalar(c.v * 1.2).addScaledVector(k.F.r, Math.random() < .5 ? 9 : -9).addScaledVector(k.F.u, 11), 'crash'); this.emit('shove', k); } } const d = 3.5 - Math.abs(k.s - c.s); if (back) { k.s += d * .7; c.s -= d * .3; } else { k.s -= d * .7; c.s += d * .3; } }
      if (k.mode === 'rail' && k.s > k.bot.end && Math.abs(k.v) < 3 && !k.leave) { k.leave = 1; } if (k.leave && k.mode === 'rail') { k.eject(V().copy(k.F.u).multiplyScalar(13).addScaledVector(k.F.r, 5), 'crash'); this.emit('leave', k); } }
    this.others = this.others.filter((k) => !k.gone && Math.abs(k.prog - lead) < 500);
    for (const k of this.trolls) { k.t += dt; const d = lead - k.s;
      if (k.state === 'wait' && mine && c.path === 0 && d > -Math.max(6, c.v * .32) && d < 1) { k.state = 'jump'; k.t = 0; k.from = k.pos.clone(); this.emit('troll', c, { k }); }
      else if (k.state === 'jump') { const u = Math.min(1, k.t / .34), to = a1.set(0, 1.5, -1.5).applyQuaternion(c.q).add(c.pos); k.pos.lerpVectors(k.from, to, u); k.pos.y += Math.sin(Math.PI * u) * 2.4; if (u >= 1) { if (mine) { k.state = 'ride'; k.t = 0; k.act = ''; k.shake = 0; k.last = 0; } else this.fling(k); } }
      else if (k.state === 'ride') { k.pos.set(0, 1.35, -1.35).applyQuaternion(c.q).add(c.pos); const a = k.t < .5 ? '' : Math.floor((k.t - .5) / 1.5) % 2 ? 'stop' : 'gas'; if (a !== k.act) { k.act = a; this.emit('press', c, { a, k }); if (a === 'gas') { this.me.go = true; this.me.set = Math.min(VMAX, this.me.set + NOTCH * 7); } if (a === 'stop') this.me.go = false; } const L = Math.sign(Math.round(inp.lean || 0)); if (L && L !== k.last) { k.last = L; k.shake += 1; this.emit('shake', c, { k }); } k.shake = Math.max(0, k.shake - dt * .5); if (k.shake >= 3 || k.t > 9 || !mine) this.fling(k); }
      else if (k.state === 'off') { k.vel.y -= G * dt; k.pos.addScaledVector(k.vel, dt); } }
  }
  // ---------- 친구 ----------
  board(f) { const m = this.me; if (m.dead || this.done || f.gone || this.riders(f.id).length > 1) return false; m.on = 'cart'; m.host = f; m.rode = true; m.go = false; this.cart.gone = true; this.emit('sit', f); return true; }
  guest(inp) { // 남의 카트에 얹혀 간다. 속도 단추는 누를 수 있다
    const m = this.me, f = m.host; if (m.dead) return; if (f.gone && f.a[0] !== 3 || f.idle > 4 || !this.friends.includes(f)) { this.hopOff(); return; } if (f.mode === 'crash' || f.a[0] === 3) { this.die('derail', this.velOf(f)); return; }
    if (inp.toggle) this.emit('drive', f, { d: 0 }); if (inp.up) this.emit('drive', f, { d: 1 }); if (inp.down) this.emit('drive', f, { d: -1 }); if (inp.jump && !this.done) this.hopOff(inp); }
  guests(dt, ci) { // 내 카트에 얹힌 친구: 몸무게가 실리고, 좌우로 마구 흔들면 떨어진다
    const g = this.riders(this.id), L = Math.sign(Math.round(ci.lean || 0)); if (!g.length) { this.shk = 0; return; } if (L && L !== this.sl) { this.sl = L; this.shk++; } this.shk = Math.max(0, this.shk - dt * .8); if (this.shk >= 4) { this.shk = 0; this.emit('throw', this.cart, { g, d: L }); } for (const f of g) ci.lean = clamp(ci.lean + clamp(+f.a[2] || 0, -1, 1) * .4, -1.35, 1.35); }
  bumps(dt) { // 부딪히면 뒤에 있는 쪽이 셈해서 앞쪽에 알린다
    const c = this.cart, ok = c.mode === 'rail' && !c.gone && !this.ghost && !this.fire && !this.done;
    for (const f of this.friends) { f.ht += dt; if (ok && !f.gone && f.mode === 'rail' && f.path === c.path && !f.ghost && f.idle < 1.5) { const d = f.s - c.s; if (d > 0 && d < 3.4) { const rel = c.v - f.v; if (rel > 0) { const j = rel * .85; c.v -= j * .55; f.v += j; f.tv += j; f.hit += j; f.hr = Math.max(f.hr, rel); if (rel > 1) this.emit('bump', f, { v: rel }); } c.s -= (3.4 - d) * .6; c.sync(); } else if (d <= 0 && d > -3.4) { f.s = c.s - 3.4; f.sync(); } } if (f.hit > .05 && f.ht > .08) { this.emit('hit', f, { v: f.hit, r: f.hr }); f.hit = f.hr = f.ht = 0; } } }
  struck(v, r) { const c = this.cart; if (c.mode !== 'rail' || c.gone || this.ghost || this.done || this.fire) return; c.v += clamp(+v || 0, 0, 32); this.emit('bump', c, { v: +r || 0 }); if (r > 15) { c.tip = Math.random() < .5 ? .9 : -.9; c.derail(); } }
  tossed(d) { const m = this.me, f = m.host; if (!f || m.dead) return; const side = a1.set(-(d || 1), 0, 0).applyQuaternion(f.q).clone(); this.hopOff(); m.vel.addScaledVector(side, -10); m.wait = 2; }
  fling(k) { const c = this.cart; k.state = 'off'; k.act = ''; k.vel = this.velOf(c).clone().multiplyScalar(.6).addScaledVector(a1.set(-(k.last || 1), 0, 0).applyQuaternion(c.q), -11).setY(12); this.emit('fling', c, { k }); }
}
function P0(C, c) { const P = C.paths[c.path]; return P.kind[Math.min(P.n, Math.ceil(c.s))]; }
