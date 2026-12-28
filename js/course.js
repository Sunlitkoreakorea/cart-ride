// 코스 설계도. 구간마다 선로와 장애물을 차례로 놓는다
import * as THREE from '../vendor/three.module.min.js';
import { Path, Turtle, Grid, bridge, newFrame, GUIDED, G } from './path.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export function build() {
  const main = new Path('main'), T = new Turtle(main, V(0, 60, 0)), zones = [], obs = [], signs = [], boosts = [], solids = [], spots = [], tubes = [];
  const zone = (id, name, o = {}) => { if (zones.length) zones.at(-1).s1 = T.s; const z = { i: zones.length, id, name, s0: T.s, g: 1, ice: 0, ...o }; zones.push(z); T.go(36); return z; };
  const ob = (type, d = 0, o = {}) => { const x = { type, path: 0, s: T.s + d, ...o }; obs.push(x); return x; };
  const max = (kmh, d = 0) => signs.push({ s: T.s + d, kind: 'max', v: kmh }), min = (kmh, d = 0) => signs.push({ s: T.s + d, kind: 'min', v: kmh });
  const bump = (d = 0) => signs.push({ s: T.s + d, kind: 'bump', v: 0 });
  const boost = (v, L = 10) => { boosts.push({ path: 0, a: T.s + 2, b: T.s + 2 + L, v }); T.go(L + 4); };
  const spot = (type, d = 0, o = {}) => spots.push({ type, path: 0, s: T.s + d, ...o });

  // 1. 초원: 오르내림과 굽은 길
  zone('meadow', '초원', { floor: -30 });
  T.go(14).dy(-6, 50).turn(60, 40).dy(7, 46); spot('slow', 40, { v: 13, end: T.s + 330 }); T.dy(-17, 84); max(100, -6); T.turn(-100, 32, { bank: 10 }).go(14); bump(-6); max(60, -4); T.rough(34).go(8).dy(5, 32).dy(-5, 32).go(12); max(80, -8); T.turn(85, 26, { h: -3 }).go(16).dy(7, 44).dy(-7, 44).turn(-50, 40).go(20);

  // 2. 용암 공장: 내려찍는 프레스, 쇠공, 팬
  zone('lava', '용암 공장', { floor: T.pos.y - 34 });
  T.dy(-14, 64).go(24); ob('press', 0, { T: 3.4, ph: 0 }); T.go(30); ob('press', 0, { T: 3.4, ph: 1.7 }); T.go(26); max(85); T.turn(-90, 30, { bank: 6 }).go(24); ob('ball', 0, { w: 1.5, ph: 0 }); T.go(30); ob('ball', 0, { w: 1.7, ph: 1.2 }); T.go(18).dy(8, 44);
  T.go(16); ob('fan', 0, { w: 1.05, n: 3 }); T.go(26); max(80); T.turn(75, 25).go(26); ob('press', 0, { T: 3.2, ph: 2 }); T.go(16); ob('press', 0, { T: 3.2, ph: 1.1 }); T.go(16); ob('press', 0, { T: 3.2, ph: .2 }); T.go(24).dy(12, 60).go(8);

  // 3. 놀이공원: 고리와 나사
  zone('candy', '놀이공원', { floor: T.pos.y - 60 });
  T.go(4).dy(-14, 60); boost(46, 14); T.go(8).loop(12, 8).go(20); boost(44, 10); T.go(6).loop(9.5, 8).go(24).turn(-80, 38, { bank: 30 }).go(10); boost(42, 12); T.roll(56, 1).go(24).turn(150, 34, { bank: 28, h: -6 }).go(16).dy(16, 74).go(8);

  // 4. 끊어진 협곡
  zone('canyon', '끊어진 협곡', { floor: T.pos.y - 62 });
  T.dy(-12, 60); min(95, 2); T.go(6).pitchTo(14, 20).jump(22, 30, 1.4).pitchTo(-3, 44).pitchTo(0, 22).go(14); max(75, -4); T.turn(88, 22).go(20); spot('troll', 0, { side: 1 }); T.go(40).dy(-16, 70); min(110, 4); T.go(8).pitchTo(20, 22).jump(38, 34, 1.8).pitchTo(-4, 54).pitchTo(0, 24).go(16); max(90, -4); T.turn(-65, 30).go(12); bump(-6); max(60, -4); T.rough(36).go(10);
  min(80, 0); T.go(8).pitchTo(9, 14).jump(13, 26, 1.2).pitchTo(0, 26).go(22).pitchTo(9, 14).jump(13, 26, 1.2).pitchTo(0, 26).go(24);

  // 5. 밤 도시: 건널목
  zone('city', '뉴욕', { floor: T.pos.y - 26 });
  T.go(40); ob('train', 0, { T: 6.5, ph: 0, dir: 1, len: 46, back: 106, fwd: 46 }); T.go(33); max(60, -6); T.turn(90, 14).go(16); spot('slow', 20, { v: 11, end: T.s + 210 }); T.go(44); ob('train', 0, { T: 7, ph: 2, dir: 1, len: 50, back: 105, fwd: 130 }); T.go(9); ob('train', 0, { T: 7, ph: 3.2, dir: -1, len: 50, back: 130, fwd: 105 }); spot('slow', 17, { v: 0, end: T.s + 60 }); T.go(37); max(60, -8); T.turn(-90, 14).go(17).dy(8, 40).dy(-8, 40).go(13); max(55, -6); T.turn(-90, 12).go(45); ob('train', 0, { T: 5, ph: 1, dir: -1, len: 34, back: 80, fwd: 15 }); T.go(12); spot('troll', 0, { side: -1 }); T.go(43); max(60, -6); T.turn(90, 14).go(23);

  // 6. 거인: 입으로 들어가 뒤로 나온다
  zone('giant', '거인', { floor: T.pos.y - 90 });
  T.go(56); const mouth = ob('mouth', 0, { T: 4.2, ph: 0 }); T.go(22); const inA = T.s - 20; ob('ball', 0, { w: 2.1, ph: 0, soft: 1 }); T.go(14).pitchTo(-30, 24).go(20).pitchTo(-9, 20).turn(-300, 26, { h: -34, bank: 26 }).pitchTo(0, 16).go(14); const acid = T.s; ob('pill', 14, { w: 1.3, ph: 0 }); ob('pill', 32, { w: 1.5, ph: 2 }); T.go(56).turn(-60, 30).go(10); boost(50, 12); tubes.push({ a: inA, b: T.s + 4, r: 7.5 }); mouth.exit = T.s + 4; mouth.acid = [acid - 6, acid + 60]; T.go(20).dy(18, 80).go(6);

  // 7. 설산: 눈덩이가 쫓아온다
  zone('snow', '설산', { floor: T.pos.y - 110, ice: 1 });
  const s7 = T.s; T.dy(-12, 60).turn(55, 38, { h: -5, bank: 6 }).go(14).turn(-85, 36, { h: -7, bank: 8 }).go(20).dy(-8, 40).turn(75, 34, { h: -5, bank: 8 }).go(12).dy(4, 26).dy(-6, 30).turn(-70, 34, { h: -4, bank: 8 }).go(30); ob('boulder', 0, { from: s7 - 30, trig: s7 + 12, end: T.s, v: 21.5, r: 4.6, s: s7 }); T.turn(70, 30, { bank: 10 }).go(24);

  // 8. 옛 신전: 왼쪽은 지름길, 오른쪽은 돌아가는 길
  zone('temple', '옛 신전', { floor: T.pos.y - 48 });
  T.go(26); const fA = T.s; T.go(4).turn(62, 34).go(28); ob('ram', 0, { T: 3, ph: 0, side: 1 }); T.go(24); ob('ram', 0, { T: 3, ph: 1.4, side: -1 }); T.go(20).turn(-124, 34, { bank: 6 }).go(30); ob('ram', 0, { T: 2.6, ph: .5, side: -1 }); T.go(26); ob('ram', 0, { T: 2.6, ph: 1.6, side: 1 }); T.go(17).turn(62, 34).go(6); const fB = T.s; T.go(24);
  ob('ball', 0, { w: 1.6, ph: 0, axe: 1 }); T.go(15); ob('ball', 0, { w: 1.6, ph: 1.1, axe: 1 }); T.go(15); ob('ball', 0, { w: 1.6, ph: 2.2, axe: 1 }); T.go(12); bump(-6); max(60, -4); T.rough(34).go(8).pitchTo(42, 34); const cannon = { s: T.s + 6 }; T.go(16); const v0 = 78; cannon.v = v0; T.jump(330, v0, 0, { g: G * .72, kind: GUIDED }); cannon.end = T.s;

  // 9. 우주: 낮은 중력
  T.pitchTo(0, 60, GUIDED); T.go(4, GUIDED);
  zone('space', '우주', { floor: T.pos.y - 110, g: .45 });
  T.go(16); for (let k = 0; k < 6; k++) { ob('blink', 0, { a: T.s, b: T.s + 15, T: 4.6, ph: 9 - k * .7, duty: .62 }); T.go(15); if (k % 2) T.go(8); }
  T.go(18).turn(-120, 40, { bank: 40, h: 10 }).go(24); ob('fan', 0, { w: .9, n: 4, laser: 1 }); T.go(26); ob('fan', 0, { w: -1.15, n: 4, laser: 1 }); T.go(24); boost(38, 12); T.go(8).loop(15, 9).go(20).turn(100, 40, { bank: 40 }).go(20);
  const c0 = T.s; ob('fall', 0, { a: c0, b: c0 + 190, trig: c0 + 4, v: 23.5 }); T.dy(8, 50).turn(-70, 46, { bank: 30 }).roll(60, 1).go(24); obs.at(-1).b = T.s - 6; T.go(26);

  // 10. 결승(?)
  zone('final', '결승', { floor: 0 });
  T.go(26); const fake = { s: T.s, v: 7 }; T.go(24); fake.drop = T.s; T.pitchTo(-84, 12, GUIDED).go(26, GUIDED); fake.land = T.s;
  zones.at(-1).calm = [zones.at(-1).s0 + 40, T.s];
  T.go(70).pitchTo(-32, 90).go(40).pitchTo(0, 90).go(10).turn(-180, 74, { bank: 52 }).go(6); boost(66, 24); T.go(6).loop(22, 12).go(40).turn(60, 80, { bank: 40 }).go(30); const stop = T.s; T.go(60); zones.at(-1).s1 = T.s;
  main.finish().facet({ must: [fA, fB], tight: T.tight, rough: T.bumpy }); const base = main.P[main.n].y; // 결승 섬의 바다 높이
  zones.at(-1).floor = base - 14;

  // 지름길
  const A = main.frame(fA, newFrame()), B = main.frame(fB, newFrame()), alt = bridge('short', A, B, .9, 5).facet();
  const fork = { a: fA, b: fB, alt: 1, side: -1 }; // 왼쪽으로 기울이면 지름길
  const m = alt.n / 2; [[-34, 4], [-17, 3.3], [0, 2.6], [17, 1.9]].forEach(([d, ph]) => obs.push({ type: 'blink', path: 1, s: m + d, a: m + d, b: m + d + 13, T: 4, ph, duty: .58 }));

  const paths = [main, alt], end = { stop, s: main.n };
  for (const z of zones) z.g *= G;
  const zoneAt = (s) => { let k = 0; while (k < zones.length - 1 && s >= zones[k + 1].s0) k++; return zones[k]; };
  const prog = (path, s) => (path ? fork.a + s / alt.n * (fork.b - fork.a) : s);
  return { paths, main, alt, zones, obs, signs, boosts, solids, spots, tubes, fork, cannon, fake, end, zoneAt, prog, grid: new Grid(paths) };
}
