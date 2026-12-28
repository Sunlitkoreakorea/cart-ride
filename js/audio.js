// 실제 녹음(sfx/)을 틀고, 달리는 소리는 속도에 맞춰 높낮이와 크기를 바꾼다
import { SFX, LOOPS } from '../sfx/sfx.js';
let ac, out, buf, L = {}, last = {}, vol = 1; const url = (p) => new URL(p, import.meta.url).href;
const raw = fetch(url('../sfx/sfx.wav')).then((r) => r.arrayBuffer()).catch(() => null), rl = Object.keys(LOOPS).map((n) => [n, fetch(url(`../sfx/loop_${n}.mp3`)).then((r) => r.arrayBuffer()).catch(() => null)]);
export async function unlock() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; ac = new C(); ac.resume(); const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; out = ac.createGain(); out.gain.value = vol; out.connect(comp).connect(ac.destination);
  const d = await raw; if (d) buf = await ac.decodeAudioData(d); for (const [n, p] of rl) { const q = await p; if (!q) continue; const b = await ac.decodeAudioData(q), s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter(); s.buffer = b; s.loop = true; s.loopEnd = LOOPS[n]; g.gain.value = 0; f.type = 'lowpass'; f.frequency.value = 20000; s.connect(f).connect(g).connect(out); s.start(); L[n] = { s, g, f }; }
}
export function volume(v) { vol = v; if (out) out.gain.setTargetAtTime(v, ac.currentTime, .05); }
export function hush(on) { if (ac) on ? ac.suspend() : ac.resume(); }
export function play(name, gain = 1, rate = 1, pan = 0) {
  if (!buf || gain < .01 || ac.state !== 'running') return; const T = SFX[name]; if (!T) return; let i = Math.floor(Math.random() * T.length); if (T.length > 1 && i === last[name]) i = (i + 1) % T.length; last[name] = i;
  const s = ac.createBufferSource(), g = ac.createGain(), p = ac.createStereoPanner ? ac.createStereoPanner() : null; s.buffer = buf; s.playbackRate.value = rate * (.97 + Math.random() * .06); g.gain.value = gain; if (p) { p.pan.value = Math.max(-1, Math.min(1, pan)); s.connect(g).connect(p).connect(out); } else s.connect(g).connect(out); s.start(0, T[i][0], T[i][1]);
}
export function loop(name, gain, rate = 1, cut = 20000) { const q = L[name]; if (!q) return; const t = ac.currentTime; q.g.gain.setTargetAtTime(gain, t, .08); q.s.playbackRate.setTargetAtTime(rate, t, .08); q.f.frequency.setTargetAtTime(cut, t, .1); }
export const state = () => ({ ctx: ac?.state, buf: !!buf, loops: Object.keys(L) });
