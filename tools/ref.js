'use strict';
/* 기준 업그레이드 상태: 라운드 순서대로 "그때쯤 갖고 있을 법한" 강화 단계 (정책 순서대로 N단계 구매한 상태) */
module.exports = function refStates(sim, opt) {
  opt = opt || {};
  const { UNITS, WORLDS, POL, CFG } = sim;
  const Nmax = opt.Nmax || 64, p = opt.p || 0.9;
  const BK = ['hp', 'melee', 'ranged', 'aspd', 'energy'];
  const up = { hp: 0, melee: 0, ranged: 0, aspd: 0, energy: 0 }, ulv = UNITS.map(() => 1);
  const out = []; let k = 0, steps = 0;
  const total = WORLDS.reduce((a, w) => a + w.rounds, 0);
  for (let w = 0; w < WORLDS.length; w++) for (let r = 0; r < WORLDS[w].rounds; r++) {
    const target = opt.steps ? opt.steps(k, w, r) : Math.round(Nmax * Math.pow(k / (total - 1), p));
    const gain = {};   // 한 라운드에 같은 항목을 너무 많이 올리지 않음 (새 친구가 합류하자마자 높은 레벨이 되는 것 방지)
    const CAP = opt.cap || 2;
    while (steps < target) {
      let best = null, bs = 1e9;
      for (const b of BK) if (up[b] < CFG.UP_MAX - 1 && (gain[b] || 0) < CAP) { const s = (up[b] + 1) / POL.buy[b]; if (s < bs) { bs = s; best = { b }; } }
      UNITS.forEach((u, i) => {
        const avail = u.unlock < w || (u.unlock === w && r >= 1);
        if (!avail || ulv[i] >= CFG.UP_MAX || (gain[u.id] || 0) >= CAP) return;
        const s = ulv[i] / POL.buy[u.id]; if (s < bs) { bs = s; best = { i }; }
      });
      if (!best) break;
      if (best.b) { up[best.b]++; gain[best.b] = (gain[best.b] || 0) + 1; } else { ulv[best.i]++; gain[UNITS[best.i].id] = (gain[UNITS[best.i].id] || 0) + 1; }
      steps++;
    }
    out.push({ k, w, r, steps, up: Object.assign({}, up), unitLv: ulv.slice(), unlockUpTo: r === 0 ? w - 1 : w });
    k++;
  }
  return out;
};
