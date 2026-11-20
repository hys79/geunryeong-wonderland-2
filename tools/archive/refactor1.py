import re,sys,json
def rd(p):return open(p,encoding='utf-8').read()
def wr(p,s):open(p,'w',encoding='utf-8').write(s)
def sub(p,pairs):
    s=rd(p)
    for a,b in pairs:
        assert s.count(a)==1,(p,a[:70],s.count(a))
        s=s.replace(a,b)
    wr(p,s)

# ---- 현재 공식으로 라운드별 par 표 생성 ----
PAR=[[45]]
for w in range(1,7):
    row=[]
    for r in range(6):
        boss=(r==5) if w!=6 else True
        row.append(round((70+8*r+6*w)*(1.6 if boss else 1)))
    PAR.append(row)

# ================= config.js =================
sub('js/config.js',[("  UNIT_SPEED: 26,       // (임시) 유닛 이동 속도\n};","""  UNIT_SPEED: 26,       // (임시) 유닛 이동 속도

  /* ===== 밸런스 수치 (tools/ 의 시뮬레이션으로 조정. 엑셀 balance_data.xlsx 와 같은 값) ===== */
  UP: { hp: 20, melee: 0.18, ranged: 0.18, aspd: 0.10, energy: 0.25 },   // 베리 강화 1레벨당 증가 (체력 +값 / 공격력·공격속도 +비율 / 에너지 +값)
  BERRY_MELEE: 14, BERRY_RANGED: 8, BERRY_INT: 0.9, BERRY_RANGE: 84,        // 베리 기본 근접·원거리 공격력, 기본 공격 간격(초), 원거리 사거리
  UNIT_LV_STAT: 0.12, UNIT_LV_CD: 0.04,                                       // 꿈 친구 1레벨당 체력·공격력 +12%, 소환 쿨다운 -4%
  PRICE_BERRY: [30, 63, 132, 237, 378, 555],                                  // 베리 강화 가격 (현재 레벨 0→1, 1→2, …, 5→6)
  PRICE_UNIT: [63, 132, 237, 378, 555],                                       // 꿈 친구 강화 가격 (현재 레벨 1→2, …, 5→6)
  PRICE_MUL: { hp: 1, melee: 1, ranged: 1, aspd: 1, energy: 1, bear: 1, cushion: 1, slipper: 1, icepack: 1, squirrel: 1, hotpack: 1, star: 1 },   // 항목별 가격 배율
  WORLD_HP: [1.1, 1.45, 1.75, 2.05, 2.35, 2.65, 2.95],                        // 월드별 적 체력 배율 (인덱스 = 월드). 월드 특수·정예·보스는 데이터에 미리 곱해 도감 = 인게임. 범용 적은 월드 1 기준값에서 (해당 월드 ÷ 월드 1)만큼 런타임 보정
  WORLD_ATK: [1, 1.15, 1.3, 1.45, 1.6, 1.75, 1.9],                            // 월드별 적 공격력 배율
  WORLD_REWARD: [1, 1, 1, 1, 1, 1, 1],                                        // 월드별 처치 보상 배율
  DARK_HP: 1.25, DARK_ATK: 1.15,                                              // 월드 6 어둠 오염 졸개 추가 배율 (보스 제외)
  ICE: { base: 900, perWorld: 150, perRound: 150, boss: 1.6, tutorial: 0.7 }, // 전구 얼음 체력 = (base + perWorld×월드 + perRound×라운드) × 보스 배율 × 튜토리얼 배율
  SPAWN: { base: 7.2, perRound: 0.45, perWorld: 0.3, tutorial: 7.5, boss: 1.5, min: 2.6, waveMin: 1.0, rampT: 700, rampMin: 0.85 },   // 일반 스폰 간격(초)
  WAVE: { first: 30, every: 38, dur: 7, calm: 6, rush: 0.3, breath: 1.6 },   // 웨이브 (몰려옴 중 간격 배율 rush, 직후 숨 돌리기 배율 breath)
  CLEAR_MAX: [30, 60, 90, 120, 150, 180, 210],                                // 월드별 시간 보상(클리어 보상) 최대치
  FIRST_CLEAR: 70,                                                            // 첫 클리어 보너스
  PAR_LIMIT: 3,                                                               // 목표 시간 × 이 값을 넘기면 시간 보상 0
  PAR: @@PAR@@,   // 라운드별 목표 시간(초) [월드][라운드]
};""".replace('@@PAR@@',json.dumps(PAR)))])

# ================= state.js =================
s=rd('js/state.js')
a=s.index("const stat={");b=s.index("/* ---------- 저장")
s=s[:a]+"""const stat={
  berryHpAt:lv=>CFG.BERRY_HP+CFG.UP.hp*lv,
  berryHp:()=>stat.berryHpAt(G.up.hp),
  bedHp:()=>CFG.BED_HP+60*G.up.bed,
  energyRateAt:lv=>CFG.ENERGY_RATE+CFG.UP.energy*lv,
  energyRate:()=>stat.energyRateAt(G.up.energy),
  unitScale:i=>1+CFG.UNIT_LV_STAT*(G.unitLv[i]-1),                       // 유닛 레벨당 체력·공격력 증가
  unitCd:i=>UNITS[i].cd*(1-CFG.UNIT_LV_CD*(G.unitLv[i]-1)),              // 유닛 레벨당 소환 쿨다운 감소
  meleeRange:()=>CFG.BERRY_MELEE_RANGE,
  meleeDmgAt:lv=>Math.round(CFG.BERRY_MELEE*(1+CFG.UP.melee*lv)),
  meleeDmg:()=>stat.meleeDmgAt(G.up.melee),
  rangedRange:()=>CFG.BERRY_RANGE,
  rangedDmgAt:lv=>Math.round(CFG.BERRY_RANGED*(1+CFG.UP.ranged*lv)),
  rangedDmg:()=>stat.rangedDmgAt(G.up.ranged),
  pierce:()=>G.up.ranged,                      // 관통 수 (맞을 때마다 피해 50% 감소)
  atkIntAt:lv=>CFG.BERRY_INT/(1+CFG.UP.aspd*lv),
  atkInt:()=>stat.atkIntAt(G.up.aspd),
};

"""+s[b:]
wr('js/state.js',s)

# ================= data.js =================
sub('js/data.js',[
("const parTime=info=>Math.round((info.w===0?45:70+8*info.r+6*info.w)*(info.boss?1.6:1));\nconst timeRewardMax=info=>30+30*info.w;",
 "const parTime=info=>CFG.PAR[info.w][info.r];\nconst timeRewardMax=info=>CFG.CLEAR_MAX[info.w];"),
("const par=parTime(info),lim=par*3,pct=","const par=parTime(info),lim=par*CFG.PAR_LIMIT,pct="),
("/* 강화 가격(임시): 현재 레벨 → 다음 레벨 */\nconst upPrice=lv=>Math.round(30*(1+lv*lv*0.6)+lv*15);",
 "/* 강화 가격: 현재 레벨 → 다음 레벨. 가격표(CFG.PRICE_*) × 항목별 배율(CFG.PRICE_MUL) */\nconst berryPrice=(id,lv)=>Math.round(CFG.PRICE_BERRY[lv]*(CFG.PRICE_MUL[id]||1));\nconst unitPrice=(i,lv)=>Math.round(CFG.PRICE_UNIT[lv-1]*(CFG.PRICE_MUL[UNITS[i].id]||1));"),
])
s=rd('js/data.js')
a=s.index("/* 스케일링을 데이터에 미리 반영");b=s.index("const ENEMY_BY_ID=")
s=s[:a]+"""/* 스케일링을 데이터에 미리 반영: 도감에 적힌 체력/공격력 = 인게임 실제 값.
   월드 특수/정예/보스 = 자기 월드 기준 (체력 ×CFG.WORLD_HP[월드], 공격력 ×CFG.WORLD_ATK[월드], 처치 보상 ×CFG.WORLD_REWARD[월드]),
   범용 적 = 월드 1 기준 (이후 월드에서는 런타임에 더 강해짐: battle.js enemyScale). 시뮬레이션이 수치를 바꾼 뒤 다시 부를 수 있게 원본값(raw*)을 보관 */
function bakeEnemies(){
  for(const e of ENEMIES){
    if(!e.impl)continue;
    if(e.rawHp==null){e.rawHp=e.hp;e.rawAtk=e.atk;e.rawReward=e.reward}
    const w=e.kind==='generic'?1:e.world;
    e.hp=Math.round(e.rawHp*CFG.WORLD_HP[w]);e.atk=Math.round(e.rawAtk*CFG.WORLD_ATK[w]);e.reward=Math.round(e.rawReward*CFG.WORLD_REWARD[w]);
  }
}
bakeEnemies();
"""+s[b:]
wr('js/data.js',s)

# ================= battle.js =================
sub('js/battle.js',[
("const iceHpFor=info=>Math.round((900+150*info.w+150*info.r)*(info.boss?1.6:1)*(info.w===0?0.7:1));",
 "const iceHpFor=info=>Math.round((CFG.ICE.base+CFG.ICE.perWorld*info.w+CFG.ICE.perRound*info.r)*(info.boss?CFG.ICE.boss:1)*(info.w===0?CFG.ICE.tutorial:1));"),
("const WAVE={first:30,every:38,dur:7,calm:6,rush:0.3,breath:1.6};","const WAVE=CFG.WAVE;"),
("  const ramp=Math.max(0.85,1-B.t/700),base=(info.w===0?7.5:7.2-0.45*info.r-0.3*info.w)*(info.boss?1.5:1)*((WORLD_RATE[info.w]&&WORLD_RATE[info.w][info.r])||1);",
 "  const SP=CFG.SPAWN,ramp=Math.max(SP.rampMin,1-B.t/SP.rampT),base=(info.w===0?SP.tutorial:SP.base-SP.perRound*info.r-SP.perWorld*info.w)*(info.boss?SP.boss:1)*((WORLD_RATE[info.w]&&WORLD_RATE[info.w][info.r])||1);"),
("  B.spawnT=Math.max(W.active>0?1.0:2.6,base*ramp*wm);","  B.spawnT=Math.max(W.active>0?SP.waveMin:SP.min,base*ramp*wm);"),
("  return k==='hp'?(1+0.3*w+0.1)/1.45:(1+0.15*w)/1.15;","  const A=k==='hp'?CFG.WORLD_HP:k==='atk'?CFG.WORLD_ATK:CFG.WORLD_REWARD;\n  return A[w]/A[1];"),
("hs=enemyScale(D,B.info.w,'hp')*((B.info.w===6&&D.kind!=='boss')?1.25:1),as=enemyScale(D,B.info.w,'atk')*((B.info.w===6&&D.kind!=='boss')?1.15:1);",
 "hs=enemyScale(D,B.info.w,'hp')*((B.info.w===6&&D.kind!=='boss')?CFG.DARK_HP:1),as=enemyScale(D,B.info.w,'atk')*((B.info.w===6&&D.kind!=='boss')?CFG.DARK_ATK:1),rs=enemyScale(D,B.info.w,'reward');"),
("hurt:0,reward:D.reward,","hurt:0,reward:D.reward*rs,"),
("rewards.push({label:'첫 클리어 보너스',val:70});","rewards.push({label:'첫 클리어 보너스',val:CFG.FIRST_CLEAR});"),
])

# ================= screens.js =================
sub('js/screens.js',[
("  const c=upPrice(lv);\n  if(G.coins<c){sfx.no();G.shopMsg='꿈조각이 부족해요';return}\n  G.coins-=c;G.up[id]++;","  const c=berryPrice(id,lv);\n  if(G.coins<c){sfx.no();G.shopMsg='꿈조각이 부족해요';return}\n  G.coins-=c;G.up[id]++;"),
("  const c=upPrice(lv);\n  if(G.coins<c){sfx.no();G.shopMsg='꿈조각이 부족해요';return}\n  G.coins-=c;G.unitLv[i]++;","  const c=unitPrice(i,lv);\n  if(G.coins<c){sfx.no();G.shopMsg='꿈조각이 부족해요';return}\n  G.coins-=c;G.unitLv[i]++;"),
("price:upPrice(G.up[u.id]),","price:berryPrice(u.id,G.up[u.id]),"),
("base:1,price:upPrice(lv),","base:1,price:unitPrice(i,lv),"),
])
s=rd('js/screens.js')
a=s.index("function upStats(id,lv){");b=s.index("function upPreview")
s=s[:a]+"""function upStats(id,lv){
  return ({
    hp:()=>`${stat.berryHpAt(lv)}`,
    melee:()=>`${stat.meleeDmgAt(lv)}`,
    ranged:()=>`${stat.rangedDmgAt(lv)} / ${lv}`,
    aspd:()=>`${stat.atkIntAt(lv).toFixed(2)}초`,
    energy:()=>`${stat.energyRateAt(lv).toFixed(2)}/초`,
  })[id]();
}
"""+s[b:]
wr('js/screens.js',s)
print('ok')
