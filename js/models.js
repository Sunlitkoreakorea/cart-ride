// 블록 모형: 재료, 묶음 그리기, 사람, 카트
import * as THREE from '../vendor/three.module.min.js';
const C = (c) => new THREE.Color(c), M = new THREE.Matrix4(), N3 = new THREE.Matrix3(), v = new THREE.Vector3(), E = new THREE.Euler(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), P2 = new THREE.Vector3();
export const rnd = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a)), pick = (a) => a[Math.floor(Math.random() * a.length)];
export function seeded(n) { return () => { n |= 0; n = n + 0x6D2B79F5 | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// 모서리를 둥글린 상자
export function rbox(w, h, d, r = .08, k = 2) {
  const g = new THREE.BoxGeometry(w, h, d, k * 2, k * 2, k * 2), p = g.attributes.position, n = g.attributes.normal, X = w / 2 - r, Y = h / 2 - r, Z = d / 2 - r;
  const at = (a, half, X) => { const f = Math.abs(a) / half; return f > .99 ? [Math.sign(a) * X, Math.sign(a)] : [Math.sign(a) * X * f * k / (k - 1), 0]; };
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const [x, a] = at(v.x, w / 2, X), [y, b] = at(v.y, h / 2, Y), [z, c] = at(v.z, d / 2, Z); S.set(a, b, c).normalize(); p.setXYZ(i, x + S.x * r, y + S.y * r, z + S.z * r); n.setXYZ(i, S.x, S.y, S.z); }
  return g;
}
const GEO = { box: new THREE.BoxGeometry(1, 1, 1), cyl: new THREE.CylinderGeometry(.5, .5, 1, 12), cyl6: new THREE.CylinderGeometry(.5, .5, 1, 6), cone: new THREE.ConeGeometry(.5, 1, 8), pyr: new THREE.ConeGeometry(.7071, 1, 4, 1).rotateY(Math.PI / 4), ball: new THREE.IcosahedronGeometry(.5, 2), rock: new THREE.IcosahedronGeometry(.5, 0), torus: new THREE.TorusGeometry(.5, .16, 8, 20) };

// 여러 모양을 한 덩어리로 합친다. 색은 꼭짓점에. 코스가 길어서 작은 자료형에 바로 담는다
const grow = (a, n) => { const b = new a.constructor(Math.max(a.length * 2, n)); b.set(a); return b; };
export class Bld {
  constructor() { this.nv = 0; this.ni = 0; this.p = new Float32Array(288); this.n = new Int8Array(288); this.c = new Uint16Array(288); this.i = new Uint32Array(144); this.k = C(0); }
  room(a, b) { a = (a + this.nv) * 3; b += this.ni; if (a > this.p.length) { this.p = grow(this.p, a); this.n = grow(this.n, a); this.c = grow(this.c, a); } if (b > this.i.length) this.i = grow(this.i, b); }
  vert(x, y, z, a, b, c, r, g, q) { const o = this.nv++ * 3; this.p[o] = x; this.p[o + 1] = y; this.p[o + 2] = z; this.n[o] = a * 127; this.n[o + 1] = b * 127; this.n[o + 2] = c * 127; this.c[o] = Math.min(1, r) * 65535; this.c[o + 1] = Math.min(1, g) * 65535; this.c[o + 2] = Math.min(1, q) * 65535; }
  geo(g, m, color, shade = 0) { const b = this.nv, a = g.attributes.position, n = g.attributes.normal; N3.getNormalMatrix(m); this.k.set(color); const { r, g: gg, b: bb } = this.k; let lo = 1e9, hi = -1e9; this.room(a.count, g.index ? g.index.count : a.count); if (shade) for (let i = 0; i < a.count; i++) { const y = a.getY(i); lo = Math.min(lo, y); hi = Math.max(hi, y); }
    for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i); const s = shade ? 1 - shade * (1 - (v.y - lo) / (hi - lo)) : 1; P2.copy(v).applyMatrix4(m); v.fromBufferAttribute(n, i).applyMatrix3(N3).normalize(); this.vert(P2.x, P2.y, P2.z, v.x, v.y, v.z, r * s, gg * s, bb * s); }
    if (g.index) for (let i = 0; i < g.index.count; i++) this.i[this.ni++] = b + g.index.getX(i); else for (let i = 0; i < a.count; i++) this.i[this.ni++] = b + i; return this; }
  put(kind, x, y, z, w, h, d, color, o = {}) { E.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ'); M.compose(P.set(x, y, z), o.q || Q.setFromEuler(E), S.set(w, h, d)); if (o.base) M.premultiply(o.base); return this.geo(GEO[kind], M, color, o.shade || 0); }
  box(...a) { return this.put('box', ...a); }
  strip(rings, color) { // 단면을 이어 붙인 띠. rings: 점 배열의 배열
    this.k.set(color); const { r, g, b } = this.k, m = rings[0].length; this.room((rings.length - 1) * m * 4, (rings.length - 1) * m * 6); for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < m; j++) { const A = rings[i][j], B = rings[i][(j + 1) % m], D = rings[i + 1][j], E2 = rings[i + 1][(j + 1) % m], o = this.nv; v.subVectors(B, A).cross(S.subVectors(D, A)).normalize(); for (const q of [A, B, D, E2]) this.vert(q.x, q.y, q.z, v.x, v.y, v.z, r, g, b); for (const q of [0, 1, 2, 1, 3, 2]) this.i[this.ni++] = o + q; } return this; }
  get empty() { return !this.nv; }
  geometry(once) { const g = new THREE.BufferGeometry(), n = this.nv * 3, free = function () { this.array = null; }, put = (k, a, z) => { const t = new THREE.BufferAttribute(a.slice(0, n), 3, z); if (once) t.onUpload(free); g.setAttribute(k, t); }; put('position', this.p); g.computeBoundingSphere(); put('normal', this.n, true); put('color', this.c, true); const i = new THREE.BufferAttribute(this.nv < 65536 ? Uint16Array.from(this.i.subarray(0, this.ni)) : this.i.slice(0, this.ni), 1); if (once) i.onUpload(free); g.setIndex(i); this.p = this.n = this.c = this.i = null; return g; }
  mesh(mat, once) { return new THREE.Mesh(this.geometry(once), mat); }
}

// 윗면에 블록 돌기가 보이는 재료
function studs(m) {
  m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; varying vec3 vWn;').replace('#include <project_vertex>', '#include <project_vertex>\n vec4 wq = vec4(transformed,1.); \n#ifdef USE_INSTANCING\n wq = instanceMatrix*wq;\n#endif\n vWp=(modelMatrix*wq).xyz; vWn=normalize(mat3(modelMatrix)*objectNormal);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; varying vec3 vWn;').replace('#include <color_fragment>', `#include <color_fragment>
    { float up=smoothstep(.9,.97,vWn.y); vec2 w=vWp.xz*.72; vec2 c=fract(w)-.5; float d=length(c), fw=max(fwidth(w.x),fwidth(w.y)), f=up*(1.-smoothstep(.12,.45,fw));
      float ring=1.-smoothstep(.30,.33,d); float lit=dot(c/max(d,.001),vec2(-.77,-.64))*smoothstep(.2,.31,d)*ring; float sh=(1.-smoothstep(.31,.37,length(c-vec2(.07,.06))))*(1.-ring);
      diffuseColor.rgb*=1.+f*(ring*.07+lit*.3-sh*.26); }`); }; m.customProgramCacheKey = () => 'studs'; return m;
}
export const MAT = {
  stud: studs(new THREE.MeshLambertMaterial({ vertexColors: true })), flat: new THREE.MeshLambertMaterial({ vertexColors: true }), glow: new THREE.MeshBasicMaterial({ vertexColors: true }),
};
const cache = new Map();
export function paint(color, o = {}) { const k = color + JSON.stringify(o); if (!cache.has(k)) cache.set(k, o.glow ? new THREE.MeshBasicMaterial({ color, fog: !o.nofog }) : new THREE.MeshStandardMaterial({ color, roughness: o.r ?? .55, metalness: o.m ?? 0, ...(o.e ? { emissive: color, emissiveIntensity: o.e } : {}), transparent: !!o.a, opacity: o.a || 1 })); return cache.get(k); }
export function mesh(g, m, x = 0, y = 0, z = 0) { const q = new THREE.Mesh(g, m); q.position.set(x, y, z); q.castShadow = true; q.receiveShadow = true; return q; }

// 글자나 숫자가 든 판
export function label(w, h, draw, scale = 128) { const c = document.createElement('canvas'); c.width = w * scale; c.height = h * scale; const g = c.getContext('2d'); draw(g, c.width, c.height); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }

// ---------- 얼굴 ----------
const faces = {};
export function face(kind) { return faces[kind] ||= label(1, 1, (g, w) => {
  g.clearRect(0, 0, w, w); const k = w / 100; g.fillStyle = g.strokeStyle = '#1d1a22'; g.lineCap = 'round'; g.lineWidth = 6 * k; const eye = (x, y, a = 6, b = 10) => { g.beginPath(); g.ellipse(x * k, y * k, a * k, b * k, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc((x + 2) * k, (y - 4) * k, 2.4 * k, 0, 7); g.fill(); g.fillStyle = '#1d1a22'; };
  if (kind === 'smile') { eye(34, 42); eye(66, 42); g.beginPath(); g.arc(50 * k, 54 * k, 21 * k, .35, Math.PI - .35); g.stroke(); }
  if (kind === 'wow') { eye(33, 38, 8, 12); eye(67, 38, 8, 12); g.beginPath(); g.ellipse(50 * k, 72 * k, 13 * k, 16 * k, 0, 0, 7); g.fill(); g.fillStyle = '#e8566b'; g.beginPath(); g.ellipse(50 * k, 80 * k, 8 * k, 6 * k, 0, 0, 7); g.fill(); }
  if (kind === 'grin') { g.beginPath(); g.moveTo(24 * k, 34 * k); g.lineTo(43 * k, 42 * k); g.moveTo(76 * k, 34 * k); g.lineTo(57 * k, 42 * k); g.stroke(); eye(35, 48, 5, 7); eye(65, 48, 5, 7); g.beginPath(); g.moveTo(25 * k, 62 * k); g.quadraticCurveTo(50 * k, 70 * k, 75 * k, 62 * k); g.quadraticCurveTo(68 * k, 88 * k, 50 * k, 88 * k); g.quadraticCurveTo(32 * k, 88 * k, 25 * k, 62 * k); g.fill(); g.fillStyle = '#fff'; g.fillRect(33 * k, 67 * k, 34 * k, 6 * k); }
  if (kind === 'dead') { g.lineWidth = 7 * k; for (const x of [34, 66]) { g.beginPath(); g.moveTo((x - 8) * k, 34 * k); g.lineTo((x + 8) * k, 50 * k); g.moveTo((x + 8) * k, 34 * k); g.lineTo((x - 8) * k, 50 * k); g.stroke(); } g.beginPath(); g.arc(50 * k, 82 * k, 14 * k, Math.PI + .3, -.3); g.stroke(); }
}, 256); }

// ---------- 사람 ----------
const G = { torso: rbox(.78, .84, .42, .07), head: rbox(.62, .58, .58, .17, 3), limb: rbox(.35, .82, .38, .06), plane: new THREE.PlaneGeometry(.5, .5) };
const SKIN = ['#f6c89a', '#d99a6c', '#8f5a3c', '#ffd95a', '#ffe0bd', '#9ad0ff', '#b7e58c'], SHIRT = ['#e5484d', '#2f7de1', '#23a55a', '#f08c1a', '#8a4fd3', '#f2f2f2', '#25262d', '#ff7ab6', '#13b5b1'], LEG = ['#2b3a67', '#3d3d46', '#6b4a2f', '#1f7a4d', '#c9ccd6', '#5a2d82'];
export function avatar(o = {}) {
  const g = new THREE.Group(), skin = paint(o.skin || pick(SKIN)), top = paint(o.shirt || pick(SHIRT)), leg = paint(o.leg || pick(LEG)), body = new THREE.Group(); g.add(body); const torso = mesh(G.torso, top, 0, 1.22, 0); body.add(torso);
  const head = new THREE.Group(); head.position.set(0, 1.68, 0); head.add(mesh(G.head, skin, 0, .27, 0)); const fm = new THREE.MeshBasicMaterial({ map: face(o.face || 'smile'), transparent: true, polygonOffset: true, polygonOffsetFactor: -2 }), fp = new THREE.Mesh(G.plane, fm); fp.position.set(0, .27, .296); head.add(fp); body.add(head);
  const limb = (x, y, m) => { const j = new THREE.Group(); j.position.set(x, y, 0); j.add(mesh(G.limb, m, 0, -.38, 0)); body.add(j); return j; }; const aL = limb(.575, 1.58, o.sleeve ? top : skin), aR = limb(-.575, 1.58, o.sleeve ? top : skin), lL = limb(.2, .82, leg), lR = limb(-.2, .82, leg); hat(head, o.hat ?? pick(['', '', 'cap', 'cone', 'crown', 'beanie', 'horn', 'bucket', 'prop'])); g.userData = { body, torso, head, aL, aR, lL, lR, fm, ph: rnd(9), colors: [skin.color, top.color, leg.color] };
  g.setFace = (k) => { if (fm.map !== face(k)) fm.map = face(k); }; return g;
}
function hat(h, k) {
  const add = (g, c, x, y, z, o) => { const m = mesh(g, paint(c, o), x, y, z); h.add(m); return m; };
  if (k === 'cap') { add(rbox(.66, .2, .64, .08), '#e5484d', 0, .57, 0); add(rbox(.5, .06, .3, .03), '#e5484d', 0, .5, .42); }
  if (k === 'cone') { add(new THREE.ConeGeometry(.3, .7, 12), '#ff7a1a', 0, .9, 0); add(new THREE.CylinderGeometry(.19, .23, .13, 12), '#fff', 0, .86, 0); add(rbox(.7, .07, .7, .03), '#ff7a1a', 0, .57, 0); }
  if (k === 'crown') { add(new THREE.CylinderGeometry(.31, .29, .18, 10, 1, true), '#ffc928', 0, .64, 0, { m: .5, r: .3 }).material.side = 2; for (let i = 0; i < 5; i++) { const a = i * Math.PI * .4; add(new THREE.ConeGeometry(.08, .2, 4), '#ffc928', Math.sin(a) * .29, .8, Math.cos(a) * .29, { m: .5, r: .3 }); } }
  if (k === 'beanie') { add(rbox(.68, .28, .64, .12), '#2f7de1', 0, .55, 0); add(new THREE.IcosahedronGeometry(.11, 1), '#fff', 0, .75, 0); }
  if (k === 'horn') for (const x of [-.24, .24]) { add(new THREE.ConeGeometry(.09, .34, 8), '#e5484d', x, .68, .05).rotation.z = -x * 1.2; }
  if (k === 'bucket') add(new THREE.CylinderGeometry(.3, .38, .42, 14), '#9aa4b2', 0, .66, 0, { m: .5, r: .4 });
  if (k === 'prop') { add(rbox(.64, .16, .62, .07), '#ffc928', 0, .56, 0); const p = add(rbox(.8, .03, .1, .01), '#2f7de1', 0, .74, 0); h.userData.prop = p; }
}
export function act(a, kind, t, k = 1) { // 자세
  const u = a.userData, s = Math.sin, p = t + u.ph; let h = 0; const set = (j, x, z = 0) => { j.rotation.x += (x - j.rotation.x) * .35; j.rotation.z += (z - j.rotation.z) * .35; }; u.body.rotation.set(0, 0, 0); u.body.position.y = 0; u.head.rotation.set(0, 0, 0); if (u.head.userData.prop) u.head.userData.prop.rotation.y = t * 14;
  if (kind === 'sit') { set(u.lL, -1.5, .06); set(u.lR, -1.5, -.06); set(u.aL, -1.05 + s(p * 9) * .03 * k); set(u.aR, -1.05 + s(p * 9 + 1) * .03 * k); u.head.rotation.x = -.05; }
  else if (kind === 'yay') { set(u.lL, -1.5, .1); set(u.lR, -1.5, -.1); set(u.aL, -3.0 + s(p * 13) * .25, .35); set(u.aR, -3.0 + s(p * 13 + 1) * .25, -.35); }
  else if (kind === 'run') { const w = s(t * 13) * .95 * k; set(u.lL, w); set(u.lR, -w); set(u.aL, -w); set(u.aR, w); u.body.position.y = Math.abs(s(t * 13)) * .06; }
  else if (kind === 'jump') { set(u.lL, .25); set(u.lR, -.35); set(u.aL, -2.9, .3); set(u.aR, -2.9, -.3); }
  else if (kind === 'wave') { set(u.lL, 0); set(u.lR, 0); set(u.aL, 0, .06); set(u.aR, -2.8, -.3 + s(p * 7) * .35); h = Math.max(0, s(p * 2)) * .12; }
  else if (kind === 'dance') { const w = s(p * 6); set(u.aL, -2 - w * .9, .3); set(u.aR, -2 + w * .9, -.3); set(u.lL, w * .35); set(u.lR, -w * .35); u.body.rotation.y = s(p * 3) * .5; h = Math.abs(w) * .18; }
  else if (kind === 'cheer') { const w = Math.abs(s(p * 5)); set(u.aL, -2.9, .25 + s(p * 11) * .12); set(u.aR, -2.9, -.25 - s(p * 11) * .12); set(u.lL, 0); set(u.lR, 0); h = w * .5; }
  else if (kind === 'laugh') { set(u.aL, -.9, -.35); set(u.aR, -2.1, -.1); set(u.lL, 0); set(u.lR, 0); u.body.rotation.x = .12 + Math.abs(s(p * 12)) * .12; }
  else if (kind === 'press') { set(u.lL, -.2); set(u.lR, .15); set(u.aL, -1.9 - Math.abs(s(p * 16)) * .5, .1); set(u.aR, -1.9 - Math.abs(s(p * 16 + 1.5)) * .5, -.1); u.body.rotation.x = .3; }
  else { set(u.lL, 0); set(u.lR, 0); set(u.aL, s(p * 1.6) * .06, .05); set(u.aR, -s(p * 1.6) * .06, -.05); u.head.rotation.y = s(p * .7) * .4; }
  u.body.position.y += h;
}
export function nametag(text, color) { // 머리 위 이름표
  const t = label(3, .6, (g, w, h) => { g.font = `800 ${h * .62}px Pretendard Variable, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = h * .22; g.strokeStyle = '#14161c'; g.strokeText(text, w / 2, h * .52); g.fillStyle = color; g.fillText(text, w / 2, h * .52); }, 96);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthWrite: false, fog: false, toneMapped: false })); s.scale.set(3, .6, 1); s.position.y = 2.65; return s;
}
export function bubble(text) { // 머리 위 말풍선
  const t = label(3, 1, (g, w, h) => { g.font = `800 ${h * .46}px Pretendard Variable, sans-serif`; const tw = Math.min(w * .94, g.measureText(text).width + h * .5); g.fillStyle = '#fff'; g.beginPath(); g.roundRect((w - tw) / 2, h * .06, tw, h * .68, h * .24); g.fill(); g.beginPath(); g.moveTo(w / 2 - h * .1, h * .7); g.lineTo(w / 2, h * .94); g.lineTo(w / 2 + h * .1, h * .7); g.fill(); g.fillStyle = '#17181c'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h * .42); }, 96);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthWrite: false })); s.scale.set(3, 1, 1); s.position.y = 3; return s;
}

// ---------- 카트 ----------
export const CARTS = ['나무', '용암', '솜사탕', '선인장', '네온', '이빨', '썰매', '석상', 'UFO', '황금'];
const wheelG = (() => { const g = new THREE.CylinderGeometry(.42, .42, .2, 16); g.rotateZ(Math.PI / 2); return g; })(), flangeG = (() => { const g = new THREE.CylinderGeometry(.5, .5, .06, 16); g.rotateZ(Math.PI / 2); return g; })(), hubG = rbox(.24, .2, .5, .03);
export function cartModel(k) {
  const g = new THREE.Group(), tilt = new THREE.Group(); g.add(tilt); const wheels = [], add = (geo, mat, x, y, z) => { const m = mesh(geo, mat, x, y, z); tilt.add(m); return m; }, B = (w, h, d, c, x, y, z, o, r = .05) => add(rbox(w, h, d, r), paint(c, o), x, y, z), pair = (f) => { f(1); f(-1); };
  const steel = { m: .7, r: .35 }, wc = ['#3a3f49', '#201c1f', '#ff5fa8', '#5b3a22', '#10131f', '#7c1323', '#b6452c', '#6e7466', '#59d4ff', '#ffcf3a'][k];
  for (const x of [.95, -.95]) for (const z of [1.02, -1.02]) { const w = new THREE.Group(); w.position.set(x, .42, z); w.add(mesh(wheelG, paint(wc, steel)), mesh(hubG, paint('#d8dde6', steel))); const f = mesh(flangeG, paint('#8b93a1', steel), -Math.sign(x) * .13, 0, 0); w.add(f); tilt.add(w); wheels.push(w); }
  B(1.5, .22, 2.7, '#2c3038', 0, .5, 0, steel);
  // 버튼판: 빠르게, 멈춤, 느리게
  const btn = {}; const panel = (y = 1.2, z = 1.12, c = '#23262e') => { const p = new THREE.Group(); p.position.set(0, y, z); p.rotation.x = -.62; p.add(mesh(rbox(1.15, .1, .46, .04), paint(c, steel))); [['gas', '#35e06a', .36], ['stop', '#ffcf3a', 0], ['brake', '#ff4b4b', -.36]].forEach(([n, col, x]) => { const m = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: .25, roughness: .4 }), b = mesh(new THREE.CylinderGeometry(.13, .15, .12, 14), m, x, .09, 0); p.add(b); btn[n] = b; }); tilt.add(p); };
  const tub = (c, o, h = .78) => { pair((s) => B(.14, h, 2.9, c, s * .93, .6 + h / 2, 0, o)); B(1.95, h, .14, c, 0, .6 + h / 2, 1.42, o); B(1.95, h, .14, c, 0, .6 + h / 2, -1.42, o); }, seat = (c) => { B(1.3, .16, .8, c, 0, .78, -.45); B(1.3, .7, .16, c, 0, 1.15, -.92); };
  if (k === 0) { for (let i = 0; i < 3; i++) { const c = ['#b9793f', '#a96b34', '#c5874b'][i], y = .76 + i * .27; pair((s) => B(.13, .25, 2.9, c, s * .93, y, 0)); B(1.95, .25, .13, c, 0, y, 1.42); B(1.95, .25, .13, c, 0, y, -1.42); } pair((s) => pair((e) => B(.2, .92, .2, '#4b515d', s * .93, 1.03, e * 1.42, steel))); seat('#8c5527'); panel(1.36, 1.1); B(.34, .3, .2, '#ffe9a0', 0, 1.02, 1.58, { e: .9 }, .1); }
  if (k === 1) { tub('#2a2023', { r: .8 }); pair((s) => { for (let i = 0; i < 4; i++) B(.17, .06, .55, '#ff6a1a', s * .94, .75 + (i % 2) * .3, -1 + i * .66, { e: 1.6 }, .02); add(new THREE.ConeGeometry(.16, .6, 5), paint('#15100f'), s * .8, 1.6, 1.4).rotation.z = -s * .25; }); B(1.2, .08, .16, '#ff6a1a', 0, .9, 1.45, { e: 1.6 }, .02); seat('#4a2a22'); panel(1.36, 1.05, '#15100f'); }
  if (k === 2) { const pk = { r: .25 }; add(new THREE.CapsuleGeometry(.78, 1.5, 6, 18).rotateX(Math.PI / 2).scale(1.28, .62, 1.05), paint('#ff9ccf', pk), 0, .92, 0); add(new THREE.TorusGeometry(1.0, .16, 10, 28).rotateX(Math.PI / 2).scale(1.12, 1, 1.72), paint('#fff', pk), 0, .72, 0); seat('#7fd8ff'); pair((s) => add(new THREE.SphereGeometry(.2, 12, 10), paint('#fff6c9', { e: .8 }), s * .55, 1.05, 1.52)); panel(1.42, .95, '#fff'); const p = add(new THREE.CylinderGeometry(.04, .04, 2, 8), paint('#fff'), 0, 2, -1.3); p.castShadow = true; for (let i = 0; i < 4; i++) add(new THREE.IcosahedronGeometry(.32, 1), paint(['#ffb3dc', '#a9e4ff'][i % 2]), Math.cos(i * 1.6) * .22, 3 + (i % 2) * .2, -1.3 + Math.sin(i * 1.6) * .22); }
  if (k === 3) { tub('#c98d4a', { r: .9 }); pair((s) => { B(.3, 1.3, .3, '#3f9b4e', s * 1.1, 1.3, -.9, {}, .14); B(.3, .3, .7, '#3f9b4e', s * 1.1, 1.2, -.6, {}, .14); B(.28, .6, .28, '#3f9b4e', s * 1.1, 1.45, -.3, {}, .13); }); add(new THREE.IcosahedronGeometry(.13, 1), paint('#ff6fa5'), 1.1, 2, -.9); B(1.3, .3, .3, '#f3e6c8', 0, 1.1, 1.55, {}, .12); pair((s) => add(new THREE.ConeGeometry(.12, .8, 8), paint('#f3e6c8'), s * .85, 1.3, 1.6).rotation.z = -s * 1.1); seat('#8a4b2a'); panel(1.36, 1.08); }
  if (k === 4) { tub('#0d1020', { m: .4, r: .3 }, .62); pair((s) => { B(.05, .06, 2.95, '#22e6ff', s * 1.01, 1.2, 0, { e: 2 }, .02); B(.05, .06, 2.95, '#ff2fd0', s * 1.01, .72, 0, { e: 2 }, .02); B(.1, .5, .7, '#151a33', s * .8, 1.5, -1.3, { m: .4, r: .3 }); }); B(1.9, .1, .5, '#151a33', 0, 1.78, -1.35, { m: .4, r: .3 }); B(1.9, .04, .05, '#ff2fd0', 0, 1.84, -1.6, { e: 2 }, .01); B(1.5, .1, .06, '#22e6ff', 0, .95, 1.5, { e: 2 }, .02); seat('#1c2140'); panel(1.26, 1.1, '#0d1020'); }
  if (k === 5) { tub('#c1273a', { r: .4 }, .95); for (let i = 0; i < 7; i++) { const x = -.75 + i * .25; add(new THREE.ConeGeometry(.12, .34, 4), paint('#fff'), x, 1.02, 1.55).rotation.x = Math.PI; if (i < 6) add(new THREE.ConeGeometry(.12, .3, 4), paint('#fff'), x + .125, .72, 1.55); } B(1.75, .62, .06, '#2a0509', 0, .88, 1.48); pair((s) => { add(new THREE.SphereGeometry(.3, 14, 12), paint('#fff', { r: .2 }), s * .5, 1.75, 1.35); add(new THREE.SphereGeometry(.14, 10, 8), paint('#111'), s * .5, 1.77, 1.6); }); seat('#6d1420'); panel(1.42, .95); }
  if (k === 6) { pair((s) => { B(.16, .16, 3.3, '#c8392f', s * .95, .95, .1); add(new THREE.TorusGeometry(.45, .08, 8, 14, Math.PI * 1.1).rotateY(Math.PI / 2), paint('#c8392f'), s * .95, 1.4, 1.72); B(.12, .5, 2.6, '#8f5a2e', s * .82, 1.2, -.1); }); B(1.7, .5, .12, '#8f5a2e', 0, 1.2, -1.4); B(1.6, .14, 2.6, '#b97a42', 0, .92, -.1); B(1.35, .24, .8, '#f4f4f4', 0, 1.05, -.45, {}, .1); B(1.35, .7, .2, '#f4f4f4', 0, 1.4, -.95, {}, .1); B(1.4, .45, .5, '#2f7de1', 0, 1.2, .95, {}, .12); panel(1.52, 1.05); }
  if (k === 7) { tub('#8d9484', { r: 1 }, .9); B(1.7, 1.15, .5, '#9aa190', 0, 1.15, 1.6, { r: 1 }, .1); pair((s) => { B(.38, .22, .1, '#33382f', s * .42, 1.38, 1.86); B(.12, .1, .06, '#7dff9a', s * .42, 1.38, 1.92, { e: 2 }, .02); B(.3, .1, .9, '#5f8f3f', s * .9, 1.52, -.5, {}, .04); }); B(.26, .4, .16, '#7f8676', 0, 1.15, 1.9); B(.8, .12, .08, '#33382f', 0, .85, 1.87); seat('#6d7465'); panel(1.62, 1.0, '#565c4e'); }
  if (k === 8) { const sv = { m: .6, r: .25 }; add(new THREE.CylinderGeometry(1.15, 1.75, .35, 28).scale(1, 1, 1.12), paint('#c9d3e3', sv), 0, 1.05, 0); add(new THREE.CylinderGeometry(1.75, 1.1, .32, 28).scale(1, 1, 1.12), paint('#8d9ab3', sv), 0, .72, 0); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; add(new THREE.SphereGeometry(.1, 8, 6), paint(['#59ffb0', '#59d4ff', '#ff7af0'][i % 3], { e: 1.8 }), Math.sin(a) * 1.62, .9, Math.cos(a) * 1.8); } seat('#3b4b70'); panel(1.5, .85, '#2b3654'); add(new THREE.TorusGeometry(1.0, .1, 8, 28).rotateX(Math.PI / 2), paint('#59d4ff', { e: 1 }), 0, 1.24, 0); }
  if (k === 9) { const au = { m: .85, r: .22 }; tub('#ffc62e', au, .8); pair((s) => { pair((e) => add(new THREE.SphereGeometry(.17, 12, 10), paint('#ffe07a', au), s * .93, 1.5, e * 1.42)); B(.2, .5, 1.1, '#ffc62e', s * .62, 1.2, -.6, au, .08); }); B(1.4, 1.7, .22, '#ffc62e', 0, 1.75, -1.15, au, .1); B(1.05, 1.3, .1, '#b3122d', 0, 1.65, -1.02, {}, .05); B(1.1, .2, .8, '#b3122d', 0, .85, -.5, {}, .08); for (let i = -1; i < 2; i++) add(new THREE.OctahedronGeometry(.17), paint(['#ff4b6b', '#4bb8ff', '#ff4b6b'][i + 1], { e: .4, r: .1 }), i * .45, 2.7 + (i ? 0 : .15), -1.15); panel(1.38, 1.08, '#8a5b00'); }
  g.userData = { tilt, wheels, btn, k }; return g;
}
