// 한 구간을 들어가는 방향 기준 자리로 찍어 본다: node test/local.mjs toy
import { build } from '../js/course.js'; import { newFrame } from '../js/path.js';
const C = build(), z = C.zones.find((q) => q.id === process.argv[2]), f = newFrame(); C.main.frame(z.s0 + 10, f); const ry = Math.atan2(f.t.x, f.t.z), o = f.p.clone(), c = Math.cos(ry), s = Math.sin(ry);
const L = (p) => { const x = p.x - o.x, q = p.z - o.z; return [x * s + q * c, -(x * c - q * s), p.y - z.floor].map((v) => Math.round(v)).join(' '); };
console.log('yaw', (ry * 180 / Math.PI).toFixed(1), 'o', o.toArray().map((v) => +v.toFixed(1)), 'floor', z.floor.toFixed(1), z.s0, z.s1, 'water', C.water?.toFixed(1), 'ring', C.ring, 'hull', C.hull);
const out = []; for (let q = z.s0 - 200; q <= z.s1 + 200; q += 25) { C.main.frame(q, f); out.push(`${q}: ${L(f.p)}`); } console.log(out.join(' | '));
for (const q of C.obs.filter((x) => x.s >= z.s0 && x.s < z.s1)) { C.main.frame(Math.round(q.s), f); console.log(q.type, Math.round(q.s), L(f.p)); }
let n = 0; C.paths.forEach((P, w) => { let a = [1e9, -1e9], b = [1e9, -1e9]; for (let i = 0; i <= P.n; i += 3) { const g = C.prog(w, i); if (g < z.s0 + 20 || g > z.s1 - 20) continue; const [x, y] = L(P.P[i]).split(' ').map(Number); a = [Math.min(a[0], x), Math.max(a[1], x)]; b = [Math.min(b[0], y), Math.max(b[1], y)]; } console.log('box', w, a, b); });
