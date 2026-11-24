'use strict';
/* 전투 (M1): 꿈 에너지 소환, 적 스폰, 유닛/적 교전, 투사체, 베리 자동 공격, 전구 얼음, 승패 */

const BED_X=56;                                   // 근령이(침대) 앞쪽 끝 (적이 BED_LOSE_DIST 안으로 들어오면 즉시 패배)
const bulbFront=()=>CFG.LANE_LEN-48;              // 전구 앞쪽 끝 (아군이 여기 닿으면 얼음을 때림)
const SPAWN_X=()=>bulbFront()+4;                  // 적은 전구 탑 바로 앞에서 나타남 (탑 뒤에 아군이 닿지 않는 자리가 생기지 않도록)
const iceHpFor=info=>Math.round((CFG.ICE.base+CFG.ICE.perWorld*info.w+CFG.ICE.perRound*info.r)*(info.boss?CFG.ICE.boss:1)*(info.w===0?CFG.ICE.tutorial:1));

/* 악몽의 가호: 월드 규칙에 정해진 라운드(3·6번째)에서 12초마다 적 전체에 펄스 효과 */
function nmInit(info){const R=WORLD_RULES[info.w],rule=R&&R.nm;return rule&&rule.rounds.includes(info.r)?{rule,next:rule.every,active:0,warn:false}:null}
/* 보스 라운드: 보스를 쓰러뜨리기 전에는 얼음(전구)이 깨지지 않음 */
function iceLocked(){const B=G.B;return !!(B.info.boss&&!B.bossDead)}
function startRound(w,r){
  const info=roundInfo(w,r),ice=iceHpFor(info);
  G.selWorld=w;G.selRound=r;G.focusW=w;   // 가장 최근에 플레이한 월드 (이어하기에서 열림)
  G.B={info,t:0,
    berry:{side:'a',x:90,hp:stat.berryHp(),max:stat.berryHp(),face:'r',moving:false,ph:0,cdT:0,atk:null,hurt:0,sk:null,skCd:0,skCdMax:1},
    bed:{hurt:0,pain:0},
    ice:{hp:ice,max:ice,idle:0,hurt:0},
    energy:5,queue:[],cd:UNITS.map(()=>0),cdMax:UNITS.map((u,i)=>stat.unitCd(i)),units:[],enemies:[],shots:[],parts:[],zones:[],
    spawnT:3.5,lit:0,over:null,earned:0,kills:0,bubble:null,sfxT:0,shake:0,freeze:0,red:0,camX:clamp(90-VW*CFG.CAM_BERRY,0,CFG.LANE_LEN-VW),camFree:false,camTarget:0,
    lava:[],marks:[],lines:[],spawned:{},lastSp:{},nm:nmInit(info),boss:null,bossDead:false,banner:null,eliteDone:false};
  if(info.w===0)G.B.tut=tutNew();   // 월드 0: 단계별 튜토리얼 안내
  const nm=G.B.nm;if(nm)G.B.banner={text:'악몽의 가호',sub:nm.rule.type==='random'?`${nm.rule.every}초마다 월드 1~5의 가호가 무작위로 발동!`:`${nm.rule.every}초마다 ${nm.rule.name}! (${nm.rule.desc})`,t:3.2};
  G.state='play';G.time=0;
}
/* 카메라 자유 이동 (마우스 휠 / 미니맵 클릭·드래그) */
function camScroll(dx){const B=G.B;if(!B)return;if(!B.camFree){B.camFree=true;B.camTarget=B.camX}B.camTarget=clamp(B.camTarget+dx,0,CFG.LANE_LEN-VW)}
function camLookAt(worldX){const B=G.B;if(!B)return;B.camFree=true;B.camTarget=clamp(worldX-VW/2,0,CFG.LANE_LEN-VW)}
function leaveRound(){G.B=null;G.state='levels'}

/* ---------- 소환 ---------- */
const YO_SEQ=[3,5,1,4,2,6,0];   // 같은 자리에 겹쳐도 구분되도록 유닛마다 세로 위치를 살짝 다르게
function nextYo(){const B=G.B;B.yoN=((B.yoN||0)+1);return YO_SEQ[B.yoN%YO_SEQ.length]}
/* 소환 주문: 지금 바로 소환할 수 있고 대기열이 비어 있으면 즉시 소환, 아니면 대기열에 추가 (최대 QUEUE_MAX). 대기열 칸을 누르면 취소 */
function orderUnit(i){
  const B=G.B;if(!B||B.over||!unitUnlocked(i))return;
  if(!B.queue.length&&B.cd[i]<=0&&B.energy>=UNITS[i].cost){summon(i);return}
  if(B.queue.length>=CFG.QUEUE_MAX){sfx.no();return}
  B.queue.push(i);sfx.pop();
}
function cancelOrder(k){const B=G.B;if(B&&k>=0&&k<B.queue.length){B.queue.splice(k,1);sfx.click()}}
function runQueue(){   // 맨 앞 주문부터 순서대로, 에너지와 쿨다운이 되면 자동 소환
  const B=G.B;
  while(B.queue.length){const i=B.queue[0];if(B.cd[i]>0||B.energy<UNITS[i].cost)break;B.queue.shift();summon(i)}
}
function summon(i){
  const B=G.B;if(!B||B.over||!unitUnlocked(i))return;
  const u=UNITS[i];
  if(B.cd[i]>0||B.energy<u.cost){sfx.no();return}
  B.energy-=u.cost;B.cd[i]=B.cdMax[i]=stat.unitCd(i);if(B.tut)B.tut.summoned=true;
  const k=stat.unitScale(i);
  B.units.push({side:'a',yo:nextYo(),i,uid:u.id,lv:G.unitLv[i],x:BED_X-4,hp:u.hp*k,max:u.hp*k,atk:u.atk*k,range:u.range,spd:u.spd,int:u.int,kind:u.kind,cdT:0.3,ph:Math.random()*5,atkT:0,hurt:0,skillCd:4,haste:0,puff:0,extraT:0,life:stat.life(i),lifeMax:stat.life(i),dying:false,fade:0,sp:0.35,kbResist:(u.id==='cushion'&&G.unitLv[i]>=4)?1:0});   // life: 남은 수명(초)
  puff(BED_X-4,-8,'#fff1b8',8);puff(BED_X-4,-8,'#bfe9ff',4);   // 소환: 반짝이는 빛 조각
  sfx.summon();
}

/* ---------- 공통 ---------- */
function puff(x,y,col,n=6,btn=false){
  const B=G.B;
  for(let i=0;i<n;i++)B.parts.push({x,y,vx:(Math.random()-.5)*50,vy:-10-Math.random()*40,g:90,life:0.5+Math.random()*0.4,max:0.9,col,sz:1+(Math.random()<.4?1:0)});
  if(btn)B.parts.push({x,y:y-2,vx:(Math.random()<.5?-1:1)*(25+Math.random()*20),vy:-30,g:120,life:1.1,max:1.1,col:'#2b2420',sz:2,roll:true});
}
function hitSfx(big){const B=G.B;if(B.t-B.sfxT>0.07){B.sfxT=B.t;big?sfx.smack():sfx.hit()}}
/* 피격: 깜빡임 + 넉백 + 불꽃/타격 이펙트 + 데미지 숫자 + (강타) 화면 흔들림/히트스톱.  dir = 맞은 쪽이 밀려나는 방향(+1 오른쪽 / -1 왼쪽) */
function hitFx(x,dir,d,col,big,y=-9,nonum=false){
  const B=G.B;
  B.parts.push({x,y,vx:0,vy:0,g:0,life:big?0.2:0.14,max:big?0.2:0.14,burst:true,big});
  for(let i=0;i<(big?7:4);i++)B.parts.push({x,y,vx:dir*(30+Math.random()*60)+(Math.random()-.5)*30,vy:-15-Math.random()*40,g:160,life:0.25+Math.random()*0.2,max:0.45,col:i%2?'#fff':'#ffe27a',sz:1+(big?1:0)});
  if(!nonum)B.parts.push({x:x+(Math.random()-.5)*6,y:y-6,vx:dir*8,vy:-30,g:50,life:0.75,max:0.75,num:Math.max(1,Math.round(d)),col,big});
}
function dmg(ent,d,dir=0,o={}){
  const B=G.B,big=!!o.big;
  if(ent.protect>0||ent.dying||ent.sk)return;   // 스폰 직후 무적 / 사라지는 중인 유닛은 피해를 받지 않음
  if(ent.shield>0){   // 신기루 방벽: 보호막이 먼저 피해를 흡수
    const ab=Math.min(ent.shield,d);ent.shield-=ab;d-=ab;
    if(d<=0.01){ent.hurt=0.08;B.parts.push({x:ent.x+(Math.random()-.5)*8,y:-16,vx:0,vy:-24,g:30,life:0.5,max:0.5,num:Math.max(1,Math.round(ab)),col:'#8fd0ee'});hitSfx();return}
  }
  if(o.quiet){   // 화상/빛 영역 같은 지속 피해: 숫자만 가볍게 (넉백은 kb 를 따로 준 경우만)
    if(o.kb&&ent.side==='a')ent.kbv=(ent.kbv||0)+dir*Math.max(o.kb,CFG.ALLY_KB)*(1-(ent.kbResist||0));
    ent.hp-=d;B.parts.push({x:ent.x+(Math.random()-.5)*8,y:-16,vx:0,vy:-24,g:30,life:0.55,max:0.55,num:Math.max(1,Math.round(d)),col:o.col||'#fff'});return;
  }
  ent.hp-=d;ent.hurt=0.16;
  /* 적은 공격 중에도 밀리지만 공격은 끊기거나 지연되지 않음: 밀린 직후 0.5초 동안은 '밀리기 전 자리'에서 공격하는 것으로 사거리를 계산(kbFrom) */
  ent.kbv=(ent.kbv||0)+dir*(ent.side==='a'?Math.max(o.kb||0,CFG.ALLY_KB):(o.kb===undefined?45:o.kb))*(1-(ent.kbResist||0));
  if(ent.side==='e'){if(!(ent.kbRec>0))ent.kbFrom=ent.x;ent.kbRec=0.5}   // 아군은 어떤 피해를 받아도 최소한 약한 넉백(CFG.ALLY_KB)을 받음
  hitSfx(big);
  hitFx(ent.x,dir||1,d,ent.side==='e'?(big?'#ffd24a':'#fff6d0'):'#ff7a70',big,-9,!!o.nonum);
  if(o.shake)B.shake=Math.max(B.shake,o.shake);
  if(o.stop)B.freeze=Math.max(B.freeze,o.stop);
  if(ent===B.berry){B.red=0.3;B.shake=Math.max(B.shake,2.2)}
}
/* 적이 근령이에게 닿았다(접근했거나 공격·폭발이 닿음) → 즉시 패배 */
function hurtBed(d){
  const B=G.B;if(B.over||(DBG.enabled&&DBG.godBed))return;
  B.bed.hurt=0.16;B.bed.pain=0.9;hitSfx(true);B.red=0.6;B.shake=Math.max(B.shake,3);hitFx(38,1,d||1,'#ff7a70',true,-16);
  B.loseWhy='bed';finishRound(false);
}
const iceStage=r=>r<=0?5:Math.min(4,Math.floor((1-r)*5));   // 얼음 파손 단계 0~4 (5 = 완전히 깨짐)
function iceShards(n,big){   // 얼음 조각이 튀어 나감
  const B=G.B;
  for(let i=0;i<n;i++)B.parts.push({x:bulbFront()+3+Math.random()*26,y:-52+Math.random()*30,vx:(Math.random()-.5)*(big?130:80),vy:-25-Math.random()*(big?80:50),g:230,life:0.55+Math.random()*0.5,max:1.05,col:['#e8f9ff','#bfe9ff','#8fc9e8','#5fa4cc'][i%4],sz:big?3:2});
}
function hurtIce(d,big){
  const B=G.B;
  if(iceLocked()){B.ice.hurt=0.08;hitSfx();return}   // 보스가 지키는 동안은 얼음이 꿈쩍도 안 함
  const before=iceStage(B.ice.hp/B.ice.max);
  B.ice.hp=Math.max(0,B.ice.hp-d);B.ice.idle=0;B.ice.hurt=0.16;hitSfx(big);
  hitFx(bulbFront()+10,-1,d,'#bfe9ff',big,-36);iceShards(big?6:3,false);
  const after=iceStage(B.ice.hp/B.ice.max);
  if(after>before&&after<5){iceShards(12,true);B.shake=Math.max(B.shake,2.2);B.freeze=Math.max(B.freeze,0.05);sfx.crack()}   // 한 단계 더 깨짐
}
function nearest(list,x,maxD){let best=null,bd=maxD+1;for(const e of list){if(e.protect>0||e.dying||e.sk)continue;   // 스킬 사용 중인 베리도 목표가 되지 않음
    const d=Math.abs(e.x-x);   // 스폰 보호 중인 적은 목표가 되지 않음
    if(d<bd){bd=d;best=e}}return best}
function allies(){   // 아군(유닛 + 베리) 목록. 프레임마다 여러 번 불리므로 유닛 배열이 바뀔 때만 다시 만듦
  const B=G.B;
  if(B._alU!==B.units||B._alN!==B.units.length){B._alU=B.units;B._alN=B.units.length;B._al=B.units.concat([B.berry])}
  return B._al;
}

/* ---------- 상태이상: 둔화 / 화상 / 기절 ----------
   같은 종류는 지속 중 중첩 불가 + 끝난 직후 2초 면역, 다른 종류는 서로 무관하게 적용 (베리 · 아군 · 적 공통) */
function hasFx(e,t){const s=e.fx&&e.fx[t];return !!(s&&s.t>0)}
function applyFx(e,type,dur,dps=0){
  if(e.protect>0||e.sk)return false;
  if(type==='stun'&&e.uid==='cushion'&&e.lv>=4)return false;   // 푹신 방패 Lv4: 기절 면역 (넉백 면역은 소환 시 kbResist 로)
  const f=e.fx||(e.fx={}),s=f[type]||(f[type]={t:0,imm:0,tick:0,dps:0});
  if(s.t>0||s.imm>0)return false;
  s.t=dur;s.dps=dps;s.tick=0.5;
  const col={slow:'#bfe9ff',burn:'#ff9a4a',stun:'#ffe27a'}[type],B=G.B;
  for(let i=0;i<6;i++)B.parts.push({x:e.x,y:-8,vx:(Math.random()-.5)*50,vy:-15-Math.random()*30,g:60,life:0.4+Math.random()*0.3,max:0.7,col,sz:2});
  return true;
}
function updateFx(e,dt){
  if(!e.fx)return;
  for(const k in e.fx){
    const s=e.fx[k];
    if(s.t>0){
      s.t-=dt;
      if(k==='burn'){s.tick-=dt;if(s.tick<=0){s.tick+=0.5;dmg(e,s.dps*0.5,0,{quiet:true,col:'#ff9a4a'})}}
      if(s.t<=0){s.t=0;s.imm=2}
    }else if(s.imm>0)s.imm-=dt;
  }
}
const moveMul=e=>hasFx(e,'stun')?0:hasFx(e,'slow')?0.6:1;   // 둔화: 이동 -40%
const rateMul=e=>hasFx(e,'slow')?0.85:1;                       // 둔화: 공격 속도 -15%
function healEnt(e,amount){
  const B=G.B;amount=Math.min(amount,e.max-e.hp);if(amount<=0)return;
  e.hp+=amount;
  B.parts.push({x:e.x,y:-16,vx:0,vy:-24,g:0,life:0.9,max:0.9,num:'+'+Math.round(amount),col:'#7fe0a8',big:false});
  for(let i=0;i<7;i++)B.parts.push({x:e.x+(Math.random()-.5)*10,y:-4,vx:0,vy:-20-Math.random()*25,g:0,life:0.6+Math.random()*0.3,max:0.9,col:'#9af0b8',sz:2});
}

/* ---------- 투사체 ---------- */
const UNIT_SHOT={slipper:'arrow',icepack:'snow',squirrel:'note'};
function shoot(side,x,dir,dmgv,kind,o={}){
  G.B.shots.push({side,x,vx:dir*(o.speed||110),dmg:dmgv,kind,aoe:o.aoe||0,pierce:o.pierce||0,hits:[],life:o.life||1.4,spin:0,
    h:o.h||7,fx:o.fx||null,zone:!!o.zone,bonus:!!o.bonus,soft:!!o.soft,kb:o.kb||0,col:o.col,vfx:o.vfx});
}
/* 범위 피해. o = {fx:[종류,지속,초당피해], zone:빛 영역, bonus:둔화 중인 적에게 +40%, soft:약한 폭발} */
function explode(side,x,r,d,o={}){
  const B=G.B,foes=side==='a'?B.enemies:allies();
  puff(x,-6,side==='a'?(o.zone?'#fff1a8':'#ffe48a'):'#b9a2e8',o.soft?6:10);
  if(!o.soft)boomFx(x,r,BOOM_KINDS.includes(o.vfx)?o.vfx:'star');   // 적마다 어울리는 폭발 연출 (없으면 별빛)
  else if(o.kind==='note_r'||o.kind==='note_p'){B.parts.push({x,y:-7,vx:0,vy:0,g:0,life:0.25,max:0.25,ring:true,r:r*1.4,col:o.kind==='note_p'?'rgba(190,130,240,.7)':'rgba(240,110,100,.7)',core:'#fff'})}
  else if(o.fx&&o.fx[0]==='slow'){   // 아이스팩 마법사: 작은 얼음 폭발
    B.parts.push({x,y:-7,vx:0,vy:0,g:0,life:0.28,max:0.28,ring:true,r:r*1.5,col:'rgba(150,215,255,.7)',core:'#eaf6ff'});
    B.parts.push({x,y:-7,vx:0,vy:0,g:0,life:0.2,max:0.2,glow:true,r:r*1.7,col:'rgba(190,235,255,.5)'});
    for(let i=0;i<8;i++){const a=Math.random()*Math.PI*2,sp=40+Math.random()*50;B.parts.push({x,y:-7,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp*0.7-15,g:80,life:0.3+Math.random()*0.2,max:0.5,col:i%2?'#eaf6ff':'#9fd8ff',sz:1+(i%3===0?1:0)})}
  }
  for(const e of foes)if(Math.abs(e.x-x)<=r&&!(e.protect>0)&&!e.dying&&!(o.once&&e.onceT&&B.t-(e.onceT[o.once]===undefined?-99:e.onceT[o.once])<1.5)){   // o.once: 같은 종류의 폭발은 1.5초 안에 한 대상에게 한 번만 (폭탄 여러 개가 겹쳐 맞는 것 방지)
    if(o.once)(e.onceT||(e.onceT={}))[o.once]=B.t;
    const mul=(o.bonus&&hasFx(e,'slow'))?1.4:1;
    dmg(e,d*mul,e.x>=x?1:-1,{kb:o.kb||(o.soft?35:90),big:!o.soft});
    if(o.fx)applyFx(e,o.fx[0],o.fx[1],o.fx[2]||0);
  }
  if(o.zone)B.zones.push({x,r:r*1.3,t:2,tick:0.5,dps:Math.max(4,d*0.5)});   // 야광별 Lv4: 착탄 지점에 빛 영역 2초
  if(!o.soft)B.shake=Math.max(B.shake,1.8);
  if(side==='a'&&x>=bulbFront()-r)hurtIce(d*(o.ice||0.6));   // 얼음에도 피해 (폭탄은 전부)
}
/* 폭발 이펙트: 충격파 고리 + 불덩이(또는 별빛) + 사방으로 튀는 불꽃. 폭탄 = 주황 불덩이, 별 = 금빛 별 */
/* 광역 적 6종 전용 폭발 연출: 폭죽 요정(폭죽) · 고슴도치 포수(가시) · 모래폭풍 마법사(모래 폭풍) · 눈덩이 투석기(눈 파편) · 폭죽 광대(색종이) · 고철 박격포(파편·연기) */
const BOOM_KINDS=['bomb','firework','spike','sandstorm','snow','confetti','scrap'];
const rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.floor(Math.random()*a.length)];
const BOOM_FX={
  firework(x,r){   // 분홍·노랑 폭죽: 사방으로 뻗는 불꽃 줄기 + 반짝이
    const B=G.B;
    B.parts.push({x,y:-9,vx:0,vy:0,g:0,life:0.55,max:0.55,rays:true,n:10,a0:0,r:r*1.4,col:'#ff8ad8'});
    B.parts.push({x,y:-9,vx:0,vy:0,g:0,life:0.42,max:0.42,rays:true,n:10,a0:Math.PI/10,r:r*0.95,col:'#fff1b8'});
    B.parts.push({x,y:-9,vx:0,vy:0,g:0,life:0.3,max:0.3,glow:true,r:r*1.2,col:'rgba(255,138,216,.45)'});
    for(let i=0;i<16;i++){const a=rnd(0,Math.PI*2),sp=rnd(30,90);B.parts.push({x,y:-9,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp*0.8-10,g:70,life:rnd(0.45,0.9),max:0.9,col:pick(['#ff8ad8','#fff1b8','#ffffff','#ffb0ea']),sz:i%4===0?2:1})}
  },
  spike(x,r){   // 가시 도토리: 갈색 흙먼지 + 사방으로 박히는 가시
    const B=G.B;
    B.parts.push({x,y:-6,vx:0,vy:0,g:0,life:0.3,max:0.3,glow:true,r:r*1.1,col:'rgba(150,100,60,.5)'});
    B.parts.push({x,y:-7,vx:0,vy:0,g:0,life:0.3,max:0.3,ring:true,r:r*0.9,col:'#c98a52',core:'#f0d9b0'});
    for(let i=0;i<12;i++){const a=rnd(-Math.PI,0)+(i%2?0.2:-0.2),sp=rnd(60,130);B.parts.push({x,y:-6,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,g:150,life:rnd(0.5,0.85),max:0.85,quill:true,len:4,col:'#3a2414',tip:'#e0b070'})}
    for(let i=0;i<10;i++)B.parts.push({x:x+rnd(-r*0.5,r*0.5),y:-3,vx:rnd(-40,40),vy:rnd(-35,-10),g:80,life:rnd(0.4,0.8),max:0.8,col:pick(['#b98248','#8a5c34','#6a4428']),sz:2});
  },
  sandstorm(x,r){   // 모래 폭풍: 바닥을 훑는 모래 고리 + 빙글빙글 도는 모래알
    const B=G.B;
    B.parts.push({x,y:-2,vx:0,vy:0,g:0,life:0.6,max:0.6,wave:true,r:r*1.7,col:'#e8c878'});
    B.parts.push({x,y:-6,vx:0,vy:0,g:0,life:0.35,max:0.35,glow:true,r:r*1.1,col:'rgba(232,200,120,.5)'});
    for(let i=0;i<22;i++)B.parts.push({x,y:-3-Math.random()*8,vx:0,vy:rnd(-14,-4),g:0,life:rnd(0.5,0.85),max:0.85,orbit:true,a0:rnd(0,Math.PI*2),w:(i%2?1:-1)*rnd(5,9),rad:r*rnd(0.5,1.2),col:pick(['#e8c878','#f0d080','#c9a850','#fff1b8']),sz:i%3===0?2:1});
  },
  snow(x,r){   // 눈덩이: 하얀 눈 파편이 튀고 눈꽃이 흩날림
    const B=G.B;
    B.parts.push({x,y:-6,vx:0,vy:0,g:0,life:0.3,max:0.3,glow:true,r:r*1.2,col:'rgba(190,235,255,.5)'});
    B.parts.push({x,y:-7,vx:0,vy:0,g:0,life:0.35,max:0.35,ring:true,r:r*0.95,col:'#eaf6ff',core:'#ffffff'});
    for(let i=0;i<12;i++){const a=rnd(-Math.PI,0),sp=rnd(40,100);B.parts.push({x,y:-6,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-10,g:100,life:rnd(0.6,1.0),max:1.0,flake:true,col:pick(['#ffffff','#eaf6ff','#bfe9ff'])})}
    for(let i=0;i<10;i++){const a=rnd(-Math.PI,0),sp=rnd(30,90);B.parts.push({x,y:-5,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,g:160,life:rnd(0.35,0.65),max:0.65,col:pick(['#9fd8ff','#ffffff']),sz:2})}
  },
  confetti(x,r){   // 색종이 폭죽: 알록달록 색종이가 팡 터져 흩날림
    const B=G.B;
    B.parts.push({x,y:-9,vx:0,vy:0,g:0,life:0.3,max:0.3,glow:true,r:r*1.1,col:'rgba(255,106,208,.4)'});
    B.parts.push({x,y:-9,vx:0,vy:0,g:0,life:0.5,max:0.5,starburst:true,r:r*0.8});
    for(let i=0;i<28;i++){const a=rnd(0,Math.PI*2),sp=rnd(40,110);B.parts.push({x,y:-9,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-25,g:100,life:rnd(0.7,1.3),max:1.3,col:pick(['#ff6ad0','#6ad0ff','#f7d85a','#7cf09a','#ff7a3a','#fbf8f3']),sz:i%3?1:2})}
  },
  scrap(x,r){   // 고철 포탄: 주황 불덩이 + 어두운 연기 + 튀는 쇠 파편
    const B=G.B;
    B.parts.push({x,y:-8,vx:0,vy:0,g:0,life:0.45,max:0.45,ring:true,r:r*1.15,col:'#ff9a3a',core:'#ffe27a'});
    B.parts.push({x,y:-6,vx:0,vy:0,g:0,life:0.3,max:0.3,glow:true,r:r*1.5,col:'rgba(255,150,60,.55)'});
    for(let i=0;i<7;i++)B.parts.push({x:x+rnd(-r*0.5,r*0.5),y:-8,vx:rnd(-10,10),vy:rnd(-30,-14),g:0,life:rnd(0.8,1.2),max:1.2,smoke:true,sz:3,grow:6,col:i%2?'#4a505c':'#2b2f38'});
    for(let i=0;i<9;i++){const a=rnd(-Math.PI,0),sp=rnd(70,140);B.parts.push({x,y:-6,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,g:170,life:rnd(0.5,0.9),max:0.9,quill:true,len:3,col:'#8a909c',tip:'#e8eef5'})}
    for(let i=0;i<14;i++){const a=rnd(0,Math.PI*2),sp=rnd(40,110);B.parts.push({x,y:-8,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp*0.7-20,g:120,life:rnd(0.35,0.7),max:0.7,col:pick(['#ff7a2a','#ffcf4a','#fff1b8']),sz:i%3===0?2:1})}
  },
};
function boomFx(x,r,kind){
  const B=G.B;
  if(BOOM_FX[kind]){BOOM_FX[kind](x,r);B.shake=Math.max(B.shake,2.6);if(sfx['boom_'+kind])sfx['boom_'+kind]();return}
  const bomb=kind==='bomb';
  B.parts.push({x,y:-8,vx:0,vy:0,g:0,life:0.45,max:0.45,ring:true,r:r*1.15,col:bomb?'#ff9a3a':'#ffe48a',core:bomb?'#ffe27a':'#fff6c8'});
  B.parts.push({x,y:-6,vx:0,vy:0,g:0,life:0.3,max:0.3,glow:true,r:r*1.5,col:bomb?'rgba(255,170,70,.55)':'rgba(255,240,170,.5)'});
  if(!bomb)B.parts.push({x,y:-8,vx:0,vy:0,g:0,life:0.5,max:0.5,starburst:true,r:r*0.95});
  const cols=bomb?['#ff7a2a','#ffcf4a','#fff1b8','#e8504a']:['#ffe48a','#fff6c8','#ffffff','#ffd24a'];
  for(let i=0;i<(bomb?22:16);i++){const a=Math.random()*Math.PI*2,sp=50+Math.random()*100;
    B.parts.push({x,y:-8,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp*0.7-20,g:120,life:0.4+Math.random()*0.35,max:0.75,col:cols[i%cols.length],sz:2+(i%3===0?1:0)})}
  B.shake=Math.max(B.shake,bomb?3:2.2);
}
function updateZones(dt){
  const B=G.B;
  for(const z of B.zones){
    z.t-=dt;z.tick-=dt;
    if(z.tick<=0){z.tick+=0.5;for(const e of B.enemies)if(Math.abs(e.x-z.x)<=z.r)dmg(e,z.dps*0.5,0,{quiet:true,col:'#ffe48a'})}
  }
  B.zones=B.zones.filter(z=>z.t>0);
}
function updateShots(dt){
  const B=G.B;
  for(const s of B.shots){
    s.x+=s.vx*dt;s.life-=dt;s.spin+=dt;
    if(s.dead)continue;
    if(s.side==='a'){
      for(const e of B.enemies){
        if(e.hp<=0||e.protect>0||s.hits.includes(e)||Math.abs(e.x-s.x)>6)continue;   // 보호 중인 적은 통과
        s.hits.push(e);
        if(s.aoe){explode('a',s.x,s.aoe,s.dmg,s);s.dead=true;break}
        dmg(e,s.dmg,1,{kb:0,big:s.kind==='bone'});   // 원거리 공격은 넉백 없음
        if(s.fx)applyFx(e,s.fx[0],s.fx[1],s.fx[2]||0);   // 단일 대상 투사체의 상태이상 (노란 음표 기절)
        if(s.pierce>0){s.pierce--;s.dmg*=0.5}else{s.dead=true;break}
      }
      if(!s.dead&&s.x>=bulbFront()){if(s.aoe)explode('a',s.x,s.aoe,s.dmg,s);else hurtIce(s.dmg);s.dead=true}
    }else{
      for(const a of allies()){
        if(a.hp<=0||a.dying||Math.abs(a.x-s.x)>6)continue;
        if(s.aoe)explode('e',s.x,s.aoe,s.dmg,{vfx:s.vfx||'bomb',kb:40});   // 광역 적의 포탄: 터지면서 주변 아군 모두에게 피해
        else dmg(a,s.dmg,-1,{kb:30});
        s.dead=true;break;
      }
      if(!s.dead&&s.x<=BED_X){if(s.aoe)explode('e',s.x,s.aoe,s.dmg,{vfx:s.vfx||'bomb',kb:40});s.dead=true;hurtBed(s.dmg)}
    }
    if(s.life<=0)s.dead=true;
  }
  B.shots=B.shots.filter(s=>!s.dead);
}

/* ---------- 적 스폰 ---------- */
const poolFor=info=>(ROUND_POOLS[info.w]&&ROUND_POOLS[info.w][info.r])||(info.w===0?[{id:'slime',w:1}]:[{id:'slime',w:4},{id:'pillow',w:2},{id:'yawn',w:2},{id:'quilt',w:2}]);
/* 적 강도 등급 (0 약함 / 1 보통 / 2 강함): 라운드 초반엔 약한 적, 시간이 갈수록 강한 적 비중이 커짐 */
function enemyTier(id){const D=ENEMY_BY_ID[id],p=Math.sqrt(D.hp*D.atk);return p<20?0:p<34?1:2}
function progress(){const B=G.B;return clamp(B.t/(B.info.boss?150:170),0,1)+(B.wave&&B.wave.active>0?0.15:0)}
function pickEnemy(info){
  const B=G.B,p0=progress();
  let pool=poolFor(info).filter(p=>(!p.max||(B.spawned[p.id]||0)<p.max)&&(!p.gap||B.t-(B.lastSp[p.id]===undefined?-999:B.lastSp[p.id])>=p.gap));
  if(!B.firstSpawned){const melee=pool.filter(p=>ENEMY_BY_ID[p.id].rtype==='근접');if(melee.length)pool=melee}   // 라운드에서 맨 처음 스폰되는 적은 반드시 '근접' 태그
  {   // 원거리 적 / 광역 적은 동시에 존재할 수 있는 수에 상한 (서로 따로 셈). 가득 차면 다른 적으로 대신 뽑음
    let nr=0,na=0;
    for(const e of B.enemies){const Q=ENEMY_BY_ID[e.id];if(e.hp<=0||Q.kind==='elite'||Q.kind==='boss')continue;if(Q.aoe)na++;else if(Q.rtype==='원거리')nr++}
    const cr=CFG.SPAWN_CAP.ranged[info.w],ca=CFG.SPAWN_CAP.aoe[info.w];
    const open=pool.filter(p=>{const Q=ENEMY_BY_ID[p.id];return Q.aoe?na<ca:(Q.rtype==='원거리'?nr<cr:true)});
    if(open.length)pool=open;
  }
  if(!pool.length)return null;
  if(info.boss){const BC=CFG.BOSS_ROUND_CAP,np=pool.filter(p=>!(BC[p.id]&&B.enemies.filter(e=>e.id===p.id&&e.hp>0).length>=BC[p.id]));if(np.length)pool=np}   // 보스전에서는 일부 적(용암 골렘)의 동시 최대 수를 제한
  const mul=[1.7-1.1*p0,0.75+0.5*p0,0.12+1.9*p0],wt=pool.map(p=>p.w*mul[enemyTier(p.id)]),tot=wt.reduce((a,c)=>a+c,0);
  let v=Math.random()*tot;for(let i=0;i<pool.length;i++){v-=wt[i];if(v<=0)return pool[i]}return pool[0];
}
function spawnFromPool(p){
  const B=G.B;B.firstSpawned=true;
  for(let i=0;i<(p.group||1);i++)spawnEnemy(p.id,i*10);   // 멍덩이처럼 무리로 나오는 적
  B.spawned[p.id]=(B.spawned[p.id]||0)+1;B.lastSp[p.id]=B.t;
}
/* 런타임 스케일: 월드 특수/미니 보스/보스는 데이터에 이미 반영(×1). 범용 적만 월드 1 기준값에서 월드가 깊어질수록 강해짐 (튜토리얼은 약간 약하게) */
function enemyScale(D,w,k){
  if(D.kind!=='generic')return 1;
  const A=k==='hp'?CFG.WORLD_HP:CFG.WORLD_ATK;
  return A[w]/A[1];
}
function spawnEnemy(id,dx=0){
  const B=G.B,D=ENEMY_BY_ID[id],C7=B.info.w===7?CFG.CHALLENGE[D.kind==='boss'?'boss':D.kind==='elite'?'elite':'mob']:null,   // 악몽 챌린지: 모든 적에 추가 배율
    hs=enemyScale(D,B.info.w,'hp')*((B.info.w===6&&D.kind!=='boss')?CFG.DARK_HP:1)*(C7?C7.hp:1),as=enemyScale(D,B.info.w,'atk')*((B.info.w===6&&D.kind!=='boss')?CFG.DARK_ATK:1)*(C7?C7.atk:1);
  const e={side:'e',yo:D.kind==='boss'?3:nextYo(),id,x:SPAWN_X()+dx,hp:r5(D.hp*hs),max:r5(D.hp*hs),atk:r5(D.atk*as),range:D.range,spd:D.spd,int:D.int,cdT:0.5,ph:Math.random()*5,atkT:0,hurt:0,reward:enemyReward(D,B.info),sp:0.3,protect:CFG.SPAWN.protect,
    hidden:!!D.ambush,leapCd:D.leap?D.leap.every*0.5:0,leapT:0,windT:0,dashing:false,hkCd:D.hook?D.hook.every*0.5:0,bombCd:D.bombs?D.bombs.every*0.6:0,dark:B.info.w===6&&D.kind!=='boss',brCd:D.breath?D.breath.every*0.6:0,aeCd:D.aegis?D.aegis.every*0.4:0,kbResist:D.kbResist||0,skillCd:D.slam?D.slam.every*0.6:0,sumCd:D.summon?D.summon.every*0.5:0,slamT:0,noReward:!!D.noReward};
  B.enemies.push(e);
  puff(SPAWN_X()+dx,-8,'#dfe6ff',5);   // 전구 탑에서 나올 때 간단한 스폰 효과 (살짝 올라오며 나타남)
  if(!G.seen[id]){   // 처음 만난 적: 도감 등록 + 베리 말풍선
    G.seen[id]=1;save();if(D.callout)B.bubble={text:D.callout,t:4};
  }
  return e;
}
function spawnBoss(){
  const B=G.B,sid='s'+(B.info.r+1),bid=B.info.w===7?(B.bossQ||(B.bossQ=CH_BOSSES.slice())).shift():B.info.w===6?(B.info.r===5?'b6':((ENEMY_BY_ID[sid]&&ENEMY_BY_ID[sid].impl)?sid:'s1')):((ENEMY_BY_ID['b'+B.info.w]&&ENEMY_BY_ID['b'+B.info.w].impl)?'b'+B.info.w:'b1'),e=spawnEnemy(bid);B.boss=e;   // 월드 6: 6-1~6-5 그림자 보스 (미구현 보스는 임시로 그림자 냥코 대장). 구현 안 된 월드는 임시로 냥코 대장
  B.banner={text:'보스 등장!',sub:ENEMY_BY_ID[bid].name+(B.info.w===7?` (${CH_BOSSES.length-B.bossQ.length}/${CH_BOSSES.length})`:''),t:3};B.shake=Math.max(B.shake,3);sfx.crack();
  puff(e.x,-12,'#fff6d8',14);
}
/* 웨이브: 일정 시간마다 "적들이 몰려와요!" 배너 → 잠시 동안 스폰 간격이 크게 줄고(몰려옴), 끝나면 잠깐 숨 돌릴 틈(느린 스폰) */
const WAVE=CFG.WAVE;
function updateSpawns(dt){
  const B=G.B,info=B.info;
  if(info.boss&&!B.boss&&B.t>=4)spawnBoss();
  if(B.nextBossT>0){B.nextBossT-=dt;if(B.nextBossT<=0)spawnBoss()}   // 악몽 챌린지: 앞 보스를 쓰러뜨리면 잠시 뒤 다음 보스
  if(!B.wave)B.wave={next:WAVE.first,active:0,calm:0};
  const W=B.wave;
  if(W.active>0){W.active-=dt;if(W.active<=0){W.active=0;W.calm=WAVE.calm}}
  else if(W.calm>0)W.calm-=dt;
  else{W.next-=dt;if(W.next<=0&&!B.finale){W.active=WAVE.dur;W.next=WAVE.every;B.banner={text:'적들이 몰려와요!',sub:'잠시 동안 적이 빠르게 몰려와요',t:2.4};B.shake=Math.max(B.shake,1.6);sfx.crack();B.spawnT=Math.min(B.spawnT,0.4)}}
  /* 시작 10초 뒤부터는 맵에 적이 최소 2마리 있도록: 1마리 이하면 타이머를 기다리지 않고 바로 다음 적을 내보냄 (튜토리얼 제외, 연속 스폰 방지로 0.7초 간격) */
  {const near=B.enemies.some(e=>e.hp>0&&!e.dying&&e.x<=BED_X+CFG.BED_WARN_DIST);if(near&&!B.warnOn)sfx.no();B.warnOn=near}   // 근령이 위험 경고
  B.fillT=Math.max(0,(B.fillT||0)-dt);
  if(B.t>=10&&info.w!==0&&!B.finale&&!B.over&&B.fillT<=0&&B.enemies.filter(e=>e.hp>0&&!e.dying&&!e.gone).length<=1){
    B.fillT=0.7;const p=pickEnemy(info);if(p)spawnFromPool(p);
  }
  B.spawnT-=dt;
  if(B.spawnT>0)return;
  const SP=CFG.SPAWN,ramp=Math.max(SP.rampMin,1-B.t/SP.rampT),base=(info.w===0?SP.tutorial:SP.base-SP.perRound*info.r-SP.perWorld*info.w)*(info.boss?SP.boss:1)*((WORLD_RATE[info.w]&&WORLD_RATE[info.w][info.r])||1);   // 보스 라운드는 일반 적이 드물게
  const wm=W.active>0?(info.boss?WAVE.rush*1.5:WAVE.rush):(W.calm>0?WAVE.breath:1);
  B.spawnT=Math.max(W.active>0?SP.waveMin:SP.min,base*ramp*wm);
  const p=pickEnemy(info);
  if(p)spawnFromPool(p);
}
/* 악몽의 가호 타이머/발동 */
/* 미니 보스(중간 보스): 4라운드부터, 얼음 피해가 50%에 닿는 순간 1회 등장. 보스전에서는 보스 체력이 50%일 때 소환 */
function updateElite(){
  const B=G.B,info=B.info;
  if(info.w===7){   // 악몽 챌린지 7-2: 미니 보스 5종이 차례로 (첫 미니 보스는 시작 6초 뒤, 이후 얼음 체력 80·60·40·20%에서)
    if(info.r!==1)return;
    const n=B.eliteN||0;
    if(n<CH_ELITES.length&&(n===0?B.t>=6:B.ice.hp<=B.ice.max*(1-n*0.2))){
      B.eliteN=n+1;const id=CH_ELITES[n];spawnEnemy(id);
      B.banner={text:'미니 보스 등장!',sub:`${ENEMY_BY_ID[id].name} (${n+1}/${CH_ELITES.length})`,t:2.6};B.shake=Math.max(B.shake,2.5);sfx.crack();
    }
    return;
  }
  /* 월드 6(그림자 보스전)은 보스 체력 50%에서 보스에 대응하는 월드의 미니 보스를 소환 (6-1~6-5 = 월드 1~5의 미니 보스, 6-6 = 무작위) */
  const w6=info.w===6,id=w6?(info.r<=4?WORLD_ELITE[info.r+1]:Object.values(WORLD_ELITE)[Math.floor(Math.random()*5)]):WORLD_ELITE[info.w];
  if(!id||B.eliteDone||(!w6&&info.r<3))return;
  const trig=info.boss?(B.boss&&!B.bossDead&&B.boss.hp<=B.boss.max*0.5):(B.ice.hp<=B.ice.max*0.5);
  if(!trig)return;
  B.eliteDone=true;spawnEnemy(id);
  B.banner={text:'미니 보스 등장!',sub:ENEMY_BY_ID[id].name,t:2.6};B.shake=Math.max(B.shake,2.5);sfx.crack();
}
const nmRule=()=>{const n=G.B&&G.B.nm;return n&&n.active>0?(n.cur||n.rule):null};   // 지금 발동 중인 가호 (월드 6은 무작위로 뽑힌 월드 1~5의 가호)
function updateNm(dt){
  const B=G.B,n=B.nm;
  if(B.banner){B.banner.t-=dt;if(B.banner.t<=0)B.banner=null}
  if(!n)return;
  if(n.active>0)n.active-=dt;
  if(n.active<=0)n.next-=dt;   // 발동 중에는 다음 발동까지의 타이머가 멈춤
  n.warn=n.active<=0&&n.next<=2&&n.next>0;
  if(n.next<=0){
    n.next=n.rule.every;n.warn=false;
    let r=n.rule;
    if(r.type==='random'){const ids=[1,2,3,4,5].filter(w=>w!==n.last);n.last=ids[Math.floor(Math.random()*ids.length)];r=WORLD_RULES[n.last].nm}
    n.cur=r;n.active=r.dur;
    if(r.type==='slow'){for(const a of allies())if(a.hp>0)applyFx(a,'slow',r.dur);for(let i=0;i<26;i++)B.parts.push({x:B.camX+Math.random()*VW,y:-60+Math.random()*50,vx:-40-Math.random()*60,vy:20+Math.random()*30,g:0,life:0.9,max:0.9,col:'#eaf6ff',sz:1+(i%3===0?1:0)})}   // 눈보라: 아군 전체 둔화 (끝난 뒤 2초 면역은 기존 규칙)
    if(r.type==='shield')for(const e of B.enemies){const D=ENEMY_BY_ID[e.id];e.shield=e.max*(D.kind==='boss'?r.bossPct:r.pct);e.shieldT=r.dur}   // 적 전체에 보호막 (남은 보호막은 새로 덮어씀)
    if(r.type==='heal')for(const e of B.enemies){const D=ENEMY_BY_ID[e.id];healEnt(e,e.max*(D.kind==='boss'?r.bossPct:r.pct));puff(e.x,-10,'#ffb8e0',5)}   // 꽃가루 마술: 적 즉시 회복
    B.banner={text:'악몽의 가호 발동!',sub:`${r.name} · ${r.desc}`,t:2.2};B.shake=Math.max(B.shake,1.6);sfx.hit();
  }
}

/* ---------- 충격파: 얼음/보스 체력이 25%가 되면 1회. 베리를 뺀 모든 아군 유닛에게 최대 체력 20% 피해 + 기절 2초 ---------- */
const SHOCK=CFG.SHOCK;
function doShockwave(x){
  const B=G.B;
  for(const u of B.units)if(u.hp>0){dmg(u,u.max*SHOCK.pct,-1,{kb:SHOCK.kb,big:true});applyFx(u,'stun',SHOCK.stun)}
  if(B.berry.hp>0){B.berry.kbv=(B.berry.kbv||0)-SHOCK.kb;B.berry.hurt=0.12;B.berry.atk=null}   // 베리는 피해·기절 없이 넉백만
  B.parts.push({x,y:-2,vx:0,vy:0,g:0,life:0.9,max:0.9,wave:true,r:CFG.LANE_LEN*0.8,col:'#ffe9a8'});
  B.parts.push({x,y:-6,vx:0,vy:0,g:0,life:0.45,max:0.45,ring:true,r:26,col:'#ff9a4a',core:'#fff1b8'});
  B.banner={text:'충격파!',sub:'아군이 밀려나고 기절했어요',t:2.0};B.shake=Math.max(B.shake,5);B.freeze=Math.max(B.freeze,0.07);sfx.shockBoom();
}
function updateShock(dt){
  const B=G.B,info=B.info;
  if(info.w===0||B.over||B.finale)return;   // 튜토리얼에는 없음
  if(info.boss){   // 보스 라운드: 보스 체력 25%가 되면 보스가 충격파를 준비 (모션 후 발동)
    const e=B.boss;
    if(e&&e.hp>0&&!B.bossDead&&!e.shockDone&&e.hp<=e.max*0.25){e.shockDone=true;e.shockT=SHOCK.windup;B.banner={text:'충격파 준비!',sub:ENEMY_BY_ID[e.id].name+'이(가) 힘을 모으고 있어요',t:SHOCK.windup+0.3};sfx.shockWarn()}
  }else{   // 일반 라운드: 얼음 체력 25%가 되면 얼음탑이 충격파를 발사
    if(B.shockT>0){B.shockT-=dt;if(B.shockT<=0){B.shockT=0;doShockwave(bulbFront()+10)}}
    else if(!B.shockDone&&B.ice.hp<=B.ice.max*0.25){B.shockDone=true;B.shockT=SHOCK.windup;B.banner={text:'충격파 준비!',sub:'얼음탑이 떨리고 있어요',t:SHOCK.windup+0.3};sfx.shockWarn()}
  }
}

/* ---------- 교전 (유닛/적 공통 AI) ---------- */
function blocked(e,dir,list){for(const o of list)if(o!==e&&(o.x-e.x)*dir>0&&(o.x-e.x)*dir<3)return true;return false}
function doUnitAttack(u){
  const B=G.B,id=u.uid,foe=nearest(B.enemies,u.x,u.range),lv4=u.lv>=4;
  u.atkT=0.2;
  if(u.kind==='melee'){foe?dmg(foe,u.atk,1,{kb:0}):hurtIce(u.atk);return}
  if(u.kind==='aoe'){shoot('a',u.x+6,1,u.atk,'star',{speed:55,aoe:16,life:3,zone:lv4});return}                 // 야광별 Lv4: 빛 영역
  if(id==='icepack')shoot('a',u.x+6,1,u.atk,'snow',{speed:100,aoe:13,soft:true,fx:['slow',2.5],bonus:lv4});   // 작은 범위 + 둔화, Lv4: 둔화 중인 적에게 +40%
  else if(id==='slipper')shoot('a',u.x+6,1,u.atk,'arrow',{speed:120,pierce:lv4?1:0});                           // 양말 궁수 Lv4: 관통 1회
  else{   // 다람쥐 바드: 음표 3종 (+Lv4 보라 음표)
    const r=Math.random();
    if(lv4&&Math.random()<0.12)shoot('a',u.x+6,1,u.atk*0.6,'note_p',{speed:100,aoe:12,soft:true,kb:120});   // 보라: 낮은 확률, 작은 범위 + 넉백
    else if(r<0.2)shoot('a',u.x+6,1,u.atk*0.55,'note_y',{speed:110,fx:['stun',0.8]});                      // 노랑: 약한 단일 + 짧은 기절
    else if(r<0.45)shoot('a',u.x+6,1,u.atk*0.55,'note_r',{speed:100,aoe:12,soft:true});                    // 빨강: 약한 작은 범위
    else shoot('a',u.x+6,1,u.atk,'note',{speed:100});                                                      // 파랑: 일반 단일
  }
}
function updateUnits(dt){
  const B=G.B;
  for(const u of B.units){
    u.ph+=dt;u.atkT=Math.max(0,u.atkT-dt);u.hurt=Math.max(0,u.hurt-dt);u.sp=Math.max(0,(u.sp||0)-dt);
    updateFx(u,dt);
    if(u.lifeMax>0){   // 수명: 다 되면 스르르 사라짐 (사라지는 동안은 행동·피격 없음)
      if(u.dying){u.fade-=dt;if(u.fade<=0)u.gone=true;continue}
      u.life-=dt;if(u.life<=0){u.life=0;u.dying=true;u.fade=CFG.LIFE_FADE;u.atkT=0;u.hit=false;sfx.poof();continue}
    }
    if(u.haste>0)u.haste-=dt;
    if(u.puff>0)u.puff-=dt;
    const stunned=hasFx(u,'stun');
    u.cdT-=dt*rateMul(u)*(u.haste>0?1.4:1);
    if(stunned)continue;
    if(u.kind==='bomb'){   // 핫팩 폭탄병: 아군 사이를 뚫고 달려가 첫 적과 닿은 뒤 일정 거리 더 돌파해서 폭발. 적이 없으면 전구 탑까지 가서 터짐
      if(u.dash==null&&nearest(B.enemies,u.x,u.range))u.dash=24;
      const locked=iceLocked(),sp=u.spd*1.4*moveMul(u)*dt;
      u.hit=false;u.x=Math.min(locked?bulbFront()-40:bulbFront()-2,u.x+sp);   // 보스 라운드에서 적이 없으면 탑 앞에서 대기
      if(u.dash!=null)u.dash-=sp;
      if((u.dash!=null&&u.dash<=0)||(!locked&&u.x>=bulbFront()-2)){
        u.exploded=true;explode('a',u.x+6,CFG.HOTPACK_R,u.atk,{fx:u.lv>=4?['burn',4,u.atk*0.06]:null,ice:1,vfx:'bomb'});
        u.atkT=0.2;u.hp=0;
      }
      continue;
    }
    const foe=nearest(B.enemies,u.x,u.range),atIce=u.x>=bulbFront()-u.range&&!iceLocked(),engaged=foe||atIce;
    if(u.extraT>0){u.extraT-=dt;if(u.extraT<=0&&engaged)doUnitAttack(u)}   // 인형 병정 Lv4: 일정 확률로 2회 연속 공격
    if(engaged){
      u.hit=true;
      if(u.cdT<=0){
        u.cdT=u.int;doUnitAttack(u);
        if(u.uid==='bear'&&u.lv>=4&&Math.random()<0.25)u.extraT=0.18;
      }
    }else{
      u.hit=false;
      u.x=Math.min(bulbFront(),u.x+u.spd*moveMul(u)*dt);   // 줄 서지 않고 겹쳐서 전진 (여러 유닛이 동시에 공격)
    }
  }
}
/* 내려찍기: 앞쪽 범위의 아군(베리 포함)에게 큰 피해 + 기절 */
/* 얼음 숨결: 앞쪽 범위 아군을 둔화 + 약한 피해 */
function doBreath(e,D){
  const B=G.B,s=D.breath,x0=e.x-s.range,x1=e.x+4;
  for(const a of allies())if(a.hp>0&&a.x>=x0&&a.x<=x1){dmg(a,e.atk*0.4,-1,{kb:CFG.ALLY_KB,quiet:true,col:'#bfe9ff'});applyFx(a,'slow',s.slow)}
  for(let i=0;i<22;i++)B.parts.push({x:e.x-4-Math.random()*s.range,y:-6-Math.random()*8,vx:-20-Math.random()*40,vy:(Math.random()-.5)*14,g:0,life:0.5+Math.random()*0.3,max:0.8,col:i%3?'#eaf6ff':'#9fd8ff',sz:2});
  B.shake=Math.max(B.shake,0.8);sfx.hit();
}
/* 펭귄 친위병: 주변 적에게 얼음 보호막 */
function doAegis(e,D){
  const B=G.B,s=D.aegis;
  const list=s.one?[nearest(B.enemies.filter(o=>o!==e&&o.hp>0),e.x,s.range)].filter(Boolean):B.enemies;
  for(const o of list)if(o!==e&&o.hp>0&&Math.abs(o.x-e.x)<=s.range){
    const pct=ENEMY_BY_ID[o.id].kind==='boss'?s.bossPct:s.pct,v=o.max*pct;
    if(!(o.shield>=v)){o.shield=v;o.shieldT=6}
    puff(o.x,-8,'#bfe9ff',4);
  }
  puff(e.x,-10,'#eaf6ff',6);
}
/* 솜털 파이터 도약 킥 착지: 범위 피해 + 짧은 기절 */
function leapLand(e,D){
  const B=G.B,s=D.leap;
  for(const a of allies())if(a.hp>0&&Math.abs(a.x-e.x)<=s.area){dmg(a,e.atk*s.mul,-1,{kb:70,big:true,shake:2});applyFx(a,'stun',s.stun)}
  puff(e.x,-3,'#f0e4c8',10);B.shake=Math.max(B.shake,1.8);sfx.smack();
}
/* 갈고리 정비공: 가장 가까운 아군을 앞으로 끌어당김 */
function hookPull(e,D){
  const B=G.B,al=allies().filter(a=>a.hp>0&&a.x<e.x&&e.x-a.x>=24&&e.x-a.x<=D.hook.range);
  if(!al.length)return false;
  const rg=al.filter(a=>a.kind==='ranged'||a.kind==='aoe'),pool=rg.length?rg:al;   // 적당히 먼 거리(약 60)의 원거리 유닛을 우선 노림
  let t=pool[0];for(const a of pool)if(Math.abs((e.x-a.x)-60)<Math.abs((e.x-t.x)-60))t=a;
  t.pull={to:e.x-16};t.kbv=0;e.atkT=0.3;
  B.lines.push({x1:e.x-6,x2:t.x,life:0.4,max:0.4,col:'#c9c9d6'});sfx.hit();return true;
}
/* 폭탄 두더지: 아군 머리 위에 폭탄 표식 → 잠시 뒤 폭발 */
function dropBombs(e,D){
  const B=G.B,s=D.bombs,al=allies().filter(a=>a.hp>0);
  if(!al.length)return;
  const pickL=al.slice().sort(()=>Math.random()-.5);   // 서로 다른 아군을 노림 (한 명에게 몰리지 않게)
  for(let i=0;i<Math.min(s.n,pickL.length);i++){const a=pickL[i];B.marks.push({x:clamp(a.x+(Math.random()-.5)*28,BED_X+s.r+8,CFG.LANE_LEN-20),t:s.wind,max:s.wind,r:s.r,dmg:e.atk*s.mul})}
  e.atkT=0.4;
}
function updateMarks(dt){
  const B=G.B;
  for(const m of B.marks){m.t-=dt;if(m.t<=0){m.dead=true;explode('e',m.x,m.r,m.dmg,{vfx:'bomb',once:'bomb'})}}   // 폭탄은 아군에게만 피해 (근령이를 직접 맞혀 즉시 패배하는 일이 없도록)
  B.marks=B.marks.filter(m=>!m.dead);
  for(const l of B.lines)l.life-=dt;B.lines=B.lines.filter(l=>l.life>0);
  for(const z of B.lava){z.t-=dt;z.tick-=dt;if(z.tick<=0){z.tick+=0.5;for(const a of allies())if(a.hp>0&&Math.abs(a.x-z.x)<=z.r)applyFx(a,'burn',2.5,z.dps)}}
  B.lava=B.lava.filter(z=>z.t>0);
}
function doSlam(e,D){
  const B=G.B,s=D.slam,x0=e.x-s.range,x1=e.x+4;
  for(const a of allies())if(a.hp>0&&a.x>=x0&&a.x<=x1){dmg(a,e.atk*s.mul,-1,{kb:120,big:true,shake:3});applyFx(a,'stun',s.stun)}
  B.parts.push({x:e.x-s.range/2,y:-3,vx:0,vy:0,g:0,life:0.4,max:0.4,ring:true,r:s.range*0.75,col:'#d9c9a0',core:'#fff6d8'});
  for(let i=0;i<10;i++)B.parts.push({x:e.x-Math.random()*s.range,y:-2,vx:(Math.random()-.5)*60,vy:-15-Math.random()*30,g:90,life:0.4+Math.random()*0.3,max:0.7,col:i%2?'#d9c9a0':'#b8a77c',sz:2});
  B.shake=Math.max(B.shake,D.kind==='boss'?4.5:3);sfx.smack();
}
/* 공격 사거리: 방금 밀렸다면 밀린 거리만큼 더해 줌 (밀려도 공격 타이밍·횟수가 그대로) */
const atkRange=e=>e.range+(e.kbRec>0?clamp(e.x-(e.kbFrom==null?e.x:e.kbFrom),0,70):0);
function updateEnemies(dt){
  const B=G.B,ar=nmRule(),nmMul=(ar&&ar.mul)?ar.mul:1,nmRate=(ar&&ar.rate)?ar.rate:1;
  for(const e of B.enemies){
    const D=ENEMY_BY_ID[e.id];
    if(e.hp>0&&!e.dying&&e.x<=BED_X+CFG.BED_LOSE_DIST){hurtBed(e.atk);return}   // 적이 근령이에게 접근하면 즉시 패배
    e.ph+=dt;e.kbRec=Math.max(0,(e.kbRec||0)-dt);e.atkT=Math.max(0,e.atkT-dt);e.hurt=Math.max(0,e.hurt-dt);e.sp=Math.max(0,(e.sp||0)-dt);e.protect=Math.max(0,(e.protect||0)-dt);
    updateFx(e,dt);
    if(e.shieldT>0){e.shieldT-=dt;if(e.shieldT<=0)e.shield=0}
    if(D.rage&&!e.rageUsed&&e.hp<=e.max*D.rage.hp){e.rageUsed=true;e.rageT=D.rage.dur;puff(e.x,-8,'#ff6a4a',12);B.shake=Math.max(B.shake,2)}   // 자칼 수호자: 체력 50% 이하에서 1회 분노
    if(e.rageT>0)e.rageT-=dt;
    const atk=e.atk*(e.rageT>0?D.rage.mul:1);
    if(hasFx(e,'stun')){e.slamT=0;e.dblT=0;e.windT=0;e.dashing=false;e.leapT=0;continue}
    if(e.shockT>0){e.shockT-=dt;e.atkT=Math.max(e.atkT,0.25);if(e.shockT<=0){e.shockT=0;doShockwave(e.x)}continue}   // 보스 충격파: 제자리에서 힘을 모은 뒤 발동
    if(e.hidden&&nearest(allies(),e.x,D.ambush.range)){e.hidden=false;e.first=true;puff(e.x,-8,'#d8b8ff',8);sfx.crack()}   // 모자 상자: 뚜껑이 열리며 기습
    if(e.leapT>0){e.leapT-=dt;e.x+=e.leapV*dt;if(e.leapT<=0){e.leapT=0;leapLand(e,D)}continue}   // 솜털 파이터: 도약 중
    if(D.bombs){e.bombCd-=dt;if(e.bombCd<=0){e.bombCd=D.bombs.every;dropBombs(e,D)}}
    if(D.hook){e.hkCd-=dt;if(e.hkCd<=0){if(hookPull(e,D))e.hkCd=D.hook.every;else e.hkCd=1}}
    if(D.leap){e.leapCd-=dt;if(e.leapCd<=0){const t=nearest(allies(),e.x,D.leap.range);if(t&&Math.abs(t.x-e.x)>18){e.leapCd=D.leap.every;e.leapT=0.45;e.leapDur=0.45;e.leapV=-(e.x-t.x-8)/0.45}else e.leapCd=1}}
    if(e.dblT>0){   // 전갈의 두 번째 타격
      e.dblT-=dt;
      if(e.dblT<=0){const t2=nearest(allies(),e.x,atkRange(e));e.atkT=0.2;if(t2)dmg(t2,atk,-1,{kb:40})}
    }
    if(e.slamT>0){e.slamT-=dt;if(e.slamT<=0){e.slamT=0;doSlam(e,D)}continue}   // 내려찍기 준비 중에는 제자리
    e.cdT-=dt*rateMul(e)*nmRate;
    if(D.slam){
      e.skillCd-=dt;
      if(e.skillCd<=0&&nearest(allies(),e.x,D.slam.range)){e.slamT=0.6;e.skillCd=D.slam.every;e.atkT=0.6}
    }
    if(D.breath){e.brCd-=dt;if(e.brCd<=0&&nearest(allies(),e.x,D.breath.range)){e.brCd=D.breath.every;e.atkT=0.5;doBreath(e,D)}}
    if(D.aegis){e.aeCd-=dt;if(e.aeCd<=0){e.aeCd=D.aegis.every;doAegis(e,D)}}
    if(D.summon){   // 보스: 부하 소환
      e.sumCd-=dt;
      if(e.sumCd<=0){e.sumCd=D.summon.every;for(let i=0;i<D.summon.n;i++){const m=spawnEnemy(D.summon.id);m.x=e.x+6+i*9;if(D.summon.nr)m.noReward=true}}
    }
    const rg=atkRange(e),tgt=D.rush?(Math.abs(B.berry.x-e.x)<=rg?B.berry:null):nearest(allies(),e.x,rg);   // 돌격병은 아군 유닛을 무시하고 베리와 근령이만 노림
    if(tgt){
      e.hit=true;
      if(e.cdT<=0){
        e.cdT=e.int*(D.frenzy?Math.max(1-D.frenzy.max,1-D.frenzy.step*(e.combo||0)):1);e.combo=(e.combo||0)+1;e.atkT=0.2;   // 고철 톱날병: 연속 공격할수록 간격이 줄어듦
        const A=e.first?(e.first=false,atk*(D.ambush?D.ambush.mul:1)):atk;
        if(e.range>20&&!(D.melee&&tgt&&Math.abs(tgt.x-e.x)<=D.melee.range))shoot('e',e.x-(D.shotX||(D.shot==='spit'?11:5)),-1,A,D.shot||'yawn',{speed:D.shotSpeed||(D.shot==='spit'?85:70),h:D.shotH||(D.shot==='spit'?13:7),life:D.shot==='beam'?0.55:(D.aoe?2.2:1.4),aoe:D.aoe?D.aoe.r:0,col:D.aoe&&D.aoe.col,vfx:D.aoe&&D.aoe.vfx});   // 구불뱀은 입에서 발사
        else dmg(tgt,A,-1,{kb:40,big:e.first===false&&!!D.ambush});
        if(D.double)e.dblT=0.25;
      }
    }else{
      e.hit=false;if(!(e.kbRec>0))e.combo=0;   // 밀린 직후에는 연속 공격 횟수를 유지
      let mv=e.spd*moveMul(e)*nmMul;
      if(D.kind==='boss'){const BA=CFG.BOSS_ADVANCE;mv*=allies().some(a=>a.hp>0&&Math.abs(a.x-e.x)<=BA.hold)?BA.near:BA.far}   // 보스: 아군이 가까이 있으면 조금씩, 없으면 평소 속도로 전진
      e.x-=mv*dt;
    }
  }
}
function applyKnock(dt){   // 맞은 쪽이 뒤로 밀렸다가 멈춤
  const B=G.B;
  for(const e of B.enemies.concat(B.units,[B.berry])){
    if(e.sk){e.kbv=0;e.pull=null;continue}   // 스킬 중인 베리는 밀리지 않음
    if(e.pull){const d=e.pull.to-e.x;if(Math.abs(d)<=3||e.hp<=0)e.pull=null;else{e.x+=Math.sign(d)*Math.min(Math.abs(d),300*dt);if(e===B.berry)e.x=Math.min(e.x,bulbFront());e.kbv=0;continue}}   // 갈고리에 끌려오는 중
    if(!e.kbv)continue;
    e.x=clamp(e.x+e.kbv*dt,12,e.side==='e'?SPAWN_X():bulbFront());   // 넉백으로도 탑 뒤까지 밀려나지 않음
    e.kbv*=Math.max(0,1-dt*11);if(Math.abs(e.kbv)<3)e.kbv=0;
  }
}
/* 보스 처치 연출: 남은 적이 모두 흩어지고 → 카메라가 전구로 이동 → 얼음이 단계별로 깨지며 → 점등/클리어 */
function startFinale(){
  const B=G.B;
  for(const e of B.enemies){puff(e.x,-8,'#8e84d8',12);puff(e.x,-8,'#fff6d8',4)}
  B.enemies=[];B.shots=[];
  B.tClear=B.t;   // 보스를 쓰러뜨린 순간이 클리어 시간
  B.finale={t:0,stage:iceStage(B.ice.hp/B.ice.max),shardT:0,boss:!!B.info.boss,fx:0,bulbA:0};
  B.camFree=true;B.camTarget=clamp((B.info.boss&&B.bossPos!=null?B.bossPos:bulbFront()+16)-VW/2,0,CFG.LANE_LEN-VW);
  B.berry.atk=null;B.berry.moving=false;
}
/* 보스 라운드의 전구 위치: 보스가 쓰러진 자리에 전구가 생김 (보스 라운드에는 얼음·전구 탑이 없음) */
const bulbCenterX=()=>{const B=G.B;return B.info.boss&&B.bossPos!=null?B.bossPos:bulbFront()+16};
/* 보스 처치 연출: 흔들리며 번쩍이다 주저앉고(0~1.5초) → 빛으로 흩어지며 전구로 변함(1.5~2.8초) → 점등 */
function updateBossFinale(dt){
  const B=G.B,f=B.finale,bx=B.bossPos;
  f.fx-=dt;
  if(f.t<1.5){
    if(f.fx<=0){f.fx=0.09;puff(bx+(Math.random()-.5)*16,-4-Math.random()*22,Math.random()<.5?'#fff6d8':'#8e84d8',4);sfx.hit()}
    B.shake=Math.max(B.shake,1.8);
    if(f.t-dt<=0)sfx.crack();
  }else if(f.t<2.8){
    const p=(f.t-1.5)/1.3;f.bulbA=clamp(p*1.3,0,1);
    if(f.fx<=0){f.fx=0.05;for(let i=0;i<3;i++){const a=Math.random()*Math.PI*2,r=26+Math.random()*10;   // 빛 조각이 한 점으로 모여듦
      B.parts.push({x:bx+Math.cos(a)*r,y:-18+Math.sin(a)*r*0.6,vx:-Math.cos(a)*r*2.2,vy:Math.sin(a)*-r*1.3,g:0,life:0.45,max:0.45,col:['#ffffff','#fff1b8','#ffe48a','#bfe9ff'][i%4],sz:i===0?2:1})}}
    if(Math.floor((f.t-dt)*6)!==Math.floor(f.t*6))sfx.poof();
  }else{f.bulbA=1;B.corpseGone=true;if(f.t>=3.2)finishRound(true)}
}
function updateFinale(dt){
  const B=G.B,f=B.finale;f.t+=dt;
  if(f.boss){updateBossFinale(dt);return}
  if(f.t<1.0)return;   // 카메라가 전구 쪽으로 이동하는 동안 잠깐 대기
  const p=clamp((f.t-1.0)/2.0,0,1),ease=p*p*(3-2*p);
  B.ice.hp=B.ice.max*(1-ease);B.ice.idle=0;
  f.shardT-=dt;if(f.shardT<=0){f.shardT=0.13;B.ice.hurt=0.12;iceShards(3,false);sfx.hit()}   // 금이 가며 조각이 튐
  const st=iceStage(B.ice.hp/B.ice.max);
  if(st>f.stage&&st<5){f.stage=st;iceShards(14,true);B.shake=Math.max(B.shake,2.6);B.freeze=Math.max(B.freeze,0.04);sfx.crack()}   // 한 단계 더 깨짐
  if(p>=1){B.ice.hp=0;finishRound(true)}
}
/* 처치 보상 배율: 라운드가 오래 걸릴수록(목표 시간의 from 배 이후) 점점 줄어 min 배까지 */
function killRewardMul(){
  const B=G.B,K=CFG.KILL_DECAY,par=parTime(B.info),t=B.t;
  if(t<=par*K.from)return 1;if(t>=par*K.to)return K.min;
  return 1-(1-K.min)*(t-par*K.from)/(par*(K.to-K.from));
}
function sweepDead(){
  const B=G.B;
  for(const e of B.enemies)if(e.hp<=0&&!e.gone){
    e.gone=true;if(!e.noReward){B.earnedF=(B.earnedF||0)+e.reward*killRewardMul();B.earned=Math.round(B.earnedF);B.kills++;B.energy=Math.min(CFG.ENERGY_MAX,B.energy+0.5)}   // 시간이 다 돼서 흩어진 소환수는 보상 없음
    puff(e.x,-6,'#8e84d8',12);B.shake=Math.max(B.shake,1.2);
    if(ENEMY_BY_ID[e.id].kind==='boss'&&B.bossQ&&B.bossQ.length){B.nextBossT=3.5;puff(e.x,-14,'#fff6d8',30);B.shake=4;B.freeze=0.12;B.banner={text:'보스 격파!',sub:`${ENEMY_BY_ID[e.id].name} · 다음 보스가 곧 나타나요`,t:2.4}}   // 악몽 챌린지: 아직 남은 보스가 있음
    else if(ENEMY_BY_ID[e.id].kind==='boss'){B.bossDead=true;puff(e.x,-14,'#fff6d8',30);B.shake=4;B.freeze=0.12;B.bossPos=e.x;B.bossCorpse={id:e.id,x:e.x,yo:e.yo||0,ph:e.ph,dark:e.dark};B.banner={text:'보스 격파!',sub:ENEMY_BY_ID[e.id].name,t:2.2}}   // 보스가 부서지면 남은 적이 모두 쓰러지고, 카메라가 전구로 이동해 얼음이 깨짐
    if(e.reward>0)B.parts.push({x:e.x,y:-14,vx:0,vy:-18,g:0,life:0.9,max:0.9,col:'#f2c14e',sz:1,coin:true,txt:'+'+(()=>{const v=e.reward*killRewardMul();return Math.round(v*10)/10})()});sfx.pop&&sfx.pop();
  }
  B.enemies=B.enemies.filter(e=>!e.gone);
  if(B.bossDead&&!B.finale)startFinale();
  for(const u of B.units)if(u.hp<=0&&!u.gone){u.gone=true;
    if(u.kind==='bomb'&&!u.exploded){u.exploded=true;explode('a',u.x+2,CFG.HOTPACK_R,u.atk,{fx:u.lv>=4?['burn',4,u.atk*0.06]:null,ice:1,vfx:'bomb'})}   // 핫팩 폭탄병: 가는 도중 체력이 0이 되면 그 자리에서 폭발
    puff(u.x,-6,'#fbf8f3',9,true)}
  B.units=B.units.filter(u=>!u.gone);
}

/* ---------- 베리 자동 공격 (가까우면 휘두르기 / 중간이면 던지기 / 멀면 없음) ---------- */
/* ---------- 베리 스킬: 우클릭 방향으로 달려가 뼈다귀를 문 채 휠윈드 → 원래 자리로 복귀 ---------- */
function useSkill(wx){
  const B=G.B;if(!B)return false;const b=B.berry;
  if(B.over||B.finale||b.sk||b.skCd>0||b.hp<=0||hasFx(b,'stun')){if(b&&!b.sk&&b.skCd>0)sfx.no();return false}
  const tx=clamp(clamp(wx,b.x-CFG.SKILL.reach,b.x+CFG.SKILL.reach),16,bulbFront());   // 최대 사거리 밖을 누르면 최대 사거리 끝에서 시전
  b.sk={phase:'dash',ox:b.x,tx,t:0,tick:0};
  if(B.tut)B.tut.skill=true;
  b.skCd=b.skCdMax=stat.skillCd();b.atk=null;b.face=tx>=b.x?'r':'l';
  sfx.skillGo();return true;
}
function skillHit(b){
  const B=G.B,R=stat.skillRadius(),d=stat.skillHit(),acc=b.sk.acc||(b.sk.acc=new Map());
  for(const e of B.enemies)if(e.hp>0&&!(e.protect>0)&&Math.abs(e.x-b.x)<=R){
    dmg(e,d,e.x>=b.x?1:-1,{kb:30,nonum:true});   // 타격마다 숫자를 띄우지 않고 총 피해를 모아서 마지막에 표시
    const a=acc.get(e)||{tot:0,x:e.x};a.tot+=d;a.x=e.x;acc.set(e,a);
  }
  B.parts.push({x:b.x,y:-6,vx:0,vy:0,g:0,life:0.28,max:0.28,wave:true,r:R*1.1,col:'#ffffff'});   // 타격 파동
  sfx.skillSpin();
  B.shake=Math.max(B.shake,0.7);
}
function updateSkill(dt){
  const B=G.B,b=B.berry,s=b.sk,S=CFG.SKILL;
  if(s.phase==='spin'){
    s.t+=dt;b.moving=false;s.tick-=dt;
    const iv=S.spinT/S.ticks;
    while(s.tick<=0&&(s.n||0)<S.ticks){s.tick+=iv;s.n=(s.n||0)+1;skillHit(b)}   // 정확히 ticks 번만 타격
    if(s.t>=S.spinT){
      s.phase='back';sfx.skillBack();
      if(s.acc)for(const [e,a] of s.acc)B.parts.push({x:a.x+(Math.random()-.5)*6,y:-18,vx:0,vy:-26,g:30,life:1.0,max:1.0,num:Math.round(a.tot),col:'#fff6d0',big:true});   // 총 피해
      s.acc=null;
    }
    return;
  }
  const goal=s.phase==='dash'?s.tx:s.ox,d=goal-b.x,step=S.dashSpd*dt;
  b.face=d>=0?'r':'l';b.moving=true;b.ph+=dt*2;
  if(Math.abs(d)<=step){
    b.x=goal;
    if(s.phase==='dash'){s.phase='spin';s.t=0;s.tick=0;puff(b.x,-4,'#f0e4c8',8);sfx.smack()}
    else{b.sk=null;b.moving=false;b.face='r';puff(b.x,-4,'#f0e4c8',6)}
  }else{
    b.x+=Math.sign(d)*step;
    if(Math.random()<0.5)B.parts.push({x:b.x,y:-2,vx:(Math.random()-.5)*20,vy:-8-Math.random()*10,g:20,life:0.3,max:0.3,col:'#e8e0c8',sz:1});   // 달릴 때 먼지
  }
}
function updateBerry(dt){
  const B=G.B,b=B.berry;
  updateFx(b,dt);
  b.skCd=Math.max(0,(b.skCd||0)-dt);
  if(b.sk){updateSkill(dt);b.hurt=0;return}
  const stun=hasFx(b,'stun'),dir=stun?0:(K.right?1:0)-(K.left?1:0);
  if(stun)b.atk=null;
  b.moving=dir!==0;
  if(dir){b.x=clamp(b.x+dir*CFG.BERRY_SPEED*moveMul(b)*dt,12,bulbFront());   // 얼음탑 앞까지만 (적 뒤로 넘어가 안전하게 공격하는 꼼수 방지)
    b.ph+=dt;b.face=dir>0?'r':'l'}
  b.hurt=Math.max(0,b.hurt-dt);b.cdT-=dt*rateMul(b);
  const foe=nearest(B.enemies,b.x,stat.rangedRange());
  const mr=stat.meleeRange();
  if(foe)b.face=foe.x>=b.x?'r':'l';
  if(b.atk){   // 공격 모션 진행 + 타격 시점에 효과 적용
    const a=b.atk;a.t+=dt;
    const p=a.t/a.dur;
    if(!a.hit&&p>=a.hitAt){
      a.hit=true;const d=b.face==='r'?1:-1;
      if(a.kind==='melee'){
        for(const e of B.enemies){const dx=(e.x-b.x)*d;if(dx>=-4&&dx<=mr)dmg(e,stat.meleeDmg(),d,{kb:130,big:true,shake:2.4,stop:0.05})}
        if(b.x>=bulbFront()-mr){hurtIce(stat.meleeDmg(),true);B.shake=Math.max(B.shake,1.6)}   // 범위 안에 전구(얼음)가 있으면 적과 함께 같이 맞음
      }else shoot('a',b.x+d*8,d,stat.rangedDmg(),'bone',{speed:130,pierce:stat.pierce(),life:1.2});
    }
    if(a.t>=a.dur)b.atk=null;
  }
  if(!b.atk&&b.cdT<=0&&!stun){
    let kind=null;
    if(foe)kind=Math.abs(foe.x-b.x)<=mr?'melee':'ranged';
    else if(b.x>=bulbFront()-mr&&!iceLocked()){kind='melee';b.face='r'}
    else if(bulbFront()-b.x<=stat.rangedRange()&&!iceLocked()){kind='ranged';b.face='r'}   // 적이 없어도 얼음이 원거리 사거리 안이면 뼈다귀를 던져서 얼음을 때림
    if(kind){
      const iv=stat.atkInt();b.cdT=iv;
      b.atk={kind,t:0,dur:Math.min(kind==='melee'?0.5:0.6,iv),hit:false,hitAt:kind==='melee'?0.45:0.3};
    }
  }
}

/* ---------- 메인 업데이트 ---------- */
function finishRound(win){
  const B=G.B;if(B.over)return;
  B.over=win?'win':'lose';B.overT=0;if(win&&B.tClear==null)B.tClear=B.t;   // 클리어 시간 기록
  if(win){sfx.win();B.lit=0.01;for(let i=0;i<44;i++)B.parts.push({x:bulbCenterX(),y:-38,vx:(Math.random()-.5)*190,vy:-30-Math.random()*100,g:170,life:1.3,max:1.3,col:['#e8f9ff','#bfe9ff','#8fc9e8','#ffe48a'][i%4],sz:2+(i%3===0?1:0)});B.shake=3}
  else sfx.lose();
  if(win&&bossCutIds(B.info).length)B.cutPending=true;   // 이야기가 있으면 결과 버튼 대신 자동으로 컷신으로 넘어감
  if(win)for(const e of B.enemies){e.vt=0;e.vd=clamp((bulbCenterX()-16-e.x)/500,0,0.4)+Math.random()*0.1}   // 전구가 켜지면 남은 적은 전구에서 먼 쪽부터 차례로 소멸
}
const VANISH_T=0.5;
function updateVanish(dt){   // 소멸 연출: 대기 → 위로 떠오르며 투명해짐 + 반짝이는 빛 조각
  const B=G.B;let boom=false;
  for(const e of B.enemies){
    if(e.vt==null)continue;e.vt+=dt;
    if(e.vt>=e.vd&&!e.pf){e.pf=true;boom=true;const n=(ENEMY_BY_ID[e.id].kind==='boss'?20:7);
      for(let i=0;i<n;i++)B.parts.push({x:e.x+(Math.random()-.5)*10,y:-4-Math.random()*14,vx:(Math.random()-.5)*20,vy:-18-Math.random()*30,g:-6,life:0.6+Math.random()*0.4,max:1,col:['#ffffff','#fff1b8','#bfe9ff','#e8d8ff'][i%4],sz:i%3===0?2:1})}
  }
  if(boom)sfx.poof();
}
function updateParts(dt){
  const B=G.B;
  for(const p of B.parts){p.life-=dt;p.x+=p.vx*dt;p.vy+=(p.g||0)*dt;p.y+=p.vy*dt;if(p.roll&&p.y>0){p.y=0;p.vy=0;p.vx*=0.96}}
  B.parts=B.parts.filter(p=>p.life>0);
}
function updateBattle(dt){
  const B=G.B;if(!B.over)B.berryMin=Math.min(B.berryMin==null?1:B.berryMin,B.berry.hp/B.berry.max);   // 이번 라운드에서 베리 체력이 가장 낮았던 비율 (별 조건)
  if(!(B.tut&&tutFrozen(B)))B.t+=dt;G.time+=dt;   // 튜토리얼 안내로 멈춰 있는 동안은 경과 시간도 멈춤
  if(B.bubble){B.bubble.t-=dt;if(B.bubble.t<=0)B.bubble=null}
  B.bed.hurt=Math.max(0,B.bed.hurt-dt);B.bed.pain=Math.max(0,B.bed.pain-dt);
  {const tgt=B.camFree?B.camTarget:clamp(B.berry.x-VW*CFG.CAM_BERRY,0,CFG.LANE_LEN-VW);B.camX+=(tgt-B.camX)*Math.min(1,dt*(B.finale?3.2:12))}   // 처치 연출 중에는 카메라를 천천히 이동   // 카메라: 베리를 따라가거나(기본) 휠/미니맵으로 자유 이동
  B.ice.hurt=Math.max(0,B.ice.hurt-dt);
  B.shake=Math.max(0,B.shake-dt*14);B.red=Math.max(0,B.red-dt);
  if(B.freeze>0){B.freeze-=dt;updateParts(dt*0.25);return}   // 히트스톱: 강타 순간 잠깐 멈춤
  if(B.tut){tutUpdate(dt);if(tutFrozen(B))return}   // 튜토리얼: 시키는 대로 하기 전·안내를 읽는 동안에는 게임이 멈춤
  updateParts(dt);
  if(B.finale&&!B.over){updateFinale(dt);return}   // 보스 처치 연출 중에는 전투를 멈춤
  if(B.over){B.overT+=dt;if(B.over==='win'){B.lit=Math.min(1,B.lit+dt*1.5);updateVanish(dt);
      if(B.cutPending&&B.overT>=2.0&&!B.cutRan){B.cutRan=true;openResult();withScenes(()=>{G.state='result';G.time=0})}}   // 불이 켜진 다음 컷신 자동 재생 → 끝나면 결과 화면
    return}
  B.energy=Math.min(CFG.ENERGY_MAX,B.energy+stat.energyRate()*dt);
  if(B.berry.hp>0)B.berry.hp=Math.min(B.berry.max,B.berry.hp+B.berry.max*stat.regen()*dt);   // 베리 체력 천천히 회복
  if(DBG.enabled){if(DBG.infEnergy)B.energy=CFG.ENERGY_MAX;if(DBG.godBerry)B.berry.hp=B.berry.max}
  for(let i=0;i<B.cd.length;i++)if(B.cd[i]>0)B.cd[i]=Math.max(0,B.cd[i]-dt);
  runQueue();updateBerry(dt);updateUnits(dt);updateEnemies(dt);applyKnock(dt);updateShots(dt);updateZones(dt);updateMarks(dt);updateSpawns(dt);updateElite();updateShock(dt);updateNm(dt);sweepDead();
  B.ice.idle+=dt;if(B.ice.idle>5)B.ice.hp=Math.min(B.ice.max,B.ice.hp+B.ice.max*0.01*dt);   // 오래 안 맞으면 얼음 재생
  if(B.ice.hp<=0){B.ice.hp=0;finishRound(true)}
  else if(B.berry.hp<=0){B.loseWhy='berry';finishRound(false)}
}

/* 보스를 처음 쓰러뜨렸을 때 열리는 이야기(월드 클리어 컷신·엔딩): 전구가 켜진 뒤 자동으로 재생 */
function bossCutIds(info){
  if(!info.boss||info.w<1||info.w>6||info.r!==WORLDS[info.w].rounds-1||G.prog[info.w][info.r]!==0)return [];
  return (info.w<=5?['c'+info.w]:['ending','nightmare']).filter(id=>!G.sc[id]);
}
/* 결과 화면으로: 별 계산 + 보상 */
function openResult(){
  const B=G.B,win=B.over==='win',info=B.info;
  const newScenes=[];
  let stars=0,starFlags=[false,false,false];const rewards=[{label:'처치 보상',val:B.earned|0,always:true}];   // 보상 내역 (결과 화면에 항목별로 표시)
  if(win){
    const tcs=B.tClear==null?B.t:B.tClear;
    starFlags=[true,(B.berryMin==null?1:B.berryMin)>=0.6,Math.floor(tcs)<=parTime(info)];   // ★1 클리어 · ★2 베리 체력이 60% 미만으로 내려간 적 없이 클리어(회복해도 불가) · ★3 목표 시간 이내 클리어
    stars=starFlags.filter(Boolean).length;
    const tc=Math.floor(B.tClear==null?B.t:B.tClear),tr=timeReward(info,tc),mmss=s=>`${String(Math.floor(s/60)).padStart(2,'0')}:${String(Math.floor(s%60)).padStart(2,'0')}`;
    rewards.push({label:tr.val>0?`클리어 보상 (${mmss(tc)})`:`클리어 보상 (${mmss(tc)} · 시간 초과)`,val:tr.val,always:true});   // 빨리 클리어할수록 많이, 한계 시간 이후엔 0
    const old=G.prog[info.w][info.r];
    G.prog[info.w][info.r]=Math.max(old,stars);
    if(old===0)rewards.push({label:'첫 클리어 보너스',val:CFG.FIRST_CLEAR});
    if(old===0&&info.r===WORLDS[info.w].rounds-1&&info.w<WORLDS.length-1&&worldUnlocked(info.w+1))G.focusW=info.w+1;   // 새로 해금된 월드가 가장 최근 기준이 됨
    if(old===0&&info.w>=1&&info.w<=6){   // 처음 클리어한 라운드가 열어 주는 이야기: 월드 1라운드 = 새 꿈 친구가 찾아옴, 월드 보스 = 클리어 컷신 (6-6은 엔딩)
      if(info.r===0)newScenes.push('u'+info.w);
      if(info.r===WORLDS[info.w].rounds-1)newScenes.push(...(info.w<=5?['c'+info.w]:['ending','nightmare']));
    }
  }
  const coins=rewards.reduce((a,r)=>a+r.val,0);
  G.coins+=coins;save();
  const freshScenes=newScenes.filter(id=>!G.sc[id]),joinScenes=freshScenes.filter(id=>/^u\d$/.test(id));   // 꿈 친구 합류 장면은 클리어 직후 바로, 나머지는 결과 화면의 버튼을 누를 때
  G.result={win,stars,starFlags,coins,rewards,info,scenes:freshScenes.filter(id=>!joinScenes.includes(id)),kills:B.kills,timeTip:win?(()=>{const tr=timeReward(info,0),m=s=>`${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;return `만점 ${m(tr.par)} 이내 · ${m(tr.lim)} 넘으면 0`})():''};G.B=null;G.state='result';G.time=0;
  if(joinScenes.length)playScenes(joinScenes,()=>{G.state='result';G.time=0});   // 컷신이 끝나면 결과 화면
}
function nextRound(){   // 결과 → 다음 라운드(있으면) 또는 레벨 선택
  const {w,r}=G.result.info,W=WORLDS[w];
  if(r<W.rounds-1)startRound(w,r+1);
  else if(w<WORLDS.length-1){G.selWorld=w+1;G.state='levels'}else G.state='levels';
}
