// 코스 모양 점검: 길이, 높이, 선로끼리 너무 가까운 곳
import { build } from '../js/course.js';
const C = build(); console.log('length', C.main.n, 'forks', C.forks.map((f) => [f.a, f.n].join('+')).join(' '), 'cps', C.cps.map((c) => c.s0).join(' '), 'obs', C.obs.length);
for (const z of C.zones) { let lo = 1e9, hi = -1e9; for (let i = z.s0; i <= z.s1; i++) { lo = Math.min(lo, C.main.P[i].y); hi = Math.max(hi, C.main.P[i].y); } const p = C.main.P[z.s0]; console.log(z.id.padEnd(8), z.s0, z.s1 - z.s0 + 'm', 'y', lo.toFixed(0), hi.toFixed(0), 'floor', z.floor.toFixed(0), 'at', p.x.toFixed(0), p.z.toFixed(0)); }
let bad = 0, last = ''; C.paths.forEach((P, k) => { for (let i = 0; i < P.n; i += 2) C.grid.near(P.P[i], 9, (w, n) => { if (w === k && Math.abs(n - i) < 45) return; if (w !== k) return; const t = `${k}:${Math.round(i / 20) * 20} ~ ${w}:${Math.round(n / 20) * 20}`; if (t !== last) { last = t; bad++; if (bad < 40) console.log('close', t, P.P[i].distanceTo(C.paths[w].P[n]).toFixed(1)); } }); });
console.log('close pairs', bad);
