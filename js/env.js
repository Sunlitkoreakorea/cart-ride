// 하늘, 안개, 빛, 바닥, 날씨
import * as THREE from '../vendor/three.module.min.js';
import { rnd } from './models.js';
const c = (h) => new THREE.Color(h);
export const SKYU = { a: { value: null }, b: { value: null }, c: { value: null }, sc: { value: null }, sun: { value: new THREE.Vector3(.5, .62, -.6).normalize() } };
//               위        가운데     아래      안개      안개 가까이/멀리  햇빛      세기  하늘빛     땅빛     세기 별
const ENV = {
  meadow: ['#2388ea', '#9fd8ff', '#eef9ff', '#c4e8ff', 120, 620, '#fff3d6', 2.7, '#bfe3ff', '#7fae5a', 1.5, 0],
  lava: ['#170a10', '#6e2014', '#ff7a2a', '#54190f', 50, 380, '#ffb37a', 1.9, '#a2472f', '#ff5a1a', 1.7, .1],
  candy: ['#ff8fcd', '#ffd3ec', '#fff5dc', '#ffdcee', 110, 560, '#fff0e0', 2.5, '#ffd9f0', '#ffc2a8', 1.7, 0],
  canyon: ['#3aa0da', '#ffe0ae', '#f7b978', '#f5cd98', 110, 600, '#ffe3b0', 2.9, '#ffe2b8', '#c96f3a', 1.3, 0],
  city: ['#4a86c4', '#ffcf92', '#dcb27c', '#e0b57e', 60, 420, '#ffc27a', 4.3, '#a9bbd2', '#86664a', .82, 0],
  toy: ['#7cc3ee', '#fff0d6', '#ffe2b8', '#ffe9cf', 260, 1100, '#fff0d2', 2.1, '#fff4e2', '#e0b48a', 1.75, 0],
  shore: ['#3d86cf', '#ffdcae', '#e8c49a', '#f0cfa4', 110, 640, '#ffd59a', 3.6, '#bcd2ea', '#5d8a94', 1.1, 0],
  deep: ['#0c5a70', '#06394b', '#021824', '#053f52', 5, 118, '#a8f4ea', 1.9, '#5fd0dc', '#0c4a50', 1.75, 0],
  mine: ['#120c08', '#1c120b', '#0c0705', '#1a110b', 14, 130, '#ffc98a', 1.1, '#c99a6a', '#5a3a22', 1.75, 0],
  cave: ['#0a1c3c', '#133a70', '#081428', '#12315e', 14, 150, '#cfeaff', 1.5, '#a8d4ff', '#2a5aa0', 1.9, 0],
  worm: ['#0a0420', '#1c0a48', '#0a0420', '#4a2aa0', 20, 210, '#e0d0ff', 1.6, '#c0a0ff', '#5a2ad0', 2, 0],
  meadow2: ['#3f6fd0', '#ffc58a', '#ffe9c4', '#ffd9ac', 110, 600, '#ffc98a', 3.1, '#d8c8ff', '#a8894a', 1.35, 0],
  meadow3: ['#4a9af0', '#ffd6ea', '#fff4fa', '#ffe0ee', 110, 600, '#fff0e4', 2.7, '#ffe0f0', '#8fbf6a', 1.55, 0],
  lava2: ['#0c0612', '#4a1030', '#ff4a2a', '#3a0c1a', 45, 360, '#ff9a7a', 1.8, '#8a3a5a', '#ff4a1a', 1.7, .3],
  candy1: ['#6fb8ff', '#ffe3f4', '#fff8e4', '#ffe6f2', 110, 580, '#fff4e0', 2.6, '#e4ecff', '#ffc8b0', 1.6, 0],
  candy3: ['#2a1a5e', '#8a4ac0', '#ff8fc0', '#5a3496', 80, 520, '#ffc8f0', 1.9, '#a88aff', '#ff7ab8', 1.7, .7],
  canyon3: ['#5a3a8e', '#ff9a6a', '#ffb27a', '#e08a72', 100, 560, '#ffb27a', 2.9, '#d0a0d8', '#b8562c', 1.2, 0],
  giant: ['#5b6fd6', '#ffbfa8', '#ffe3b8', '#f3c1b4', 110, 560, '#ffd9b0', 2.4, '#d8ccff', '#c98a6a', 1.5, 0],
  belly: ['#2a0610', '#5c1424', '#7a1f2c', '#4a0f1c', 18, 120, '#ffc0b0', 1.5, '#ff9a9a', '#8a2436', 2.1, 0],
  snow: ['#34427a', '#f0b79c', '#cfa9b0', '#b49bb6', 50, 440, '#ffb87c', 3.6, '#a5b2ea', '#6c6892', 1.12, 0],
  snow2: ['#0a1030', '#26406e', '#3a4a72', '#2a3a62', 50, 460, '#bcd0ff', 2.3, '#6f8ad8', '#3a4a7a', 1.35, .95],
  snow3: ['#5aa0e8', '#dff0ff', '#eef6ff', '#d4e6f6', 70, 560, '#fff4e4', 3.1, '#cfe2ff', '#8fa4c4', 1.25, 0],
  temple2: ['#0d2a34', '#3f7a62', '#2a5a48', '#2f5f50', 50, 380, '#d8ffc8', 1.9, '#7fc0a8', '#2a5a3a', 1.35, .25],
  temple3: ['#6a3a7e', '#ffb06a', '#d89a7a', '#dda07e', 70, 470, '#ffc07a', 3.1, '#d8b0d0', '#6a6a3a', 1.2, 0],
  temple: ['#2a7f96', '#f5e3a0', '#cfe0a8', '#c4d2a0', 70, 470, '#ffdf98', 3.0, '#bfe0cf', '#4f7a3a', 1.15, 0],
  space: ['#02030c', '#0a0a26', '#1a1040', '#060615', 260, 1100, '#dfe6ff', 2.3, '#5a6ad8', '#6a2fa0', 1.2, 1.6],
  space1: ['#03060f', '#0a1c30', '#0c2c3a', '#061420', 260, 1100, '#e4f4ff', 2.3, '#4ab0d8', '#2a5ab0', 1.2, 1.5],
  space3: ['#0c0208', '#2a0a22', '#401020', '#180612', 260, 1100, '#ffe4df', 2.3, '#d86a9a', '#8a2f4a', 1.2, 1.7],
  final2: ['#1a5ac8', '#ffe0b0', '#fff0d8', '#d8e4f0', 130, 860, '#ffe8c0', 3, '#d8e4ff', '#7ab3b9', 1.4, 0],
  final3: ['#4a4ac0', '#ffa07a', '#ffd8a0', '#f0b0a0', 130, 860, '#ffb87a', 3.1, '#e0c0ff', '#a88ab0', 1.3, 0],
  final: ['#ffb53a', '#ffe79a', '#fff9df', '#ffeeb8', 90, 460, '#fff0c0', 2.7, '#fff2c8', '#e8a94a', 1.7, 0],
  sea: ['#1272da', '#8fd6ff', '#e9f9ff', '#b9e6ff', 140, 900, '#fff6df', 2.9, '#c8ecff', '#5ab3c9', 1.5, 0],
};
//        필름 톤, 노출, 먼 공기, 색 진하기, 가장자리 어둠, 햇살, 해 쪽 안개
const LOOK = {
  meadow: [0, 1, .0022, 1.05, .16, .5, .8], lava: [1, 1.15, .002, 1.08, .4, .2, .2], candy: [0, 1, .002, 1.04, .12, .5, .6], canyon: [.55, 1.05, .0028, 1.08, .26, .9, 1], city: [1, 1.16, .0012, 1.10, .34, 1.1, .5], giant: [.35, 1.03, .0026, 1.05, .22, .8, 1],
  toy: [0, 1.02, .0004, 1.06, .2, 0, 0], shore: [.4, 1.06, .0016, 1.08, .22, .9, .8], deep: [.3, 1.12, .004, 1.12, .4, 0, 0], mine: [1, 1.3, .006, 1.05, .5, 0, 0], cave: [.6, 1.2, .004, 1.1, .42, 0, 0], worm: [.2, 1.1, .001, 1.12, .3, 0, 0],
  belly: [1, 1.2, .01, 1.05, .5, 0, 0], snow: [.8, 1.12, .0036, 1.06, .32, 1.1, .9], temple: [.45, 1.05, .0034, 1.08, .28, 1, 1], space: [.6, 1.1, .0004, 1.08, .3, .15, 0], final: [.2, 1, .0025, 1.05, .16, .8, .9], sea: [0, 1, .0014, 1.05, .16, .6, .8],
};
export const DUSK = new THREE.Vector3(-.60, .36, .72).normalize();
const near = (n) => LOOK[n] || LOOK[n.replace(/\d$/, '')]; // 숫자가 붙은 것은 같은 구간의 다른 시간대
export const hasEnv = (n) => n in ENV;
export class Env {
  constructor(scene) {
    this.scene = scene; const e = this.e = {}; ENV.meadow.forEach((v, i) => { e[i] = typeof v === 'string' ? c(v) : v; }); this.name = 'meadow'; this.look = [...LOOK.meadow]; SKYU.a.value = e[0]; SKYU.b.value = e[1]; SKYU.c.value = e[2]; SKYU.sc.value = e[6];
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { a: SKYU.a, b: SKYU.b, c: SKYU.c, st: { value: 0 }, t: { value: 0 }, sun: SKYU.sun, sc: SKYU.sc },
      vertexShader: 'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position.z=gl_Position.w*.99999; }',
      fragmentShader: `varying vec3 d; uniform vec3 a,b,c,sun,sc; uniform float st,t; float h(vec3 p){ return fract(sin(dot(p,vec3(12.98,78.23,37.71)))*43758.5453); }
        float n(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); float r=0.; for(int k=0;k<8;k++){ vec3 o=vec3(k&1,(k>>1)&1,(k>>2)&1); vec3 w=mix(1.-f,f,o); r+=h(i+o)*w.x*w.y*w.z; } return r; }
        void main(){ vec3 q=normalize(d); float y=q.y; vec3 k=y>0.?mix(b,a,pow(clamp(y*1.25,0.,1.),.62)):mix(b,c,pow(clamp(-y*1.6,0.,1.),.6)); float s=max(0.,dot(q,sun)); if(y>.015&&st<.05){ vec2 w=q.xz/(y+.22)*1.7; float f=n(vec3(w*vec2(1.,2.1)+t*.006,0.))*.5+n(vec3(w*vec2(2.3,5.)+4.,1.))*.3+n(vec3(w*vec2(5.,11.),2.))*.2; k=mix(k,mix(b,vec3(1.),.55)+sc*pow(s,6.)*.5,smoothstep(.5,.86,f)*.42*smoothstep(.015,.16,y)); } k+=sc*(smoothstep(.99935,.99965,s)*7.+pow(s,900.)*2.2+pow(s,60.)*.22+pow(s,9.)*.14)*(1.-min(1.,st)*.7);
          if(st>.01){ vec3 g=q*150.; vec3 id=floor(g); float r=h(id); vec3 o=fract(g)-.5; float m=smoothstep(.32,.0,length(o))*step(.965,r); k+=m*st*(.55+.45*sin(t*2.+r*900.))*mix(vec3(1.,.85,.7),vec3(.75,.85,1.),h(id+3.)); if(st>1.){ vec3 w=q*2.4+n(q*3.1)*1.1; float f=n(w)*.52+n(w*2.3+4.)*.27+n(w*5.1)*.13+n(w*11.)*.07+n(w*23.)*.04, du=n(q*4.+n(q*9.)*.7+20.); k+=(st-1.)*(pow(f,3.6)*mix(vec3(.80,.13,.62),vec3(.05,.34,.95),n(q*2.+9.))*2.7+pow(f,9.)*vec3(1.,.7,.6)*5.)*(.35+.9*smoothstep(.3,.65,du)); } }
          gl_FragColor=vec4(k,1.);
#include <colorspace_fragment>
 }` })); this.sky.frustumCulled = false; this.sky.renderOrder = -10; scene.add(this.sky);
    this.sun = new THREE.DirectionalLight('#fff', 2.5); this.sun.castShadow = true; const s = this.sun.shadow; s.mapSize.set(2048, 2048); s.camera.left = s.camera.bottom = -62; s.camera.right = s.camera.top = 62; s.camera.near = 1; s.camera.far = 420; s.bias = -.0006; s.normalBias = .06; scene.add(this.sun, this.sun.target);
    this.hemi = new THREE.HemisphereLight('#fff', '#888', 1.5); scene.add(this.hemi); scene.fog = new THREE.Fog('#fff', 100, 600); this.dirs = { base: new THREE.Vector3(.5, .62, -.6).normalize(), snow: DUSK }; this.set('meadow', 1);
    // 날씨 조각: 카메라 둘레 상자 안에서 돌고 돈다
    const N = 420; this.W = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ fog: true }), N); this.W.frustumCulled = false; this.w = Array.from({ length: N }, () => ({ p: new THREE.Vector3(rnd(70), rnd(44), rnd(70)), s: rnd(.6, 1.4), a: rnd(9) })); scene.add(this.W); this.wk = '';
  }
  set(name, k = 0) { this.name = name; this.goal = ENV[name].map((v) => (typeof v === 'string' ? c(v) : v)); if (k) this.mix(1); }
  mix(k) { const e = this.e, g = this.goal, su = this.sky.material.uniforms.sun.value, lk = near(this.name); for (let i = 0; i < lk.length; i++) this.look[i] += (lk[i] - this.look[i]) * k; su.lerp(this.dirs[this.name.replace(/\d$/, '')] || this.dirs.base, k).normalize(); for (let i = 0; i < g.length; i++) if (g[i].isColor) e[i].lerp(g[i], k); else e[i] += (g[i] - e[i]) * k; const f = this.scene.fog; f.color.copy(e[3]); f.near = e[4]; f.far = e[5]; this.sun.color.copy(e[6]); this.sun.intensity = e[7]; this.hemi.color.copy(e[8]); this.hemi.groundColor.copy(e[9]); this.hemi.intensity = e[10] * 1.4; this.sky.material.uniforms.st.value = e[11]; }
  update(dt, t, cam, focus, vel) {
    this.mix(1 - Math.exp(-dt * (['belly', 'mine', 'cave', 'worm', 'deep', 'shore'].includes(this.name) ? 4 : 1.6))); this.sky.position.copy(cam.position); this.sky.material.uniforms.t.value = t; const d = this.sky.material.uniforms.sun.value, q = 124 / 2048; this.sun.target.position.set(Math.round(focus.x / q) * q, Math.round(focus.y / q) * q, Math.round(focus.z / q) * q); this.sun.position.copy(this.sun.target.position).addScaledVector(d, 230);
    const W = { lava: ['#ff8a2a', -2.6, .09, 1], temple: ['#7fae3c', 1.3, .17, -1], candy: ['#ff8fd0', 1.6, .13, -1], space: ['#cfd8ff', 0, .05, 0], final: ['#ffd23a', 2.2, .15, -1], city: ['#fff0cf', .25, .035, -1], meadow3: ['#ffb3d1', 1.4, .14, -1], meadow2: ['#e8843a', 1.7, .16, -1], toy: ['#fff6dc', .2, .05, -1], deep: ['#bfeee8', -.35, .06, 1], mine: ['#d8b88a', .25, .04, -1], cave: ['#d8f0ff', .5, .05, -1], temple2: ['#d8ff6a', -.3, .11, 1] }[this.name] || { lava2: ['#ff5a2a', -2.6, .09, 1], candy1: ['#ffd23a', 1.6, .13, -1], candy3: ['#ffe27a', 1.6, .13, -1], temple3: ['#d88a3c', 1.3, .17, -1], space1: ['#8fe0ff', 0, .05, 0], space3: ['#ffb0c8', 0, .05, 0], final2: ['#ffffff', 2.2, .12, -1], final3: ['#ffb03a', 2.2, .15, -1] }[this.name]; this.W.visible = !!W; if (!W) return;
    if (this.wk !== this.name) { this.wk = this.name; this.W.material.color.set(W[0]); } const m = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), o = cam.position, wrap = (v, c, L) => c + ((v - c) % L + L * 1.5) % L - L / 2;
    this.w.forEach((w, i) => { w.p.y -= W[1] * dt * w.s; w.p.x += Math.sin(t + w.a) * dt * .8; P.set(wrap(w.p.x, o.x, 70), wrap(w.p.y, o.y, 44), wrap(w.p.z, o.z, 70)); w.p.copy(P); Q.setFromEuler(E.set(t * w.s + w.a, t * .7 + w.a, 0)); const r = W[2] * w.s; S.set(r, r, r); this.W.setMatrixAt(i, m.compose(P, Q, S)); }); this.W.instanceMatrix.needsUpdate = true;
  }
}

// 넓은 바닥: 물과 용암. 끝으로 갈수록 흐려진다
const WATER = (deep, shal, o = {}) => `vec2 q=p*${(o.f || .11).toFixed(3)}; float sh=t*${(o.v || .6).toFixed(2)}; vec2 g=vec2(0.); float am=1., fr=1.; for(int i=0;i<4;i++){ vec2 s=q*fr+vec2(sh*(.7+float(i)*.23),-sh*(.5+float(i)*.31)); float e=.09, h0=n(s); g+=vec2(n(s+vec2(e,0.))-h0,n(s+vec2(0.,e))-h0)/e*am; am*=.62; fr*=2.13; } float cd=z; vec3 N=normalize(vec3(-g.x*${(o.h || .16).toFixed(2)}/(1.+cd*.004),1.,-g.y*${(o.h || .16).toFixed(2)}/(1.+cd*.004))), V=normalize(wp-cameraPosition), rf=reflect(V,N); rf.y=abs(rf.y); float F=.03+.97*pow(1.-max(0.,-dot(V,N)),5.); float s=max(0.,dot(rf,sun)); vec3 sky=mix(b,a,pow(clamp(rf.y*1.25,0.,1.),.62))+sc*(pow(s,18.)*.30+pow(s,140.)*1.6+pow(s,900.)*14.); float wq=n(p*.021)*2.4+n(p.yx*.017+9.)*2.4, m=n(p*.011+wq)*.6+n(p*.034-wq*.7)*.4; vec3 body=mix(${deep},${shal},smoothstep(.35,.75,m))*(.55+.9*max(0.,sun.y)); k=mix(body,sky,F); ${o.x || ''}`;
export function ground(kind, w, d, sub = {}) {
  const F = {
    lava: `vec2 q=p*.062; q+=vec2(n(q*1.7+t*.02),n(q*1.7-t*.02+5.))*.75; vec2 i=floor(q), f=fract(q); float d1=9., d2=9., id=0.; for(int y=-1;y<2;y++) for(int x=-1;x<2;x++){ vec2 g=vec2(x,y), o=vec2(h(i+g),h(i+g+17.)); o=.5+.38*sin(t*.12+6.28*o); float e=length(g+o-f); if(e<d1){ d2=d1; d1=e; id=h(i+g+3.); } else if(e<d2) d2=e; } float e=d2-d1, cr=1.-smoothstep(.02,.17+.10*n(p*.09+t*.05),e), hot=smoothstep(.52,.78,n(p*.021+t*.03)*.7+n(p*.08-t*.04)*.3); vec3 rock=mix(vec3(.020,.012,.011),vec3(.075,.045,.038),n(p*.7)*.6+n(p*2.3)*.4)*(.6+.8*id); float gl=max(cr,hot*(.55+.45*n(p*.35+t*.2))); k=rock+vec3(1.3,.15,.012)*pow(gl,1.8)*1.15+vec3(2.2,.75,.10)*pow(gl,6.)*1.1; k+=vec3(.50,.05,.008)*(1.-smoothstep(0.,.42,e))*.38;`,
    sea: WATER('vec3(.004,.055,.13)', 'vec3(.01,.22,.30)', { f: .085, h: .17, x: 'float fo=smoothstep(.70,.80,n(p*.09+g*.3+t*.05)*.6+n(p*.31-t*.06)*.4); k+=vec3(.75,.85,.9)*fo*.35;' }),
    milk: WATER('vec3(.95,.34,.56)', 'vec3(1.15,.80,.88)', { f: .06, h: .12, v: .35, x: 'float sw=n(p*.022+wq*1.6+t*.02); k=mix(k,vec3(1.25,.98,.98),smoothstep(.48,.62,sw)*.65); k=mix(k,vec3(.90,.22,.48),smoothstep(.70,.76,n(p*.03-wq*1.3))*.55);' }),
    river: WATER('vec3(.010,.07,.09)', 'vec3(.03,.19,.17)', { f: .16, h: .11, v: .9 }),
    ice: WATER('vec3(.05,.20,.34)', 'vec3(.16,.42,.55)', { f: .05, h: .05, v: .08, x: 'float cr=smoothstep(.93,1.,1.-abs(n(p*.12)*2.-1.))+smoothstep(.95,1.,1.-abs(n(p*.33+7.)*2.-1.))*.6; k=mix(k,vec3(.75,.88,.97),cr*.55+smoothstep(.55,.75,n(p*.06+2.))*.7);' }),
    swamp: WATER('vec3(.006,.035,.022)', 'vec3(.03,.11,.05)', { f: .10, h: .07, v: .25, x: 'float lf=smoothstep(.52,.60,n(p*.035+wq)*.62+n(p*.13)*.38), far=smoothstep(60.,170.,cd); vec2 cp=p*.17, ic=floor(cp), c=fract(cp)-.5+(vec2(h(ic),h(ic+9.))-.5)*.34; float an=atan(c.y,c.x)+h(ic+4.)*6.28, rr0=.20+.12*h(ic+6.), pad=(1.-smoothstep(rr0,rr0+.025,length(c)))*step(.22,abs(an-3.14))*step(.35,h(ic+11.)); pad=mix(pad,.24,far)*lf; k=mix(k,mix(vec3(.035,.13,.025),vec3(.15,.29,.05),mix(h(ic+2.),.5,far))*(.8+.5*length(c)),pad); k+=vec3(1.,.42,.62)*step(.86,h(ic+5.))*lf*step(.35,h(ic+11.))*(1.-smoothstep(.05,.07,length(c)))*(1.-far);' }),
    acid: `float v=n(p*.5+vec2(t*.5,t*.3))*.6+n(p*1.3-t*.4)*.4; k=mix(vec3(.05,.24,.005),vec3(.55,1.25,.05),smoothstep(.35,.7,v)); k+=vec3(1.2,1.6,.3)*smoothstep(.74,.80,v);`,
  }[kind];
  const m = new THREE.ShaderMaterial({ transparent: true, fog: true, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), t: { value: 0 }, o: { value: 1 }, ff: { value: sub.fog || 1 } }, vertexShader: 'varying vec2 p; varying vec2 u; varying vec3 wp; void main(){ u=uv; vec4 w=modelMatrix*vec4(position,1.); p=w.xz; wp=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `varying vec2 p; varying vec2 u; varying vec3 wp; uniform float t,o,ff; uniform vec3 fogColor,a,b,sc,sun; uniform float fogNear, fogFar; float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y); }
      void main(){ float z=length(wp-cameraPosition); vec3 k; ${F} vec2 ed=min(u,1.-u); float al=${sub.al || 'smoothstep(0.,.16,min(ed.x,ed.y))'}; k=mix(k,fogColor,smoothstep(fogNear*ff,fogFar*ff,z)); gl_FragColor=vec4(k,al*o);
#include <colorspace_fragment>
 }` }); Object.assign(m.uniforms, { a: SKYU.a, b: SKYU.b, sc: SKYU.sc, sun: SKYU.sun });
  const g = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), m); g.renderOrder = -5; return g;
}
