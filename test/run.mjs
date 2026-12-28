// 자동 주행으로 끝까지 갈 수 있는지 본다. node test/run.mjs [시작 구간] [시작 시각] [main|alt]
import { build } from '../js/course.js';
import { Sim } from '../js/sim.js';
import { makeBot } from './bot.mjs';
const C = build(), DT = 1 / 120, from = +(process.argv[2] || 0), seed = +(process.argv[3] || 0), sim0 = new Sim(C), bot = makeBot(C);
{ // 한 줄 요약. 같은 곳에서 네 번 죽으면 그만둔다
  const which = process.argv[4], runs = which ? [which === 'alt'] : [false, true];
  for (const alt of runs) { const sim = new Sim(C), die = {}, cps = []; sim.alt = alt; sim.t = seed * 1.37; sim.spawnAt(from); let vmax = 0, stop = '', idle = 0;
    for (let i = 0; i < 120 * 480 && !(sim.done && sim.cart.v < .1) && !stop; i++) { sim.step(DT, i % 4 ? sim.keep : (sim.keep = bot(sim))); vmax = Math.max(vmax, sim.cart.v); idle = Math.abs(sim.cart.v) < .2 ? idle + DT : 0; if (idle > 25) stop = '멈춤'; for (const e of sim.drain()) { if (e.type === 'die') { const k = `${C.zoneAt(sim.cart.prog).id}/${e.cause}@${Math.round(sim.cart.prog / 10) * 10}`; die[k] = (die[k] || 0) + 1; if (die[k] > 3) stop = '포기'; } if (e.type === 'cp') cps.push(sim.time.toFixed(0)); } }
    console.log(seed, alt ? '지름길' : '돌아감', sim.done ? '완주' : stop || '시간 초과', sim.time.toFixed(1) + 's', '죽음', sim.deaths, JSON.stringify(die), 'vmax', vmax.toFixed(0), 'cp', cps.join(' ')); }
}
