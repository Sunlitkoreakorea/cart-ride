// 선로의 뼈대. 1m 간격 표본에 위치, 방향, 위쪽, 오른쪽, 휨을 담는다
import * as THREE from '../vendor/three.module.min.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), RAD = Math.PI / 180;
export const G = 22, SOLID = 0, GAP = 1, GUIDED = 2;
const smooth = (u) => u * u * (3 - 2 * u);
export const newFrame = () => ({ p: V(), t: V(), u: V(), r: V(), k: V() });

export class Path {
  constructor(name) { this.name = name; this.P = []; this.T = []; this.U = []; this.R = []; this.K = []; this.kind = []; this.cut = []; this.S = []; this.J = []; }
  get n() { return this.P.length - 1; }
  frame(s, F) {
    const i = Math.max(0, Math.min(this.n - 1, Math.floor(s))), w = Math.max(0, Math.min(1, s - i));
    F.p.lerpVectors(this.P[i], this.P[i + 1], w); F.t.lerpVectors(this.T[i], this.T[i + 1], w).normalize();
    F.u.lerpVectors(this.U[i], this.U[i + 1], w).addScaledVector(F.t, -F.u.dot(F.t)).normalize(); F.r.crossVectors(F.t, F.u); F.k.lerpVectors(this.K[i], this.K[i + 1], w); return F;
  }
  finish() { // 휨은 방향의 변화에서 구한다. 끊긴 곳은 건너뛴다
    const n = this.P.length;
    for (let i = 0; i < n; i++) { const a = i > 0 && !this.cut[i] ? i - 1 : i, b = i < n - 1 && !this.cut[i + 1] ? i + 1 : i; this.K[i] = b > a ? this.T[b].clone().sub(this.T[a]).divideScalar(b - a) : V(); }
    return this;
  }
  // 매끈한 선을 곧은 조각으로 쪼갠다. 굽은 곳은 짧게, 곧은 곳은 길게. 조각이 만나는 이음매마다 꺾인 각을 적어 둔다
  facet({ must = [], tight = [], rough = [] } = {}) {
    const n = this.n, P = this.P.map((p) => p.clone()), U = this.U.map((u) => u.clone()), T0 = this.T.map((t) => t.clone()), solid = (i) => this.kind[i] === SOLID && !this.cut[i], within = (L, i) => L.find((q) => i >= q.a && i < q.b), R = rand(11), marks = new Set(must); for (const q of [...tight, ...rough]) marks.add(q.a).add(q.b);
    const kindOf = (i) => (within(rough, i) ? 3 : within(tight, i) ? 2 : Math.max(this.K[i].length(), this.K[i + 1].length()) > .0025 ? 1 : 0), LEN = [12, 6, 2.5, 2.8];
    for (let i = 0; i < n;) { if (!solid(i + 1)) { i++; continue; } let e = i; while (e < n && solid(e + 1)) e++; // 이어진 한 줄 i..e
      const cuts = [i]; for (let a = i; a < e;) { const k = kindOf(a); let b = a + 1; while (b < e && kindOf(b) === k && !marks.has(b)) b++; const m = Math.max(1, Math.round((b - a) / LEN[k])); for (let j = 1; j <= m; j++) { const c = a + Math.round((b - a) * j / m); if (c > cuts.at(-1)) cuts.push(c); } a = b; }
      const at = cuts.map((c, j) => { const q = P[c].clone(), r = within(rough, c); if (r && c > r.a && j < cuts.length - 1) q.addScaledVector(U[c], (j % 2 ? 1 : -1) * (.07 + R() * .1)).addScaledVector(V().crossVectors(T0[c], U[c]), (R() - .5) * .2); return q; });
      for (let j = 0; j + 1 < cuts.length; j++) { const a = cuts[j], b = cuts[j + 1], t = at[j + 1].clone().sub(at[j]).normalize(), u = U[a].clone().add(U[b]).add(U[a + b >> 1]); u.addScaledVector(t, -u.dot(t)).normalize(); const r = V().crossVectors(t, u); for (let c = a; c <= (j + 2 === cuts.length ? b : b - 1); c++) { this.P[c].lerpVectors(at[j], at[j + 1], (c - a) / (b - a)); this.T[c].copy(t); this.U[c].copy(u); this.R[c].copy(r); } this.S.push({ a, b, k: kindOf(a), t, u, r });
        if (j) { const o = this.S.at(-2), d = t.clone().sub(o.t), g = within(rough, a) || within(rough, a - 1); this.J.push({ s: a, lat: d.dot(o.r), ver: d.dot(o.u), tight: o.k === 2 || kindOf(a) === 2, lip: g ? g.v : 0, side: Math.floor(j / 3) % 2 ? 1 : -1 }); } }
      i = e; }
    return this;
  }
}
function rand(n) { return () => { n = n + 0x6D2B79F5 | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// 거북이처럼 앞으로 가며 선로를 그린다. turn 은 +가 오른쪽
export class Turtle {
  constructor(path, pos, yaw = 0) { this.path = path; this.pos = pos.clone(); this.yaw = yaw; this.pitch = 0; this.bank = 0; this.tight = []; this.bumpy = []; this.push(SOLID); }
  get s() { return this.path.P.length - 1; }
  basis(yaw = this.yaw, pitch = this.pitch, bank = this.bank) {
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), cb = Math.cos(bank), sb = Math.sin(bank);
    const t = V(sy * cp, sp, cy * cp), u0 = V(-sy * sp, cp, -cy * sp), r0 = V(-cy, 0, sy);
    return { t, u: u0.multiplyScalar(cb).addScaledVector(r0, sb), r: V().crossVectors(t, u0) };
  }
  push(kind, pos = this.pos) { const b = this.basis(), P = this.path; P.P.push(pos.clone()); P.T.push(b.t); P.U.push(b.u); P.R.push(V().crossVectors(b.t, b.u)); P.kind.push(kind); P.cut.push(false); }
  seg(L, f, kind = SOLID) { // f(u) 가 {yaw, pitch, bank} 를 돌려준다
    const n = Math.max(2, Math.round(L)), h = L / n, y0 = this.yaw, p0 = this.pitch, b0 = this.bank;
    for (let i = 1; i <= n; i++) {
      const m = f((i - .5) / n), e = f(i / n); this.yaw = y0 + (m.yaw || 0); this.pitch = p0 + (m.pitch || 0); this.pos.addScaledVector(this.basis().t, h);
      this.yaw = y0 + (e.yaw || 0); this.pitch = p0 + (e.pitch || 0); this.bank = b0 + (e.bank || 0); this.push(kind);
    }
    return this;
  }
  go(L, kind) { return this.seg(L, () => ({}), kind); }
  rough(L, v = 16.5) { this.bumpy.push({ a: this.s, b: this.s + Math.round(L), v }); return this.go(L); } // 어긋난 널빤지 길. v 를 넘기면 튄다
  pitchTo(deg, L, kind) { const d = deg * RAD - this.pitch; return this.seg(L, (u) => ({ pitch: d * smooth(u) }), kind); }
  hump(h, L) { // sin 제곱 모양으로 오르내려 높이 h 만큼 바뀌는 기울기를 찾는다
    let a = 0, b = 1.5; const s = Math.sign(h) || 1, rise = (P) => { let y = 0; for (let i = 0; i < 60; i++) y += Math.sin(P * Math.sin(Math.PI * (i + .5) / 60) ** 2) * L / 60; return y; };
    for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (rise(m) < Math.abs(h)) a = m; else b = m; } return (u) => s * a * Math.sin(Math.PI * u) ** 2;
  }
  dy(h, L) { const f = this.hump(h, L); return this.seg(L, (u) => ({ pitch: f(u) })); }
  turn(deg, R, { h = 0, bank = 0 } = {}) {
    const e = Math.min(.3, 12 / (Math.abs(deg) * RAD * R)), L = Math.abs(deg) * RAD * R / (1 - e), w = (u) => smooth(Math.min(1, u / e, (1 - u) / e)), N = 400, cum = [0];
    for (let i = 0; i < N; i++) cum.push(cum[i] + w((i + .5) / N)); const W = (u) => { const x = Math.min(N - 1e-6, u * N), i = Math.floor(x); return (cum[i] + (cum[i + 1] - cum[i]) * (x - i)) / cum[N]; };
    const f = h ? this.hump(h, L) : () => 0, d = -deg * RAD, b = Math.sign(deg) * bank * RAD; return this.seg(L, (u) => ({ yaw: d * W(u), pitch: f(u), bank: b * w(u) }));
  }
  loop(r, shift = 6) { // 꼭대기가 더 좁은 물방울 모양 고리
    const k = (a) => (.58 + .42 * Math.sin(a / 2) ** 2) / r, side = this.basis().r, from = this.s; let L = 0; for (let a = 0; a < Math.PI * 2; a += .01) L += .01 / k(a); const n = Math.round(L), h = L / n;
    let a = 0; const p0 = this.pitch;
    for (let i = 1; i <= n; i++) { const am = a + k(a) * h / 2; this.pitch = p0 + am; this.pos.addScaledVector(this.basis().t, h).addScaledVector(side, shift * h / L); a = i === n ? Math.PI * 2 : a + k(am) * h; this.pitch = p0 + a; this.push(SOLID); }
    this.pitch = p0; this.tight.push({ a: from, b: this.s }); return this.refit(from);
  }
  roll(L, turns = 1, h = 2.5) { // 가슴 높이를 축으로 도는 나사
    const n = Math.round(L), base = this.pos.clone(), b = this.basis(), up = b.u.clone(), from = this.s, b0 = this.bank;
    for (let i = 1; i <= n; i++) { this.bank = b0 + Math.PI * 2 * turns * smooth(i / n); this.pos.copy(base).addScaledVector(b.t, i).addScaledVector(up, h).addScaledVector(this.basis().u, -h); this.push(SOLID); }
    this.bank = b0; this.tight.push({ a: from, b: this.s }); return this.refit(from);
  }
  refit(from) { const P = this.path; for (let i = from + 1; i < this.s; i++) { const t = P.P[i + 1].clone().sub(P.P[i - 1]).normalize(); P.T[i] = t; P.U[i].addScaledVector(t, -P.U[i].dot(t)).normalize(); P.R[i].crossVectors(t, P.U[i]); } return this; }
  jump(L, v0, drop = 1.2, { g = G, kind = GAP } = {}) { // 속도 v0 로 날았을 때의 포물선. 착지 쪽은 drop 만큼 낮다
    const y0 = this.pos.y, n = Math.round(L); let v2 = v0 * v0;
    for (let i = 0; i < n; i++) { this.pitch -= g * Math.cos(this.pitch) / v2; this.pos.add(this.basis().t); v2 = Math.max(9, v0 * v0 - 2 * g * (this.pos.y - y0)); this.push(kind); }
    if (drop) { this.pos.y -= drop; this.push(SOLID); this.path.cut[this.s] = true; } return this;
  }
}

// 두 틀을 부드럽게 잇는 샛길
export function bridge(name, A, B, k = .9, lift = 0) {
  const path = new Path(name), D = A.p.distanceTo(B.p) * k, h = (u, a, b, c, d) => (2 * u ** 3 - 3 * u ** 2 + 1) * a + (u ** 3 - 2 * u ** 2 + u) * b + (-2 * u ** 3 + 3 * u ** 2) * c + (u ** 3 - u ** 2) * d;
  const at = (u) => V(h(u, A.p.x, A.t.x * D, B.p.x, B.t.x * D), h(u, A.p.y, A.t.y * D, B.p.y, B.t.y * D) + lift * Math.sin(Math.PI * u) ** 2, h(u, A.p.z, A.t.z * D, B.p.z, B.t.z * D));
  const fine = [], N = 2000; let len = 0; fine.push(0); let q = at(0); for (let i = 1; i <= N; i++) { const p = at(i / N); len += p.distanceTo(q); fine.push(len); q = p; } const n = Math.round(len);
  for (let i = 0, j = 0; i <= n; i++) { const d = i * len / n; while (j < N - 1 && fine[j + 1] < d) j++; path.P.push(at((j + (d - fine[j]) / Math.max(1e-6, fine[j + 1] - fine[j])) / N)); }
  for (let i = 0; i <= n; i++) { const t = path.P[Math.min(n, i + 1)].clone().sub(path.P[Math.max(0, i - 1)]).normalize(), u = V(0, 1, 0).addScaledVector(t, -t.y).normalize(); path.T.push(t); path.U.push(u); path.R.push(V().crossVectors(t, u)); path.kind.push(SOLID); path.cut.push(false); }
  return path.finish();
}

export class Grid { // 가까운 선로 찾기
  constructor(paths, c = 8) { this.c = c; this.m = new Map(); this.paths = paths; paths.forEach((p, k) => p.P.forEach((q, i) => { const id = this.id(q.x / c, q.y / c, q.z / c); (this.m.get(id) || this.m.set(id, []).get(id)).push([k, i]); })); }
  id(x, y, z) { return Math.floor(x) * 73856093 ^ Math.floor(y) * 19349663 ^ Math.floor(z) * 83492791; }
  near(p, r, f) { const c = this.c, a = Math.ceil(r / c), x = p.x / c, y = p.y / c, z = p.z / c, seen = new Set(); for (let i = -a; i <= a; i++) for (let j = -a; j <= a; j++) for (let k = -a; k <= a; k++) { const id = this.id(x + i, y + j, z + k); if (seen.has(id)) continue; seen.add(id); for (const [w, n] of this.m.get(id) || []) if (this.paths[w].P[n].distanceToSquared(p) <= r * r) f(w, n); } }
}
