'use strict';
/* 설정값(CFG)과 유틸. 밸런스 수치는 여기서 조절 */
const CFG = {
  LANE_LEN: 480,       // 라운드 길이 (월드 픽셀)
  BERRY_SPEED: 70,      // 베리 이동 속도 (px/s)
  BERRY_MELEE_RANGE: 36, // 베리 근접(휘두르기) 범위 — 업그레이드로 늘어나지 않는 고정값
  BERRY_REGEN: 0.005,   // 베리 체력 자연 회복 (최대 체력의 비율/초, 2초당 1%)
  BERRY_HP: 100,        // 베리 기본 체력
  BED_HP: 300,          // 근령이(아군 기지) 체력
  ENERGY_MAX: 100,      // 꿈 에너지 최대 보유량
  ENERGY_RATE: 1,       // 꿈 에너지 기본 초당 생성량
  UP_MAX: 7,            // 모든 강화 최대 레벨 (Lv1 = 기본, Lv7 = MAX → 업그레이드 6단계, 베리·꿈 친구 공통)
  UNIT_SPEED: 26,       // (임시) 유닛 이동 속도

  /* ===== 밸런스 수치 (tools/ 의 시뮬레이션으로 조정. 엑셀 balance_data.xlsx 와 같은 값) ===== */
  UP: { hp: 25, weapon: 0.2, aspd: 0.1, energy: 0.2 },   // 베리 강화 1레벨당 증가 (체력 +값 / 무기=근접·원거리 공격력·공격속도 +비율 / 에너지 +값)
  BERRY_MELEE: 14, BERRY_RANGED: 8, BERRY_INT: 0.9, BERRY_RANGE: 70,        // 베리 기본 근접·원거리 공격력, 기본 공격 간격(초), 원거리 사거리
  UNIT_LV_STAT: 0.1, UNIT_LV_CD: 0.05,                                       // 꿈 친구 1레벨당 체력·공격력 증가율, 소환 쿨다운 감소율
  PRICE: [30, 60, 130, 230, 370, 550],                                        // 강화 가격: 현재 레벨 1→2, …, 6→7. 베리 5종·꿈 친구 7종 모두 같은 가격표
  WORLD_HP: [0.8, 1, 1.36, 1.85, 2.52, 3.43, 4.67, 4.67],                        // 월드별 적 체력 배율 (인덱스 = 월드). 월드 특수·정예·보스는 데이터에 미리 곱해 도감 = 인게임. 범용 적은 월드 1 기준값에서 (해당 월드 ÷ 월드 1)만큼 런타임 보정
  WORLD_ATK: [0.9, 1, 1.15, 1.32, 1.51, 1.72, 1.98, 1.98],                            // 월드별 적 공격력 배율
  REWARD: { base: 0.2, normal: 1, elite: 4, boss: 15 },   // 처치 보상(꿈조각) = round(base × 스테이지 번호 × 종류 배율). 스테이지 번호 = (월드-1)×6 + 라운드 (튜토리얼은 1). 일반·월드 특수 = normal, 정예 = elite, 보스 = boss. 소환수(모래 병사·펭귄)는 보상 없음
  DARK_HP: 1.25, DARK_ATK: 1.15,                                              // 월드 6 어둠 오염 졸개 추가 배율 (보스 제외)
  CHALLENGE: { mob: { hp: 1.25, atk: 1.2 }, elite: { hp: 1.3, atk: 1.4 }, boss: { hp: 0.4, atk: 1.4 }, nmEvery: 14, rate: [0.7, 1.15, 1.0] },   // 월드 7 악몽 챌린지: 일반 적/정예/보스(그림자 베리 제외) 체력·공격력 추가 배율, 악몽의 가호 주기(초), 라운드별 스폰 간격 배율
  LIFESPAN: { bear: 25, cushion: 50, slipper: 35, icepack: 35, squirrel: 35, hotpack: 0, star: 35 },   // 꿈 친구 수명(초). 0 = 수명 없음 (핫팩 폭탄병은 자폭하므로)
  LIFE_LV: 0.05, LIFE_WARN: 6, LIFE_FADE: 0.9,   // 레벨당 수명 +5%, 남은 시간이 이 이하(초)면 점멸, 사라질 때 서서히 투명해지는 시간(초)
  ALLY_KB: 60,   // 아군(유닛·베리)이 피해를 받을 때 최소 넉백 세기 (약한 넉백)
  SHOCK: { pct: 0.2, stun: 5, kb: 520, windup: 1.0 },   // 충격파(얼음·보스 체력 25%에서 1회): 베리 제외 아군 최대 체력 비례 피해(pct) + 기절(초), 베리 포함 아군 전체 강한 넉백(kb), 발동 전 예고 시간(초)
  ICE: { base: 2382, perWorld: 397, perRound: 397, boss: 1.6, tutorial: 0.7 }, // 전구 얼음 체력 = (base + perWorld×월드 + perRound×라운드) × 보스 배율 × 튜토리얼 배율
  SPAWN: { base: 4.3, perRound: 0.36, perWorld: 0.29, tutorial: 4.9, boss: 1.6, min: 1.45, protect: 1.0, waveMin: 0.75, rampT: 700, rampMin: 0.85 },   // 일반 스폰 간격(초)
  WAVE: { first: 30, every: 38, dur: 7, calm: 6, rush: 0.3, breath: 1.6 },   // 웨이브 (몰려옴 중 간격 배율 rush, 직후 숨 돌리기 배율 breath)
  CLEAR_MAX: [20, 45, 70, 95, 120, 145, 170, 170],                                // 월드별 시간 보상(클리어 보상) 최대치
  FIRST_CLEAR: 40,                                                            // 첫 클리어 보너스
  PAR_LIMIT: 3,                                                               // 목표 시간 × 이 값을 넘기면 시간 보상 0
  PAR: [   // 라운드별 목표 시간(초) [월드][라운드]. 일반 라운드는 시뮬레이션 중앙 시간 ×0.9, 보스 라운드는 0.045 × 보스 체력 + 20 (5초 단위 반올림)
    [50],
    [75, 85, 90, 100, 95, 175],
    [75, 80, 85, 105, 105, 200],
    [75, 80, 85, 90, 100, 225],
    [100, 115, 120, 120, 125, 255],
    [110, 105, 110, 115, 115, 280],
    [305, 315, 320, 330, 340, 425],
    [120, 230, 620]   // 월드 7 악몽 챌린지 (7-3 은 보스 6종 체력 합 × 0.4 기준)
  ],
};
/* 개발자 모드 (기본은 꺼짐). F2 키로 켜고 끔 */
const DBG = { enabled:false, infEnergy:false, godBerry:false, godBed:false, speed:1 };
const VW = 240, VH = 144, ZOOM = 4;   // 인게임 도트 월드 해상도 (화면은 4배 확대 = 960x576)

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function hash2(x,y,s){let h=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(s,2147483647)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296}
