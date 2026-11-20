'use strict';
/* 월드 / 라운드 / 유닛 / 강화 데이터 (기획서 spinoff-plan.md 기준, 수치는 임시) */

/* 월드: 0 튜토리얼, 1~5 각 8라운드, 6 어두운 골목 12라운드 */
const WORLDS=[
  {id:0,name:'꿈의 입구',  sub:'튜토리얼',     rounds:1, boss:null,            sky:['#1d3a5a','#5d6fa8'],ground:'#3f6b55',ground2:'#52805f'},
  {id:1,name:'낮잠 초원',   sub:'동물 군단',    rounds:6, boss:'냥코 대장',      sky:['#6fb5e8','#cfeaf2'],ground:'#7fae6b',ground2:'#93c07c'},
  {id:2,name:'모래시계 사막',sub:'모래 제국',    rounds:6, boss:'모래칼날 장군',  sky:['#e8a85c','#f6dc9e'],ground:'#d1b277',ground2:'#e0c48a'},
  {id:3,name:'서릿발 설원', sub:'얼음 왕국',    rounds:6, boss:'얼음망치 대왕',  sky:['#8fb8d9','#e5eef0'],ground:'#cfdde0',ground2:'#e5eef0'},
  {id:4,name:'몽환의 정글', sub:'마술 극장',    rounds:6, boss:'덩굴 가면술사',  sky:['#2f6b5a','#8fcf9a'],ground:'#3f7d4e',ground2:'#5a9b64'},
  {id:5,name:'잿불 폐품장', sub:'폐품장 용병단',rounds:6, boss:'폐품 폭탄 두더지',sky:['#5a2a2a','#e0715a'],ground:'#5a4540',ground2:'#7a5a50'},
  {id:6,name:'어두운 골목',sub:'총집합',       rounds:6,boss:'그림자 베리',      sky:['#0b0f1a','#2a2440'],ground:'#2a2a38',ground2:'#363648'},
  {id:7,name:'악몽 챌린지',sub:'최종 보너스',  rounds:3, boss:'모든 보스',      sky:['#1a0b2e','#7a2a5a'],ground:'#3a2540',ground2:'#4d3256'},
];
const TOTAL_ROUNDS=WORLDS.reduce((a,w)=>a+w.rounds,0);   // 40 (튜토리얼 1 + 월드 1~6 각 6라운드 + 악몽 챌린지 3)

/* 라운드 이름: 월드의 마지막 라운드는 보스전 */
function roundInfo(w,r){
  const W=WORLDS[w],boss=W.boss&&(w===6||r===W.rounds-1);   // 월드 6은 6-1~6-5 그림자 보스, 6-6 그림자 베리 / 월드 7(악몽 챌린지)은 7-3이 모든 보스가 차례로 나오는 보스전
  return {w,r,boss,name:W.id===0?'꿈의 입구':`${w}-${r+1}`,label:boss?'보스':String(r+1)};
}

/* 시간 보상: 목표 시간(par) 안에 클리어하면 최대, 목표의 3배(한계)를 넘기면 0. 사이는 직선으로 감소. 첫 클리어 보너스와 별개 */
const parTime=info=>CFG.PAR[info.w][info.r];
const timeRewardMax=info=>CFG.CLEAR_MAX[info.w];
function timeReward(info,t){
  const par=parTime(info),lim=par*CFG.PAR_LIMIT,pct=Math.max(0,Math.min(1,(lim-t)/(lim-par)));
  return {pct,val:Math.round(timeRewardMax(info)*pct),par,lim,max:timeRewardMax(info)};
}

/* 아군 유닛 7종: 인형 병정은 처음부터, 나머지는 해당 월드(unlock)의 1번째 라운드를 클리어하면 합류 */
const UNITS=[
  {id:'bear',  name:'인형 병정',      role:'근접 딜러',     unlock:0,hp:65, atk:13, cost:5, cd:2.5,  color:'#c98a52',lv4:'일정 확률로 2회 연속 공격'},
  {id:'cushion',name:'푹신 방패',     role:'탱커',          unlock:1,hp:300, atk:4, cost:11, cd:6,  color:'#f2b84b',lv4:'스턴 면역'},
  {id:'slipper',name:'양말 궁수',      role:'원거리 딜러',   unlock:2,hp:45, atk:14, cost:12, cd:5,  color:'#6bbf74',lv4:'관통 1회 (피해 50% 감소)'},
  {id:'icepack',name:'아이스팩 마법사',role:'둔화 CC 딜러', unlock:3,hp:55, atk:7, cost:15, cd:8,  color:'#8fc6e8',lv4:'둔화 중인 적에게 피해 증가'},
  {id:'squirrel',name:'다람쥐 바드',    role:'원거리 딜러',  unlock:4,hp:60, atk:11, cost:16, cd:10, color:'#c98a4a',lv4:'보라 음표 추가: 작은 범위 피해 + 넉백'},
  {id:'hotpack',name:'핫팩 폭탄병',   role:'범위 자폭',     unlock:5,hp:40, atk:160, cost:22, cd:14, color:'#e8504a',lv4:'폭발 피해를 입은 적에게 화상'},
  {id:'star',  name:'야광별 마법사',  role:'범위 원거리 딜러',unlock:6,hp:50, atk:32, cost:30, cd:14, color:'#c9b6f2',lv4:'착탄 지점에 지속 피해 빛 영역'},
];

/* 베리 영구 강화 5종 (꿈조각) */
const BERRY_UPS=[
  {id:'hp',    name:'체력',        desc:'최대 체력'},
  {id:'weapon',name:'무기',       desc:'근접·원거리 공격력 / 관통 수'},
  {id:'aspd',  name:'공격 속도',   desc:'공격 간격 (근접·원거리 공통)'},
  {id:'energy',name:'꿈 에너지',   desc:'꿈 에너지 생성 속도'},
  {id:'skill', name:'스킬',        desc:'우클릭 휠윈드: 피해·쿨다운·범위'},
];
const BED_UP={id:'bed',name:'근령이',desc:'근령이 최대 체력 증가'};
/* 강화 가격: 현재 레벨(1~6) → 다음 레벨. 베리·꿈 친구 모든 항목이 같은 가격표(CFG.PRICE) */
const upgradePrice=lv=>CFG.PRICE[lv-1];
const berryPrice=(id,lv)=>upgradePrice(lv);
const unitPrice=(i,lv)=>upgradePrice(lv);

/* 진행도: 라운드 해금 규칙 */
function roundUnlocked(w,r){
  if(r>0)return G.prog[w][r-1]>0;
  if(w===0)return true;
  const pw=WORLDS[w-1];return G.prog[w-1][pw.rounds-1]>0;
}
const worldUnlocked=w=>roundUnlocked(w,0);
const unitUnlocked=i=>UNITS[i].unlock===0||G.prog[UNITS[i].unlock][0]>0;   // 월드 N의 1번째 라운드 클리어 = 월드 N 친구 합류
const unitUnlockText=i=>`월드 ${UNITS[i].unlock}의 1번째 라운드를 클리어하면 합류해요`;

/* 유닛 전투 수치 (M1 임시): range=사거리(px), spd=이동속도, int=공격 간격(초), kind=melee|ranged|bomb|aoe, flavor=도감 소개 */
const UNIT_AI={
  bear:     {range:12,spd:26,int:0.9,kind:'melee', flavor:'근령이 침대 옆을 지키던 곰 인형 병정. 작은 칼을 들고 앞장서서 싸우는 믿음직한 물량 담당.'},
  cushion:  {range:8, spd:16,int:1.6,kind:'melee', flavor:'빵빵한 쿠션. 맞기만 해도 든든하다. 공격은 느리지만 전선을 오래 지킨다.'},
  slipper:  {range:70,spd:22,int:1.2,kind:'ranged',flavor:'서랍 속에서 짝을 잃은 양말. 활을 메고 후방에서 한 마리씩 정확하게 쏜다.'},
  icepack:  {range:55,spd:20,int:1.4,kind:'ranged',flavor:'여름밤의 아이스팩이 마법사 모자를 쓰고 깨어났다. 차가운 얼음 구슬로 적의 발을 묶는다.'},
  squirrel: {range:55,spd:20,int:1.2,kind:'ranged',flavor:'류트를 켜는 다람쥐 인형. 음표마다 효과가 달라요. 파란 음표는 기본 피해, 빨간 음표는 작은 범위, 노란 음표는 잠깐 기절!'},
  hotpack:  {range:12,spd:40,int:1.0,kind:'bomb',  flavor:'겨울밤의 핫팩. 적진 한가운데로 달려가 펑! 체력이 아주 적어서, 가는 도중에 쓰러지면 그 자리에서 터져 버린다.'},
  star:     {range:90,spd:14,int:2.5,kind:'aoe',   flavor:'근령이가 제일 좋아하는 그 동글동글한 친구가 꿈속까지 놀러 왔나 보다. 천장 야광별의 빛을 모아 느린 별빛 구슬로 한꺼번에 쓸어버린다.'},
};
UNITS.forEach(u=>Object.assign(u,UNIT_AI[u.id]));

/* 적 도감/전투 데이터. impl=전투에 구현됨(스탯 있음). 구현 안 된 적은 도감에서 ??? 로만 표시.
   kind: generic(범용) | world(월드 특수) | elite(정예) | boss */
const ENEMIES=[
  {id:'slime', name:'졸음 슬라임', kind:'generic',world:0,impl:true,hp:30, atk:5, range:12,spd:18,int:1.0,rtype:'근접',
   desc:'악몽에 물든 기본 졸음 몬스터. 느릿느릿 다가와 몸으로 부딪친다. 월드가 깊어질수록 더 강해진다.',callout:'눈이 반쯤 감긴 슬라임이네. 쟤도 졸린가 봐!'},
  {id:'pillow',name:'베개 방패병', kind:'generic',world:1,impl:true,hp:150,atk:5, range:12,spd:10,int:1.4,rtype:'근접',
   desc:'악몽에 오염된 베개. 느리지만 아주 단단해서 전선을 막는다. 월드가 깊어질수록 더 강해진다.',callout:'저 베개... 근령이 베개랑 똑같이 생겼잖아!'},
  {id:'yawn',  name:'하품 궁수',   kind:'generic',world:1,impl:true,hp:32, atk:7, range:80,spd:14,int:1.7,rtype:'원거리',
   desc:'커다랗게 하품하며 졸음 파동을 쏘는 원거리 적. 월드가 깊어질수록 더 강해진다.',callout:'하암... 보기만 해도 하품이 나와!'},
  {id:'quilt', name:'이불 돌격병', kind:'generic',world:1,impl:true,hp:40,atk:8,range:12,spd:36,int:1.0,rtype:'근접',rush:true,
   desc:'이불을 둘둘 만 돌격병. 아군을 무시하고 곧장 베리와 근령이를 노려 달려든다. 월드가 깊어질수록 더 강해진다.',callout:'저 이불 돌격병... 우리를 지나쳐서 근령이한테 달려가잖아!'},
  {id:'spark', name:'폭죽 요정', kind:'generic',world:1,impl:true,hp:28,atk:7,range:70,spd:12,int:2.6,rtype:'원거리',shot:'orb',shotSpeed:62,aoe:{r:16,col:'#ff8ad8',vfx:'firework'},
   desc:'폭죽을 던지는 작은 요정. 맞은 자리 주변을 한꺼번에 터뜨리는 광역 공격을 한다. 아군이 뭉쳐 있을수록 위험하다. 월드가 깊어질수록 더 강해진다.',callout:'폭죽 요정이다! 뭉쳐 있으면 한꺼번에 터진다고!'},
  {id:'dog',   name:'멍덩이',      kind:'world',world:1,impl:true,hp:22,atk:5,range:12,spd:30,int:0.9,rtype:'근접',
   desc:'둥근 기본 강아지 적. 3마리씩 몰려오고 저체력이지만 아주 빠르다.',callout:'어? 저건 근령이가 자주 하던 그 게임에 나오던 애랑 비슷하게 생겼잖아?'},
  {id:'snake', name:'구불뱀',      kind:'world',world:1,impl:true,hp:46,atk:9,range:70,spd:12,int:2.2,rtype:'원거리',shot:'spit',
   desc:'목이 길어서 멀리서 독침을 뱉는 뱀. 사거리는 길지만 공격이 느리다.',callout:'저 뱀... 목이 엄청 길어! 멀리서도 물겠는데?'},
  {id:'hedge', name:'고슴도치 포수',kind:'world',world:1,impl:true,hp:40,atk:9,range:66,spd:11,int:2.8,rtype:'원거리',shot:'orb',shotSpeed:60,shotX:15,shotH:16,aoe:{r:20,col:'#c98a52',vfx:'spike'},
   desc:'등에 도토리 대포를 짊어진 고슴도치. 느리지만 한 발이 주변까지 함께 터뜨린다.',callout:'등에 도토리 대포를 멨어! 아군이 뭉쳐 있으면 위험해!'},
  {id:'hippo', name:'뚱하마',      kind:'elite',world:1,impl:true,hp:600,atk:14,range:14,spd:8,int:1.7,rtype:'근접',kbResist:0.5,
   slam:{every:12,range:30,stun:1.2,mul:1.4},
   desc:'체력이 높고 넉백에 강하다. 12초마다 앞쪽을 쿵 내려찍어 짧게 기절시킨다.',callout:'저 커다란 하마... 쿵 내려찍기를 조심해!'},
  {id:'scorp', name:'모래 전갈',   kind:'world',world:2,impl:true,hp:60,atk:16,range:14,spd:14,int:2.4,rtype:'근접',double:true,
   desc:'집게와 꼬리로 2연타하는 전갈. 공격 간격은 길지만 한 방 한 방이 아프다.',callout:'저 수정 전갈... 근령이가 칼바람에서 자주 보던 그 전갈 같은데?'},
  {id:'emperor',name:'모래 비둘기', kind:'world',world:2,impl:true,hp:70,atk:6,range:60,spd:10,int:2.2,rtype:'원거리',shot:'sand',
   summon:{every:12,id:'sandsoldier',n:3},
   desc:'모래 원반 위에 둥실 떠서 모래 구슬을 쏘는 황금 관의 비둘기. 12초마다 모래 병사 3기를 불러낸다.',callout:'저 비둘기가 모래 병사를 마구 불러내네... 근령이가 좋아하던 그 새 머리 황제랑 닮았는데?'},
  {id:'sandsoldier',name:'모래 병사',kind:'world',world:2,impl:true,noReward:true,hp:24,atk:5,range:10,spd:22,int:1.0,rtype:'근접',
   desc:'모래 비둘기와 모래칼날 장군이 불러내는 모래 창병. 체력도 공격력도 낮은 근접 딜러지만 계속 늘어난다.',callout:'모래 병사들이다! 하나하나는 약한데 자꾸 늘어나!'},
  {id:'sandmage', name:'모래폭풍 마법사',kind:'world',world:2,impl:true,hp:45,atk:9,range:64,spd:10,int:3.0,rtype:'원거리',shot:'orb',shotSpeed:60,aoe:{r:22,col:'#e8c878',vfx:'sandstorm'},
   desc:'모래 폭풍을 뭉쳐 던지는 마법사. 떨어진 자리에서 모래 폭풍이 넓게 터진다.',callout:'모래 폭풍을 던지는 마법사야! 한 방에 여럿이 맞겠어!'},
  {id:'jackal',name:'자칼 수호자', kind:'elite',world:2,impl:true,hp:680,atk:18,range:16,spd:10,int:1.8,rtype:'근접',kbResist:0.4,
   rage:{hp:0.5,dur:10,mul:1.5},
   desc:'황금 투구를 쓴 거대한 자칼 수호자. 체력이 절반 이하가 되면 한 번 분노해서 10초 동안 공격력이 50% 오른다.',callout:'저 자칼 머리... 근령이가 칼바람에서 자주 보던 개 아저씨 같은데?'},
  {id:'snowy', name:'눈뭉이',      kind:'world',world:3,impl:true,hp:46,atk:8,range:58,spd:15,int:1.9,rtype:'원거리',shot:'spear',shotSpeed:95,shotH:11,shotX:9,
   desc:'고드름 창을 던지는 동글동글한 눈덩이 병사. 중간 거리에서 꾸준히 창을 날린다.',callout:'저 동글동글한 창 든 친구... 근령이가 좋아하던 게임에 나오던 애랑 닮았어!'},
  {id:'eye',   name:'외눈 눈알이', kind:'world',world:3,impl:true,hp:26,atk:11,range:92,spd:12,int:3.1,rtype:'원거리',shot:'beam',shotSpeed:300,shotH:13,shotX:8,
   desc:'눈덩이 속에서 번쩍 뜬 외눈박이. 체력은 낮지만 한참 모은 뒤 빠른 직선 빔을 쏜다.',callout:'눈이 하나뿐인 친구가 빔을 쏘잖아! 눈이 번쩍했어!'},
  {id:'catapult', name:'눈덩이 투석기',kind:'world',world:3,impl:true,hp:50,atk:10,range:72,spd:8,int:3.2,rtype:'원거리',shot:'orb',shotSpeed:58,aoe:{r:22,col:'#eaf6ff',vfx:'snow'},
   desc:'거대한 눈덩이를 던지는 투석기. 아주 느리지만 눈덩이가 터지면 주변이 모두 휩쓸린다.',callout:'눈덩이 투석기다! 터지면 주변까지 날아가!'},
  {id:'snowman',name:'눈사람 파수병',kind:'elite',world:3,impl:true,hp:660,atk:13,range:16,spd:9,int:1.8,rtype:'근접',kbResist:0.4,
   breath:{every:6,range:52,slow:3},
   desc:'체력이 높은 눈사람 파수병. 6초마다 앞쪽에 차가운 얼음 숨결을 내뿜어 아군을 둔화시킨다.',callout:'저 눈사람... 숨결이 엄청 차가워 보여! 한번 맞으면 몸이 굳겠는걸?'},
  {id:'penguin',name:'펭귄 친위병', kind:'world',world:3,impl:true,noReward:true,hp:60,atk:7,range:12,spd:20,int:1.1,rtype:'근접',
   aegis:{every:9,range:46,pct:0.1,bossPct:0.04},
   desc:'얼음망치 대왕을 지키는 펭귄 친위병. 9초마다 주변 적에게 얼음 보호막을 씌워 준다. 수명은 따로 없다.',callout:'펭귄 친위병들이 왕을 지키려고 모여들어! 보호막도 씌워 주고 있어!'},
  {id:'hatbox',name:'모자 상자',   kind:'world',world:4,impl:true,hp:40,atk:12,range:12,spd:16,int:1.3,rtype:'근접',ambush:{range:40,mul:2.2},
   desc:'평범한 모자인 척 서 있다가 아군이 가까이 오면 뚜껑을 열고 기습한다. 첫 공격은 훨씬 아프다.',callout:'어? 저 모자... 방금 움직이지 않았어? 입이 달렸잖아!'},
  {id:'rabbit',name:'솜귀 권사',   kind:'world',world:4,impl:true,hp:36,atk:9,range:12,spd:34,int:0.9,rtype:'근접',
   leap:{every:8,range:72,area:20,stun:0.6,mul:1.3},
   desc:'귀가 길고 솜털 소매를 두른 빠른 격투 토끼. 8초마다 도약 킥으로 날아와 착지 지점의 아군을 잠깐 기절시킨다.',callout:'저 토끼, 발차기가 장난 아니잖아... 근령이가 좋아하던 포켓몬이랑 닮았는데?'},
  {id:'clown', name:'폭죽 광대',kind:'world',world:4,impl:true,hp:40,atk:10,range:66,spd:10,int:2.8,rtype:'원거리',shot:'orb',shotSpeed:62,aoe:{r:20,col:'#ff6ad0',vfx:'confetti'},
   desc:'폭죽 다발을 들고 다니는 광대. 형형색색 폭죽이 터지면서 주변 모두를 날려 버린다.',callout:'폭죽 광대야! 화려하게 한꺼번에 터뜨린대!'},
  {id:'dancer',name:'몽환 무희',   kind:'elite',world:4,impl:true,hp:560,atk:10,range:72,spd:9,int:2.0,rtype:'원거리',kbResist:0.3,shot:'psy',shotSpeed:90,shotH:14,shotX:6,
   aegis:{every:10,range:64,pct:0.15,bossPct:0.05,one:true},
   desc:'보라색 베일과 달 장식의 요정. 뒤에서 사이킥 구슬을 쏘고, 10초마다 가까운 적 하나에게 보호막을 씌워 준다.',callout:'저 보라색 요정... 이것도 근령이가 좋아하던 포켓몬이랑 비슷하잖아!'},
  {id:'tire',  name:'고철 톱날병',kind:'world',world:5,impl:true,hp:40,atk:12,range:12,spd:20,int:1.0,rtype:'근접',
   frenzy:{step:0.08,max:0.5},
   desc:'팔에 둥근 톱날을 단 폐품 병정. 한 번 달라붙으면 톱날이 점점 빨라져, 오래 내버려 둘수록 공격 간격이 절반까지 줄어든다.',callout:'톱날이 점점 빨라지고 있어... 빨리 쓰러뜨려야 해!'},
  {id:'golem', name:'용암 골렘',   kind:'world',world:5,impl:true,hp:190,atk:12,range:14,spd:8,int:2.0,rtype:'근접',kbResist:0.5,
   deathBoom:{r:26,mul:0.7,burn:3,dps:0.15},
   desc:'폐품과 용암으로 만든 느리고 단단한 골렘. 쓰러질 때 폭발해서 주변 아군에게 약한 피해와 화상을 입힌다.',callout:'저 골렘, 쓰러질 때 폭발하려는 것 같아... 가까이 있으면 뜨거울 거야!'},
  {id:'mortar', name:'고철 박격포',kind:'world',world:5,impl:true,hp:60,atk:12,range:76,spd:7,int:3.4,rtype:'원거리',shot:'orb',shotSpeed:58,aoe:{r:24,col:'#ff9a3a',vfx:'scrap'},
   desc:'폐품으로 만든 박격포. 발사는 아주 느리지만 포탄이 터지는 범위가 넓다.',callout:'고철 박격포다! 포탄이 터지면 넓게 퍼져!'},
  {id:'hook',  name:'갈고리 정비공',kind:'elite',world:5,impl:true,hp:600,atk:16,range:16,spd:10,int:1.7,rtype:'근접',kbResist:0.4,
   hook:{every:10,range:100},
   desc:'커다란 갈고리를 든 정비공. 10초마다 가장 가까운 아군(베리 포함)을 앞으로 끌어당겨 집중 공격한다.',callout:'폭탄 던지는 광대? 이 아저씨는 정비공이잖아! 근령이가 총 게임에서 자주 보던 얘 같은데!'},
  {id:'b1',    name:'냥코 대장',   kind:'boss',world:1,impl:true,hp:3400,atk:26,range:20,spd:8,int:2.0,rtype:'근접',kbResist:0.85,scale:2,barY:44,
   slam:{every:7.7,range:44,stun:1.5,mul:1.5},summon:{every:8.5,id:'dog',n:2},
   desc:'낮잠 초원의 보스. 각진 몸의 거대한 흰 고양이. 쿵 내려찍기로 기절시키고 멍덩이 부하를 불러온다.',callout:'냥코 대장이다... 근령이가 꿈속에서도 이 게임을 하고 있었구나!'},
  {id:'b2',    name:'모래칼날 장군',kind:'boss',world:2,impl:true,hp:2941,atk:21,range:24,spd:9,int:1.9,rtype:'근접',kbResist:0.85,scale:2,barY:46,
   slam:{every:10.3,range:50,stun:0.8,mul:1.7},summon:{every:15.3,id:'sandsoldier',n:3},
   desc:'모래시계 사막의 보스. 칼날 팔의 사막 악어 투사. 칼날을 크게 휘둘러 앞쪽 아군을 기절시키고 모래 병사를 불러온다.',callout:'저 칼날 팔... 근령이가 칼바람에서 보던 악어 아저씨 같은데?'},
  {id:'b3',    name:'얼음망치 대왕',kind:'boss',world:3,impl:true,hp:2486,atk:19,range:26,spd:8,int:2.0,rtype:'근접',kbResist:0.85,scale:2,barY:48,
   slam:{every:12.5,range:54,stun:1.0,mul:1.7},summon:{every:17.1,id:'penguin',n:2},
   desc:'서릿발 설원의 보스. 거대한 얼음 망치를 든 펭귄 왕. 망치로 앞쪽을 내려쳐 기절시키고, 보호막을 쓰는 펭귄 친위병을 불러온다.',callout:'저 망치 든 뚱뚱한 왕... 근령이가 좋아하는 분홍 동그라미 게임의 그 대왕 같아!'},
  {id:'b4',    name:'덩굴 가면술사',kind:'boss',world:4,impl:true,hp:2063,atk:32,range:26,spd:8,int:2.0,rtype:'근접',kbResist:0.85,scale:2,barY:48,
   slam:{every:8,range:56,stun:0.8,mul:1.7},summon:{every:12,id:'hatbox',n:2,nr:true},
   desc:'몽환의 정글의 보스. 꽃 스카프에 검은 모자를 쓴 덩굴 고양이 마술사. 덩굴로 앞쪽을 내려쳐 기절시키고, 모자 상자를 꺼내 불러온다.',callout:'꽃 스카프에 마술 모자를 쓴 고양이... 근령이가 좋아하던 포켓몬이랑 닮았는데?'},
  {id:'b5',    name:'폐품 폭탄 두더지',kind:'boss',world:5,impl:true,hp:1691,atk:15,range:28,spd:8,int:2.0,rtype:'근접',kbResist:0.85,scale:2,barY:46,
   slam:{every:18,range:50,stun:0.8,mul:1.6},bombs:{every:14.1,n:3,r:20,mul:0.9,wind:1.0},summon:{every:26.1,id:'tire',n:2,nr:true},
   desc:'잿불 폐품장의 보스. 노란 뾰족머리에 의족을 단 폭탄광 두더지. 아군 머리 위로 폭탄을 떨어뜨리고, 고철 톱날병을 풀어놓는다.',callout:'의족에 폭탄 띠... 근령이가 총 게임에서 자주 보던 그 폭탄광이잖아!'},
  {id:'s1',    name:'그림자 냥코 대장',   kind:'boss',world:6,impl:true,hp:1349,atk:33,range:22,spd:9,int:1.8,rtype:'근접',kbResist:0.9,scale:2,barY:44,
   slam:{every:6,range:50,stun:1.6,mul:1.7},summon:{every:6.7,id:'dog',n:3},
   desc:'어두운 골목에서 힘을 되찾은 냥코 대장의 그림자. 원본보다 더 단단하고 더 빠르게 내려찍으며, 멍덩이 부하도 더 많이 불러온다.',callout:'저건... 냥코 대장의 그림자? 어두운 골목에서 훨씬 강해져서 돌아왔잖아!'},
  {id:'s2',    name:'그림자 모래칼날 장군',kind:'boss',world:6,impl:true,hp:1392,atk:20,range:26,spd:10,int:1.7,rtype:'근접',kbResist:0.9,scale:2,barY:46,
   slam:{every:10.6,range:56,stun:1.0,mul:1.9},summon:{every:16.3,id:'sandsoldier',n:4},
   desc:'어둠을 먹고 더 커진 모래칼날 장군의 그림자. 칼날이 더 넓게 휘둘러지고 모래 병사도 더 많이 나온다.',callout:'모래칼날 장군의 그림자다! 칼날이 훨씬 날카로워졌어...'},
  {id:'s3',    name:'그림자 얼음망치 대왕',kind:'boss',world:6,impl:true,hp:1435,atk:13,range:28,spd:9,int:1.8,rtype:'근접',kbResist:0.9,scale:2,barY:48,
   slam:{every:19.7,range:60,stun:1.2,mul:1.9},summon:{every:25.5,id:'penguin',n:3,nr:true},
   desc:'어둠에 잠긴 얼음망치 대왕의 그림자. 망치가 더 빠르게 떨어지고 펭귄 친위병도 더 많이 불러온다.',callout:'얼음망치 대왕의 그림자야! 망치가 훨씬 무거워 보여...'},
  {id:'s4',    name:'그림자 덩굴 가면술사',kind:'boss',world:6,impl:true,hp:1478,atk:13,range:28,spd:9,int:1.8,rtype:'근접',kbResist:0.9,scale:2,barY:48,
   slam:{every:20.3,range:58,stun:1.0,mul:1.9},summon:{every:31.2,id:'hatbox',n:3,nr:true},
   desc:'어둠에 잠긴 덩굴 가면술사의 그림자. 덩굴이 더 넓게 휘둘러지고 모자 상자가 줄줄이 튀어나온다.',callout:'덩굴 가면술사의 그림자다... 모자에서 뭐가 자꾸 튀어나와!'},
  {id:'s5',    name:'그림자 폐품 폭탄 두더지',kind:'boss',world:6,impl:true,hp:1520,atk:14,range:30,spd:9,int:1.8,rtype:'근접',kbResist:0.9,scale:2,barY:46,
   slam:{every:19.6,range:52,stun:0.8,mul:1.8},bombs:{every:15.6,n:3,r:22,mul:1.1,wind:0.9},summon:{every:28.8,id:'tire',n:3,nr:true},
   desc:'어둠에 잠긴 폐품 폭탄 두더지의 그림자. 폭탄이 더 많이, 더 자주 떨어진다.',callout:'폭탄 두더지의 그림자잖아! 폭탄이 비처럼 쏟아져!'},
  {id:'b6',    name:'그림자 베리', kind:'boss',world:6,impl:true,hp:1927,atk:27,range:60,spd:12,int:1.6,rtype:'근·원거리',kbResist:0.9,scale:1.6,barY:40,
   shot:'bone',shotSpeed:120,shotH:10,shotX:8,melee:{range:28},slam:{every:12.1,range:44,stun:1.0,mul:1.6},
   desc:'어둠에 잠식된 베리의 그림자. 근령이가 영영 일어나지 않을까 봐 두려워하는 베리의 마음이 만든 모습. 베리처럼 가까우면 휘두르고 멀면 뼈다귀를 던진다.',callout:'저건... 나?! ...근령이, 무서워서 이런 모습까지 꿈에 넣어둔 거야?'},
];
/* 월드 규칙: 악몽의 가호 (월드의 3·5번째 라운드. 15초마다 적 전체에 펄스 효과) */
const WORLD_RULES={
  2:{nm:{rounds:[2,4],type:'shield',name:'신기루 방벽',desc:'10초간 적 체력 30% 보호막',every:15,dur:10,pct:0.3,bossPct:0.1}},
  4:{nm:{rounds:[2,4],type:'heal',name:'꽃가루 마술',desc:'적 전체 체력 15% 회복',every:15,dur:3,pct:0.15,bossPct:0.05}},
  5:{nm:{rounds:[2,4],type:'rate',name:'폐품장 과열',desc:'8초간 적 공격속도 +60%',every:15,dur:8,rate:1.6}},
  7:{nm:{rounds:[0,1,2],type:'random',name:'악몽의 가호',desc:'월드 1~5의 가호가 무작위로 발동',every:CFG.CHALLENGE.nmEvery}},   // 악몽 챌린지: 월드 1~5의 가호가 빠른 주기로 무작위 발동
  6:{nm:{rounds:[0,1,2,3,4,5],type:'random',name:'어둠의 가호',desc:'월드 1~5의 가호가 무작위로 발동',every:15}},
  3:{nm:{rounds:[2,4],type:'slow',name:'매서운 눈보라',desc:'6초간 아군 전체 둔화',every:15,dur:6}},
  1:{nm:{rounds:[2,4],name:'동물 대이동',desc:'8초간 적 이동속도 +60%',every:15,dur:8,mul:1.6}},
};
/* 악몽 챌린지: 정예 5종 / 보스 6종 등장 순서 */
const CH_ELITES=['hippo','jackal','snowman','dancer','hook'],CH_BOSSES=['b1','b2','b3','b4','b5','b6'];
/* 정예 적: 각 월드 4라운드부터, 얼음이 50% 깨졌을 때 1회 등장 (보스전은 보스 체력 50%에서 소환) */
const WORLD_ELITE={1:'hippo',2:'jackal',3:'snowman',4:'dancer',5:'hook'};
/* 라운드별 적 구성. 범용 적 4종(슬라임·베개 방패병·하품 궁수·이불 돌격병)은 모든 라운드에 섞여 나오고, 월드 특수 적은 라운드마다 하나씩 추가됨
   (w:가중치, group:한 번에 나오는 수). 월드 1 = 8라운드 템플릿 */
const ROUND_POOLS={
  1:[
    [{id:'dog',w:5,group:3},{id:'slime',w:3},{id:'pillow',w:1},{id:'yawn',w:1},{id:'quilt',w:1}],                                  // 1-1 멍덩이 첫 등장
    [{id:'dog',w:3,group:3},{id:'snake',w:3},{id:'slime',w:2},{id:'pillow',w:1},{id:'yawn',w:1},{id:'quilt',w:1},{id:'spark',w:1},{id:'hedge',w:2}],                // 1-2 구불뱀 첫 등장
    [{id:'dog',w:4,group:3},{id:'snake',w:3},{id:'slime',w:2},{id:'pillow',w:2},{id:'yawn',w:1},{id:'quilt',w:2},{id:'spark',w:1},{id:'hedge',w:2}],                // 1-3 악몽의 가호 (빠른 적 위주)
    [{id:'dog',w:3,group:3},{id:'snake',w:2},{id:'slime',w:2},{id:'pillow',w:2},{id:'yawn',w:2},{id:'quilt',w:1},{id:'spark',w:1},{id:'hedge',w:2}],                // 1-4 정예 첫 등장 (얼음 50%)
    [{id:'dog',w:3,group:3},{id:'snake',w:3},{id:'slime',w:2},{id:'pillow',w:2},{id:'yawn',w:2},{id:'quilt',w:2},{id:'spark',w:1},{id:'hedge',w:2}],                // 1-5 총정리 + 악몽의 가호 (전 종류, 촘촘하게)
    [{id:'dog',w:3,group:3},{id:'snake',w:2},{id:'pillow',w:1},{id:'quilt',w:1},{id:'spark',w:1},{id:'hedge',w:2}],                                                // 1-6 보스전 (냥코 대장 + 부하)
  ],
  2:[
    [{id:'scorp',w:4},{id:'slime',w:2},{id:'pillow',w:1},{id:'yawn',w:1},{id:'quilt',w:1}],                                        // 2-1 모래 전갈 첫 등장
    [{id:'scorp',w:3},{id:'emperor',w:3},{id:'slime',w:2},{id:'pillow',w:1},{id:'yawn',w:1},{id:'quilt',w:1},{id:'spark',w:1},{id:'sandmage',w:2}],                    // 2-2 모래 비둘기 첫 등장
    [{id:'scorp',w:3},{id:'emperor',w:3},{id:'slime',w:2},{id:'pillow',w:2},{id:'yawn',w:1},{id:'quilt',w:2},{id:'spark',w:1},{id:'sandmage',w:2}],                    // 2-3 악몽의 가호 (신기루 방벽)
    [{id:'scorp',w:3},{id:'emperor',w:2},{id:'slime',w:2},{id:'pillow',w:2},{id:'yawn',w:2},{id:'quilt',w:1},{id:'spark',w:1},{id:'sandmage',w:2}],                    // 2-4 정예 첫 등장 (얼음 50%)
    [{id:'scorp',w:3},{id:'emperor',w:3},{id:'slime',w:2},{id:'pillow',w:2},{id:'yawn',w:2},{id:'quilt',w:2},{id:'spark',w:1},{id:'sandmage',w:2}],                    // 2-5 총정리 + 악몽의 가호
    [{id:'scorp',w:2},{id:'emperor',w:1},{id:'pillow',w:1},{id:'quilt',w:1},{id:'spark',w:1},{id:'sandmage',w:2}],                                                    // 2-6 보스전 (모래칼날 장군 + 모래 병사)
  ],
  3:[
    [{id:'snowy',w:4},{id:'slime',w:2},{id:'pillow',w:1},{id:'yawn',w:1},{id:'quilt',w:1}],                                        // 3-1 눈뭉이 첫 등장
    [{id:'snowy',w:3},{id:'eye',w:3},{id:'slime',w:2},{id:'pillow',w:1},{id:'yawn',w:1},{id:'quilt',w:1},{id:'spark',w:1},{id:'catapult',w:2}],                          // 3-2 외눈 눈알이 첫 등장
    [{id:'snowy',w:3},{id:'eye',w:3},{id:'slime',w:2},{id:'pillow',w:2},{id:'yawn',w:1},{id:'quilt',w:2},{id:'spark',w:1},{id:'catapult',w:2}],                          // 3-3 악몽의 가호 (눈보라)
    [{id:'snowy',w:3},{id:'eye',w:2},{id:'slime',w:2},{id:'pillow',w:2},{id:'yawn',w:2},{id:'quilt',w:1},{id:'spark',w:1},{id:'catapult',w:2}],                          // 3-4 정예 첫 등장 (얼음 50%)
    [{id:'snowy',w:3},{id:'eye',w:3},{id:'slime',w:2},{id:'pillow',w:2},{id:'yawn',w:2},{id:'quilt',w:2},{id:'spark',w:1},{id:'catapult',w:2}],                          // 3-5 총정리 + 악몽의 가호
    [{id:'snowy',w:2},{id:'eye',w:1},{id:'pillow',w:1},{id:'quilt',w:1},{id:'spark',w:1},{id:'catapult',w:2}],                                                         // 3-6 보스전 (얼음망치 대왕 + 펭귄 친위병)
  ],
  4:[
    [{id:'hatbox',w:4},{id:'slime',w:2},{id:'pillow',w:1},{id:'yawn',w:1},{id:'quilt',w:1}],                                        // 4-1 모자 상자 첫 등장
    [{id:'hatbox',w:3},{id:'rabbit',w:3},{id:'slime',w:2},{id:'pillow',w:1},{id:'yawn',w:1},{id:'quilt',w:1},{id:'spark',w:1},{id:'clown',w:2}],                      // 4-2 솜귀 권사 첫 등장
    [{id:'hatbox',w:3},{id:'rabbit',w:3},{id:'slime',w:2},{id:'pillow',w:2},{id:'yawn',w:1},{id:'quilt',w:2},{id:'spark',w:1},{id:'clown',w:2}],                      // 4-3 악몽의 가호 (꽃가루 마술)
    [{id:'hatbox',w:3},{id:'rabbit',w:2},{id:'slime',w:2},{id:'pillow',w:2},{id:'yawn',w:2},{id:'quilt',w:1},{id:'spark',w:1},{id:'clown',w:2}],                      // 4-4 정예 첫 등장
    [{id:'hatbox',w:3},{id:'rabbit',w:3},{id:'slime',w:2},{id:'pillow',w:2},{id:'yawn',w:2},{id:'quilt',w:2},{id:'spark',w:1},{id:'clown',w:2}],                      // 4-5 총정리 + 악몽의 가호
    [{id:'hatbox',w:2},{id:'rabbit',w:2},{id:'pillow',w:1},{id:'quilt',w:1},{id:'spark',w:1},{id:'clown',w:2}],                                                      // 4-6 보스전 (덩굴 가면술사 + 모자 상자)
  ],
  5:[
    [{id:'tire',w:4},{id:'slime',w:2},{id:'pillow',w:1},{id:'yawn',w:1},{id:'quilt',w:1}],                                          // 5-1 고철 톱날병 첫 등장
    [{id:'tire',w:3},{id:'golem',w:3},{id:'slime',w:2},{id:'pillow',w:1},{id:'yawn',w:1},{id:'quilt',w:1},{id:'spark',w:1},{id:'mortar',w:2}],                         // 5-2 용암 골렘 첫 등장
    [{id:'tire',w:3},{id:'golem',w:3},{id:'slime',w:2},{id:'pillow',w:2},{id:'yawn',w:1},{id:'quilt',w:2},{id:'spark',w:1},{id:'mortar',w:2}],                         // 5-3 악몽의 가호 (폐품장 과열)
    [{id:'tire',w:3},{id:'golem',w:2},{id:'slime',w:2},{id:'pillow',w:2},{id:'yawn',w:2},{id:'quilt',w:1},{id:'spark',w:1},{id:'mortar',w:2}],                         // 5-4 정예 첫 등장
    [{id:'tire',w:3},{id:'golem',w:3},{id:'slime',w:2},{id:'pillow',w:2},{id:'yawn',w:2},{id:'quilt',w:2},{id:'spark',w:1},{id:'mortar',w:2}],                         // 5-5 총정리 + 악몽의 가호
    [{id:'tire',w:2},{id:'golem',w:2},{id:'pillow',w:1},{id:'quilt',w:1},{id:'spark',w:1},{id:'mortar',w:2}],                                                         // 5-6 보스전 (폐품 폭탄 두더지 + 고철 톱날병)
  ],
  6:[   // 월드 6: 모두 보스전. 해당 월드의 졸개들이 어둠 색으로 섞여 나옴
    [{id:'dog',w:4,group:3},{id:'snake',w:3},{id:'slime',w:2},{id:'pillow',w:1},{id:'quilt',w:1},{id:'spark',w:1},{id:'hedge',w:2}],                // 6-1 그림자 냥코 대장
    [{id:'scorp',w:3},{id:'emperor',w:2},{id:'slime',w:2},{id:'pillow',w:1},{id:'quilt',w:1},{id:'spark',w:1},{id:'sandmage',w:2}],                  // 6-2 그림자 모래칼날 장군
    [{id:'snowy',w:3},{id:'eye',w:3},{id:'slime',w:2},{id:'pillow',w:1},{id:'yawn',w:1},{id:'spark',w:1},{id:'catapult',w:2}],                       // 6-3 그림자 얼음망치 대왕
    [{id:'hatbox',w:3},{id:'rabbit',w:3},{id:'slime',w:2},{id:'pillow',w:1},{id:'yawn',w:1},{id:'spark',w:1},{id:'clown',w:2}],                    // 6-4 그림자 덩굴 가면술사
    [{id:'tire',w:3},{id:'golem',w:3},{id:'slime',w:2},{id:'pillow',w:1},{id:'yawn',w:1},{id:'spark',w:1},{id:'mortar',w:2}],                       // 6-5 그림자 폐품 폭탄 두더지
    [{id:'rabbit',w:3},{id:'tire',w:3},{id:'scorp',w:2},{id:'snowy',w:2},{id:'dog',w:2,group:3},{id:'slime',w:1},{id:'quilt',w:1},{id:'spark',w:1},{id:'clown',w:1},{id:'mortar',w:1}],     // 6-6 그림자 베리 (총집합)
  ],
  7:[   // 악몽 챌린지: 모든 월드의 적이 섞여 나옴
    [{id:'dog',w:2,group:3},{id:'snake',w:2},{id:'scorp',w:2},{id:'emperor',w:2},{id:'snowy',w:2},{id:'eye',w:2},{id:'hatbox',w:2},{id:'rabbit',w:2},{id:'tire',w:2},{id:'golem',w:2},{id:'slime',w:2},{id:'pillow',w:1},{id:'yawn',w:1},{id:'quilt',w:1},{id:'spark',w:1},{id:'hedge',w:1},{id:'sandmage',w:1},{id:'catapult',w:1},{id:'clown',w:1},{id:'mortar',w:1}],   // 7-1 총집합
    [{id:'dog',w:1,group:3},{id:'snake',w:1},{id:'scorp',w:1},{id:'emperor',w:1},{id:'snowy',w:1},{id:'eye',w:1},{id:'hatbox',w:1},{id:'rabbit',w:1},{id:'tire',w:1},{id:'golem',w:1},{id:'slime',w:2},{id:'pillow',w:1},{id:'yawn',w:1},{id:'quilt',w:1},{id:'spark',w:1},{id:'hedge',w:1},{id:'sandmage',w:1},{id:'catapult',w:1},{id:'clown',w:1},{id:'mortar',w:1}],   // 7-2 정예 5종이 차례로 (졸개는 조금 덜)
    [{id:'dog',w:1,group:3},{id:'snake',w:1},{id:'scorp',w:1},{id:'snowy',w:1},{id:'hatbox',w:1},{id:'tire',w:1},{id:'slime',w:2},{id:'pillow',w:1},{id:'quilt',w:1},{id:'spark',w:1},{id:'catapult',w:1},{id:'mortar',w:1}],   // 7-3 보스 6종이 차례로
  ],
};
/* 라운드별 스폰 간격 배율 (작을수록 빠름). 1-7은 총정리라 촘촘하게 */
const WORLD_RATE={1:[0.68, 1.26, 1.02, 1.15, 1.26, 0.99],2:[0.77, 1.79, 1.59, 1.3, 1.22, 1.12],3:[0.79, 1.15, 1.15, 1.37, 1.26, 1.09],4:[0.62, 0.61, 0.66, 0.97, 0.94, 1.08],5:[0.68, 1.22, 1.19, 1.54, 1.64, 1.04],6:[1.05, 1.05, 1.08, 1.1, 1.08, 1.15]};
WORLD_RATE[7]=CFG.CHALLENGE.rate;   // 악몽 챌린지 스폰 간격 배율 (config.js)
/* 처치 보상 (꿈조각): 적마다 따로 정하지 않고 [스테이지 번호 × 종류 배율 × 상수]로 계산 (CFG.REWARD) */
const stageNo=info=>info.w===0?1:Math.min(36,(info.w-1)*6+info.r+1);   // 악몽 챌린지(월드 7)는 36 고정
const enemyReward=(D,info)=>D.noReward?0:Math.max(1,Math.round(CFG.REWARD.base*stageNo(info)*CFG.REWARD[D.kind==='boss'?'boss':D.kind==='elite'?'elite':'normal']));
/* 스케일링을 데이터에 미리 반영: 도감에 적힌 체력/공격력 = 인게임 실제 값.
   월드 특수/정예/보스 = 자기 월드 기준 (체력 ×CFG.WORLD_HP[월드], 공격력 ×CFG.WORLD_ATK[월드]),
   범용 적 = 월드 1 기준 (이후 월드에서는 런타임에 더 강해짐: battle.js enemyScale). 시뮬레이션이 수치를 바꾼 뒤 다시 부를 수 있게 원본값(raw*)을 보관 */
const r5=v=>v<10?Math.max(1,Math.round(v)):Math.round(v/5)*5;   // 적 체력·공격력은 가급적 5 단위로 (10 미만은 그대로 정수)
function bakeEnemies(){
  for(const e of ENEMIES){
    if(!e.impl)continue;
    if(e.rawHp==null){e.rawHp=e.hp;e.rawAtk=e.atk;e.rawSpd=e.spd}
    const w=e.kind==='generic'?1:e.world;
    e.hp=r5(e.rawHp*CFG.WORLD_HP[w]);e.atk=r5(e.rawAtk*CFG.WORLD_ATK[w]);e.spd=Math.round(e.rawSpd*CFG.ENEMY_SPEED*10)/10;   // 이동 속도는 맵 길이에 맞춰 줄임
  }
}
bakeEnemies();
const ENEMY_BY_ID=Object.fromEntries(ENEMIES.map(e=>[e.id,e]));
const ENEMY_KIND_NAME={generic:'범용 적',world:'월드 특수',elite:'정예',boss:'보스'};
