'use strict';
/* ============================================================
   개발자 모드 (개발자 패널)
   ▶ 켜고 끄는 법: F2 키 (끌 때 켜 둔 효과도 모두 원래대로. 패널 접힘 상태의 X 버튼도 같음)
   ▶ 아예 막고 싶으면 index.html 에서 이 파일의 <script> 줄을 지우세요.
   ============================================================ */

const DBG_SPEED=[0.5,1,2,4];
const DBG_ENEMIES=['slime','pillow','yawn'];
let dbgEnemyIdx=0;
const dbgCycle=(list,v)=>list[(list.indexOf(v)+1)%list.length];

function toggleDebug(){const on=!DBG.enabled;DBG.enabled=on;DBG.fold=false;if(!on){DBG.infEnergy=false;DBG.godBerry=false;DBG.godBed=false;DBG.speed=1}}
function drawDebug(){
  if(!DBG.enabled)return;
  txt('DEBUG',10,562,12,'rgba(255,255,255,.6)','left','');
  const x=690,y=52,w=254,h=DBG.fold?40:451;
  glass(x,y,w,h);
  txt('개발자 모드',x+w/2-14,y+22,16,C.cream,'center','');
  button(x+6,y+6,28,26,DBG.fold?'+':'−',()=>{DBG.fold=!DBG.fold},{style:'soft',size:15});   // 접기/펴기 (게임 화면을 가릴 때)
  if(DBG.fold)button(x+w-34,y+6,28,26,'X',()=>{DBG.enabled=false;DBG.fold=false;DBG.infEnergy=false;DBG.godBerry=false;DBG.godBed=false;DBG.speed=1},{style:'soft',size:13});
  if(DBG.fold)return;
  button(x+w-34,y+6,28,26,'X',()=>{DBG.enabled=false;DBG.fold=false;DBG.infEnergy=false;DBG.godBerry=false;DBG.godBed=false;DBG.speed=1},{style:'soft',size:13});
  const bw=112,bh=30,gx=x+10,gx2=x+w-10-bw;
  let row=0;const ry=()=>y+44+row*33;
  const pair=(l1,f1,l2,f2)=>{button(gx,ry(),bw,bh,l1,f1,{style:'soft',size:13});if(l2)button(gx2,ry(),bw,bh,l2,f2,{style:'soft',size:13});row++};
  const B=G.B,play=G.state==='play'&&!!B&&!B.over;
  const on=v=>v?'ON':'OFF';
  pair('에너지 무한 '+on(DBG.infEnergy),()=>{DBG.infEnergy=!DBG.infEnergy},'에너지 가득',()=>{if(play)B.energy=CFG.ENERGY_MAX});
  pair('베리 무적 '+on(DBG.godBerry),()=>{DBG.godBerry=!DBG.godBerry},'근령이 보호 '+on(DBG.godBed),()=>{DBG.godBed=!DBG.godBed});
  pair('게임 속도 ×'+DBG.speed,()=>{DBG.speed=dbgCycle(DBG_SPEED,DBG.speed)},'적 전멸',()=>{if(play)for(const e of B.enemies)e.hp=0});
  pair('즉시 클리어',()=>{if(play)finishRound(true)},'즉시 실패',()=>{if(play)finishRound(false)});
  pair('얼음 -50%',()=>{if(play)B.ice.hp=Math.max(1,B.ice.hp*0.5)},'적 소환 ('+ENEMY_BY_ID[DBG_ENEMIES[dbgEnemyIdx]].name.slice(0,3)+')',()=>{if(play){spawnEnemy(DBG_ENEMIES[dbgEnemyIdx]);dbgEnemyIdx=(dbgEnemyIdx+1)%DBG_ENEMIES.length}});
  pair('꿈조각 +1000',()=>{G.coins+=1000;save()},'꿈조각 0',()=>{G.coins=0;save()});
  pair('월드 전부 해금',()=>{for(const p of G.prog)for(let i=0;i<p.length;i++)if(!p[i])p[i]=1;save()},'진행 초기화',()=>{wipeAll()});
  pair('도감 전부 열기',()=>{for(const e of ENEMIES)G.seen[e.id]=1;for(let w=1;w<G.prog.length;w++)if(!G.prog[w][0])G.prog[w][0]=1;save()},'도감 초기화',()=>{G.seen={};save()});   // 친구는 월드 1번째 라운드 클리어 처리로 해금
  pair('스토리 전부 해금',()=>{STORY_ORDER.forEach(id=>G.sc[id]=1);save()},'스토리 초기화',()=>{G.sc={};save()});   // 스토리 화면에서 모든 장면을 바로 확인
  pair('베리 강화 MAX',()=>{for(const k in G.up)G.up[k]=CFG.UP_MAX;save()},'친구 Lv MAX',()=>{G.unitLv=UNITS.map(()=>CFG.UP_MAX);save()});
  txt(`꿈조각 ${G.coins}  ·  전구 ${totalCleared()}/${TOTAL_ROUNDS}`,x+w/2,ry()+8,13,C.cream,'center','','normal');
  row++;
  txt('※ 꿈조각·진행·강화는 저장에도 반영돼요',x+w/2,ry()+4,12,'rgba(255,255,255,.6)','center','','normal');
}
