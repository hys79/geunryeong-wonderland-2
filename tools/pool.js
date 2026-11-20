'use strict';
/* 병렬 시뮬레이션 풀 (worker_threads). 사용: const pool=require('./pool')(); await pool.run({patch,w,r,st,n,seed,pol}); pool.close() */
const { Worker, isMainThread, parentPort } = require('worker_threads');
const os = require('os');
if (isMainThread) {
  module.exports = function makePool(n) {
    n = n || Math.max(1, os.cpus().length - 1);
    const workers = [], queue = [], pending = new Map();
    let id = 0;
    const next = () => {
      while (queue.length) {
        const w = workers.find(x => x.idle);
        if (!w) return;
        const t = queue.shift(); w.idle = false; w.postMessage(t);
      }
    };
    for (let i = 0; i < n; i++) {
      const w = new Worker(__filename); w.idle = true;
      w.on('message', m => { pending.get(m.id)(m.res); pending.delete(m.id); w.idle = true; next(); });
      workers.push(w);
    }
    return {
      run: task => new Promise(res => { const tid = id++; pending.set(tid, res); queue.push(Object.assign({ id: tid }, task)); next(); }),
      close: () => workers.forEach(w => w.terminate()),
    };
  };
} else {
  const createGame = require('./simcore');
  const cache = new Map();
  parentPort.on('message', t => {
    const key = t.patch || '';
    let sim = cache.get(key);
    if (!sim) { if (cache.size > 30) cache.clear(); sim = createGame(key); cache.set(key, sim); }
    parentPort.postMessage({ id: t.id, res: sim.batch(t.w, t.r, t.st, t.n, t.seed, t.pol) });
  });
}
