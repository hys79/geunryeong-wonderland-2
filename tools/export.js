'use strict';
/* 현재 게임 파일(config/data/state)에서 엑셀 생성에 필요한 모든 수치를 JSON 으로 내보낸다 → export.json
   (이전 값은 scratchpad 의 old.json 또는 git 이전 커밋에서 따로 추출) */
const fs = require('fs'), path = require('path');
const createGame = require('./simcore');
const sim = createGame('');
const { CFG, UNITS, ENEMIES, WORLDS } = sim;
// 데이터 파일에만 있는 표(WORLD_RULES 등)는 simcore 가 노출하지 않으므로 별도 평가
const ROOT = path.join(__dirname, '..');
const src = fs.readFileSync(path.join(ROOT, 'js/config.js'), 'utf8') + '\n' + fs.readFileSync(path.join(ROOT, 'js/data.js'), 'utf8') +
  '\n;process.stdout.write(JSON.stringify({CFG,UNITS,ENEMIES,WORLDS,WORLD_RULES,WORLD_ELITE,ROUND_POOLS,WORLD_RATE}));';
const tmp = path.join(__dirname, '_export_tmp.js');
fs.writeFileSync(tmp, src);
const out = require('child_process').execFileSync(process.execPath, [tmp], { maxBuffer: 1 << 26 }).toString();
fs.unlinkSync(tmp);
fs.writeFileSync(path.join(__dirname, 'export.json'), out);
console.log('export.json', out.length, 'bytes');
