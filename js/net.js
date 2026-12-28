// 친구와 같이 타기. 방 문서(cart/{코드})와 사람 문서(p/{uid})는 Firestore 에 두고, 달리는 모습은 브라우저끼리 바로(WebRTC) 주고받는다.
// 바로 이어지지 않는 친구가 있으면 그동안만 내 사람 문서에 1.5초에 한 번 적는다.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import { getAuth, signInAnonymously, connectAuthEmulator, setPersistence, browserLocalPersistence, browserSessionPersistence } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import { initializeFirestore, connectFirestoreEmulator, doc, collection, getDoc, getDocs, setDoc, deleteDoc, onSnapshot, runTransaction, serverTimestamp } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
const Q = new URLSearchParams(location.search), EMU = Q.has('emu'), NORTC = Q.has('nortc') || !window.RTCPeerConnection;
const app = initializeApp(EMU ? { apiKey: 'demo-key', authDomain: 'demo-party.firebaseapp.com', projectId: 'demo-party' } : { apiKey: 'AIzaSyAoOsrrqFrtjBGLxplsEfmf4XIVkDDsJfc', authDomain: 'final-planner-4f551.firebaseapp.com', projectId: 'final-planner-4f551' });
const auth = getAuth(app), db = initializeFirestore(app, { experimentalAutoDetectLongPolling: true });
if (EMU) { connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true }); connectFirestoreEmulator(db, '127.0.0.1', 8080); }

export const MAX = 6; const SEATS = [0, 1, 2, 3, 4, 5], ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', OLD = 150000, BEAT = 60000, SLOW = 1500, rid = () => crypto.randomUUID().slice(0, 13);
export function errText(e) { const c = String(e?.code || e?.message || e); return /permission-denied/.test(c) ? '서버 규칙이 아직 없어요' : /admin-restricted|operation-not-allowed/.test(c) ? '익명 로그인이 꺼져 있어요' : /unavailable|network|offline|fetch/i.test(c) ? '연결이 끊겼어요' : e?.message || c; }

// on: { room(방), list(), pose(사람, 자세), act(사람, 종류, 내용), fail(오류) }
export class Net {
  constructor(on) { this.on = on; this.uid = null; this.code = null; this.room = null; this.all = new Map(); this.off = []; this.my = {}; this.skew = 0; this.best = Infinity; this.corr = 0; addEventListener('pagehide', () => { for (const p of this.all.values()) this.say(p, 'bye'); }); }
  get peers() { const t = Date.now() + this.skew; return [...this.all.values()].filter((p) => !p.bye && (p.open || t - p.at < OLD)); } // 지금 방에 있는 사람들(나 빼고)
  clock() { const r = this.room; return r ? (Date.now() + this.skew + this.corr - (r.t0 || r.at)) / 1000 : 0; } // 모두가 같이 쓰는 시계(초). 판이 시작한 때부터 잰다
  ref(...x) { return doc(db, 'cart', this.code, ...x); }

  async signIn() { if (this.uid) return; await setPersistence(auth, EMU ? browserSessionPersistence : browserLocalPersistence); await auth.authStateReady(); if (!auth.currentUser) await signInAnonymously(auth); this.uid = auth.currentUser.uid; }
  async create(me) {
    await this.signIn();
    for (let i = 0; i < 10; i++) {
      const c = Array.from(crypto.getRandomValues(new Uint32Array(4)), (x) => ABC[x % 32]).join(''), r = doc(db, 'cart', c);
      if (await runTransaction(db, async (t) => { if ((await t.get(r)).exists()) return false; t.set(r, { phase: 'lobby', round: 0, t0: null, at: serverTimestamp() }); return true; })) return this.enter(c, me);
    }
    throw new Error('방을 만들지 못했어요');
  }
  async join(c, me) { await this.signIn(); if (!/^[A-HJ-NP-Z2-9]{4}$/.test(c) || !(await getDoc(doc(db, 'cart', c))).exists()) throw new Error('없는 방이에요'); return this.enter(c, me); }
  async enter(c, me) {
    const t = Date.now(), ps = (await getDocs(collection(db, 'cart', c, 'p'))).docs.map((d) => [d.id, d.data()]), was = ps.find(([u]) => u === this.uid)?.[1], used = new Set(ps.filter(([u, d]) => u !== this.uid && t - (d.at?.toMillis() || t) < OLD).map(([, d]) => d.k));
    if (used.size >= MAX) throw new Error('자리가 찼어요');
    this.code = c; this.all.clear(); this.sid = rid(); this.best = Infinity; this.corr = 0; this.acts = []; const k = was && !used.has(was.k) ? was.k : SEATS.find((i) => !used.has(i)); this.my = { name: me.name, skin: me.skin, k, sid: this.sid, j: was?.j || t, fin: -1, how: '', round: 0, live: '' };
    try { await this.write(); } catch (e) { this.code = null; throw e; } this.watch(); return c;
  }
  write(d = {}) { Object.assign(this.my, d); if (!this.code) return Promise.resolve(); this.wrote = Date.now(); return setDoc(this.ref('p', this.uid), { ...this.my, at: serverTimestamp() }); }
  watch() {
    this.off.push(onSnapshot(this.ref(), (s) => { const d = s.data(); if (!d || s.metadata.hasPendingWrites) return; this.room = { phase: d.phase, round: d.round, t0: d.t0?.toMillis() || 0, at: d.at?.toMillis() || Date.now() }; this.on.room(this.room); }, (e) => this.on.fail(e)));
    this.off.push(onSnapshot(collection(db, 'cart', this.code, 'p'), (s) => this.people(s), (e) => this.on.fail(e)));
    this.beat = setInterval(() => { if (Date.now() - this.wrote > BEAT) this.write().catch(() => {}); this.ping(); for (const p of this.all.values()) if (p.open && Date.now() - p.seen > 20000) this.drop(p); this.on.list(); }, 4000);
  }
  people(s) {
    const now = Date.now(), here = new Set();
    for (const q of s.docs) {
      const d = q.data(), at = d.at?.toMillis();
      if (q.id === this.uid) { if (at && !q.metadata.hasPendingWrites && at !== this.lastAt) { this.lastAt = at; const rtt = now - this.wrote; if (rtt < this.best && rtt < 8000) { this.best = rtt; this.skew = at - (now + this.wrote) / 2; } } continue; } // 서버 시계와의 차이
      here.add(q.id); let p = this.all.get(q.id); if (!p) { p = { id: q.id, met: now, open: false, tries: 0, last: 0 }; this.all.set(q.id, p); }
      const fresh = p.sid !== d.sid; Object.assign(p, { name: String(d.name).slice(0, 8), skin: d.skin, k: d.k, j: d.j, sid: d.sid, fin: d.fin, how: d.how, round: d.round, at: at || now });
      if (fresh) { p.bye = false; p.met = now; p.tries = 0; p.last = 0; this.hang(p); if (now + this.skew - p.at < OLD) this.meet(p); }
      if (d.live && !p.open && d.live !== p.was) { p.was = d.live; try { const v = JSON.parse(d.live); if (v.d) this.on.pose(p, v.d); for (const [i, to, type, x] of v.a || []) if (i > p.last) { p.last = i; if (to === this.uid || !to) this.on.act(p, type, x); } } catch {} }
    }
    for (const [id, p] of this.all) if (!here.has(id)) { this.hang(p); p.stop?.(); this.all.delete(id); }
    const ps = this.peers; if (ps.some((p) => p.k === this.my.k && (p.j < this.my.j || (p.j === this.my.j && p.id < this.uid)))) { const k = SEATS.find((i) => !ps.some((p) => p.k === i)); if (k != null) this.write({ k }).catch(() => {}); } // 동시에 들어와 자리가 겹치면 늦은 쪽이 옮긴다
    this.on.list();
  }
  start() { return runTransaction(db, async (t) => { const r = this.ref(), d = (await t.get(r)).data(); if (d.round === this.room.round) t.update(r, { phase: 'play', round: d.round + 1, t0: serverTimestamp() }); }); } // 판 시작. 누구나 누를 수 있다
  finish(sec, how) { return this.write({ fin: Math.round(sec * 100) / 100, how, round: this.room.round }).catch(() => {}); }

  // 달리는 모습과 신호 보내기
  pose(d) {
    if (!this.code) return; let slow = false, s = ''; const t = Date.now();
    for (const p of this.peers) { if (p.open) { s ||= JSON.stringify(d); if (p.pose.bufferedAmount < 6000) try { p.pose.send(s); } catch {} } else if (t - p.met > (NORTC ? 0 : 6000)) slow = true; }
    if (slow && t - (this.slowAt || 0) > SLOW) { this.slowAt = t; this.write({ live: JSON.stringify({ d, a: this.acts }) }).catch(() => {}); }
  }
  send(to, type, x) { let far = false; for (const p of this.peers) if (!to || p.id === to) { if (p.open) this.say(p, type, x); else far = true; } if (far) { this.acts = [...this.acts, [Date.now() + Math.random(), to || '', type, x ?? null]].slice(-6); this.slowAt = Math.min(this.slowAt || 0, Date.now() - SLOW + 250); } }
  say(p, type, x) { if (p.act?.readyState === 'open') try { p.act.send(JSON.stringify([type, x ?? null])); } catch {} }
  ping() { const lead = this.peers.filter((p) => p.open).sort((a, b) => (a.id < b.id ? -1 : 1))[0]; if (lead && lead.id < this.uid) this.say(lead, 'p', Date.now()); } // 시계는 이름표가 가장 앞선 사람에게 맞춘다
  heard(p, [type, x]) {
    if (type === 'p') this.say(p, 'q', [x, this.clock(), this.room?.round]);
    else if (type === 'q') { const rtt = Date.now() - x[0], e = x[1] + rtt / 2000 - this.clock(); if (rtt < 500 && x[2] === this.room?.round && Math.abs(e) < 60) this.corr += e * 1000 * (Math.abs(e) > .3 ? 1 : .5); }
    else if (type === 'bye') { p.bye = true; this.hang(p); this.on.list(); } else this.on.act(p, type, x);
  }

  // ---------- 바로 잇기: 이름표가 앞선 쪽이 제안하고 다른 쪽이 답한다. 쪽지는 rtc/{보낸이}_{받는이} ----------
  meet(p) {
    p.stop?.(); p.stop = null; p.seenId = ''; if (NORTC) return;
    p.stop = onSnapshot(this.ref('rtc', p.id + '_' + this.uid), (s) => {
      const d = s.data(); if (!d || d.to !== this.sid || d.s !== p.sid) return;
      if (this.uid < p.id) { const pc = p.pc; if (d.id === p.offerId && pc?.signalingState === 'have-local-offer') pc.setRemoteDescription({ type: 'answer', sdp: d.sdp }).catch(() => p.pc === pc && this.drop(p)); }
      else if (d.id !== p.seenId) { p.seenId = d.id; this.answer(p, d); }
    }, () => {});
    if (this.uid < p.id) this.offer(p);
  }
  note(p, id, sdp) { return setDoc(this.ref('rtc', this.uid + '_' + p.id), { s: this.sid, to: p.sid, id, sdp, at: serverTimestamp() }); }
  dial(p) {
    this.hang(p); const pc = p.pc = new RTCPeerConnection({ iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }] }); p.timer = setTimeout(() => p.pc === pc && !p.open && this.drop(p), 15000);
    pc.onconnectionstatechange = () => { if (p.pc === pc && pc.connectionState === 'failed') this.drop(p); }; return pc;
  }
  wire(p, pc, ch) {
    p[ch.label] = ch; const ready = () => { if (p.open || p.pc !== pc || p.pose?.readyState !== 'open' || p.act?.readyState !== 'open') return; p.open = true; p.tries = 0; p.seen = Date.now(); this.ping(); this.on.list(); }; ch.onopen = ready; ch.onclose = () => p.pc === pc && this.drop(p); ready();
    ch.onmessage = ({ data }) => { if (p.pc !== pc || typeof data !== 'string' || data.length > 4000) return; p.seen = Date.now(); try { const v = JSON.parse(data); if (ch.label === 'pose') this.on.pose(p, v); else this.heard(p, v); } catch (e) { if (EMU) console.error(e); } };
  }
  gathered(pc) { return new Promise((r) => { if (pc.iceGatheringState === 'complete') return r(); pc.onicegatheringstatechange = () => pc.iceGatheringState === 'complete' && r(); setTimeout(r, 2500); }); }
  async offer(p) { const pc = this.dial(p), id = p.offerId = rid(); try { this.wire(p, pc, pc.createDataChannel('pose', { ordered: false, maxRetransmits: 0 })); this.wire(p, pc, pc.createDataChannel('act')); await pc.setLocalDescription(); await this.gathered(pc); if (p.pc === pc && this.code) await this.note(p, id, pc.localDescription.sdp); } catch { if (p.pc === pc) this.drop(p); } }
  async answer(p, d) { const pc = this.dial(p); try { pc.ondatachannel = (e) => this.wire(p, pc, e.channel); await pc.setRemoteDescription({ type: 'offer', sdp: d.sdp }); await pc.setLocalDescription(); await this.gathered(pc); if (p.pc === pc && this.code) await this.note(p, d.id, pc.localDescription.sdp); } catch { if (p.pc === pc) this.drop(p); } }
  hang(p) { const pc = p.pc; p.pc = p.pose = p.act = null; p.open = false; clearTimeout(p.timer); pc?.close(); }
  drop(p) { this.hang(p); p.met = Math.min(p.met, Date.now() - 4000); this.on.list(); if (this.uid < p.id && p.tries++ < 5) setTimeout(() => { if (this.code && !p.pc && !p.bye && this.all.get(p.id) === p) this.offer(p); }, 2500); }

  leave() {
    if (!this.code) return; const mine = this.ref('p', this.uid), ps = [...this.all.values()]; for (const p of ps) { this.say(p, 'bye'); p.stop?.(); } this.off.forEach((f) => f()); this.off = []; clearInterval(this.beat);
    this.code = this.room = null; this.all.clear(); deleteDoc(mine).catch(() => {}); setTimeout(() => ps.forEach((p) => this.hang(p)), 500);
  }
}
