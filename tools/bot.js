/* ===== 밸런스 시뮬레이션용 봇 + 캠페인 러너 (게임 코드와 같은 스코프에서 실행됨) ===== */
const RNG = { f: Math.random };
Math.random = () => RNG.f();
const seedRng = s => { RNG.f = mulberry32(s >>> 0); };
const DT = 1 / 30;

/* ---------- 봇 정책 ---------- */
const POL = {
  // 소환 선호도 (높을수록 자주). crowd: 같은 유닛이 이미 많을수록 점수 감소
  pref: { bear: 1.0, cushion: 0.9, slipper: 1.0, icepack: 0.8, squirrel: 0.8, hotpack: 0.9, star: 1.0 },
  crowd: 0.55,
  waitGap: 14,        // 더 좋은 유닛을 위해 에너지를 모으는 허용 폭
  react: 8,           // 몇 틱마다 판단 (8틱 = 0.27초)
  // 영구 강화 구매 가중치 (높을수록 먼저)
  buy: { hp: 1.0, melee: 0.8, ranged: 0.6, aspd: 0.8, energy: 1.2, bear: 1.2, cushion: 1.0, slipper: 1.0, icepack: 0.8, squirrel: 0.7, hotpack: 0.7, star: 0.9 },
};

/* ---------- 가격 (밸런스 패치 전/후 모두 지원) ---------- */
const priceBerry = (id, lv) => (typeof berryPrice === 'function' ? berryPrice(id, lv) : upPrice(lv));
const priceUnit = (i, lv) => (typeof unitPrice === 'function' ? unitPrice(i, lv) : upPrice(lv));

function botSummon(B, pol) {
  const un = B.units, en = B.enemies;
  const cnt = {};
  for (const u of un) cnt[u.uid] = (cnt[u.uid] || 0) + 1;
  const nearBed = en.some(e => e.x < BED_X + 90);
  const bigThreat = en.some(e => { const k = ENEMY_BY_ID[e.id].kind; return k === 'elite' || k === 'boss'; });
  let cluster = 0;
  for (const a of en) { let n = 0; for (const o of en) if (Math.abs(o.x - a.x) <= 36) n++; if (n > cluster) cluster = n; }
  let bestI = -1, bestS = -1, anyI = -1, anyS = -1;
  for (let i = 0; i < UNITS.length; i++) {
    if (!unitUnlocked(i) || B.cd[i] > 0 || pol.pref[UNITS[i].id] <= 0) continue;
    const U = UNITS[i];
    let s = pol.pref[U.id] / (1 + (cnt[U.id] || 0) * pol.crowd);
    if (U.id === 'hotpack') s *= (cluster >= 3 || bigThreat) ? 2.6 : 0.08;
    else if (U.id === 'star') s *= cluster >= 2 ? 1.7 : 0.7;
    else if (U.id === 'cushion') s *= (cnt.cushion || 0) < 2 ? 1.5 : 0.7;
    else if (U.id === 'icepack') s *= (en.length >= 2 || bigThreat) ? 1.2 : 0.6;
    if (s > anyS) { anyS = s; anyI = i; }
    if (B.energy >= U.cost && s > bestS) { bestS = s; bestI = i; }
  }
  if (bestI < 0) return;
  // 더 좋은 유닛이 곧 살 수 있으면 아껴 둔다 (급하지 않을 때)
  if (anyI >= 0 && anyI !== bestI && anyS > bestS * 1.25 && UNITS[anyI].cost - B.energy <= pol.waitGap && !nearBed && B.energy < 88) return;
  summon(bestI);
}

function botBerry(B) {
  const b = B.berry, en = B.enemies, un = B.units;
  const hpr = b.hp / b.max;
  let fx = BED_X;
  for (const u of un) if (u.kind !== 'bomb' && u.x > fx) fx = u.x;
  let foe = null, fd = 1e9;
  for (const e of en) { const d = e.x - b.x; if (d > -20 && d < fd) { fd = d; foe = e; } }
  // 아군 전선을 뚫고 근령이 쪽으로 새는 적 (사람이라면 베리로 막는다)
  let leaker = null;
  for (const e of en) if (e.x < fx - 24 && e.x < b.x + 30 && (!leaker || e.x < leaker.x)) leaker = e;
  const closeN = en.filter(e => Math.abs(e.x - b.x) < 70).length;
  let target;
  if (hpr < 0.42 && closeN > 0) target = BED_X + 24;                       // 체력이 낮으면 물러남
  else if (leaker) target = Math.max(BED_X + 20, leaker.x + 26);           // 새는 적 차단
  else if (foe) {
    const hold = Math.max(BED_X + 36, fx - 4);                               // 아군 전선 바로 뒤
    target = Math.min(foe.x - 34, hold);
    if (closeN >= 4 || hpr < 0.6) target = Math.min(target, foe.x - 70);   // 위험하면 사거리 밖에서 던지기
  } else target = clamp(fx - 10, BED_X + 40, bulbFront() - 40);
  const dx = target - b.x;
  K.right = dx > 5; K.left = dx < -5;
}

/* ---------- 라운드 1회 ---------- */
function runRound(w, r, opts) {
  opts = opts || {};
  const pol = opts.pol || POL;
  DBG.enabled = false;
  startRound(w, r);
  const B = G.B;
  const maxT = opts.maxT || 480;
  let tick = 0;
  while (!B.over && B.t < maxT) {
    if (tick % pol.react === 0) { botSummon(B, pol); botBerry(B); }
    updateBattle(DT);
    tick++;
    if (opts.log && tick % 150 === 0) {
      const cnt = {}; for (const u of B.units) cnt[u.uid] = (cnt[u.uid] || 0) + 1;
      console.log(`t=${B.t.toFixed(0)} E=${B.energy.toFixed(0)} bed=${B.bed.hp.toFixed(0)} berry=${B.berry.hp.toFixed(0)}@${B.berry.x.toFixed(0)} ice=${(B.ice.hp / B.ice.max * 100).toFixed(0)}% units=${JSON.stringify(cnt)} enemies=${B.enemies.map(e => e.id + '@' + e.x.toFixed(0) + (e.shield > 0 ? 's' : '')).join(' ')}`);
    }
  }
  K.left = K.right = false;
  if (!B.over) finishRound(false);
  const win = B.over === 'win';
  const tc = B.tClear == null ? B.t : B.tClear;
  const info = B.info;
  const res = { w, r, win, t: tc, bed: B.bed.hp / B.bed.max, berry: B.berry.hp / B.berry.max, kills: B.kills, spawnedN: Object.values(B.spawned).reduce((a, c) => a + c, 0), timeout: !B.over };
  const prevCoins = G.coins;
  openResult();
  const R = G.result;
  res.stars = R.stars; res.killCoins = R.rewards[0].val;
  res.clearCoins = win ? R.rewards[1].val : 0;
  res.firstBonus = win && R.rewards[2] ? R.rewards[2].val : 0;
  res.coins = G.coins - prevCoins;
  res.par = parTime(info);
  return res;
}

/* ---------- 상태 세팅 ---------- */
function setState(st) {
  G.coins = 0;
  G.prog = newProg();
  for (const k in G.up) G.up[k] = ((st.up && st.up[k]) || 0) + 1;   // st.up 은 0~6 "강화 단계", 게임 레벨은 1~7
  G.unitLv = UNITS.map((u, i) => (st.unitLv && st.unitLv[i]) || 1);
  // 해금: st.world 이전 월드는 모두 클리어한 것으로 취급
  const uw = st.unlockUpTo == null ? 6 : st.unlockUpTo;
  for (let w = 0; w <= 6; w++) if (w <= uw) G.prog[w][0] = 1;
}

/* ---------- 영구 강화 구매 정책 ---------- */
const BERRY_KEYS = ['hp', 'melee', 'ranged', 'aspd', 'energy'];
function nextPurchase(pol, budget) {
  let best = null, bs = Infinity;
  for (const k of BERRY_KEYS) {
    const lv = G.up[k]; if (lv >= CFG.UP_MAX) continue;
    const p = priceBerry(k, lv); if (p > budget) continue;
    const s = (lv + 1) / pol.buy[k];
    if (s < bs) { bs = s; best = { kind: 'b', k, p }; }
  }
  for (let i = 0; i < UNITS.length; i++) {
    if (!unitUnlocked(i)) continue;
    const lv = G.unitLv[i]; if (lv >= CFG.UP_MAX) continue;
    const p = priceUnit(i, lv); if (p > budget) continue;
    const s = lv / pol.buy[UNITS[i].id];   // 유닛은 Lv1에서 시작하므로 (lv)로 비교
    if (s < bs) { bs = s; best = { kind: 'u', i, p }; }
  }
  return best;
}
function spend(pol) {
  let guard = 0;
  while (guard++ < 200) {
    const n = nextPurchase(pol, G.coins);
    if (!n) break;
    G.coins -= n.p;
    if (n.kind === 'b') G.up[n.k]++; else G.unitLv[n.i]++;
  }
}
/* 아직 못 사는 가장 가까운 목표가 있으면 모으는 중이므로 사지 않음 (정책: 가장 낮은 레벨 항목을 우선하되, 그게 비싸면 기다림은 하지 않음) */

/* ---------- 캠페인: 월드 0-1 → 6-6 순서대로 진행 (재도전 포함) ---------- */
function campaign(seed, opts) {
  opts = opts || {};
  const pol = opts.pol || POL;
  seedRng(seed);
  setState({ up: {}, unitLv: [], unlockUpTo: -1 });
  G.prog = newProg();
  const log = [];
  let totalAttempts = 0;
  for (let w = 0; w <= 6; w++) {
    for (let r = 0; r < WORLDS[w].rounds; r++) {
      let attempts = 0, first = null, stuck = false, coinsIn = 0, killIn = 0;
      const stateBefore = snapshot();
      while (true) {
        attempts++; totalAttempts++;
        const res = runRound(w, r, { pol });
        coinsIn += res.coins; killIn += res.killCoins;
        if (first === null) first = res;
        spend(pol);
        if (res.win) break;
        // 연속 실패 시: 이전 라운드를 파밍해서 코인을 더 번다 (사람이 하는 행동)
        if (attempts % 3 === 0) {
          const pr = r > 0 ? [w, r - 1] : (w > 0 ? [w - 1, WORLDS[w - 1].rounds - 1] : null);
          if (pr) { const f = runRound(pr[0], pr[1], { pol }); coinsIn += f.coins; spend(pol); }
        }
        if (attempts >= (opts.maxAttempts || 14)) { stuck = true; G.prog[w][r] = Math.max(G.prog[w][r], 1); break; }
      }
      log.push({ w, r, attempts, stuck, firstWin: first.win, firstT: first.t, firstStars: first.stars, coinsIn, killIn, before: stateBefore, after: snapshot(), firstRes: first });
    }
  }
  return log;
}
function snapshot() {
  return { up: Object.assign({}, G.up), unitLv: G.unitLv.slice(), coins: G.coins };
}

/* ---------- 고정 상태에서 승률 측정 ---------- */
function winRate(w, r, st, n, seed0, pol) {
  const out = { n, wins: 0, t: 0, bed: 0, berry: 0, kills: 0, killCoins: 0, clearCoins: 0, stars: 0, tWin: 0, par: 0, tl: 0, full: 0, fast: 0 };
  for (let i = 0; i < n; i++) {
    setState(st);
    seedRng(seed0 + i * 7919 + w * 131 + r * 17);
    const res = runRound(w, r, { pol });
    out.t += res.t; out.bed += res.bed; out.berry += res.berry; out.kills += res.kills; out.killCoins += res.killCoins; out.par = res.par;
    if (res.win) { out.wins++; out.tWin += res.t; out.clearCoins += res.clearCoins; out.stars += res.stars; if (res.bed >= 0.999) out.full++; if (res.t <= res.par) out.fast++; }
    if (res.timeout) out.tl++;
  }
  return out;
}

/* 병렬 계산용: 한 상태에서 n번 돌려 압축 결과 배열을 돌려줌 [승, 시간, 근령이, 베리, 킬, 킬코인, 클리어코인, 별, 타임아웃, par] */
function batch(w, r, st, n, seed0, pol) {
  const out = [];
  for (let i = 0; i < n; i++) {
    setState(st);
    seedRng(seed0 + i * 7919 + w * 131 + r * 17);
    const res = runRound(w, r, { pol: pol || POL });
    out.push([res.win ? 1 : 0, +res.t.toFixed(1), +res.bed.toFixed(3), +res.berry.toFixed(3), res.kills, res.killCoins, res.clearCoins, res.stars, res.timeout ? 1 : 0, res.par]);
  }
  return out;
}

const BOT_API = { G, CFG, UNITS, ENEMIES, ENEMY_BY_ID, WORLDS, WORLD_RATE, WORLD_RULES, WORLD_ELITE, ROUND_POOLS, POL, runRound, setState, campaign, winRate, batch, snapshot, seedRng, priceBerry, priceUnit, spend, nextPurchase };
