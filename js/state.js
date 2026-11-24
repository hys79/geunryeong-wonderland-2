'use strict';
/* 캔버스, 게임 상태, 저장/불러오기 */

const cv=document.getElementById('c'), mg=cv.getContext('2d');
const wc=document.createElement('canvas'); wc.width=VW; wc.height=VH;   // 도트 월드(240x144) → 화면에 4배로 확대
const wg=wc.getContext('2d');
const spr=document.createElement('canvas'); spr.width=48; spr.height=24;  // 메뉴 장면용 작은 캔버스
const sg=spr.getContext('2d');

const AUD={music:0.5,sfx:0.5,musicMuted:false,sfxMuted:false};

/* G.prog[월드][라운드] = 별 개수(0 = 미클리어) */
const newProg=()=>WORLDS.map(w=>new Array(w.rounds).fill(0));
const G={
  state:'title', time:0, ui:1,
  coins:0,                                   // 꿈조각 (영구 재화)
  prog:newProg(),
  up:{hp:1,weapon:1,aspd:1,energy:1,skill:1,bed:1},   // 베리 강화 레벨 1~7 (bed = 근령이 체력, 현재 업그레이드 화면에는 없음)
  unitLv:UNITS.map(()=>1),                   // 유닛 레벨 (1~6)
  selWorld:0, selRound:0,                    // 레벨 선택 화면 / 현재 라운드
  sc:{},                                     // 이미 본 컷신 id
  shopTab:0, seen:{}, codexTab:0, codexSel:[0,0], shopSel:[0,0], shopFrom:'title', shopMsg:'',
  B:null, result:null,                       // 전투 상태 / 결과
};
const K={left:false,right:false};

/* 능력치 계산 (레벨당 증가율은 임시값) */
const stat={
  berryHpAt:lv=>CFG.BERRY_HP+CFG.UP.hp*(lv-1),
  berryHp:()=>stat.berryHpAt(G.up.hp),
  regenAt:lv=>CFG.BERRY_REGEN+CFG.UP.regen*(lv-1),                       // 체력 재생: 최대 체력의 비율/초 (체력 강화에 포함)
  regen:()=>stat.regenAt(G.up.hp),
  regenHpAt:lv=>stat.berryHpAt(lv)*stat.regenAt(lv),                      // 초당 회복량(체력)
  energyRateAt:lv=>CFG.ENERGY_RATE+CFG.UP.energy*(lv-1),
  energyRate:()=>stat.energyRateAt(G.up.energy),
  unitScale:i=>1+CFG.UNIT_LV_STAT*(G.unitLv[i]-1),                       // 유닛 레벨당 체력·공격력 증가
  lifeAt:(i,lv)=>{const b=CFG.LIFESPAN[UNITS[i].id];return b?b*(1+CFG.LIFE_LV*(lv-1)):0},   // 꿈 친구 수명(초). 0 = 없음
  life:i=>stat.lifeAt(i,G.unitLv[i]),
  unitCd:i=>UNITS[i].cd*(1-CFG.UNIT_LV_CD*(G.unitLv[i]-1)),              // 유닛 레벨당 소환 쿨다운 감소
  meleeRange:()=>CFG.BERRY_MELEE_RANGE,
  meleeDmgAt:lv=>Math.round(CFG.BERRY_MELEE*(1+CFG.UP.weapon*(lv-1))),
  meleeDmg:()=>stat.meleeDmgAt(G.up.weapon),
  rangedRange:()=>CFG.BERRY_RANGE,
  rangedDmgAt:lv=>Math.round(CFG.BERRY_RANGED*(1+CFG.UP.weapon*(lv-1))),
  rangedDmg:()=>stat.rangedDmgAt(G.up.weapon),
  pierce:()=>G.up.weapon-1,                      // 관통 수 (맞을 때마다 피해 50% 감소)
  skillCdAt:lv=>CFG.SKILL.cd-CFG.SKILL.cdLv*(lv-1),                                              // 스킬 쿨다운(초)
  skillCd:()=>stat.skillCdAt(G.up.skill),
  skillHitAt:lv=>Math.max(1,Math.round(stat.meleeDmg()*CFG.SKILL.dmg*(1+CFG.SKILL.dmgLv*(lv-1)))),   // 휠윈드 한 번 타격 피해
  skillDmgAt:lv=>stat.skillHitAt(lv)*CFG.SKILL.ticks,                                                  // 휠윈드 총 피해 (한 적이 전부 맞았을 때)
  skillHit:()=>stat.skillHitAt(G.up.skill),
  skillDmg:()=>stat.skillDmgAt(G.up.skill),
  skillRadius:()=>CFG.SKILL.radius+CFG.SKILL.radiusLv*(G.up.skill-1),
  atkIntAt:lv=>CFG.BERRY_INT/(1+CFG.UP.aspd*(lv-1)),
  atkInt:()=>stat.atkIntAt(G.up.aspd),
};

/* ---------- 저장 ---------- */
const SAVE_KEY='geunryeong2_save', SAVE_VER=2;   // v2: 베리·친구 레벨 1~7 (v1 베리 레벨은 0~6)
function save(){try{localStorage.setItem(SAVE_KEY,JSON.stringify({ver:SAVE_VER,coins:G.coins,prog:G.prog,up:G.up,unitLv:G.unitLv,seen:G.seen,sc:G.sc,focusW:G.focusW,nudge:G.nudge,aud:AUD}))}catch(e){}}
function load(){try{
  const s=JSON.parse(localStorage.getItem(SAVE_KEY)||'null');if(!s)return;
  if(s.aud){for(const k of ['music','sfx'])if(typeof s.aud[k]==='number')AUD[k]=s.aud[k];
    AUD.musicMuted=!!s.aud.musicMuted;AUD.sfxMuted=!!s.aud.sfxMuted}
  if(s.ver!==SAVE_VER&&s.ver!==1)return;
  const mig=s.ver===1?1:0;   // v1 저장: 베리 레벨 +1
  G.coins=s.coins|0;
  if(Array.isArray(s.prog))WORLDS.forEach((w,i)=>{for(let r=0;r<w.rounds;r++)G.prog[i][r]=clamp(((s.prog[i]&&s.prog[i][r])|0),0,3)});
  const su=Object.assign({},s.up);if(su.weapon==null)su.weapon=Math.max(su.melee|0,su.ranged|0);   // 예전 저장(근접/원거리 무기 따로): 둘 중 높은 레벨로 통합
  for(const k in G.up)G.up[k]=clamp((((su[k])|0)+mig)||1,1,CFG.UP_MAX);
  if(s.seen&&typeof s.seen==='object')G.seen=s.seen;
  if(s.sc&&typeof s.sc==='object')G.sc=s.sc;
  if(Number.isInteger(s.focusW))G.focusW=s.focusW;
  if(s.nudge&&Number.isInteger(s.nudge.lv))G.nudge={lv:s.nudge.lv,asked:!!s.nudge.asked};
  if(Array.isArray(s.unitLv))UNITS.forEach((u,i)=>{G.unitLv[i]=clamp(s.unitLv[i]|0||1,1,CFG.UP_MAX)});
}catch(e){}}
function wipeAll(){
  G.coins=0;G.prog=newProg();for(const k in G.up)G.up[k]=1;G.unitLv=UNITS.map(()=>1);
  G.seen={};G.sc={};G.focusW=undefined;G.nudge=undefined;G.selWorld=0;G.selRound=0;G.state='title';save();
}
load();
