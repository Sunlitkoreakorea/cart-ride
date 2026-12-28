// 같이 타기: 방 화면, 친구 카트 그리기, 주고받은 일 처리
import * as THREE from '../vendor/three.module.min.js';
import { Net, errText } from './net.js';
import { Friend, pack } from './friends.js';
import { GO } from './sim.js';
import { avatar, act, cartModel, nametag, rnd, pick } from './models.js';
const $ = (s) => document.querySelector(s), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), UP = V(0, 1, 0), t1 = V();
export const TINT = ['#ff5a2b', '#3d8bff', '#2fbf6b', '#ffc61a', '#a06bff', '#ff7ab6'], HAT = ['cap', 'beanie', 'prop', 'crown', 'horn', 'bucket'], WORDS = ['안녕', 'ㅋㅋㅋㅋ', '비켜!', '같이 가'], KEEP = 'cr-room';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`), fmt = (t) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`, get = () => { try { return JSON.parse(sessionStorage.getItem(KEEP)) || {}; } catch { return {}; } }, put = (o) => { try { sessionStorage.setItem(KEEP, JSON.stringify(o)); } catch {} };
export class Party {
  constructor(H) { // H: main.js 가 넘겨주는 도구들
    this.H = H; this.f = new Map(); this.round = -1; this.how = ''; this.acc = 0; this.ui = 0; this.n = 4; this.busy = false;
    this.net = new Net({ room: (r) => this.room(r), list: () => this.list(), pose: (p, d) => this.f.get(p.id)?.recv(d), act: (p, t, x) => this.act(p, t, x), fail: (e) => this.fail(e) });
    $('#nn').value = H.save.name || ''; $('#nmk').onclick = () => this.enter(); $('#nform').onsubmit = (e) => { e.preventDefault(); this.enter($('#nc').value); }; $('#nc').oninput = (e) => { e.target.value = e.target.value.toUpperCase().replace(/[^A-HJ-NP-Z2-9]/g, '').slice(0, 4); };
    $('#ngo').onclick = $('#anew').onclick = $('#next').onclick = () => this.go(); $('#nlv').onclick = () => this.leave(); for (const b of document.querySelectorAll('.ncp')) b.onclick = () => this.copy(b);
    $('#fl').onclick = (e) => { const b = e.target.closest('button'); if (b) this.follow(b.dataset.id); }; $('#words').innerHTML = WORDS.map((w, i) => `<button data-i="${i}"><kbd>${i + 1}</kbd>${w}</button>`).join(''); $('#words').onclick = (e) => { const b = e.target.closest('button'); if (b) { this.say(+b.dataset.i); $('#words').hidden = true; } }; $('#talk').onclick = () => { $('#words').hidden = !$('#words').hidden; };
  }
  get on() { return !!this.net.code; }
  get playing() { return this.on && this.net.room?.phase === 'play'; }
  open(code) { $('#net').hidden = false; $('#nerr').textContent = ''; if (code) { $('#nc').value = code; if (this.H.save.name && !this.on) return this.enter(code); } this.paint(); if (!this.on && !this.H.save.name) $('#nn').focus(); }
  async enter(code) {
    if (this.busy || this.on) return; const H = this.H, name = $('#nn').value.trim().slice(0, 8) || '친구'; H.save.name = name; H.store(); $('#nn').value = name; if (code != null && code.length !== 4) { $('#nc').focus(); return; }
    this.busy = true; $('#nerr').textContent = '연결 중'; this.paint(); try { const me = { name, skin: H.save.skin }; code == null ? await this.net.create(me) : await this.net.join(code, me); $('#nerr').textContent = ''; history.replaceState(null, '', this.link(true)); this.round = -1; this.lineup(); } catch (e) { console.warn(e); $('#nerr').textContent = errText(e); } this.busy = false; this.paint();
  }
  link(rel) { const u = new URL(location.href); u.searchParams.set('room', this.net.code); return rel ? u.pathname + u.search : u.origin + u.pathname + '?room=' + this.net.code; }
  async copy(b) { const was = b.dataset.t ||= b.textContent; try { await navigator.clipboard.writeText(this.link()); b.textContent = '복사됨'; } catch { b.textContent = this.net.code; } clearTimeout(b.tm); b.tm = setTimeout(() => { b.textContent = was; }, 1600); }
  lineup() { const { sim } = this.H; sim.online = true; sim.id = this.net.uid; sim.slot = this.net.my.k; this.H.dress(sim.slot); sim.restart(); sim.t = this.net.clock(); this.list(); } // 출발선에 나란히
  go() { if (!this.on) return; this.H.snd.unlock(); this.net.start().catch((e) => this.fail(e)); }
  room(r) { if (r.phase === 'play' && r.round !== this.round) this.begin(r); else if (this.round < 0) this.round = r.phase === 'play' ? this.round : r.round; this.paint(); }
  begin(r) {
    const { sim } = this.H, late = this.net.clock() > GO + 6, was = get(); this.round = r.round; this.how = ''; this.n = 4; sim.me.rode = false; this.lineup(); this.late = 0; for (const f of this.f.values()) { f.gone = true; f.a = [3]; f.seen = false; }
    this.net.write({ fin: -1, how: '', round: r.round, skin: this.H.save.skin }).catch(() => {});
    if (late) { if (was.code === this.net.code && was.round === r.round) { sim.deaths = was.deaths | 0; this.how = was.how || ''; sim.spawnAt(clamp(was.cp | 0, 0, sim.C.cps.length - 1)); } else this.late = 8; } this.H.begin(late); this.keep();
  }
  keep() { const { sim } = this.H; if (this.playing) put({ code: this.net.code, round: this.round, cp: sim.cp, deaths: sim.deaths, how: this.how }); }
  follow(id) { const { sim } = this.H, f = this.f.get(id); if (!f || sim.done || f.cp <= sim.cp && !(f.g > sim.lead + 40 && f.cp > sim.cp)) return; this.how = '따라감'; sim.me.go = false; sim.spawnAt(f.cp); this.keep(); }
  finish() { const { sim } = this.H, how = sim.me.rode ? '동승' : this.how; this.done = { t: sim.time, how }; this.net.finish(sim.time, how); }
  leave() { const { H } = this, { sim } = H; if (!this.on) return; this.net.leave(); put({}); for (const id of [...this.f.keys()]) this.remove(id); sim.friends = []; sim.online = false; sim.slot = 0; sim.id = ''; H.dress(-1); this.round = -1; const u = new URL(location.href); u.searchParams.delete('room'); history.replaceState(null, '', u.pathname + u.search); this.paint(); H.home(); }
  fail(e) { console.warn(e); const t = $('#toast'); t.textContent = errText(e); t.hidden = false; clearTimeout(this.tt); this.tt = setTimeout(() => { t.hidden = true; }, 3500); }
  say(i) { if (!this.on || this.saidAt > performance.now() - 700) return; this.saidAt = performance.now(); this.H.chat(this.H.me(), WORDS[i], 2.4); this.H.snd.play('pop', .7); this.net.send('', 'say', i); }

  // ---------- 친구 목록 ----------
  list() {
    const { sim, scene, drivers } = this.H, ps = this.net.peers, ids = new Set(ps.map((p) => p.id)); for (const id of [...this.f.keys()]) if (!ids.has(id)) this.remove(id);
    for (const p of ps) { let f = this.f.get(p.id); if (!f) { f = new Friend(sim, p.id); this.f.set(p.id, f); } f.peer = p; const look = `${p.k}/${p.name}/${p.skin}`; if (f.look !== look) { f.look = look; const o = drivers.get(f); if (o) scene.remove(o.g, o.a); const k = clamp(p.k | 0, 0, 5), a = avatar({ skin: ['#ffd6a5', '#f6c89a', '#d99a6c', '#ffe0bd', '#8f5a3c', '#ffd95a'][k], shirt: TINT[k], leg: '#26324f', hat: HAT[k], sleeve: true }), g = cartModel(clamp(p.skin | 0, 0, 9)); a.add(f.tag = nametag(p.name || '친구', TINT[k])); g.visible = a.visible = false; scene.add(g, a); drivers.set(f, { g, a }); } }
    sim.friends = [...this.f.values()]; if (this.on && sim.slot !== this.net.my.k) { sim.slot = this.net.my.k; this.H.dress(sim.slot); if (sim.time === 0 && !sim.done) sim.spawnAt(sim.cp); } this.paint();
  }
  remove(id) { const { sim, scene, drivers } = this.H, f = this.f.get(id), o = drivers.get(f); if (o) scene.remove(o.g, o.a); drivers.delete(f); this.f.delete(id); sim.friends = sim.friends.filter((x) => x !== f); }
  act(p, type, x) {
    const { sim } = this.H, f = this.f.get(p.id); if (!f) return;
    if (type === 'hit') { if (Math.abs(f.g - sim.lead) < 60) sim.struck(x?.v, x?.r); } else if (type === 'throw') { if (sim.me.host === f) { this.H.snd.play('scream', .9); sim.tossed(x); } }
    else if (type === 'drive') { if (f.a[0] === 2 && f.a[1] === sim.id && !sim.me.dead && !sim.me.host) sim.dial({ toggle: x === 0, up: x > 0, down: x < 0 }); } else if (type === 'say' && WORDS[x]) { const o = this.H.drivers.get(f); if (o) this.H.chat(o.a, WORDS[x], 2.4); this.H.snd.play('pop', .6); f.word = { t: WORDS[x], at: performance.now() }; this.ui = 1; }
  }
  // sim 이 낸 일 가운데 친구에게 알릴 것
  event(e) { const n = this.net, f = e.who; if (e.type === 'hit') n.send(f.id, 'hit', { v: Math.round(e.v * 100) / 100, r: Math.round(e.r * 10) / 10 }); else if (e.type === 'drive') n.send(f.id, 'drive', e.d); else if (e.type === 'throw') { for (const g of e.g) n.send(g.id, 'throw', e.d); this.H.snd.play('whoosh', .8, 1.2); } else if (e.type === 'cp' || e.type === 'die') this.keep(); }

  // ---------- 매 순간 ----------
  sync(dt) { // 모두 같은 시계로 장애물이 움직인다
    const { sim } = this.H, e = this.net.clock() - sim.t; if (Math.abs(e) > .8) { sim.t += e; return dt; } return Math.max(0, dt + clamp(e * .12, -dt * .4, dt * .4));
  }
  frame(dt, lean, focus) {
    const { sim, snd, drivers, cam } = this.H; if (!this.on) return; this.acc += dt; if (this.acc > .066) { this.acc = 0; this.net.pose(pack(sim, lean)); }
    if (this.late > 0) { this.late -= dt; const cps = sim.friends.filter((f) => f.seen && f.idle < 3 && !f.fin).map((f) => f.cp); if (cps.length) { this.late = 0; const k = Math.min(...cps); this.how = '중간 합류'; if (k > sim.cp) sim.spawnAt(k); this.keep(); } }
    if (this.playing) { const k = sim.t < GO ? Math.ceil(GO - .6 - sim.t) : -1, c = $('#count'); if (k !== this.n) { this.n = k; if (k > 3 || k < 0 && sim.t > GO + 2) c.hidden = true; else { c.hidden = false; c.textContent = k > 0 ? k : '출발!'; c.style.animation = 'none'; void c.offsetWidth; c.style.animation = ''; if (k > 0) snd.play('bell', .8); else if (k === 0) snd.play('horn', .8); } } if (k < 0 && sim.t > GO + .9) c.hidden = true; }
    const ph = this.H.play(); for (const f of this.f.values()) { const o = drivers.get(f); if (!o) continue; const near = f.idle < 6 && f.seen, seen = near && f.pos.distanceTo(focus) < 420, hc = f.a[0] === 2 ? (f.a[1] === sim.id ? sim.cart : this.f.get(f.a[1])) : null;
      o.g.visible = seen && !f.gone && !(f.ghost && ph && Math.floor(sim.t * 9) % 2); if (o.g.visible) this.H.pose3(o.g, f); let vis = false;
      if (f.a[0] === 0) { vis = seen && !f.gone; if (vis) { this.H.sit(o.a, f, o.g, f.mode === 'rail' && Math.abs(f.v) < 50 ? 'sit' : 'yay'); o.a.setFace(f.mode === 'rail' && f.v < 34 ? 'smile' : 'wow'); } }
      else if (f.a[0] === 1) { t1.set(f.a[1], f.a[2], f.a[3]); vis = near && t1.distanceTo(focus) < 420; if (vis) { if (!f.foot || f.foot.distanceTo(t1) > 8) f.foot = t1.clone(); f.foot.lerp(t1, 1 - Math.exp(-dt * 12)); o.a.position.copy(f.foot); o.a.quaternion.setFromAxisAngle(UP, f.a[4]); act(o.a, !f.a[6] ? 'jump' : f.a[5] > .8 ? 'run' : 'idle', sim.t, clamp(f.a[5] / 8, .3, 1)); } }
      else if (hc && !hc.gone) { const g = hc === sim.cart ? this.H.ride() : drivers.get(hc)?.g; vis = near && !!g && hc.pos.distanceTo(focus) < 420; if (vis) { const all = [...sim.riders(f.a[1]).map((x) => x.id), ...(sim.me.host === hc ? [sim.id] : [])].sort(); this.H.sit(o.a, hc, g, Math.abs(hc.v) > 40 ? 'yay' : 'sit', 1 + all.indexOf(f.id)); } }
      if (f.a[0] !== 1) f.foot = null; o.a.visible = vis; if (vis) { const d = o.a.position.distanceTo(cam.position), s = clamp(d / 22, .8, 9); f.tag.visible = !o.a.userData.say; f.tag.scale.set(3 * s, .6 * s, 1); f.tag.position.y = 2.45 + s * .3; } }
    if ((this.ui -= dt) <= 0) { this.ui = .4; this.board(); }
  }
  seatOf() { const { sim } = this.H, h = sim.me.host; return h ? 1 + [...sim.riders(h.id).map((x) => x.id), sim.id].sort().indexOf(sim.id) : 0; }
  out(f) { const { fx, snd, drivers, cam } = this.H, o = drivers.get(f); if (!o || !o.a.visible) return; const k = clamp(1 - o.a.position.distanceTo(cam.position) / 120, 0, 1); fx.scatter(o.a, o.a.position.clone().add(V(0, 1, 0)), o.a.quaternion, (f.mode === 'rail' ? t1.copy(f.F.t).multiplyScalar(f.v) : t1.copy(f.vel)).clone().clampLength(0, 30)); if (k > 0) snd.play('bonk', k); }

  // ---------- 글자 ----------
  rows() { // 앞선 순서
    const { sim } = this.H, n = this.net, r = this.round, me = { id: n.uid, name: n.my.name, k: sim.slot, me: 1, g: sim.done ? 1e9 : sim.lead, cp: sim.cp, fin: n.my.round === r ? n.my.fin : -1, how: n.my.how }, all = [me, ...[...this.f.values()].map((f) => ({ id: f.id, name: f.peer.name, k: clamp(f.peer.k | 0, 0, 5), g: f.g, cp: f.cp, fin: f.peer.round === r ? f.peer.fin : -1, how: f.peer.how, off: f.idle > 6 || f.peer.round !== r, word: f.word && performance.now() - f.word.at < 2600 ? f.word.t : '' }))];
    const key = (x) => (x.fin >= 0 ? (x.how ? 1e7 : 0) + x.fin : 1e8 - x.g); return all.sort((a, b) => key(a) - key(b));
  }
  board() {
    if (!this.playing) return; const { sim, C } = this.H, rows = this.rows(), km = (g) => (Math.min(g, C.end.s) / 1000).toFixed(1), chip = (x) => `<i style="background:${TINT[x.k]}"></i>`, html = rows.map((x) => { const go = !x.me && !x.off && !sim.done && x.fin < 0 && x.cp > sim.cp; return `<div class="${x.me ? 'me' : ''}${x.off ? ' off' : ''}">${chip(x)}<b>${esc(x.name)}</b><span class="num">${x.word ? esc(x.word) : x.fin >= 0 ? fmt(x.fin) : x.off ? '' : km(x.g) + ' km'}</span>${go ? `<button data-id="${esc(x.id)}">따라가기</button>` : ''}</div>`; }).join('');
    if (html !== this.h1) { this.h1 = html; $('#fl').innerHTML = html; } $('#dots').innerHTML = rows.filter((x) => !x.off).map((x) => `<s style="left:${clamp(x.g / C.end.s, 0, 1) * 100}%;background:${TINT[x.k]}" class="${x.me ? 'me' : ''}"></s>`).join('');
    const left = rows.some((x) => x.fin < 0 && !x.off); $('#next').textContent = $('#anew').textContent = left ? '모두 처음부터' : '한 판 더'; const h2 = rows.map((x, i) => `<li class="${x.me ? 'me' : ''}">${x.fin >= 0 ? i + 1 : ''}${chip(x)}<b>${esc(x.name)}</b><small>${x.fin >= 0 ? esc(x.how) : ''}</small><span class="num">${x.fin >= 0 ? fmt(x.fin) : x.off ? '나감' : km(x.g) + ' km'}</span></li>`).join(''); if (h2 !== this.h2) { this.h2 = h2; $('#rank').innerHTML = h2; }
  }
  paint() {
    const on = this.on, n = this.net, off = (s, v) => { for (const e of document.querySelectorAll(s)) e.hidden = v; }; document.documentElement.classList.toggle('party', on); off('#n0', on); off('#n1', !on); off('.solo', on); off('.duo', !on); for (const b of document.querySelectorAll('#n0 button')) b.disabled = this.busy; $('#nopen').textContent = on ? `방 ${n.code}` : '같이'; for (const b of document.querySelectorAll('.quit')) b.textContent = on ? '방 나가기' : '처음으로'; if (on) $('#cont').hidden = true; if (!on) return; for (const e of document.querySelectorAll('.ncode')) e.textContent = n.code;
    const all = [{ name: n.my.name, k: n.my.k, me: 1 }, ...n.peers].sort((a, b) => a.k - b.k); $('#nlist').innerHTML = all.map((p) => `<div class="${p.me ? 'me' : ''}"><i style="background:${TINT[clamp(p.k | 0, 0, 5)]}"></i>${esc(p.name)}</div>`).join('');
  }
}
