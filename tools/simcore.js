'use strict';
/* 밸런스 시뮬레이션 코어: 게임 코드(config/data/state/battle)를 화면 없이 그대로 불러와 봇으로 라운드를 돌린다.
   사용: const sim = require('./simcore')(patchSrc);  → sim.runRound(...), sim.campaign(...)
   patchSrc = 게임 코드를 불러온 직후, 시뮬레이션 전에 실행할 코드 문자열 (수치 덮어쓰기용) */
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const FILES = ['js/config.js', 'js/data.js', 'js/state.js', 'js/battle.js'];

const HEADER = `
'use strict';
const CANVAS_CTX = new Proxy({}, { get: (t, k) => (k === 'canvas' ? CANVAS : () => CANVAS_CTX), set: () => true });
const CANVAS = { width: 0, height: 0, style: {}, getContext: () => CANVAS_CTX, addEventListener() {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 960, height: 576 }) };
const document = { getElementById: () => CANVAS, createElement: () => CANVAS };
const localStorage = { getItem: () => null, setItem() {} };
const sfx = new Proxy({}, { get: () => () => {} });
`;

module.exports = function createGame(patchSrc) {
  const game = FILES.map(f => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/^'use strict';/, '')).join('\n;\n');
  const bot = fs.readFileSync(path.join(__dirname, 'bot.js'), 'utf8');
  const body = HEADER + game + '\n;\n' + (patchSrc || '') + '\n;\n' + bot + '\n;\nreturn BOT_API;';
  return new Function(body)();
};
