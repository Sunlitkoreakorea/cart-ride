// 자동으로 모는 봇. node 시험과 브라우저 확인에서 같이 쓴다
import { LIM, LEAN, touch, pose } from '../js/sim.js';
import { newFrame, GUIDED } from '../js/path.js';
import * as THREE from '../vendor/three.module.min.js';
// human: 사람처럼 늦게 반응하고 빠르기를 어림한다(씨앗). 난이도를 잴 때 쓴다
export function makeBot(C, human = 0) {
let h0 = human * 7919 + 1; const rn = () => { h0 = h0 * 48271 % 2147483647; return h0 / 2147483647; }, gs = () => (rn() + rn() + rn() + rn() - 2) * 1.73;
const F = newFrame();
// 굽은 길에서 버틸 수 있는 빠르기를 뒤에서부터 계산
const lim = C.paths.map((P) => { const out = []; for (let i = 0; i <= P.n; i++) { P.frame(i, F); const g = C.zoneAt(P === C.main ? i : C.forks[C.paths.indexOf(P) - 1].a).g; let v = 90; while (v > 6) { const w = v * v, lat = F.k.dot(F.r) * w + g * F.r.y, up = Math.max(F.k.dot(F.u) * w + g * F.u.y, g * .3), e = Math.max(0, Math.abs(lat) - LEAN * g * .75); if (e / up < LIM * .93) break; v -= .5; } out.push(v); } for (const j of P.J) if (j.lip) for (let i = j.s - 4; i < j.s + 4; i++) out[i] = Math.min(out[i], j.lip * .93); return out; });
let miss = 1, missAt = -1, late = []; const LAG = human ? .24 : 0;
function bot(sim) {
  if (!human) return think(sim); const k = Math.floor(sim.cart.prog / 60) + sim.deaths * 1000; if (k !== missAt) { missAt = k; miss = 1 + gs() * .11 + .02; } late.push([sim.t, think(sim)]); while (late.length > 1 && late[1][0] <= sim.t - LAG) late.shift(); return { ...late[0][1] };
}
function think(sim) {
  const c = sim.cart, L = lim[c.path], P = C.paths[c.path], g = C.zoneAt(c.prog).g, ice = C.zoneAt(c.prog).ice ? .4 : 1; let slow = false;
  for (let d = 0; d < 110; d += 2) { const j = Math.floor(c.s + d); if (j > P.n) break; if (c.v * c.v > (L[j] * miss) ** 2 + 2 * d * (13 * ice)) { slow = true; break; } }
  P.frame(c.s + c.v * .12, F); const lat = F.k.dot(F.r) * c.v ** 2 + g * F.r.y + (c.path ? 0 : C.windAt(c.s, sim.t) * g); let lean = Math.abs(lat) > g * .45 ? Math.sign(lat) : 0; const k = sim.trolls.find((x) => x.state === 'ride'); if (k && Math.abs(lat) < g * .6) lean = Math.floor(sim.t * 5) % 2 ? 1 : -1;
  if (c.path === 0) for (const f of C.forks) if (c.s > f.a - 12 && c.s < f.a + 1) lean = sim.alt ? f.side : -f.side;
  const plans = slow ? [[0, 1]] : [[1, 0], [0, 0], [0, 1]]; let pick = plans.at(-1);
  for (const p of plans) if (safe(sim, c, p)) { pick = p; break; } for (const o of C.obs) if (o.k && Math.abs(o.at0 - c.prog) < 420) pose(o, sim.t); return { gas: pick[0], brake: pick[1], lean, jump: 0 };
}
const sp = [new THREE.Vector3(), new THREE.Vector3()], fr = newFrame();
function safe(sim, c, [gas, brake]) { // 이대로 3초 동안 가면 부딪히나
  let s = c.s, v = c.v; const P = C.paths[c.path], ob = C.obs.filter((o) => o.path === c.path && o.type !== 'boulder' && (o.type === 'blink' ? o.b : o.s) > s - 4 && (o.type === 'blink' ? o.a : o.s) < s + 130), h = .04;
  for (let t = 0; t < 3.2; t += h) { P.frame(s, fr); const b = brake || (t > .5 && !gas); let a = -C.zoneAt(c.path ? c.prog : s).g * fr.t.y - .5; if (gas && t < 2.4) a += 11 * (1 - Math.min(1, v / 36) ** 2); if (brake) a -= 15; v = Math.max(0, v + a * h); s += v * h; if (s > P.n) return true; P.frame(s, fr);
    for (const o of ob) { pose(o, sim.t + t); if (o.type === 'blink') { if (s > o.a - 1 && s < o.b + 1 && (!o.on)) return false; continue; } if (!o.box) continue; for (const k of [.9, -.9, 2]) { sp[0].copy(fr.p).addScaledVector(fr.u, 1).addScaledVector(fr.t, k); for (const x of o.box) if (touch(x, sp[0], 1.25)) return false; } }
    if (!gas && !brake && v < .5) return true; if (brake && v < .1) return t > 0; }
  return true;
}
return bot; }
