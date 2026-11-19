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
};
/* 개발자 모드 (기본은 꺼짐). 설정에서 배경음악 15% · 효과음 57% 로 맞추고 "닫기" → "활성화" */
const DBG = { enabled:false, infEnergy:false, godBerry:false, godBed:false, speed:1 };
const VW = 240, VH = 144, ZOOM = 4;   // 인게임 도트 월드 해상도 (화면은 4배 확대 = 960x576)

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function hash2(x,y,s){let h=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(s,2147483647)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296}
