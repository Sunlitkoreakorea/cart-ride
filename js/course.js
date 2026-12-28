// 코스 설계도. 구간마다 선로와 장애물을 차례로 놓는다
// 굽는 쪽과 오르내림은 여러 값 가운데 하나를 고르게 되어 있고, 서로 겹치지 않게 고른 답이 routes.js 에 있다(test/plan.mjs 가 찾는다)
import * as THREE from '../vendor/three.module.min.js';
import { Path, Turtle, Grid, bridge, newFrame, GUIDED, G } from './path.js';
import { ROUTES } from './routes.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), RAD = Math.PI / 180;

export function blueprint() {
  const main = new Path('main'), T = new Turtle(main, V(0, 60, 0)), D = { zones: [], cps: [], obs: [], signs: [], boosts: [], solids: [], spots: [], tubes: [], winds: [], forks: [], keep: [] }, M = {}, defs = [];
  const { zones, cps, obs, signs, boosts, spots, tubes, winds, forks, keep } = D, S = () => T.s;
  // ---------- 낱낱의 부품 ----------
  const ob = (type, d = 0, o = {}) => { const x = { type, path: 0, s: T.s + d, ...o }; obs.push(x); return x; };
  const sign = (kind, v, d = 0) => signs.push({ s: T.s + d, kind, v }), max = (v, d = -6) => sign('max', v, d), min = (v, d = 0) => sign('min', v, d), bump = (d = -6) => sign('bump', 0, d), spot = (type, d = 0, o = {}) => spots.push({ type, path: 0, s: T.s + d, ...o });
  const boost = (v, L = 10) => () => { boosts.push({ path: 0, a: T.s + 2, b: T.s + 2 + L, v }); T.go(L + 4); };
  const cp = () => { cps.push({ i: cps.length, z: zones.length - 1, s0: T.s }); T.go(36); };
  const zone = (id, name, o, steps, lim = {}) => defs.push({ id, name, lim, steps: [() => { if (zones.length) zones.at(-1).s1 = T.s; const y = T.pos.y; zones.push({ i: zones.length, id, name, s0: T.s, y0: y, g: 1, ice: 0, ...o, floor: o.deep === undefined ? o.floor : y - o.deep }); cp(); }, ...steps] });
  const go = (n) => () => T.go(n), safe = (R, bank = 0) => Math.floor(3.6 * Math.sqrt(.93 * 22 * (zones.at(-1)?.g ?? 1) * R * (1 + bank * .012)) / 5) * 5;
  const K = (c, R, o = {}) => ({ c, f: (a) => { if (R < 35 && Math.abs(a) >= 45 && !o.quiet) max(o.v || safe(R, o.bank)); T.turn(a, R, o); } }), LR = (a, R, o) => K([a, -a], R, o); // 굽은 길. 어느 쪽으로 굽을지는 routes.js
  const S2 = (a, R, n = 10, o = {}) => ({ c: [1, -1], f: (k) => { if (R < 35) max(safe(R, o.bank)); T.turn(k * a, R, o).go(n).turn(-k * a, R, o); } }), H = (c, L) => ({ c, f: (h) => { T.dy(h, L || Math.max(36, Math.abs(h) * 5)); } });
  const coil = (R, h, n = 1, o = {}) => ({ c: [360 * n, -360 * n], f: (a) => { if (R < 35) max(safe(R, 12)); T.turn(a, R, { h, bank: 12, ...o }); } });
  const row = (type, list, gap, o = {}, end = gap) => () => list.forEach((q, i) => { ob(type, 0, { ...o, ...q }); T.go(i < list.length - 1 ? gap : end); });
  const wave = (T0, phs) => { const up = phs.length > 2 && phs.every((p, i) => !i || p > phs[i - 1]); return phs.map((ph) => ({ T: T0, ph: up ? -ph : ph })); }; // 셋 넘게 이어지면 한 빠르기로 쭉 지나갈 수 있게 물결처럼 맞춘다
  const press = (T0, phs, gap = 16, o = {}) => row('press', wave(T0, phs), gap, o, 20), sway = (ws, gap, d) => ws.map((w, i) => ({ w, ph: ws.length > 2 ? i * (Math.PI - w * gap / 24) : i * d })), ball = (ws, gap = 15, o = {}) => row('ball', sway(ws, gap, 1.3), gap, o, 16), fan = (ws, gap = 26, o = {}) => row('fan', ws.map((w) => ({ w, n: 4 })), gap, o, 20);
  const ram = (T0, phs, gap = 24, o = {}) => row('ram', wave(T0, phs).map((q, i) => ({ ...q, side: i % 2 ? -1 : 1 })), gap, o, 20), pill = (ws, gap = 16, o = {}) => row('pill', sway(ws, gap, 1.7), gap, o, 16), jet = (T0, phs, gap = 16, o = {}) => row('jet', wave(T0, phs), gap, o, 16);
  const troll = (side = 1) => () => spot('troll', 0, { side }), slow = (d, v, L) => () => spot('slow', d, { v, end: T.s + L });
  const rough = (L, v = 15) => () => { bump(-6); max(Math.floor(v * 3.6 / 5) * 5, -4); T.go(4).rough(L, v).go(8); };
  const jump = (n) => () => { // 작은, 가운데, 큰 뜀
    if (n === 1) { min(80, -4); T.pitchTo(9, 14).jump(13, 26, 1.2).pitchTo(0, 26).go(18); } else if (n === 2) { min(98, -4); T.pitchTo(14, 20).jump(23, 30, 1.4).pitchTo(-3, 44).pitchTo(0, 22).go(14); } else { min(112, -4); T.pitchTo(20, 22).jump(39, 34, 1.8).pitchTo(-4, 54).pitchTo(0, 24).go(16); } };
  const hops = (n, h, L, v) => () => { if (v) max(v); for (let i = 0; i < n; i++) T.dy(h, L).dy(-h, L); }, loop = (r = 12, s = 8, end = 20) => () => T.loop(r, s).go(end), roll = (L, n = 1) => () => T.roll(L, n).go(18);
  const chase = (v, r, len, o = {}) => () => { M.c = { s: T.s, v, r, o }; }, caught = (d = 0) => () => { const { s, v, r, o } = M.c; ob('boulder', 0, { from: s - 30, trig: s + 12, end: T.s - d, v, r, ...o, s }); };
  const wind = (L, k, T0 = 3.4) => () => { sign('wind', k, -4); winds.push({ a: T.s, b: T.s + L, k, T: T0 }); T.go(L); };
  const blinks = (n, L, gap, T0 = 4.2, duty = .54) => () => { for (let k = 0; k < n; k++) { ob('blink', 0, { a: T.s, b: T.s + L, T: T0, ph: 9 - k * .7, duty }); T.go(L); if (k % 2) T.go(gap); } };
  const crumble = (v) => () => { M.f = ob('fall', 0, { a: T.s, trig: T.s + 4, v }); }, crumbled = () => { M.f.b = T.s - 6; };
  const tubeIn = (o) => () => { M.t = { a: T.s, r: 7.5, ...o, prof: [] }; tubes.push(M.t); }, wide = (r, L = 40) => () => M.t.prof.push([T.s, r, L]), tubeOut = () => { M.t.b = T.s; };
  const fork = (R, mid1, mid2, blk) => ({ c: [1, -1], f: (k) => { const a = T.s; T.go(4).turn(62 * k, R); mid1.forEach((f) => f()); T.turn(-124 * k, R, { bank: 6 }); mid2.forEach((f) => f()); T.turn(62 * k, R).go(6); forks.push({ a, b: T.s, side: -k, blk }); T.go(24); } });

  // 1. 초원: 오르내림과 굽은 길
  zone('meadow', '초원', { floor: -30 }, [
    go(14), H([-6], 50), LR(60, 40), () => T.dy(7, 46), slow(40, 13, 330), H([-17, -12], 84), LR(100, 32, { bank: 10 }), go(14), rough(30), H([5, -5], 32), H([5, -5], 32), go(12), LR(85, 26), go(16), hops(1, 7, 44), LR(50, 40), go(20),
    cp, go(10), H([14, 9, -9], 70), fan([.9], 26, { mill: 1 }), K([90, -90, 60, -60], 34), go(20), jump(1), LR(75, 26), pill([1.2, 1.4], 18, { hay: 1 }), H([-14, 12, -8], 70), S2(55, 30, 12), rough(26), slow(24, 12, 180), K([70, -70, 40, -40], 36), hops(2, 6, 34, 95), go(14),
    cp, go(12), H([18, -14, 12], 90), coil(34, -22), go(24), jump(1), jump(1), LR(90, 28), fan([1, -1.1], 26, { mill: 1 }), rough(20), H([12, -12, 6], 60), K([110, -110, 70, -70], 30, { bank: 8 }), pill([1.3, 1.5, 1.4], 16, { hay: 1 }), go(10),
    cp, go(8), H([20, 14, -14], 96), hops(2, 5, 30, 90), K([80, -80, 120, -120], 30), pill([1.1, 1.2, 1.3], 15, { sheep: 1 }), troll(1), go(20), LR(100, 26), go(30), jump(2), rough(30), S2(60, 26, 10), H([-10, 10, -18], 60), K([60, -60, 90, -90, 30, -30], 36), go(16),
  ], { A: 860, B: 380, lo: -34, hi: 36 });

  // 2. 용암 공장: 내려찍는 프레스, 쇠공, 팬, 솟구치는 용암
  zone('lava', '용암 공장', { deep: 48 }, [
    H([-14], 64), go(24), press(2.7, [0], 30), press(2.7, [1.5], 26), go(6), LR(90, 30, { bank: 6 }), go(24), ball([1.9, 1.9, 2.1]), H([8, -6], 44), go(16), fan([1.3]), LR(75, 25), rough(14), press(2.6, [2, .9, 2.3]), H([12, -8], 60), go(8),
    cp, go(16), jet(2.8, [0, 1.4]), LR(100, 28), go(20), jet(2.6, [0, .8, 1.6], 14), H([-12, 14, -8], 64), press(2.5, [0, .65, 1.3, 1.95], 15), K([120, -120, 80, -80], 30, { bank: 8 }), fan([1.3, -1.3], 24), H([10, -10, 16], 60), jump(1), LR(60, 26), go(10),
    cp, go(10), H([14, -14], 70), coil(28, -20), go(14), ball([2, 2.1, 2, 2.2], 14), K([90, -90, 60, -60], 26), go(16), troll(-1), jet(2.4, [0, .5, 1, 1.5], 13), H([12, -12, 18], 70), LR(80, 24), press(2.4, [0, .6, 1.2], 13), go(14), jump(2), K([110, -110, 70, -70], 28, { bank: 6 }), go(12),
    cp, go(14), LR(90, 24), fan([1.4], 22), press(2.6, [0, 1.3], 16), S2(80, 24, 8), H([-12, 14, 8], 64), jet(2.4, [0, 1.2], 14), ball([2.1, 2.2], 14), K([120, -120, 90, -90], 28, { bank: 8 }), rough(24, 14), press(2.3, [0, .5, 1, 1.5, 2], 14), K([60, -60, 90, -90, 30, -30], 32), H([12, 18, -6], 80), go(14),
  ], { A: 720, B: 340, lo: -36, hi: 30 });

  // 3. 놀이공원: 고리와 나사
  zone('candy', '놀이공원', { deep: 70 }, [
    go(4), H([-14], 60), boost(46, 14), go(8), loop(12, 8), boost(44, 10), go(6), loop(9.5, 8, 24), LR(80, 38, { bank: 18 }), go(10), boost(42, 12), roll(56), K([150, -150], 34, { bank: 12, h: -6 }), go(3), ball([1.7, 1.9], 13, { candy: 1 }), troll(1), H([16, 10], 74), go(8),
    cp, go(6), H([16, 24], 100), () => T.pitchTo(-40, 26).go(14).pitchTo(0, 34), boost(52, 14), go(6), loop(15, 10, 44), LR(90, 40, { bank: 20 }), go(14), pill([1.3, 1.6, 1.4], 15, { donut: 1 }), K([120, -120, 90, -90], 28, { bank: 6 }), boost(44, 12), roll(50), LR(70, 34, { bank: 10 }), fan([1.2, -1.2], 24, { pin: 1 }), H([14, -10], 70), go(10),
    cp, go(10), blinks(4, 15, 8, 4.2, .58), H([18, 10], 90), coil(32, -26), boost(46, 14), go(8), loop(10, 9, 17), loop(10, 9, 24), LR(100, 36, { bank: 14 }), hops(1, 8, 38), ball([1.8, 2, 1.9], 13, { candy: 1 }), K([90, -90, 140, -140], 30, { bank: 10 }), go(20), jump(2), go(6),
    cp, go(8), H([26, 18], 120), () => T.pitchTo(-46, 28).go(20).pitchTo(0, 40), boost(48, 12), go(6), loop(13, 9, 16), roll(56), LR(110, 38, { bank: 18 }), pill([1.6, 1.8], 14, { donut: 1 }), LR(80, 30, { bank: 8 }), blinks(4, 14, 6, 4, .56), K([90, -90, 60, -60, 130, -130], 34, { bank: 12 }), troll(-1), go(16), H([14, 8, -8], 70), go(10),
  ], { A: 900, B: 400, lo: -52, hi: 40, clear: [10, 450, -80, 490] });

  // 4. 장난감 방: 거인 아이가 어질러 놓은 방. 들어온 쪽과 나가는 쪽이 같은 방향이다
  zone('toy', '장난감 방', { deep: 62 }, [() => {
    const o1 = (t, d, o) => ob(t, d, o); T.go(10).dy(-12, 60).go(14); o1('ram', 0, { T: 2.6, ph: 0, side: 1, glove: 1 }); T.go(22); o1('ram', 0, { T: 2.6, ph: 1.2, side: -1, glove: 1 }); T.go(20); max(80); T.turn(90, 26, { bank: 7 }).go(16); bump(-6); max(60, -4); T.rough(40, 16.5).go(10);
    min(90, 0); T.go(8).pitchTo(12, 18).jump(19, 28, 1.3).pitchTo(-3, 34).pitchTo(0, 18).go(14); const a = T.s; T.turn(-360, 32, { h: -32, bank: 14 }); M.ring = [a, T.s]; T.go(16); o1('fan', 0, { w: 1.2, n: 4, pin: 1 }); T.go(26); o1('press', 0, { T: 2.7, ph: 0, dice: 1 }); T.go(16); o1('press', 0, { T: 2.7, ph: 1.8, dice: 1 }); T.go(16); o1('press', 0, { T: 2.7, ph: .9, dice: 1 }); T.go(18);
  }, boost(46, 12), () => { T.go(6).loop(12, 8).go(26); max(105); T.turn(-160, 32, { bank: 10 }).go(14); }, ball([1.8, 1.8], 15, { yoyo: 1 }), () => { max(85); T.turn(70, 26).go(26); ob('train', 0, { T: 5.5, ph: 0, dir: 1, len: 27, back: 48, fwd: 48, toy: 1, sp: 20 }); T.go(16); spot('troll', 0, { side: -1 }); T.go(18).dy(24, 90).go(10); }], { free: 1 });

  // 5. 끊어진 협곡
  zone('canyon', '끊어진 협곡', { deep: 112 }, [
    H([-12], 60), jump(2), LR(88, 22), go(20), troll(1), go(40), H([-16], 70), jump(3), LR(65, 30), rough(32, 17.5), go(4), jump(1), jump(1), go(6),
    cp, go(10), H([16, 10], 80), LR(80, 28), wind(60, 1), go(10), jump(2), LR(110, 26), () => { bump(-6); max(55, -4); T.go(4).rough(60, 15.5).go(8); }, H([12, -14], 70), K([90, -90, 60, -60], 24), jump(1), go(30), jump(3), go(6),
    cp, go(20), tubeIn({ env: 'mine', r: 6.4 }), go(20), LR(90, 24), go(12), ball([1.8, 1.9], 15, { pick: 1 }), rough(24), wide(13, 60), go(30), K([80, -80, 110, -110], 26), wide(6.4), press(2.9, [0, 1.45], 20, { mine: 1 }), H([-10, 8], 70), LR(70, 26), rough(16), go(14), tubeOut, go(24), jump(2), wind(60, -1), K([100, -100, 70, -70], 26), H([28, 20], 130), go(10),
    cp, go(20), chase(22.4, 4, 0, { rock: 1 }), H([-16, -10], 80), LR(70, 34, { bank: 8 }), go(12), LR(80, 34, { bank: 8 }), go(16), jump(1), S2(60, 32, 10, { bank: 6 }), H([-6, -12], 50), K([90, -90], 34, { bank: 8 }), caught(), go(56), jump(3), LR(75, 24), wind(60, 1.05), K([60, -60, 30, -30, 90, -90], 28), rough(26), H([22, 14, 30], 130), go(10),
  ], { A: 980, B: 500, lo: -98, hi: 40, clear: [0, 400, -290, 420] });

  // 6. 뉴욕: 큰길을 따라 두 층으로 달린다. 자리는 (a, b) 로, a 는 들어가는 쪽, b 는 오른쪽
  const box = {}, disp = (R) => box[R] ||= (() => { const t = new Turtle(new Path('x'), V(0, 0, 0)).turn(90, R); return t.pos.z; })(), loc = () => { const o = M.city, x = T.pos.x - o.x, z = T.pos.z - o.z; return [x * o.s + z * o.c, -(x * o.c - z * o.s)]; };
  const axis = () => { const d = T.yaw - M.city.yaw, t = [Math.cos(d), -Math.sin(d)]; return Math.abs(t[0]) > .7 ? [0, Math.sign(t[0])] : [1, Math.sign(t[1])]; }, run = (v, f) => () => { const [k, g] = axis(); T.go(Math.round((v - loc()[k]) * g)); f?.(); }, bend = (dir, v, R = 16) => () => { const [k, g] = axis(); T.go(Math.round((v - loc()[k]) * g - disp(R))); max(R < 15 ? 60 : 65, -8); T.turn(dir * 90, R, { bank: 9 }); };
  const level = (y, L) => () => T.dy(zones.at(-1).floor + y - T.pos.y, L); // 길바닥에서 잰 높이로 맞춘다
  const train = (T0, ph, dir, len, back, fwd, o = {}) => () => ob('train', 0, { T: T0, ph, dir, len, back, fwd, ...o });
  zone('city', '뉴욕', { deep: 26 }, [
    () => { const f = T.basis().t, yaw = T.yaw; M.city = { x: T.pos.x - f.x * 26, z: T.pos.z - f.z * 26, yaw, c: Math.cos(yaw), s: Math.sin(yaw) }; }, run(66, train(6.5, 0, 1, 46, 106, 46)), bend(1, 117.9, 14), go(16), slow(20, 11, 210), run(78.9, train(7, 2, 1, 50, 105, 130)), go(9), train(7, 3.2, -1, 50, 130, 105), slow(17, 0, 60), bend(-1, 143.7, 14), go(17), hops(1, 8, 40), bend(-1, 260.4, 14), go(43), train(5, 1, -1, 34, 50, 15), go(12), troll(-1),
    run(4.35, train(6, .5, 1, 46, 70, 26)), bend(-1, -66), cp, go(14), ball([1.7, 1.8, 1.7], 15, { wreck: 1 }), level(46, 90), bend(-1, -16), go(20), slow(20, 10, 120), run(66, train(6, 1.5, 1, 40, 14, 120)), go(12), run(84), jump(1), level(46, 26), bend(-1, 205), cp, go(10), jump(2), slow(20, 14, 120), rough(14), level(46, 36), ram(2.6, [0, 1.1], 24, { sign: 1 }), run(288, train(6.5, 0, -1, 46, 60, 40)), bend(-1, 338), go(20), troll(1), run(143.7, train(6, 1, 1, 46, 50, 34)), go(10), level(26, 100), run(4.35, train(5.6, 2, -1, 46, 34, 28)), go(9), train(5.6, 4, 1, 46, 28, 34), bend(-1, -128),
    cp, go(12), fan([1.3], 24, { vent: 1 }), hops(1, 9, 40), ball([1.9], 16, { wreck: 1 }), bend(1, 117.9), bend(1, -192), go(20), slow(20, 0, 60), run(190, train(5.4, 0, 1, 40, 60, 40)), go(12), jump(1), level(26, 36), run(338, train(5, 2, -1, 40, 38, 60)), run(400),
  ], { free: 1 });

  // 7. 바닷속: 도시 끝에서 바다로 뛰어들어 가라앉은 배를 지나고, 상어에게 쫓기다 다시 물 위로
  zone('deep', '바닷속', { deep: 78, g: .8, wet: 1 }, [() => {
    const Y = T.pos.y; M.water = Y - 27.4; T.go(46).pitchTo(-32, 26).go(68).pitchTo(0, 36).go(18); ob('press', 0, { T: 3, ph: 0, clam: 1 }); T.go(28); ob('press', 0, { T: 3, ph: 1.3, clam: 1 }); T.go(24); max(75); T.turn(-70, 26).go(24); ob('pill', 0, { w: 1.4, ph: 0, mine: 1 }); T.go(16); ob('pill', 0, { w: 1.6, ph: 2, mine: 1 }); T.go(16); ob('pill', 0, { w: 1.5, ph: .9, mine: 1 }); T.go(20);
    const h = T.s; bump(6); max(60, 8); T.go(14).rough(34, 16.5).go(26); M.hull = [h, T.s]; T.go(8); ob('fan', 0, { w: 1.2, n: 3, prop: 1 }); T.go(24); max(85); T.turn(140, 32, { h: 4 }).go(34); ob('train', 0, { T: 8, ph: 0, dir: 1, len: 28, back: 62, fwd: 50, whale: 1, sp: 13 }); T.go(40);
    const c = T.s; T.turn(-60, 34).dy(6, 36).turn(70, 32).go(14).turn(-80, 30).go(18); ob('boulder', 0, { from: c - 32, trig: c + 8, end: T.s, v: 21, r: 3.6, s: c, shark: 1 }); boost(40, 12)(); T.pitchTo(30, 26).go(58).pitchTo(0, 36).go(6); T.dy(Y - T.pos.y, 56).go(12); }], { free: 1 });

  // 8. 거인: 입으로 들어가 위와 심장과 창자를 지나 뒤로 나온다
  const soft = { soft: 1 };
  zone('giant', '거인', { deep: 170 }, [
    () => { T.go(56); M.mouth = ob('mouth', 0, { T: 3.7, ph: 0 }); T.go(2); }, tubeIn({ env: 'belly', r: 7.5, body: 1 }), go(20), row('ball', [{ w: 2.2, ph: 0 }], 14, soft), () => T.pitchTo(-30, 24).go(20).pitchTo(-9, 20), K([300, -300], 26, { h: -34, bank: 26 }), () => T.pitchTo(0, 16).go(14), wide(17, 44), () => { M.acid = [T.s - 10]; }, go(6), pill([1.6, 1.8, 2], 15), jet(2.8, [0, 1.4], 16, { acid: 1 }), LR(80, 30), pill([1.7, 1.9], 15), () => { M.acid.push(T.s + 4); }, wide(7.5), K([60, -60], 30), go(14),
    wide(11, 20), cp, wide(7.5), go(10), hops(2, 5, 34), LR(100, 24), go(8), row('ball', [{ w: 2, ph: 0 }, { w: 2.1, ph: 1.4 }], 15, soft), H([-14, 12], 70), row('press', [{ T: 2.8, ph: 0 }, { T: 2.8, ph: 1.3 }], 17, { valve: 1 }), K([140, -140, 90, -90], 26, { bank: 10 }), rough(22), coil(26, -20), pill([1.8, 1.7], 15, { worm: 1 }), wind(50, .95, 2.8), go(10),
    wide(24, 50), cp, go(20), hops(1, 8, 44), go(8), row('fan', [{ w: 1.1, n: 3 }], 26, { cell: 1 }), LR(120, 34, { bank: 12 }), go(20), jet(2.2, [0, .6, 1.2], 15, { blood: 1 }), boost(44, 12), wide(8, 50), go(30), roll(54), LR(80, 28), row('fan', [{ w: 1.2, n: 3 }, { w: -1.2, n: 3 }], 24, { cell: 1 }), jump(1), K([110, -110, 70, -70], 26), go(12),
    wide(12, 20), cp, wide(9, 30), go(8), hops(3, 5, 28, 90), LR(90, 22), go(8), pill([1.9, 2, 1.9], 15, { poo: 1 }), K([90, -90, 140, -140], 22), rough(26), press(2.5, [0, .7, 1.4], 16, { valve: 1 }), H([-12, 12, 18], 70), troll(1), go(16), wide(7.5), K([60, -60, 30, -30, 90, -90], 30), go(10), boost(50, 12), () => { T.go(4); M.t.b = T.s; T.go(20); }, H([18, 26, 40], 160), go(6),
  ], { A: 900, B: 440, lo: -140, hi: 24, end: [-80, 40] });

  // 9. 설산: 눈덩이가 쫓아온다
  zone('snow', '설산', { deep: 118, ice: 1 }, [
    chase(22.6, 4.6), H([-12], 60), K([55], 38, { bank: 6 }), go(14), K([-85], 36, { h: -7, bank: 8 }), go(20), H([-8], 40), K([75], 34, { h: -5, bank: 8 }), go(12), () => T.dy(4, 26).dy(-6, 30), K([-70], 34, { h: -4, bank: 8 }), go(30), caught(), K([70], 30, { bank: 10 }), go(24), () => { M.steam = T.s; },
    cp, go(10), H([-16, 14], 90), wind(70, .8), LR(80, 30, { bank: 8 }), go(20), jump(2), go(10), row('press', [{ T: 2.8, ph: 0 }, { T: 2.8, ph: 1.4 }], 18, { ice: 1 }), K([120, -120, 80, -80], 30, { bank: 8 }), go(16), pill([1.2, 1.4], 18, { snow: 1 }), H([-12, 12], 70), coil(36, -24), go(14),
    cp, go(16), tubeIn({ env: 'cave', r: 8 }), go(14), LR(80, 28, { bank: 6 }), wide(15, 50), row('press', [{ T: 3, ph: 0 }, { T: 3, ph: 1 }], 20, { ice: 1 }), go(10), K([100, -100, 60, -60], 28, { bank: 6 }), wide(8), H([-18, -12], 90), LR(70, 32, { bank: 8 }), go(12), tubeOut, go(30), jump(2), go(12), wind(60, -.8), LR(90, 34, { bank: 10 }), go(20), rough(24, 14.5), go(8),
    cp, go(10), H([24, 32, 40], 170), go(10), chase(24, 5.2), () => T.pitchTo(-26, 30).go(20).pitchTo(-4, 30), LR(60, 44, { bank: 12 }), go(20), LR(80, 40, { bank: 14 }), jump(1), go(10), LR(100, 38, { bank: 14 }), H([-14, -8], 70), go(30), caught(), K([90, -90, 60, -60, 30, -30], 32, { bank: 10 }), pill([1.3, 1.5], 16, { snow: 1 }), go(20), jump(2), H([10, 18, -8], 80), go(10),
  ], { A: 900, B: 420, lo: -100, hi: 40, end: [-70, 45] });

  // 10. 옛 신전: 갈림길에서 지름길은 깜빡이는 돌, 돌아가는 길은 돌벽
  const side4 = [[-34, 4], [-17, 3.3], [0, 2.6], [17, 1.9]];
  zone('temple', '옛 신전', { deep: 60 }, [
    go(26), fork(34, [go(28), ram(2.5, [0, 1.2]), go(0)], [go(30), ram(2.2, [.5, 1.4], 26), troll(1)], side4), ball([1.75, 1.75], 15, { axe: 1 }), LR(80, 26), go(20), H([-12, 10], 60), go(10),
    cp, go(16), row('jet', [{ T: 2.7, ph: 0 }, { T: 2.7, ph: 1.3 }], 17, { fire: 1 }), K([90, -90, 60, -60], 26), go(12), press(2.6, [0, .7, 1.4], 16, { stone: 1 }), H([-14, 14], 74), rough(30), LR(110, 28, { bank: 6 }), go(20), blinks(4, 14, 8, 4.2, .56), go(8), S2(70, 26, 8), jump(2), ram(2.3, [0, .8, 1.6], 22), LR(75, 26), go(12),
    cp, go(20), chase(22.5, 4.2, 0, { stone: 1 }), H([-12, -8], 66), LR(80, 34, { bank: 8 }), go(16), jump(1), LR(90, 34, { bank: 8 }), go(14), S2(55, 32, 10, { bank: 6 }), H([-6, 6], 40), K([80, -80], 34, { bank: 8 }), go(20), caught(), go(16), fork(32, [go(20), row('jet', [{ T: 2.4, ph: 0 }, { T: 2.4, ph: 1.2 }], 18, { fire: 1 }), go(6)], [go(22), press(2.4, [0, 1.2], 20, { stone: 1 }), go(8)], side4), go(10), H([12, 18], 80), coil(28, -20), go(10),
    cp, go(54), jet(2.6, [0, .65, 1.3], 16, { fire: 1 }), LR(90, 24), go(12), ball([1.8, 1.8, 1.8, 1.8], 14, { axe: 1 }), H([14, 20], 90), K([100, -100, 60, -60], 28), ram(2.2, [0, .7, 1.4], 20), rough(24), troll(-1), go(20), K([90, -90, 45, -45], 26), H([10, 16], 70), ball([1.75, 1.75, 1.75], 15, { axe: 1 }), rough(34, 15), { c: [0], free: 1, f: () => { T.pitchTo(42, 34); M.cannon = { s: T.s + 6, v: 78 }; T.go(16); } }, { c: [0], free: 1, f: () => { const c = M.cannon; T.jump(330, c.v, 0, { g: G * .72, kind: GUIDED }); c.end = T.s; T.pitchTo(0, 60, GUIDED); T.go(4, GUIDED); } },
  ], { A: 1000, B: 420, lo: -46, hi: 36, end: [-999, 999] });

  // 11. 우주: 낮은 중력
  zone('space', '우주', { deep: 130, g: .45 }, [
    go(16), blinks(6, 15, 8), go(18), K([120, -120], 40, { bank: 40, h: 10 }), go(24), fan([1.05, -1.15], 26, { laser: 1 }), boost(38, 12), go(8), loop(15, 9), K([100, -100], 40, { bank: 40 }), go(20), crumble(25), H([8, -8], 50), LR(70, 46, { bank: 30 }), () => T.roll(60, 1).go(24), crumbled, go(20),
    cp, go(20), pill([1, 1.2, 1.1], 18, { rock: 1 }), LR(90, 32, { bank: 14 }), go(20), jet(2.6, [0, 1.3], 18, { ufo: 1 }), H([26, -22], 90), roll(60), roll(60), K([140, -140, 90, -90], 30, { bank: 14 }), go(16), blinks(6, 13, 6, 4, .55), LR(80, 30, { bank: 12 }), go(12), boost(40, 12), go(8), loop(18, 10, 24),
    cp, go(20), tubeIn({ env: 'worm', r: 9 }), go(16), roll(70), LR(100, 44, { bank: 40 }), roll(70), H([-24, 24], 100), wide(14, 40), fan([1, -1.1], 28, { laser: 1 }), wide(9), LR(120, 42, { bank: 40 }), roll(60), go(20), tubeOut, go(16), blinks(8, 12, 5, 4, .52), K([90, -90, 60, -60], 28, { bank: 10 }), go(24),
    cp, go(56), jet(2.5, [0, .7, 1.4], 17, { ufo: 1 }), LR(110, 30, { bank: 12 }), go(16), crumble(26), H([18, -18], 80), LR(90, 44, { bank: 30 }), go(20), LR(90, 44, { bank: 30 }), () => T.roll(60, 1).go(20), crumbled, go(16), fan([1, -1.05, 1], 27, { laser: 1 }), boost(40, 14), go(8), loop(20, 12, 20), pill([1.2, 1.3], 18, { rock: 1 }), K([90, -90, 45, -45], 28, { bank: 8 }), blinks(6, 12, 5, 3.8, .52), go(26),
  ], { A: 1080, B: 460, lo: -96, hi: 80 });

  // 12. 결승(?)
  const tape = { gold: 1 };
  zone('final', '결승', { floor: 0 }, [
    () => { T.go(26); M.fake = { s: T.s, v: 7 }; T.go(24); M.fake.drop = T.s; T.pitchTo(-84, 12, GUIDED).go(26, GUIDED); M.fake.land = T.s; zones.at(-1).calm = [zones.at(-1).s0 + 40, T.s]; T.go(70).pitchTo(-32, 90).go(40).pitchTo(0, 90).go(10); }, K([180, -180], 74, { bank: 52 }), go(6), boost(66, 24), go(6), loop(22, 12, 40), LR(60, 80, { bank: 40 }), go(40), hops(1, 14, 70), go(40),
    cp, go(10), boost(40, 14), go(10), jump(3), LR(90, 60, { bank: 30 }), boost(56, 16), roll(80), go(20), jet(2.6, [0, .42, .84], 18, { water: 1 }), LR(120, 36, { bank: 12 }), go(30), hops(2, 9, 48), pill([1.4, 1.6, 1.5], 16, { beach: 1 }), H([30, 40], 180), coil(44, -34, 1, { bank: 22 }), go(40), LR(90, 50, { bank: 24 }), jump(2), go(20),
    cp, go(50), press(2.6, [0, 1.3], 18, tape), go(14), ball([1.8, 1.9, 1.8], 15, tape), LR(100, 28, { bank: 6 }), fan([1.4, -1.4], 24, tape), rough(24), LR(80, 24, { bank: 4 }), ram(2.3, [0, 1.1], 23, tape), boost(40, 14), go(8), jump(3), LR(110, 28, { bank: 6 }), blinks(5, 14, 6, 4, .53), jet(2.4, [0, .6, 1.2], 16, { water: 1 }), wind(60, 1), jump(1), go(20),
    cp, go(20), H([44, 56], 260), go(10), () => T.pitchTo(-38, 40).go(50).pitchTo(0, 60), boost(66, 20), go(8), loop(24, 13, 30), LR(150, 76, { bank: 48 }), go(20), boost(60, 16), roll(90), LR(90, 70, { bank: 40 }), hops(1, 14, 74), K([90, -90, 60, -60], 80, { bank: 36 }), go(30), () => { M.stop = T.s; T.go(60); zones.at(-1).s1 = T.s; },
  ], { A: 1700, B: 900, lo: -330, hi: 40, back: -700, any: 1, end: [-330, 999] });

  // ---------- 한 구간을 놓는다 ----------
  const run1 = (st, a) => (typeof st === 'function' ? st() : st.f(a));
  return { T, main, D, M, defs, run1, finish() {
    const must = forks.flatMap((f) => [f.a, f.b]), end = { stop: M.stop, s: main.n }; main.finish().facet({ must, tight: T.tight, rough: T.bumpy }); zones.at(-1).floor = main.P[main.n].y - 14; // 결승 섬의 바다 높이
    const paths = [main]; forks.forEach((f, k) => { const alt = bridge('short' + k, main.frame(f.a, newFrame()), main.frame(f.b, newFrame()), .9, 5).facet(), m = alt.n / 2; f.alt = paths.length; f.n = alt.n; paths.push(alt); f.blk.forEach(([d, ph]) => obs.push({ type: 'blink', path: f.alt, s: m + d, a: m + d, b: m + d + 13, T: 4, ph, duty: .52 })); });
    for (const z of zones) z.g *= G; for (const c of cps) c.zone = zones[c.z];
    const zoneAt = (s) => { let k = 0; while (k < zones.length - 1 && s >= zones[k + 1].s0) k++; return zones[k]; }, cpAt = (s) => { let k = 0; while (k < cps.length - 1 && s >= cps[k + 1].s0) k++; return cps[k]; };
    const prog = (p, s) => { if (!p) return s; const f = forks[p - 1]; return f.a + s / f.n * (f.b - f.a); }, windAt = (s, t) => { for (const w of winds) if (s > w.a && s < w.b) return w.k * 1.3 * Math.min(1, (s - w.a) / 8, (w.b - s) / 8) * (.62 + .38 * Math.sin(t * 6.2832 / w.T)); return 0; }, floorAt = (s) => { const z = zoneAt(s); return z.id === 'giant' && s < M.mouth.s ? M.water : z.id === 'final' && s < M.fake.drop ? z.y0 - 90 : z.floor; }, tubeAt = (s, m = 0) => tubes.find((q) => s > q.a - m && s < q.b + m);
    M.mouth.exit = M.mouth.tube = tubes.find((q) => q.body).b; M.mouth.acid = M.acid;
    return { ...D, ring: M.ring, hull: M.hull, water: M.water, steam: M.steam, body: tubes.find((q) => q.body), paths, main, cannon: M.cannon, fake: M.fake, end, zoneAt, cpAt, prog, floorAt, windAt, tubeAt, grid: new Grid(paths) };
  } };
}

export function build(routes = ROUTES) {
  const b = blueprint(); for (const d of b.defs) { const w = [...(routes[d.id] || [])]; for (const st of d.steps) b.run1(st, st.c && w.shift()); } return b.finish();
}
