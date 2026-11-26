'use strict';
/* 튜토리얼 (월드 0 "꿈의 입구"): 전투 중에 단계별 안내를 띄우고, 직접 해 보면 다음 단계로 넘어감.
   베리 이동 → 꿈 에너지로 친구 소환 → 친구의 체력 → 친구의 수명 → 소환 대기열 → 베리 스킬(우클릭 / 땅 터치) → 맵 둘러보기 → 목표 */

/* kind: 'act' = 시키는 대로 해야 넘어가는 단계(그 전까지 게임이 멈춰 있음) / 'info' = 읽고 [>]를 누르면 넘어가는 단계(게임 멈춤) / last = 마지막(게임 진행) */
const TUT_STEPS=[
  {title:'베리 움직이기',kind:'act',hl:['berry'],
   text:TOUCH?'화면의 왼쪽 절반이나 오른쪽 절반을 누르고 있으면 베리가 그쪽으로 움직여요. 누르면 게임이 시작돼요. 공격은 가까운 적에게 자동으로 나가요.'
    :'[A][D] 또는 [←][→] 키로 베리를 좌우로 움직여 보세요. 키를 누르면 게임이 시작돼요. 공격은 가까운 적에게 자동으로 나가요.',
   go:(B,T)=>K.left||K.right,
   done:(B,T)=>Math.abs(B.berry.x-T.x0)>=30},
  {title:'꿈 에너지로 친구 소환',kind:'act',hl:['energy','card1'],
   text:'왼쪽 아래 꿈 에너지가 5 이상이면 '+(TOUCH?'':'[1] 키나 ')+'인형 병정 카드를 눌러 친구를 불러 보세요. 친구들은 앞으로 걸어가며 자동으로 싸워요.',
   done:(B,T)=>T.summoned||B.units.length>0},
  {title:'꿈 친구의 체력',kind:'info',hl:['unithp'],
   text:'친구 머리 위의 초록색 줄이 체력이에요. 적에게 맞으면 줄어들고, 0이 되면 쓰러져요. 평소에는 맞기 전까지 보이지 않아요. 쓰러진 친구는 에너지를 들여 다시 불러야 해요.'},
  {title:'꿈 친구의 수명',kind:'info',hl:['unitlife'],
   text:'베리는 근령이의 꿈 에너지를 빌려 친구들을 잠시 살아 움직이게 해요. 체력줄 바로 아래 가는 파란 줄이 수명이에요. 다 닳으면 친구는 스르르 사라지니, 필요하면 다시 불러 주세요! 카드의 시계 옆 숫자가 그 친구의 수명(초)이에요.'},
  {title:'소환 대기열',kind:'info',hl:['queue'],
   text:'에너지나 쿨다운이 모자랄 때 카드를 누르면 에너지 바 옆 대기열(최대 5칸)에 쌓여요. 앞 칸부터 소환할 수 있게 되는 대로 자동으로 불러내요. 같은 친구를 여러 칸에 넣어도 돼요. 대기열의 아이콘을 다시 누르면 취소돼요!'},
  {title:TOUCH?'베리 스킬 (땅 터치)':'베리 스킬 (우클릭)',kind:'act',hl:['skillbar'],toast:2.4,
   text:TOUCH?'땅에 노란 띠가 보이면 스킬 준비 완료! 노란 띠 근처의 땅을 톡 눌러 보세요. 베리가 달려가 휠윈드를 쓰고 돌아와요. 쿨타임은 베리 체력바 아래 줄에 나와요.'
    :'마우스 오른쪽 버튼으로 땅의 노란 띠 안을 눌러 보세요! 베리가 달려가 휠윈드를 쓰고 돌아와요. 쿨타임은 베리 체력바 아래 줄에 나와요.',
   done:(B,T)=>T.skill},
  {title:'맵 둘러보기',kind:'act',hl:['minimap'],
   text:TOUCH?'위쪽 미니맵을 누르거나 끌어서 맵을 둘러보세요. [베리 시점으로] 버튼을 누르면 다시 베리를 따라가요.'
    :'마우스 휠을 굴리거나 위쪽 미니맵을 눌러 맵을 둘러보세요. [Space]를 누르면 다시 베리를 따라가요.',
   done:(B,T)=>B.camFree},
  {title:'목표',kind:'last',hl:['tower'],last:true,
   text:'오른쪽 얼음탑의 얼음을 깨뜨리면 클리어! 적이 근령이(침대)에게 닿거나 베리가 쓰러지면 바로 실패예요! 에너지가 찰 때마다 친구를 불러 보세요.',
   done:()=>false},
];

const TUT_SKILL_STEP=TUT_STEPS.findIndex(s=>s.hl.includes('skillbar'));
const tutNew=()=>({i:0,max:0,toast:0,x0:null,summoned:false,skill:false,go:false});
const tutStep=T=>TUT_STEPS[T.i];
const tutShowHp=B=>!!(B.tut&&tutStep(B.tut).hl.includes('unithp'));   // 체력 안내 단계에서만 만피 체력바도 보여줌

/* 게임이 멈춰 있어야 하는 때: 이전 단계 다시 읽는 중 / 읽는 단계 / 아직 시작 동작을 안 한 행동 단계 (단계를 막 넘긴 직후 toast 동안은 계속 진행) */
function tutFrozen(B){
  const T=B.tut;if(!T)return false;
  if(T.i<T.max)return true;
  if(T.toast>0)return false;
  const s=tutStep(T);
  if(s.last)return false;
  if(s.kind==='info')return true;
  return s.go?!T.go:true;
}
function tutAdvance(T){T.i++;if(T.i>T.max){T.max=T.i;T.go=false}}
function tutUpdate(dt){
  const B=G.B,T=B.tut;if(!T||B.over)return;
  if(T.toast>0)T.toast-=dt;
  if(T.x0===null)T.x0=B.berry.x;
  /* 친구를 가리키는 단계에서는 카메라를 친구에게 맞춤 (친구는 근령이 침대 쪽에서 출발해 화면 밖일 수 있음), 끝나면 베리 시점으로 복귀 */
  if(tutStep(T).hl.some(h=>h==='unithp'||h==='unitlife')&&B.units.length){if(!T.cam){T.cam=true;camLookAt(B.units[0].x)}}
  else if(T.cam){T.cam=false;B.camFree=false}
  if(T.i<T.max)return;   // 지난 단계를 다시 읽는 중에는 진행 판정 안 함
  const s=tutStep(T);
  if(s.go&&!T.go&&s.go(B,T))T.go=true;
  if(s.kind==='act'&&s.done(B,T)){tutAdvance(T);T.toast=s.toast||1.4;sfx.buy()}
}
function tutPrev(T){if(T.i>0)T.i--}
function tutNext(T){
  if(T.i<T.max){T.i++;return}
  const s=tutStep(T);
  if(s.kind==='info'){tutAdvance(T);sfx.buy()}
}

/* 강조 표시: 반짝이는 테두리 */
function tutBox(x,y,w,h){
  const a=0.55+0.4*Math.sin(G.time*7);
  mg.save();mg.strokeStyle=`rgba(255,226,122,${a.toFixed(2)})`;mg.lineWidth=3;mg.strokeRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
  mg.strokeStyle=`rgba(20,38,44,${(a*0.6).toFixed(2)})`;mg.lineWidth=1;mg.strokeRect(Math.round(x)-2,Math.round(y)-2,Math.round(w)+4,Math.round(h)+4);mg.restore();
}
function tutHighlights(B,list){
  const cx=camX(),b=B.berry,bx=(b.x-cx)*ZOOM;
  for(const h of list){
    if(h==='berry')tutBox(bx-30,(BATTLE_GY-24)*ZOOM,60,(24+6)*ZOOM);
    else if(h==='energy')tutBox(16,QROW.y,330,QROW.h);
    else if(h==='queue')tutBox(356,QROW.y,CFG.QUEUE_MAX*QROW.step+68,QROW.h);
    else if(h==='card1')tutBox(64,476,112,86);
    else if(h==='minimap')tutBox(334,40,292,20);
    else if(h==='skillbar')tutBox(bx-40,(BATTLE_GY-14)*ZOOM-16,80,30);
    else if(h==='tower')tutBox((bulbFront()-4-cx)*ZOOM,(BATTLE_GY-60)*ZOOM,38*ZOOM,64*ZOOM);
    else if((h==='unitlife'||h==='unithp')&&B.units.length){
      /* 체력줄은 머리 위 1칸(uy+4~8), 수명줄은 그 바로 아래 1칸(uy+8~12). 각각 얇게 감싸고 글자는 위/아래로 */
      const u=B.units[0],ux=Math.round((u.x-cx)*ZOOM),uy=Math.round((BATTLE_GY+(u.yo||0)-26)*ZOOM);
      if(h==='unithp'){tutBox(ux-22,uy+1,44,10);txt('체력',ux,uy-12,14,'#ffe27a','center',C.deep)}
      else{tutBox(ux-22,uy+8,44,9);txt('◀ 수명',ux+30,uy+13,14,'#ffe27a','left',C.deep)}
    }
  }
}
function drawTutorial(){
  const B=G.B,T=B.tut;if(!T||B.over)return;
  const s=TUT_STEPS[T.i],n=TUT_STEPS.length,x=120,y=68,w=640,h=100;
  tutHighlights(B,s.hl);
  if(TOUCH&&T.i===0){   // 이동 단계: 화면 좌우 절반을 누르라는 표시
    tutBox(8,224,468,192);tutBox(484,224,468,192);
    txt('◀ 누르고 있기',150,252,22,'#ffe27a','center',C.deep);txt('누르고 있기 ▶',810,252,22,'#ffe27a','center',C.deep);
  }
  mg.fillStyle='rgba(0,0,0,.35)';mg.fillRect(x+3,y+3,w,h);
  mg.fillStyle='rgba(18,34,42,.92)';mg.fillRect(x,y,w,h);borderRect(x,y,w,h,2,'rgba(255,226,122,.8)');
  txt(`튜토리얼 ${T.i+1} / ${n}`,x+16,y+16,12,'#b9d3cf','left','','normal');
  txt(s.title,x+120,y+16,15,C.amber,'left','');
  wrapText(s.text,x+16,y+42,w-32,21,15,C.cream,'left');
  for(let i=0;i<n;i++){mg.fillStyle=i<T.i?C.amber:(i===T.i?'#ffffff':'rgba(255,255,255,.25)');mg.fillRect(x+w-16-(n-i)*14,y+11,10,6)}   // 진행 점
  button(...tz([776,62,150,26],[770,74,176,40]),'튜토리얼 끄기',()=>{B.tut=null},{style:'dark',size:12});
  {const bw=tz(36,56),bh=tz(26,40),by=y+h+6,canPrev=T.i>0,canNext=T.i<T.max||s.kind==='info',dim={color:'rgba(20,38,44,.5)',text:'#6b7d80'};
   button(x+w-bw*2-8,by,bw,bh,'<',()=>tutPrev(T),{style:'dark',size:16,disabled:!canPrev,...(canPrev?{}:dim)});
   button(x+w-bw-4,by,bw,bh,'>',()=>tutNext(T),{style:'dark',size:16,disabled:!canNext,...(canNext?{}:dim)});
   if(T.i<T.max)txt('이전 안내를 보는 중이에요 · [>]로 돌아가기',x+w-bw*2-18,by+bh/2,12,'#b9d3cf','right','','normal');
   else if(s.kind==='info')txt('읽고 나서 [>]를 눌러 주세요',x+w-bw*2-18,by+bh/2,12,C.amber,'right','','normal');
   else if(s.kind==='act')txt('게임이 멈춰 있어요 · 직접 해 보세요!',x+w-bw*2-18,by+bh/2,12,C.amber,'right','','normal')}
  if(T.toast>0){mg.save();mg.globalAlpha=Math.min(1,T.toast*2);txt('좋아요!',480,230,34,C.amber,'center',C.deep);mg.restore()}
}
