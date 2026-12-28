// 커브마다 일정한 빠르기로 들어가 어디서부터 탈선하는지 본다
import { build } from '../js/course.js';
import { Sim, Cart } from '../js/sim.js';
const C = build(), sim = new Sim(C), DT = 1 / 120; let runs = [];
{ let a = null; C.main.J.forEach((j) => { if (j.tight) return; const on = j.lip || Math.abs(j.lat) > .05; if (on && (!a || j.s - a.b > 14 || !!j.lip !== a.lip || Math.sign(j.lat) !== a.sg && !j.lip)) { a = { a: j.s, b: j.s, lip: !!j.lip, m: 0, n: 0, sg: Math.sign(j.lat) }; runs.push(a); } if (on) { a.b = j.s; a.n++; a.m = Math.max(a.m, Math.abs(j.lat)); } }); }
const go = (r, kmh, lean) => { const c = new Cart(sim, 0, r.a - 12, kmh / 3.6); let n = 0, top = 0; while (c.mode === 'rail' && c.s < r.b + 14 && n++ < 4000) { c.v = kmh / 3.6; c.step(DT, { gas: 0, brake: 0, lean: lean ? Math.sign(c.latG || 0) * (Math.abs(c.latG) > .3) : 0 }); top = Math.max(top, Math.abs(c.tip)); } sim.drain(); return c.mode === 'crash' ? Math.round(c.s - r.a) + 1 : top > .12 ? -1 : 0; };
for (const r of runs) { const f = (lean) => { let ok = 0, wob = 0; for (let k = 30; k <= 200; k += 2) { const x = go(r, k, lean); if (x > 0) return `흔들 ${wob || '-'} 탈선 ${k}`; if (x < 0 && !wob) wob = k; ok = k; } return `흔들 ${wob || '-'} 탈선 없음`; }; console.log(C.zoneAt(r.a).id.padEnd(7), `${r.a}-${r.b}`, r.lip ? '널빤지' : `이음매 ${r.n}개, 가장 크게 꺾인 각 ${(r.m * 57.3).toFixed(0)}도`, '| 그냥:', f(0), '| 기울이면:', f(1)); }
