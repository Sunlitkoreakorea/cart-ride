import { build } from '../js/course.js'; import { newFrame } from '../js/path.js';
const C = build(), z = C.zones.find((q) => q.id === 'city'), f = newFrame(); C.main.frame(z.s0 + 10, f); const ry = Math.atan2(f.t.x, f.t.z), o = f.p.clone(), c = Math.cos(ry), s = Math.sin(ry);
const L = (p) => { const x = p.x - o.x, zz = p.z - o.z; return [x * s + zz * c, -(x * c - zz * s), p.y - z.floor].map((v) => +v.toFixed(1)); };
console.log('yaw', ry * 180 / Math.PI, 'o', o.toArray().map(v => +v.toFixed(1)), 'floor', z.floor, z.s0, z.s1);
for (let q = z.s0 - 150; q <= z.s1 + 120; q += 20) { C.main.frame(q, f); console.log(q, ...L(f.p), (f.t.y).toFixed(2)); }
for (const q of C.obs.filter((x) => x.type === 'train')) { C.main.frame(q.s, f); console.log('train', q.s, L(f.p), q.len, q.dir); }
