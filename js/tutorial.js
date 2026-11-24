'use strict';
/* 튜토리얼 (월드 0 "꿈의 입구"): 전투 중에 단계별 안내를 띄우고, 직접 해 보면 다음 단계로 넘어감.
   베리 이동 → 꿈 에너지로 친구 소환 → 친구의 체력 → 친구의 수명 → 베리 스킬(우클릭) → 맵 둘러보기 → 목표 */

const TUT_STEPS=[
  {title:'베리 움직이기',hl:['berry'],
   text:'[A][D] 또는 [←][→] 키로 베리를 좌우로 움직여 보세요. 공격은 가까운 적에게 자동으로 나가요.',
   done:(B,T)=>Math.abs(B.berry.x-T.x0)>=30},
  {title:'꿈 에너지로 친구 소환',hl:['energy','card1'],
   text:'왼쪽 아래 꿈 에너지가 5 이상이면 [1] 키나 인형 병정 카드를 눌러 친구를 불러 보세요. 친구들은 앞으로 걸어가며 자동으로 싸워요.',
   done:(B,T)=>T.summoned||B.units.length>0},
  {title:'꿈 친구의 체력',hl:['unithp'],
   text:'친구 머리 위의 초록색 줄이 체력이에요. 적에게 맞으면 줄어들고, 0이 되면 쓰러져요. 쓰러진 친구는 에너지를 들여 다시 불러야 해요.',
   done:(B,T)=>T.t>=8},
  {title:'꿈 친구의 수명',hl:['unitlife','energy'],
   text:'베리는 근령이의 꿈 에너지를 빌려 친구들을 잠시 살아 움직이게 해요. 체력줄 아래 가는 수명 줄이 다 닳으면 친구는 스르르 사라져요. 카드에 적힌 초가 그 친구의 수명이에요. 다시 불러 주세요!',
   done:(B,T)=>T.t>=10},
  {title:'베리 스킬 (우클릭)',hl:['skillbar'],
   text:'마우스 오른쪽 버튼으로 땅의 노란 띠 안을 눌러 보세요! 베리가 달려가 휠윈드를 쓰고 돌아와요. 쿨타임은 베리 체력바 아래 줄에 나와요.',
   done:(B,T)=>T.skill},
  {title:'맵 둘러보기',hl:['minimap'],
   text:'마우스 휠이나 위쪽 미니맵으로 맵을 둘러볼 수 있어요. [Space]를 누르면 다시 베리를 따라가요.',
   done:(B,T)=>B.camFree||T.t>=14},
  {title:'목표',hl:['tower'],last:true,
   text:'오른쪽 얼음탑의 얼음을 깨뜨리면 클리어! 근령이(침대) 체력이 0이 되거나 베리가 쓰러지면 실패예요. 에너지가 찰 때마다 친구를 불러 보세요.',
   done:()=>false},
];

const tutNew=()=>({i:0,t:0,toast:0,x0:null,summoned:false,skill:false});

function tutUpdate(dt){
  const B=G.B,T=B.tut;if(!T||B.over)return;
  T.t+=dt;if(T.toast>0)T.toast-=dt;
  if(T.x0===null)T.x0=B.berry.x;
  const s=TUT_STEPS[T.i];
  if(!s.last&&s.done(B,T)){T.i++;T.t=0;T.toast=1.4;sfx.buy()}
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
    else if(h==='energy')tutBox(16,430,330,34);
    else if(h==='card1')tutBox(64,476,112,86);
    else if(h==='minimap')tutBox(334,40,292,20);
    else if(h==='skillbar')tutBox(bx-40,(BATTLE_GY-14)*ZOOM-16,80,30);
    else if(h==='tower')tutBox((bulbFront()-4-cx)*ZOOM,(BATTLE_GY-60)*ZOOM,38*ZOOM,64*ZOOM);
    else if((h==='unitlife'||h==='unithp')&&B.units.length){
      const u=B.units[0],ux=(u.x-cx)*ZOOM,uy=(BATTLE_GY+(u.yo||0)-26)*ZOOM;
      tutBox(ux-26,uy-8,52,h==='unitlife'?22:12);
      txt(h==='unitlife'?'수명':'체력',Math.round(ux),Math.round(uy-18),13,'#ffe27a','center',C.deep);
    }
  }
}
function drawTutorial(){
  const B=G.B,T=B.tut;if(!T||B.over)return;
  const s=TUT_STEPS[T.i],n=TUT_STEPS.length,x=120,y=68,w=640,h=100;
  tutHighlights(B,s.hl);
  mg.fillStyle='rgba(0,0,0,.35)';mg.fillRect(x+3,y+3,w,h);
  mg.fillStyle='rgba(18,34,42,.92)';mg.fillRect(x,y,w,h);borderRect(x,y,w,h,2,'rgba(255,226,122,.8)');
  txt(`튜토리얼 ${T.i+1} / ${n}`,x+16,y+16,12,'#b9d3cf','left','','normal');
  txt(s.title,x+120,y+16,15,C.amber,'left','');
  wrapText(s.text,x+16,y+42,w-32,21,15,C.cream,'left');
  for(let i=0;i<n;i++){mg.fillStyle=i<T.i?C.amber:(i===T.i?'#ffffff':'rgba(255,255,255,.25)');mg.fillRect(x+w-16-(n-i)*14,y+11,10,6)}   // 진행 점
  button(776,62,150,26,'튜토리얼 끄기',()=>{B.tut=null},{style:'dark',size:12});
  if(T.toast>0){mg.save();mg.globalAlpha=Math.min(1,T.toast*2);txt('좋아요!',480,230,34,C.amber,'center',C.deep);mg.restore()}
}
