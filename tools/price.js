'use strict';
/* 한계 가치(value.json) + 설계 기대(prior)를 섞어 항목별 가격 배율을 정한다 → price_mul.json
   가치 점수 S = 승률 변화(%p) + 0.3 × 시간 단축(%) ; 항목별 평균 후, 전체 평균 대비 비율의 0.6제곱을 시뮬 배율로,
   설계 기대(prior)와 5:5 로 섞어 0.05 단위로 반올림, 가중 평균이 1이 되도록 정규화. */
const fs = require('fs'), path = require('path');
const V = JSON.parse(fs.readFileSync(path.join(__dirname, 'value.json'), 'utf8'));
const PRIOR = { hp: 1.0, melee: 1.0, ranged: 0.9, aspd: 1.1, energy: 1.4, bear: 0.8, cushion: 0.9, slipper: 1.1, icepack: 1.0, squirrel: 0.9, hotpack: 1.0, star: 1.2 };
const agg = {};
for (const row of V) for (const [k, it] of Object.entries(row.items)) {
  const s = it.dWr * 100 + 0.3 * (-it.dT * 100);
  (agg[k] = agg[k] || []).push(s);
}
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
const val = {}; for (const k in agg) val[k] = Math.max(0.3, mean(agg[k]));
const all = mean(Object.values(val));
const sim = {}; for (const k in val) sim[k] = Math.min(1.8, Math.max(0.6, Math.pow(val[k] / all, 0.6)));
let mul = {}; for (const k in PRIOR) mul[k] = 0.5 * PRIOR[k] + 0.5 * (sim[k] != null ? sim[k] : PRIOR[k]);
const avg = mean(Object.values(mul));
for (const k in mul) mul[k] = Math.round(mul[k] / avg / 0.05) * 0.05;
for (const k in mul) mul[k] = +mul[k].toFixed(2);
console.log('항목     한계가치  시뮬배율  prior  최종');
for (const k in PRIOR) console.log(k.padEnd(9), (val[k] != null ? val[k].toFixed(1) : '-').padStart(7), (sim[k] != null ? sim[k].toFixed(2) : '-').padStart(9), PRIOR[k].toFixed(2).padStart(6), mul[k].toFixed(2).padStart(6));
fs.writeFileSync(path.join(__dirname, 'price_mul.json'), JSON.stringify(mul));
