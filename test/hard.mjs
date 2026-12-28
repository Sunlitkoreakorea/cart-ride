// 난이도 재기: 사람처럼 늦고 어림하는 봇이 구간마다 몇 번 죽는지. node test/hard.mjs [첫 씨앗] [판 수]
import { build } from '../js/course.js';
import { Sim } from '../js/sim.js';
import { makeBot } from './bot.mjs';
const C = build(), DT = 1 / 120, a = +(process.argv[2] || 1), n = +(process.argv[3] || 2), zone = {}, cause = {}; let deaths = 0, done = 0, time = 0;
for (let k = a; k < a + n; k++) { const sim = new Sim(C), bot = makeBot(C, k); sim.alt = k % 2 === 1; sim.t = k * 2.91; sim.spawnAt(0); let here = 0, cp = 0;
  for (let i = 0; i < 120 * 1500 && !sim.done; i++) { sim.step(DT, i % 4 ? sim.keep : (sim.keep = bot(sim))); if (sim.cp !== cp) { cp = sim.cp; here = 0; }
    for (const e of sim.drain()) if (e.type === 'die') { deaths++; const z = C.zoneAt(sim.cart.prog).id, q = `${z}/${e.cause}@${Math.round(sim.cart.prog / 10) * 10}`; zone[z] = (zone[z] || 0) + 1; cause[q] = (cause[q] || 0) + 1; if (++here > 14 && cp < C.cps.length - 1) { sim.spawnAt(cp + 1); here = 0; cause[z + ' 못 넘김'] = (cause[z + ' 못 넘김'] || 0) + 1; } } }
  done += sim.done; time += sim.time; }
console.log(JSON.stringify({ n, done, deaths, time: Math.round(time), zone, cause }));
