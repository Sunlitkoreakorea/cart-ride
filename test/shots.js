// 브라우저 확인용: 봇이 몰고 간 곳마다 찍어 한 장에 모은다. const {setup}=await import('/test/shots.js')
import { makeBot } from './bot.mjs';
export function setup() {
  const g = window.__c, bot = makeBot(g.C); window.__hold = 1; window.__freeze = true;
  const go = (to, max = 40) => { window.__bot = bot; let n = 0; while (n < max * 60 && !(g.sim.cart.prog >= to && !g.sim.me.dead)) { g.tick(1 / 60); n++; } g.render(); };
  window.sheet = (from, list, cols = 3, w = 600, h = 375) => { g.skip(from); g.gl.setPixelRatio(1); g.gl.setSize(w, h, false); g.cam.aspect = w / h; g.cam.updateProjectionMatrix(); let c = document.getElementById('sheet'); if (!c) { c = document.createElement('canvas'); c.id = 'sheet'; c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:99;background:#000;object-fit:contain'; document.body.append(c); } c.width = w * cols; c.height = h * Math.ceil(list.length / cols); const q = c.getContext('2d'), out = [];
    list.forEach((s, i) => { if (typeof s === 'function') { s(g, go); g.tick(1 / 60); g.render(); } else go(s); q.drawImage(g.gl.domElement, (i % cols) * w, Math.floor(i / cols) * h, w, h); out.push(`${g.sim.cart.prog.toFixed(0)}/${g.sim.cart.v.toFixed(0)}/${g.sim.cart.mode}/${g.sim.deaths}`); }); return out.join(' '); };
}
export const bad = () => window.__c.gl.info.programs.filter((p) => p.diagnostics).map((p) => (p.name + ' ' + (p.diagnostics.fragmentShader.log || p.diagnostics.vertexShader.log || p.diagnostics.programLog)).slice(0, 300));
// 같은 화면을 여러 번 그려 한 장에 걸리는 시간을 잰다
export const cost = (n = 30) => { const g = window.__c, x = g.gl.getContext(), b = new Uint8Array(4), go = (k) => { const t = performance.now(); for (let i = 0; i < k; i++) g.render(); x.readPixels(0, 0, 1, 1, x.RGBA, x.UNSIGNED_BYTE, b); return performance.now() - t; }; go(3); return +(go(n) / n).toFixed(1); };
// 카메라를 따로 놓고 찍는다: free([[위치에서 본 dx,dy,dz, 볼곳 dx,dy,dz], ...], 기준점)
export const free = (list, at, cols = 2, w = 960, h = 640) => { const g = window.__c, c = document.getElementById('sheet'), q = (c.width = w * cols, c.height = h * Math.ceil(list.length / cols), c.getContext('2d')); g.gl.setPixelRatio(1); g.gl.setSize(w, h, false); g.cam.aspect = w / h; g.cam.updateProjectionMatrix(); list.forEach((v, i) => { const p = at(); g.cam.position.set(p.x + v[0], p.y + v[1], p.z + v[2]); g.cam.lookAt(p.x + v[3], p.y + v[4], p.z + v[5]); g.cam.updateMatrixWorld(); g.render(); q.drawImage(g.gl.domElement, (i % cols) * w, Math.floor(i / cols) * h, w, h); }); };
