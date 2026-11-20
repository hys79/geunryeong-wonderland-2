'use strict';
/* 경제 보정: 기준 상태(ref.js)에서 "누적 수입 = 누적 강화 비용"이 되도록 월드별 시간 보상 최대치(CLEAR_MAX)를 푼다.
   입력: evalref_raw.json (evalref.js 결과), 가격 배율(price_mul.json, 없으면 전부 1), par 표(par.json, 없으면 시뮬레이션 중앙값×0.9)
   사용: node econ.js [Nmax] [p]  → econ.json */
const fs = require('fs'), path = require('path');
const createGame = require('./simcore'), refStates = require('./ref');
const T = f => path.join(__dirname, f);
const Nmax = +process.argv[2] || 58, pexp = +process.argv[3] || 0.9;
const base = createGame(fs.readFileSync(T('unit_patch.js'), 'utf8'));
const { CFG, UNITS } = base;
const refs = refStates(base, { Nmax, p: pexp });
const raw = JSON.parse(fs.readFileSync(T('evalref_raw.json'), 'utf8'));
const mulFile = T('price_mul.json');
const MUL = fs.existsSync(mulFile) ? JSON.parse(fs.readFileSync(mulFile, 'utf8')) : {};
const mul = id => MUL[id] || 1;
const PB = CFG.PRICE_BERRY, PU = CFG.PRICE_UNIT;

// 1) 기준 상태의 누적 강화 비용 C(k): ref.js 가 만든 구매 순서를 다시 따라가며 가격을 더한다 (레벨 변화 = 구매 1회)
function costs() {
  const up = { hp: 0, melee: 0, ranged: 0, aspd: 0, energy: 0 }, ul = UNITS.map(() => 1);
  let c = 0; const out = [];
  for (const x of refs) {
    for (const b of Object.keys(up)) while (up[b] < x.up[b]) { c += Math.round(PB[up[b]] * mul(b)); up[b]++; }
    UNITS.forEach((u, i) => { while (ul[i] < x.unitLv[i]) { c += Math.round(PU[ul[i] - 1] * mul(u.id)); ul[i]++; } });
    out.push(c);
  }
  return out;
}
const C = costs();

// 2) par: 파일이 있으면 사용, 없으면 승리 시간 중앙값 × 0.9 (5초 단위)
const med = a => { a = a.slice().sort((x, y) => x - y); return a.length ? a[Math.floor(a.length / 2)] : 0; };
const PAR_Q = +process.argv[4] || 0.3;   // 목표 시간 = 승리 시간의 하위 30% 지점 (기준 상태에서 별 3 조건 달성률 약 30%)
const quant = (a, q) => { a = a.slice().sort((x, y) => x - y); return a.length ? a[Math.min(a.length - 1, Math.floor(a.length * q))] : 0; };
const parFile = T('par.json');
let PAR = fs.existsSync(parFile) ? JSON.parse(fs.readFileSync(parFile, 'utf8')) : null;
if (!PAR) {
  PAR = CFG.PAR.map(a => a.slice());
  for (const x of raw) { const wins = x.runs.filter(q => q[0] === 1); if (wins.length >= 5) PAR[x.w][x.r] = Math.max(20, Math.round(quant(wins.map(q => q[1]), PAR_Q) / 5) * 5); }
}

// par 평활화: 비 보스 라운드(0~4)는 이웃 라운드와 [0.25, 0.5, 0.25]로 섞어 들쭉날쭉함을 줄이고 5초 단위로 반올림
for (let w = 1; w <= 5; w++) {
  const a = PAR[w].slice(0, 5);
  for (let r = 0; r < 5; r++) { const l = a[Math.max(0, r - 1)], c = a[r], rr = a[Math.min(4, r + 1)]; PAR[w][r] = Math.max(20, Math.round((0.25 * l + 0.5 * c + 0.25 * rr) / 5) * 5); }
}
// 3) 라운드별 기대 수입 구성요소
const rows = raw.map(x => {
  const n = x.runs.length, wins = x.runs.filter(q => q[0] === 1);
  const p = Math.max(0.1, wins.length / n), att = Math.min(6, 1 / p);
  const kc = x.runs.reduce((s, q) => s + q[5], 0) / n;
  const par = PAR[x.w][x.r], lim = par * CFG.PAR_LIMIT;
  const pct = wins.length ? wins.reduce((s, q) => s + Math.max(0, Math.min(1, (lim - q[1]) / (lim - par))), 0) / wins.length : 0;
  return { k: x.k, w: x.w, r: x.r, p, att, kc, pct, par, medT: med(wins.map(q => q[1])), kill: att * kc };
});

// 4) 보상 곡선 풀이: 처치 보상 배율 WR[w] = a + b·(w−1), 시간 보상 최대 CM[w] = c + d·w, 첫 클리어 = f
//    기준 누적 비용 C(k) 와 누적 수입 I(k) 의 상대 오차 최소화 (경계 있는 최소제곱, 좌표 하강). 곡선이 단순해 월드 사이가 매끄럽다.
const baseK = rows.map(x => x.att * x.kc), basePct = rows.map(x => x.pct), W_ = rows.map(x => x.w);
const model = x => {   // x = [a, b, c, d, f] → 라운드별 수입 / 누적 수입(cum[k] = k번째 라운드 시작 시점)
  const inc = rows.map((r, j) => baseK[j] * (x[0] + x[1] * Math.max(0, W_[j] - 1)) + (x[2] + x[3] * W_[j]) * basePct[j] + x[4]);
  const cum = []; let t = 0; for (let j = 0; j < inc.length; j++) { cum.push(t); t += inc[j]; }
  return { inc, cum };
};
const loss = x => { const m = model(x); let s = 0; for (let k = 1; k < rows.length; k++) { const e = (m.cum[k] - C[k]) / (C[k] + 300); s += e * e; } return s; };
const LO = [0.5, 0, 10, 0, 40], HI = [4, 3, 300, 120, 100];
let X = [1, 0.3, 40, 25, 60];
for (let it = 0; it < 4000; it++) {
  for (let i = 0; i < 5; i++) {
    const step = [0.02, 0.01, 1, 0.5, 1][i] * (it < 2000 ? 4 : 1);
    for (const d of [step, -step]) { const y = X.slice(); y[i] = Math.min(HI[i], Math.max(LO[i], y[i] + d)); if (loss(y) < loss(X)) X = y; }
  }
}
const WR = [0, 1, 2, 3, 4, 5, 6].map(w => Math.round((X[0] + X[1] * Math.max(0, w - 1)) * 100) / 100); WR[0] = WR[1];
const CM = [0, 1, 2, 3, 4, 5, 6].map(w => Math.round(X[2] + X[3] * w));
const FIRST = Math.round(X[4] / 5) * 5;
const m = model([WR[1], (WR[6] - WR[1]) / 5, CM[0], (CM[6] - CM[0]) / 6, FIRST]);
let income = 0;
rows.forEach((x, j) => { x.income = m.inc[j]; income += x.income; x.cum = income; x.clear = CM[x.w] * x.pct; x.kill = x.att * x.kc * WR[x.w]; x.cost = C[x.k]; });
const out = { Nmax, p: pexp, steps: refs.map(x => x.steps), WR, CM, FIRST, PAR, rows, totalCost: C[C.length - 1] };
fs.writeFileSync(T('econ.json'), JSON.stringify(out));
console.log('킬 보상 배율 WORLD_REWARD:', JSON.stringify(WR), ' 시간 보상 최대 CLEAR_MAX:', JSON.stringify(CM), ' 첫 클리어:', FIRST, ' 손실', loss(X).toExponential(2));
console.log('라운드  승률  시도  킬코인/시도  시간보상%  par  기대수입   누적수입  기준비용  차이');
for (const x of rows) console.log(`${(x.w + '-' + (x.r + 1)).padEnd(5)} ${(x.p * 100).toFixed(0).padStart(4)}% ${x.att.toFixed(2).padStart(5)} ${x.kc.toFixed(0).padStart(8)} ${(x.pct * 100).toFixed(0).padStart(9)}% ${String(x.par).padStart(4)} ${x.income.toFixed(0).padStart(9)} ${x.cum.toFixed(0).padStart(9)} ${x.cost.toFixed(0).padStart(8)} ${(x.cum - x.cost).toFixed(0).padStart(6)}`);
const byW = {}; rows.forEach(x => { const d = byW[x.w] || (byW[x.w] = { n: 0, i: 0, k: 0, t: 0 }); d.n++; d.i += x.income; d.k += x.kill; d.t += x.clear; });
console.log('월드별 라운드당 기대 수입:', Object.entries(byW).map(([w, d]) => `${w}:${(d.i / d.n).toFixed(0)}(킬 ${(d.k / d.n).toFixed(0)}/시간 ${(d.t / d.n).toFixed(0)})`).join('  '));
// 5) econ_patch.js: 보정된 보상/가격/목표 시간을 게임 상태에 덮어쓰는 코드 (finalize.js 가 사용)
const patch = 'CFG.CLEAR_MAX=' + JSON.stringify(CM) + ';CFG.WORLD_REWARD=' + JSON.stringify(WR) + ';CFG.FIRST_CLEAR=' + FIRST + ';CFG.PAR=' + JSON.stringify(PAR) + ';Object.assign(CFG.PRICE_MUL,' + JSON.stringify(MUL) + ');bakeEnemies();';
fs.writeFileSync(T('econ_patch.js'), patch);
