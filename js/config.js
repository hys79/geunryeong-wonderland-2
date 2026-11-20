'use strict';
/* 설정값(CFG)과 유틸. 밸런스 수치는 여기서 조절 */
const CFG = {
  LANE_LEN: 480,       // 라운드 길이 (월드 픽셀)
  BERRY_SPEED: 70,      // 베리 이동 속도 (px/s)
  BERRY_MELEE_RANGE: 36, // 베리 근접(휘두르기) 범위 — 업그레이드로 늘어나지 않는 고정값
  BERRY_REGEN: 0.005,   // 베리 체력 자연 회복 (최대 체력의 비율/초, 2초당 1%)
  BERRY_HP: 100,        // 베리 기본 체력
  BED_HP: 300,          // 근령이(아군 기지) 체력
  ICE_HP: 600,          // 일반 라운드 전구 얼음 체력
  ENERGY_MAX: 100,      // 꿈 에너지 최대 보유량
  ENERGY_RATE: 0.7,     // 꿈 에너지 기본 초당 생성량
  UP_MAX: 6,            // 모든 강화 최대 레벨
  UNIT_SPEED: 26,       // (임시) 유닛 이동 속도

  /* ===== 밸런스 수치 (tools/ 의 시뮬레이션으로 조정. 엑셀 balance_data.xlsx 와 같은 값) ===== */
  UP: { hp: 25, melee: 0.2, ranged: 0.2, aspd: 0.1, energy: 0.2 },   // 베리 강화 1레벨당 증가 (체력 +값 / 공격력·공격속도 +비율 / 에너지 +값)
  BERRY_MELEE: 14, BERRY_RANGED: 8, BERRY_INT: 0.9, BERRY_RANGE: 84,        // 베리 기본 근접·원거리 공격력, 기본 공격 간격(초), 원거리 사거리
  UNIT_LV_STAT: 0.12, UNIT_LV_CD: 0.04,                                       // 꿈 친구 1레벨당 체력·공격력 증가율, 소환 쿨다운 감소율
  PRICE_BERRY: [30, 63, 132, 237, 378, 555],                                  // 베리 강화 가격 (현재 레벨 0→1, 1→2, …, 5→6)
  PRICE_UNIT: [63, 132, 237, 378, 555],                                       // 꿈 친구 강화 가격 (현재 레벨 1→2, …, 5→6)
  PRICE_MUL: { hp: 0.8, melee: 0.8, ranged: 1.25, aspd: 1.2, energy: 1.55, bear: 1, cushion: 0.95, slipper: 1, icepack: 0.8, squirrel: 0.75, hotpack: 0.8, star: 1.2 },   // 항목별 가격 배율
  WORLD_HP: [0.8, 1, 1.36, 1.85, 2.52, 3.43, 4.67],                        // 월드별 적 체력 배율 (인덱스 = 월드). 월드 특수·정예·보스는 데이터에 미리 곱해 도감 = 인게임. 범용 적은 월드 1 기준값에서 (해당 월드 ÷ 월드 1)만큼 런타임 보정
  WORLD_ATK: [0.9, 1, 1.15, 1.32, 1.51, 1.72, 1.98],                            // 월드별 적 공격력 배율
  WORLD_REWARD: [0.5, 0.5, 0.91, 1.32, 1.73, 2.14, 2.55],                                        // 월드별 처치 보상 배율
  DARK_HP: 1.25, DARK_ATK: 1.15,                                              // 월드 6 어둠 오염 졸개 추가 배율 (보스 제외)
  ICE: { base: 2382, perWorld: 397, perRound: 397, boss: 1.6, tutorial: 0.7 }, // 전구 얼음 체력 = (base + perWorld×월드 + perRound×라운드) × 보스 배율 × 튜토리얼 배율
  SPAWN: { base: 7.2, perRound: 0.45, perWorld: 0.3, tutorial: 7.5, boss: 1.5, min: 2.6, waveMin: 1, rampT: 700, rampMin: 0.85 },   // 일반 스폰 간격(초)
  WAVE: { first: 30, every: 38, dur: 7, calm: 6, rush: 0.3, breath: 1.6 },   // 웨이브 (몰려옴 중 간격 배율 rush, 직후 숨 돌리기 배율 breath)
  CLEAR_MAX: [10, 49, 87, 126, 164, 203, 241],                                // 월드별 시간 보상(클리어 보상) 최대치
  FIRST_CLEAR: 40,                                                            // 첫 클리어 보너스
  PAR_LIMIT: 3,                                                               // 목표 시간 × 이 값을 넘기면 시간 보상 0
  PAR: [   // 라운드별 목표 시간(초) [월드][라운드]
    [50],
    [65, 75, 85, 95, 95, 105],
    [80, 80, 85, 90, 100, 65],
    [85, 90, 100, 105, 100, 75],
    [95, 100, 105, 105, 105, 105],
    [95, 80, 75, 75, 80, 65],
    [90, 70, 75, 105, 75, 185]
  ],
};
/* 개발자 모드 (기본은 꺼짐). F2 키로 켜고 끔 */
const DBG = { enabled:false, infEnergy:false, godBerry:false, godBed:false, speed:1 };
const VW = 240, VH = 144, ZOOM = 4;   // 인게임 도트 월드 해상도 (화면은 4배 확대 = 960x576)

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function hash2(x,y,s){let h=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(s,2147483647)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296}
