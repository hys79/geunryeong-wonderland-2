'use strict';
/* 강화 항목별 한계 가치: 기준 상태에서 항목 하나만 +2레벨 했을 때 승률/클리어 시간 변화 (같은 시드로 쌍비교)
   사용: node value.js [n] [plus] → value.json */
const fs = require('fs');
const createGame = require('./simcore'), makePool = require('./pool'), refStates = require('./ref');
const { loadState, patchOf } = require('./calib');
(async () => {
  const N = +process.argv[2] || 160, PLUS = +process.argv[3] || 2;
  const P = loadState(), patch = patchOf(P);
  const base = createGame(fs.readFileSync(__dirname + '/unit_patch.js', 'utf8'));
  const refs = refStates(base), pool = makePool();
  const UN = base.UNITS, BK = ['hp', 'melee', 'ranged', 'aspd', 'energy'];
  const rounds = [[1, 3], [2, 3], [3, 3], [4, 3], [5, 3], [6, 0]];   // 비 보스 + 가호 없는 라운드 위주 (월드 6은 보스전)
  const out = [];
  for (const [w, r] of rounds) {
    const ref = refs.find(x => x.w === w && x.r === r);
    const variants = [{ name: 'base', st: ref }];
    for (const b of BK) if (ref.up[b] < 6) { const st = JSON.parse(JSON.stringify(ref)); st.up[b] = Math.min(6, st.up[b] + PLUS); variants.push({ name: b, st }); }
    UN.forEach((u, i) => {
      const avail = u.unlock < w || (u.unlock === w && r >= 1);
      if (!avail || ref.unitLv[i] >= 7) return;
      const st = JSON.parse(JSON.stringify(ref)); st.unitLv[i] = Math.min(7, st.unitLv[i] + PLUS); variants.push({ name: u.id, st });
    });
    const res = await Promise.all(variants.map(v => pool.run({ patch, w, r, st: v.st, n: N, seed: 31000 + w * 10 + r })));
    const med = a => { a = a.slice().sort((x, y) => x - y); return a.length ? a[Math.floor(a.length / 2)] : 0; };
    const stat = a => { const wins = a.filter(q => q[0] === 1); return { wr: wins.length / a.length, t: med(wins.map(q => q[1])), kc: a.reduce((s, q) => s + q[5], 0) / a.length }; };
    const b0 = stat(res[0]);
    const row = { w, r, base: b0, items: {} };
    variants.slice(1).forEach((v, i) => { const s = stat(res[i + 1]); row.items[v.name] = { dWr: s.wr - b0.wr, dT: b0.t ? (s.t - b0.t) / b0.t : 0, wr: s.wr, t: s.t }; });
    out.push(row);
    console.log(`${w}-${r + 1} 기준 승률 ${(b0.wr * 100).toFixed(0)}% t ${b0.t.toFixed(0)}s | ` + Object.entries(row.items).map(([k, v]) => `${k} ${v.dWr >= 0 ? '+' : ''}${(v.dWr * 100).toFixed(0)}%/${(v.dT * 100).toFixed(0)}%t`).join('  '));
  }
  fs.writeFileSync(__dirname + '/value.json', JSON.stringify(out));
  pool.close();
})();
