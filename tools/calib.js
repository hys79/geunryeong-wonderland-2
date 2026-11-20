'use strict';
/* 난이도 자동 보정: 기준 업그레이드 상태(ref.js)에서 봇의 승률이 목표 곡선이 되도록
   월드 배율 g[w] → 라운드별 스폰 간격 배율 rate[w-r] → 보스 배율 boss[id] 를 이분 탐색한다.
   사용: node calib.js [단계 A,B,C] [반복] [n]   (결과는 calib_state.json 에 저장/이어서 진행) */
const fs = require('fs'), path = require('path');
const createGame = require('./simcore');
const makePool = require('./pool');
const refStates = require('./ref');

const STATE_FILE = path.join(__dirname, 'calib_state.json');
const rdf = f => (fs.existsSync(path.join(__dirname, f)) ? fs.readFileSync(path.join(__dirname, f), 'utf8') : '');
const BASE_PATCH = rdf('unit_patch.js') + ';\n' + (process.env.NOECON ? '' : rdf('econ_patch.js'));   // NOECON=1: 보상·가격·목표 시간 보정 없이(경제 풀이용 측정)

const TARGET = (w, r, boss) => {
  if (w === 6) return [0.66, 0.62, 0.60, 0.57, 0.54, 0.48][r];
  if (boss) return 0.62;
  return [0.92, 0.90, 0.86, 0.80, 0.74][r];
};
const BOSS_ID = (w, r) => (w === 6 ? (r === 5 ? 'b6' : 's' + (r + 1)) : 'b' + w);

function loadState() {
  if (fs.existsSync(STATE_FILE)) return JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
  return { g: [1, 1, 1, 1, 1, 1, 1], rate: {}, boss: {}, ice: 1 };
}
function saveState(P) { fs.writeFileSync(STATE_FILE, JSON.stringify(P, null, 1)); }

function patchOf(P) {
  let s = BASE_PATCH + '\n';
  if (P.ice && P.ice !== 1) s += `for(const k of ['base','perWorld','perRound'])CFG.ICE[k]=Math.round(CFG.ICE[k]*${P.ice});
`;
  s += `const __g=${JSON.stringify(P.g)};for(let w=1;w<=6;w++){CFG.WORLD_HP[w]*=__g[w];CFG.WORLD_ATK[w]*=Math.sqrt(__g[w]);}\n`;
  for (const [id, m] of Object.entries(P.boss)) {
    const q = Math.sqrt(m);   // 보스 배율 m: 체력 ×m(bossHp 가 있으면 그 값), 공격력 ×√m, 소환·내려찍기·폭탄 주기 ÷√m (강할수록 더 자주)
    const hm = (P.bossHp && P.bossHp[id] != null) ? P.bossHp[id] : m;
    s += `{const D=ENEMY_BY_ID.${id};D.rawHp=Math.round(D.rawHp*${hm});D.rawAtk=Math.round(D.rawAtk*${q});for(const k of ['summon','slam','bombs'])if(D[k])D[k].every=Math.round(D[k].every/${q}*10)/10;}\n`;
  }
  s += 'bakeEnemies();\n';
  for (const [k, v] of Object.entries(P.rate)) { const [w, r] = k.split('-').map(Number); s += `WORLD_RATE[${w}]=WORLD_RATE[${w}]||[1,1,1,1,1,1];WORLD_RATE[${w}][${r}]=${v};\n`; }
  return s;
}

module.exports = { TARGET, BOSS_ID, loadState, saveState, patchOf };

if (require.main === module) (async () => {
  const stages = (process.argv[2] || 'ABC').split('');
  const iters = +process.argv[3] || 7;
  const N = +process.argv[4] || 48;
  const pool = makePool();
  const base = createGame(BASE_PATCH);
  const refs = refStates(base);
  const P = loadState();
  const evalRounds = async (list, Pn) => {   // list: [{w,r}] → win rate
    const patch = patchOf(Pn);
    const res = await Promise.all(list.map(x => pool.run({ patch, w: x.w, r: x.r, st: refs.find(q => q.w === x.w && q.r === x.r), n: N, seed: 500 + x.w * 10 + x.r })));
    return res.map(a => a.reduce((s, q) => s + q[0], 0) / a.length);
  };
  const isBoss = (w, r) => w === 6 || r === 5;
  const bisect = async (items, getVal, setVal, lo0, hi0, label) => {
    // items: [{key, list:[{w,r}], target}] — 값이 클수록 쉬워진다고 가정 (g는 반대 → 호출측에서 부호 처리)
    let lo = items.map(() => lo0), hi = items.map(() => hi0);
    for (let it = 0; it < iters; it++) {
      const mids = items.map((_, i) => Math.sqrt(lo[i] * hi[i]));
      const Pn = JSON.parse(JSON.stringify(P));
      items.forEach((x, i) => setVal(Pn, x, mids[i]));
      // 모든 아이템의 라운드를 한 번에 평가
      const all = []; items.forEach((x, i) => x.list.forEach(l => all.push({ i, w: l.w, r: l.r })));
      const wr = await evalRounds(all, Pn);
      const sum = items.map(() => 0), cnt = items.map(() => 0), tgt = items.map(() => 0);
      all.forEach((a, j) => { sum[a.i] += wr[j]; cnt[a.i]++; tgt[a.i] += TARGET(a.w, a.r, isBoss(a.w, a.r)); });
      items.forEach((x, i) => { const m = sum[i] / cnt[i], t = tgt[i] / cnt[i]; if (m > t) lo[i] = mids[i]; else hi[i] = mids[i]; });   // 쉬우면(승률↑) 어렵게 → 값을 낮춘다는 규약
      process.stdout.write(`\r${label} 반복 ${it + 1}/${iters}`);
    }
    process.stdout.write('\n');
    items.forEach((x, i) => setVal(P, x, Math.sqrt(lo[i] * hi[i])));
  };
  // 규약: 값(v)이 클수록 "더 어렵다"로 맞추면 승률↑일 때 값을 올려야 하므로 아래에서 lo/hi 해석을 반대로 쓰지 않도록,
  // setVal 에서 어려움 = v 로 정의하고, 승률이 목표보다 높으면 lo=mid (더 어렵게) 로 간다.
  if (stages.includes('I')) {   // 얼음 체력 배율: 비 보스 라운드의 승리 시간 중앙값 평균이 목표(기본 90초)가 되도록
    const TT = +process.argv[5] || 90;
    const list = []; for (let w = 1; w <= 5; w++) for (let r = 0; r < 5; r++) list.push({ w, r });
    let lo = 0.6, hi = 6;
    const med = a => { a = a.slice().sort((x, y) => x - y); return a.length ? a[Math.floor(a.length / 2)] : 0; };
    for (let it = 0; it < iters; it++) {
      const mid = Math.sqrt(lo * hi), Pn = JSON.parse(JSON.stringify(P)); Pn.ice = +mid.toFixed(3);
      const patch = patchOf(Pn);
      const res = await Promise.all(list.map(x => pool.run({ patch, w: x.w, r: x.r, st: refs.find(q => q.w === x.w && q.r === x.r), n: N, seed: 700 + x.w * 10 + x.r })));
      const meds = res.map(a => med(a.filter(q => q[0] === 1).map(q => q[1])));
      const m = meds.reduce((s, v) => s + v, 0) / meds.length;
      if (m < TT) lo = mid; else hi = mid;
      process.stdout.write(`\r얼음 배율 반복 ${it + 1}/${iters}  배율 ${mid.toFixed(2)} → 평균 중앙값 ${m.toFixed(0)}s`);
    }
    process.stdout.write('\n');
    P.ice = +Math.sqrt(lo * hi).toFixed(3);
    console.log('ice =', P.ice);
  }
  if (stages.includes('A')) {
    const items = []; for (let w = 1; w <= 5; w++) items.push({ w, list: [0, 1, 2, 3, 4].map(r => ({ w, r })) });
    await bisect(items, null, (Pn, x, v) => { Pn.g[x.w] = v; }, 0.25, 4, '월드 배율');
    console.log('g =', P.g.map(v => +v.toFixed(3)).join(' '));
  }
  if (stages.includes('B')) {
    const items = [];
    for (let w = 1; w <= 5; w++) for (let r = 0; r < 5; r++) items.push({ w, r, list: [{ w, r }] });
    // 어려움 v = 1/rate  (간격 배율이 작을수록 어려움)
    await bisect(items, null, (Pn, x, v) => { Pn.rate[x.w + '-' + x.r] = +(1 / v).toFixed(3); }, 0.4, 2.6, '라운드 스폰');
  }
  if (stages.includes('C')) {
    delete P.bossHp; P.boss = {};
    for (let w = 1; w <= 5; w++) delete P.rate[w + '-5'];
    for (let r = 0; r < 6; r++) delete P.rate['6-' + r];   // 보스 라운드의 스폰 배율은 1에서 시작
    const items = [];
    for (let w = 1; w <= 5; w++) items.push({ w, r: 5, list: [{ w, r: 5 }], id: BOSS_ID(w, 5) });
    for (let r = 0; r < 6; r++) items.push({ w: 6, r, list: [{ w: 6, r }], id: BOSS_ID(6, r) });
    const baseM = {}; for (const x of items) baseM[x.id] = (P.boss[x.id] || 1);
    await bisect(items, null, (Pn, x, v) => { Pn.boss[x.id] = +v.toFixed(3); }, 0.1, 3, '보스 배율');
  }
  if (stages.includes('H')) {   // 보스 체력 정리: 월드가 올라갈수록 커지는 추세선(최소 기울기 보장), 그림자 보스는 원본의 1.2배 이상, 그림자 베리는 그림자 보스 최대의 1.3배
    const sim = createGame(patchOf(P));
    const ids = ['b1', 'b2', 'b3', 'b4', 'b5'], sid = ['s1', 's2', 's3', 's4', 's5'];
    const cur = id => sim.ENEMY_BY_ID[id].hp;
    const lin = ys => {
      const n = ys.length, mx = (n - 1) / 2, my = ys.reduce((a, c) => a + c, 0) / n;
      let sxy = 0, sxx = 0; ys.forEach((y, i) => { sxy += (i - mx) * (y - my); sxx += (i - mx) * (i - mx); });
      let bb = sxy / sxx; if (bb < 0.08 * my) bb = 0.08 * my;
      const aa = my - bb * mx; return ys.map((_, i) => aa + bb * i);
    };
    const b = lin(ids.map(cur));
    let s = lin(sid.map(cur)); s = s.map((x, i) => Math.max(x, 1.2 * b[i]));
    const raw = id => base.ENEMY_BY_ID[id].rawHp * base.CFG.WORLD_HP[base.ENEMY_BY_ID[id].world];   // 보정 전 원본 체력 × 월드 배율
    P.bossHp = {};
    ids.forEach((id, i) => { P.bossHp[id] = +(b[i] / raw(id)).toFixed(3); });
    sid.forEach((id, i) => { P.bossHp[id] = +(s[i] / raw(id)).toFixed(3); });
    P.bossHp.b6 = +(1.3 * Math.max(...s) / raw('b6')).toFixed(3);
    console.log('보스 체력(정리 후):', [...ids, ...sid, 'b6'].map(id => id + ' ' + Math.round(P.bossHp[id] * raw(id))).join(', '));
  }
  if (stages.includes('E')) {   // 보스 체력은 고정, "쉬움 정도" v 하나로 보스 공격력·기술 주기(μ=v)와 일반 적 스폰(간격 ×1/√v)을 함께 보정
    const items = [];
    for (let w = 1; w <= 5; w++) items.push({ w, r: 5, list: [{ w, r: 5 }], id: BOSS_ID(w, 5) });
    for (let r = 0; r < 6; r++) items.push({ w: 6, r, list: [{ w: 6, r }], id: BOSS_ID(6, r) });
    await bisect(items, null, (Pn, x, v) => { Pn.boss[x.id] = +v.toFixed(3); Pn.rate[x.w + '-' + x.r] = +(1 / Math.sqrt(v)).toFixed(3); }, 0.12, 3, '보스 라운드 강도');
  }
  saveState(P);
  console.log(JSON.stringify(P));
  pool.close();
})();
