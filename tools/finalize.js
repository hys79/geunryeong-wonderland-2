'use strict';
/* 보정 결과(calib_state.json + unit_patch.js + econ_patch.js)를 적용한 게임 상태에서 최종 수치를 뽑아 final.json 으로 저장 → apply.py 가 게임 파일에 기록 */
const fs = require('fs'), path = require('path');
const createGame = require('./simcore');
const { loadState, patchOf } = require('./calib');
const P = loadState();
const sim = createGame(patchOf(P));
const { CFG, UNITS, ENEMIES, WORLD_RATE } = sim;
const r3 = v => Math.round(v * 1000) / 1000;
const out = {
  units: UNITS.map(u => ({ id: u.id, hp: u.hp, atk: u.atk, cost: u.cost, cd: u.cd })),
  CFG: {
    UP: CFG.UP, PRICE_BERRY: CFG.PRICE_BERRY, PRICE_UNIT: CFG.PRICE_UNIT, PRICE_MUL: CFG.PRICE_MUL,
    WORLD_HP: CFG.WORLD_HP.map(r3), WORLD_ATK: CFG.WORLD_ATK.map(r3), WORLD_REWARD: CFG.WORLD_REWARD.map(r3),
    DARK_HP: CFG.DARK_HP, DARK_ATK: CFG.DARK_ATK, ICE: CFG.ICE, SPAWN: CFG.SPAWN, WAVE: CFG.WAVE,
    CLEAR_MAX: CFG.CLEAR_MAX, FIRST_CLEAR: CFG.FIRST_CLEAR, PAR_LIMIT: CFG.PAR_LIMIT, PAR: CFG.PAR,
    ENERGY_RATE: CFG.ENERGY_RATE, BERRY_HP: CFG.BERRY_HP, BERRY_MELEE: CFG.BERRY_MELEE, BERRY_RANGED: CFG.BERRY_RANGED, BERRY_INT: CFG.BERRY_INT,
    UNIT_LV_STAT: CFG.UNIT_LV_STAT, UNIT_LV_CD: CFG.UNIT_LV_CD, BERRY_REGEN: CFG.BERRY_REGEN, BED_HP: CFG.BED_HP,
  },
  bosses: {},
  rates: {},
};
for (const id of ['b1', 'b2', 'b3', 'b4', 'b5', 's1', 's2', 's3', 's4', 's5', 'b6']) {
  const e = sim.ENEMY_BY_ID[id];
  const o = { rawHp: e.rawHp, rawAtk: e.rawAtk };
  for (const k of ['slam', 'summon', 'bombs']) if (e[k]) o[k] = { every: e[k].every };
  out.bosses[id] = o;
}
out.enemies = {};
for (const e of ENEMIES) if (e.impl && e.kind !== 'boss') { const o = { rawHp: e.rawHp, rawAtk: e.rawAtk }; if (e.summon) o.summon = { every: e.summon.every }; out.enemies[e.id] = o; }
for (const w of Object.keys(WORLD_RATE)) out.rates[w] = WORLD_RATE[w].map(v => Math.round(v * 100) / 100);
fs.writeFileSync(path.join(__dirname, 'final.json'), JSON.stringify(out, null, 1));
console.log('final.json 저장');
