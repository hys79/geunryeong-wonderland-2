'use strict';
/* 메뉴 화면: 메인 메뉴 · 레벨 선택 · 업그레이드 · 결과 */

const clearedCount=w=>G.prog[w].filter(s=>s>0).length;
const totalStars=()=>G.prog.reduce((a,w)=>a+w.reduce((b,s)=>b+s,0),0);   // 획득한 별 (최대 전구 수 × 3)
const totalCleared=()=>WORLDS.reduce((a,_,i)=>a+clearedCount(i),0);
const starTxt=n=>'★'.repeat(n)+'☆'.repeat(3-n);

/* 메뉴 공통 배경: 아침 하늘 + 구름 + 햇살 (mode 'lose'는 흐린 새벽) */
function menuBg(t,mode){
  skyGradient(mode);
  if(mode!=='lose'){
    const rg=mg.createRadialGradient(780,60,10,780,60,360);rg.addColorStop(0,'rgba(255,246,196,.8)');rg.addColorStop(1,'rgba(255,246,196,0)');
    mg.fillStyle=rg;mg.fillRect(0,0,960,576);
  }
  drawClouds(t*0.6,5,mode==='lose'?0.55:0.8);
  mg.fillStyle=mode==='lose'?'#aab4c8':'#bfe3a8';mg.beginPath();mg.ellipse(200,640,520,140,0,0,Math.PI*2);mg.fill();   // 아래쪽 언덕
  mg.fillStyle=mode==='lose'?'#98a3bb':'#a3d48f';mg.beginPath();mg.ellipse(760,650,520,150,0,0,Math.PI*2);mg.fill();
  for(let i=0;i<26;i++){   // 이슬 반짝임
    const x=Math.round(hash2(i,1,4)*960),y=Math.round(hash2(i,2,4)*576),a=0.15+0.45*Math.abs(Math.sin(t*1.3+i*1.9));
    mg.fillStyle=`rgba(255,255,255,${a.toFixed(2)})`;mg.fillRect(x,y,2,2);mg.fillRect(x-1,y,4,1);
  }
}
const SUBTXT='#2b5560', SUBSTROKE='rgba(255,255,255,.75)';   // 밝은 배경 위 보조 글씨
function title(text,sub){
  txt(text,480,42,36,C.cream,'center','#1f5560');
  R(mg,C.amber,462,66,36,4);
  if(sub)txt(sub,480,92,15,SUBTXT,'center',SUBSTROKE,'normal');
}

const BACK_BTN=()=>tz([16,528,130,38],[16,516,150,52]);
/* ---------- 메인 메뉴 ---------- */
/* 아침: 침대에서 자고 있는 근령이를 베리가 깨우러 옴 */
const mc=document.createElement('canvas');mc.width=48;mc.height=40;const mcg=mc.getContext('2d');   // 메뉴 장면 전용 (침대가 높아서 spr보다 크게)
function paintMorningScene(t){
  mcg.clearRect(0,0,48,40);
  drawBed(mcg,1,38,t,0);
  const hop=Math.abs(Math.sin(t*2.6))>0.85?1:0;
  drawBerry(mcg,42,38-hop,'l',false,t,'happy',t);
}
function drawTitle(){
  const t=G.time;drawMorning(t);
  if('letterSpacing' in mg)mg.letterSpacing='8px';
  txt('이상한 나라의',480,48,24,'#ffb02e','center','#1f5560');
  if('letterSpacing' in mg)mg.letterSpacing='0px';
  txt('근령이 2',480,112,80,C.cream,'center','#1f5560');
  R(mg,'#ffb02e',452,162,56,4);
  txt('근령이의 꿈속 전구를 모두 켜자',480,186,16,SUBTXT,'center',SUBSTROKE,'normal');

  paintMorningScene(t);
  mg.imageSmoothingEnabled=false;mg.drawImage(mc,288,114,432,360);
  const ph=Math.floor(t/3.2)%2;
  if(ph===0)bubble(['멍멍! 일어나!','출근 시간이야!','근령아~!'][Math.floor(t/6.4)%3],676,336);
  else bubble(Math.floor(t/6.4)%2?'zzZ...':'5분만 더...',372,246);

  const prog=totalCleared()>0;
  button(...tz([370,478,220,46],[370,466,220,48]),prog?'이어하기':'시작하기',startGame,{style:'primary',size:19});
  button(...tz([265,532,100,36],[225,522,120,48]),'업그레이드',openShop,{style:'secondary',size:14});
  button(...tz([375,532,100,36],[355,522,120,48]),'도감',()=>{G.state='codex';codexFront()},{style:'secondary',size:15});
  button(...tz([485,532,100,36],[485,522,120,48]),'스토리',()=>{G.state='story'},{style:'secondary',size:15});
  button(...tz([595,532,100,36],[615,522,120,48]),'조작법',()=>{G.state='help'},{style:'secondary',size:15});
  coinPill(16,12,140);
  txt(`전구 ${totalCleared()} / ${TOTAL_ROUNDS}`,22,66,14,SUBTXT,'left',SUBSTROKE,'normal');
  txt(`별 ${totalStars()} / ${TOTAL_ROUNDS*3}`,22,86,14,SUBTXT,'left',SUBSTROKE,'normal');
  {/* 마우스를 올리면 간단한 설명 */
    const m=UI.mouse,inR=(y0,y1)=>m.x>=14&&m.x<=150&&m.y>=y0&&m.y<=y1&&!UI.settingsOpen&&!UI.confirm;
    const tip=(y,lines)=>{const w=Math.max(...lines.map(l=>{mg.font=fnt(13,'normal');return mg.measureText(l).width}))+28,h=lines.length*20+14;glass(16,y,w,h);lines.forEach((l,i)=>txt(l,30,y+17+i*20,13,C.cream,'left','','normal'))};
    if(inR(56,76))tip(100,['베리와 함께 켠 전구의 수예요!','라운드를 처음 클리어하면 전구가 하나 켜져요.']);
    else if(inR(78,98))tip(100,['라운드를 클리어하며 모은 별이에요! (라운드당 최대 3개)','★ 라운드 클리어','★ 베리 체력이 60% 미만으로 내려가지 않고 클리어','★ 목표 시간 이내 클리어']);
  }
}

/* ---------- 스토리 (본 장면 다시 보기): 썸네일이 있는 카드 격자, 15개씩 페이지 ---------- */
const STORY_PER_PAGE=15;
function fitSize(s,maxW,size,min=11){for(let z=size;z>min;z--){mg.font=fnt(z,'normal');if(mg.measureText(s).width<=maxW)return z}return min}
function drawStory(){
  menuBg(G.time);
  txt('스토리',480,42,36,C.cream,'center',C.deep);R(mg,C.amber,462,66,36,4);
  coinPill(16,12,130);
  button(...BACK_BTN(),'돌아가기',()=>{G.state='title'},{style:'secondary',size:15});
  const n=STORY_ENTRIES.length,pages=Math.ceil(n/STORY_PER_PAGE),page=G.storyPage=clamp(G.storyPage|0,0,pages-1);
  const seen=STORY_ENTRIES.filter(e=>G.sc[e.id]).length;
  txt(`본 이야기 ${seen} / ${n}`,24,104,14,SUBTXT,'left',SUBSTROKE,'normal');
  const cols=5,cw=170,ch=124,gx=16,gy=8,x0=(960-cols*cw-(cols-1)*gx)/2,y0=118;
  STORY_ENTRIES.slice(page*STORY_PER_PAGE,(page+1)*STORY_PER_PAGE).forEach((e,i)=>{
    const open=!!G.sc[e.id],x=x0+(i%cols)*(cw+gx),y=y0+Math.floor(i/cols)*(ch+gy);
    button(x,y,cw,ch,'',()=>{if(open)replayScene(e.id)},{style:open?'card':'soft',disabled:!open,
      draw:(bx,by,bw,bh,hov)=>{
        const tx=bx+1,ty=by+1;   // 썸네일 (카드 안쪽 위)
        if(open){mg.imageSmoothingEnabled=false;mg.drawImage(storyThumb(e.id),tx,ty,THUMB_W,THUMB_H);if(hov){mg.fillStyle='rgba(255,255,255,.18)';mg.fillRect(tx,ty,THUMB_W,THUMB_H)}}
        else{mg.fillStyle='#8a8f98';mg.fillRect(tx,ty,THUMB_W,THUMB_H);mg.fillStyle='rgba(0,0,0,.18)';mg.fillRect(tx,ty,THUMB_W,THUMB_H);txt('?',bx+bw/2,ty+THUMB_H/2+2,40,'rgba(255,255,255,.55)','center','','normal')}
        R(mg,C.deep,tx,ty+THUMB_H,THUMB_W,2);
        if(open){
          txt(e.ch,bx+10,by+THUMB_H+14,11,C.teal,'left','','normal');
          const z=fitSize(e.title,bw-20,14);txt(e.title,bx+10,by+THUMB_H+31,z,C.ink,'left','','normal');
        }else txt('아직 만나지 못한 이야기',bx+bw/2,by+THUMB_H+26,12,C.sub,'center','','normal');
      }});
  });
  // 페이지 넘기기
  const py=524;
  button(...tz([396,py,60,36],[380,516,76,50]),'◀',()=>{G.storyPage=Math.max(0,page-1)},{style:'secondary',size:16,disabled:page===0});
  txt(`${page+1} / ${pages}`,480,tz(py+19,542),16,C.cream,'center',C.deep);
  button(...tz([504,py,60,36],[504,516,76,50]),'▶',()=>{G.storyPage=Math.min(pages-1,page+1)},{style:'secondary',size:16,disabled:page>=pages-1});
}
/* 이미 본 장면 하나를 다시 재생하고, 끝나면 스토리 목록으로 */
function replayScene(id){playScenes([id],()=>{G.state='story'})}
/* 월드 첫 입장 컷신: 레벨 선택에서 월드 N 의 1라운드를 처음 누르면 먼저 재생 */
function enterRound(w,r){
  const id='e'+w;
  if(r===0&&STORY[id]&&!G.sc[id])playScenes([id],()=>startRound(w,0));else startRound(w,r);
}

/* 시작하기 / 이어하기: 처음 시작하면 프롤로그 컷신부터 */
function startGame(){
  const go=()=>{   // 이어하기: 가장 최근에 플레이한 월드, 없으면(옛 저장) 가장 최근에 해금된 월드
    let w=G.focusW;
    if(!Number.isInteger(w)||!WORLDS[w]||!worldUnlocked(w)){w=0;for(let i=WORLDS.length-1;i>=0;i--)if(worldUnlocked(i)){w=i;break}}
    G.selWorld=w;G.state='levels';
  };
  playScenes(missedScenes(),go);
}
/* 아직 안 본 이야기: 처음이면 프롤로그, 이미 깬 라운드가 열어 주는 장면(컷신 추가 전에 진행한 저장 데이터 포함)을 순서대로 */
function missedScenes(){
  const L=[];
  if(!G.sc.intro)L.push('intro');
  for(let w=1;w<=6;w++){
    if(G.prog[w][0]>0)L.push('e'+w,'u'+w);
    if(G.prog[w][WORLDS[w].rounds-1]>0)L.push(...(w<=5?['c'+w]:['ending','nightmare']));
  }
  if(G.prog[7]&&G.prog[7][0]>0)L.push('e7');
  return L.filter(id=>!G.sc[id]);
}
/* 결과 화면의 버튼: 이번에 처음 연 이야기(꿈 친구 합류·월드 클리어·엔딩)가 있으면 컷신을 먼저 보여 준 뒤 원래 동작 */
function withScenes(fn){
  const r=G.result,L=r&&r.scenes;
  if(L&&L.length){r.scenes=[];playScenes(L,fn)}else fn();
}
/* 클리어 후 "다음": 지난번 "다음" 이후 강화를 하나도 안 했는데 살 수 있는 강화가 있으면, 강화 없이 넘어갈지 물어봄.
   한 번 물어본 뒤에는 강화를 한 번이라도 할 때까지 다시 묻지 않음 (G.nudge = {lv: 그때의 강화 총합, asked}) */
const upgradeTotal=()=>Object.keys(G.up).reduce((a,k)=>a+G.up[k],0)+G.unitLv.reduce((a,l)=>a+l,0);
function cheapestUpgrade(){   // 지금 살 수 있는 가장 싼 강화 가격 (최대 레벨/잠긴 친구는 제외). 없으면 Infinity
  let m=Infinity;
  for(const k of Object.keys(G.up))if(G.up[k]<CFG.UP_MAX)m=Math.min(m,upgradePrice(G.up[k]));
  UNITS.forEach((u,i)=>{if(unitUnlocked(i)&&G.unitLv[i]<CFG.UP_MAX)m=Math.min(m,upgradePrice(G.unitLv[i]))});
  return m;
}
function askUpgradeFirst(go){
  const tl=upgradeTotal();
  if(!G.nudge)G.nudge={lv:UNITS.length+Object.keys(G.up).length,asked:false};   // 처음에는 모든 강화가 1레벨인 상태가 기준
  const N=G.nudge,upgraded=tl!==N.lv;
  if(upgraded)N.asked=false;
  N.lv=tl;save();
  if(upgraded||N.asked||G.coins<cheapestUpgrade()){go();return}
  N.asked=true;save();
  UI.confirm={title:'업그레이드 없이 넘어갈까요?',warn:`꿈조각 ${G.coins}개로 강화할 수 있어요`,sub:'강화하면 다음 라운드가 한결 쉬워져요',
    cancel:'업그레이드 하러 가기',yes:'그냥 넘어가기',onCancel:()=>withScenes(openShop),onYes:go};
}
/* ---------- 레벨 선택 ---------- */
const worldTitle=(w,open)=>w===0?WORLDS[0].name:(w===7?(open?WORLDS[7].name:'???'):(open?`월드 ${w}  ${WORLDS[w].name}`:`월드 ${w}  ???`));   // 악몽 챌린지는 열리기 전까지 이름 비공개
function drawLevels(){
  menuBg(G.time);
  title('레벨 선택','월드를 고르고 전구를 켜러 가자');
  coinPill(16,12,130);
  button(...BACK_BTN(),'돌아가기',()=>{G.state='title'},{style:'secondary',size:15});
  button(...tz([158,528,110,38],[176,516,120,52]),'업그레이드',openShop,{style:'secondary',size:15});
  // 왼쪽: 월드 목록
  WORLDS.forEach((W,i)=>{
    const open=worldUnlocked(i),sel=G.selWorld===i,y=112+i*50;
    if(i===7&&!open)return;   // 악몽 챌린지는 월드 6을 클리어하기 전까지 목록에 나타나지 않음
    button(24,y,262,46,'',()=>{G.selWorld=i},{style:sel?'primary':(open?'card':'soft'),disabled:!open,
      draw:(x,yy,w,h)=>{
        const col=sel?C.ink:(open?C.ink:C.sub);
        const nm=worldTitle(i,open);   // 아직 해금되지 않은 월드는 이름을 숨김
        txt(nm,x+14,yy+(i===0?19:h/2),16,col,'left','');
        if(i===0)txt('튜토리얼',x+14,yy+35,12,sel?C.ink:C.sub,'left','','normal');
        txt(open?`${clearedCount(i)}/${W.rounds}`:'잠김',x+w-14,yy+h/2,15,open?col:C.sub,'right','','normal');
      }});
  });
  // 오른쪽: 선택한 월드의 라운드
  const W=WORLDS[G.selWorld],w=G.selWorld,px=306,py=116,pw=630,ph=398;
  panel(px,py,pw,ph,C.cream,BW.panel);
  txt(worldTitle(w,worldUnlocked(w)),px+24,py+32,24,C.ink,'left','');
  if(w===7&&worldUnlocked(w))txt('최종 보너스 · 월드 6 클리어 후 도전할 수 있는 어려운 챌린지',px+24,py+60,14,C.sub,'left','','normal');
  if(w===0)txt('튜토리얼',px+24,py+60,14,C.sub,'left','','normal');
  R(mg,C.deep,px+24,py+74,pw-48,3);
  const per=W.rounds===6?3:4,cw=100,ch=112,gx=18,gyy=16,rows=Math.ceil(W.rounds/per);
  const gw=per*cw+(per-1)*gx,x0=px+(pw-gw)/2,y0=py+96;
  for(let r=0;r<W.rounds;r++){
    const info=roundInfo(w,r),open=roundUnlocked(w,r),st=G.prog[w][r];
    const x=x0+(r%per)*(cw+gx),y=y0+Math.floor(r/per)*(ch+gyy);
    button(x,y,cw,ch,'',()=>enterRound(w,r),{style:st>0?'card':(open?'card':'soft'),disabled:!open,
      draw:(bx,by,bw,bh)=>{
        const cx2=bx+bw/2,cy2=by+42;
        // 전구 아이콘: 켜짐(노랑) / 얼음(하늘) / 잠김(회색)
        const lit=st>0;
        if(lit){mg.fillStyle='rgba(255,226,140,.35)';mg.beginPath();mg.arc(cx2,cy2,28,0,Math.PI*2);mg.fill()}
        const gc=lit?'#ffe48a':(open?'#8aa3b8':'#b5b0a4');
        R(mg,gc,cx2-9,cy2-16,18,22);R(mg,gc,cx2-12,cy2-12,24,14);R(mg,gc,cx2-6,cy2+6,12,5);
        R(mg,'#5a5f6b',cx2-6,cy2+11,12,7);
        if(open&&!lit){R(mg,'rgba(170,222,245,.85)',cx2-13,cy2-14,26,28);R(mg,'rgba(255,255,255,.85)',cx2-10,cy2-12,7,3)}
        if(!open)txt('잠김',cx2,cy2,13,C.sub,'center','','normal');
        txt(w===0?'입구':String(r+1),cx2,by+78,16,open?C.ink:C.sub,'center','');
        txt(starTxt(st),cx2,by+99,13,st>0?'#d9a31f':C.line,'center','','normal');
      }});
  }
  if(!worldUnlocked(w))txt(w===7?'월드 6을 클리어하면 열려요':'이전 월드의 보스를 먼저 쓰러뜨리자',px+pw/2,py+ph-28,14,C.sub,'center','','normal');
}

/* ---------- 업그레이드 ---------- */
const lvText=lv=>lv>=CFG.UP_MAX?'Lv MAX':`Lv ${lv}`;   // 최종 레벨(7)은 Lv MAX 로 표기
function buyUp(id){
  const lv=G.up[id];if(lv>=CFG.UP_MAX){sfx.no();return}
  const c=berryPrice(id,lv);
  if(G.coins<c){sfx.no();G.shopMsg='꿈조각이 부족해요';return}
  G.coins-=c;G.up[id]++;sfx.buy();save();G.shopMsg='강화 완료!';
}
function buyUnit(i){
  if(!unitUnlocked(i)){sfx.no();return}
  const lv=G.unitLv[i];if(lv>=CFG.UP_MAX){sfx.no();return}
  const c=unitPrice(i,lv);
  if(G.coins<c){sfx.no();G.shopMsg='꿈조각이 부족해요';return}
  G.coins-=c;G.unitLv[i]++;sfx.buy();save();G.shopMsg=G.unitLv[i]===4?`${UNITS[i].name}의 특수 능력이 열렸어요!`:'강화 완료!';
}
function openShop(){G.shopFrom=(G.state==='levels'||G.state==='result')?G.state:'title';G.shopMsg='';G.state='shop'}
/* 베리 강화 수치 미리보기: 현재 → 다음 레벨 */
function upStats(id,lv){
  return ({
    hp:()=>`${stat.berryHpAt(lv)} / ${(stat.regenAt(lv)*100).toFixed(1)}%/초`,
    weapon:()=>`${stat.meleeDmgAt(lv)} / ${stat.rangedDmgAt(lv)} / ${lv-1}`,
    skill:()=>`${stat.skillCdAt(lv).toFixed(1)}초 / ${stat.skillDmgAt(lv)}`,
    aspd:()=>`${stat.atkIntAt(lv).toFixed(2)}초`,
    energy:()=>`${stat.energyRateAt(lv).toFixed(2)}/초`,
  })[id]();
}
function upPreview(id,lv){return lv>=CFG.UP_MAX?upStats(id,lv)+'  (MAX)':`${upStats(id,lv)}  →  ${upStats(id,lv+1)}`}

/* 업그레이드 항목 목록: 탭 0 = 베리(강화 5종), 탭 1 = 꿈 친구들(유닛 7종) */
function shopItems(tab){
  if(tab===0){
    const mk=(u,pose)=>({name:u.name,desc:u.desc,lv:G.up[u.id],max:CFG.UP_MAX,base:1,price:berryPrice(u.id,G.up[u.id]),buy:()=>buyUp(u.id),pose,pv:upPreview(u.id,G.up[u.id])});
    const poses={hp:'heart',weapon:'weapon',aspd:'run',energy:'sleep',skill:'skill'};
    return BERRY_UPS.map(u=>mk(u,poses[u.id]));
  }
  return UNITS.map((u,i)=>{const lv=G.unitLv[i];return {name:unitUnlocked(i)?u.name:'???',sub:u.role,desc:lv>=4?`특수 능력: ${u.lv4}`:'특수 능력: ??? (Lv4 해금)',
    pv:lv>=CFG.UP_MAX||!unitUnlocked(i)?'':`체력·공격 +${Math.round(CFG.UNIT_LV_STAT*100)}% 쿨다운 −${f1(CFG.UNIT_LV_CD*100)}% /Lv`,lv,max:CFG.UP_MAX,base:1,price:unitPrice(i,lv),buy:()=>buyUnit(i),unit:i,color:u.color,locked:!unitUnlocked(i),lockTxt:'아직 만나지 못했어요'}});
}
function shopMove(d){const n=shopItems(G.shopTab).length;G.shopSel[G.shopTab]=(G.shopSel[G.shopTab]+d+n)%n;G.shopMsg='';sfx.click()}
function shopBuy(){const it=shopItems(G.shopTab)[G.shopSel[G.shopTab]];if(it&&!it.locked)it.buy();else sfx.no()}
/* 가운데 큰 그림: 베리(강화 항목에 따라 포즈) / 꿈 친구 */
function drawShopFigure(it,t){
  const S=10,bx=480,by=338;
  mg.fillStyle='rgba(247,200,96,.16)';mg.beginPath();mg.ellipse(bx,by+22,170,22,0,0,Math.PI*2);mg.fill();
  mg.fillStyle='rgba(0,0,0,.25)';mg.beginPath();mg.ellipse(bx,by+22,110,12,0,0,Math.PI*2);mg.fill();
  sg.clearRect(0,0,48,24);
  if(it.pose==='bed')drawBed(sg,7,22);
  else if(it.unit!==undefined){if(!it.locked)drawPlush(sg,{i:it.unit,x:24,ph:t,hit:false},0,22)}
  else{
    const p=it.pose==='weapon'?(Math.floor(t/1.4)%2?'ranged':'melee'):it.pose;   // 무기: 근접·원거리 모션을 번갈아
    if(p==='melee'||p==='ranged')drawBerryAtk(sg,19,22,p,t);
    else if(p==='sleep')drawBerrySleep(sg,24,22,t);
    else if(p==='skill')drawBerrySpin(sg,24,22,t,'r');
    else if(p==='heart'){drawBerry(sg,20,22,'r',false,0,null,t);drawHeartIcon(sg,29,13,t)}
    else drawBerry(sg,24,22,p==='run'||p==='walk'?'r':'r',p==='walk'||p==='run',t*(p==='run'?1.8:1),p==='happy'?'happy':p==='dig'?'dig':p==='sit'?'sit':null,t);
  }
  mg.imageSmoothingEnabled=false;
  const w=48*S,h=24*S;
  if(it.locked){mg.globalAlpha=1;txt('?',bx,by-70,72,C.sub,'center',C.deep)}
  else mg.drawImage(spr,bx-24*S,by-22*S+(it.unit!==undefined?2*S:0),w,h);   // 꿈 친구는 베리와 발 높이를 맞추려고 2칸(20px) 아래로
}
function shopCardSmall(x,y,w,h,it,onClick){
  button(x,y,w,h,'',onClick,{style:'soft',
    draw:(cx,cy,cw,ch)=>{
      txt(it.name,cx+cw/2,cy+ch/2-8,13,C.sub,'center','','normal');
      txt(it.locked?'잠김':lvText(it.lv),cx+cw/2,cy+ch/2+14,13,C.sub,'center','','normal');
    }});
}
/* 왼쪽 위 현황표: 베리 현재 스탯 + 꿈 친구들 레벨 */
const UNIT_SHORT=['인형','방패','양말','아이스팩','다람쥐','핫팩','야광별'];
const SHOP_BUY_BTN={x:395,y:504,w:170,h:28};   // 강화 버튼 위치 (drawShop 과 동일)
function shopBuyHover(){const m=UI.mouse,b=SHOP_BUY_BTN;return !UI.settingsOpen&&!UI.confirm&&(TOUCH||(m.x>=b.x&&m.x<=b.x+b.w&&m.y>=b.y&&m.y<=b.y+b.h))}   // 터치 기기는 마우스를 올릴 수 없으므로 다음 레벨 미리보기를 항상 보여줌
function drawShopStatus(){
  const tab=G.shopTab,items=shopItems(tab),it=items[clamp(G.shopSel[tab],0,items.length-1)];
  const isUnit=tab===1,x=16,w=232,y=58;
  const rows=isUnit?infoRowsUnit(it.unit,!it.locked,shopBuyHover()):infoRowsBerry(BERRY_UPS[clamp(G.shopSel[0],0,BERRY_UPS.length-1)].id,shopBuyHover());   // 다음 레벨 미리보기는 강화 버튼에 마우스를 올렸을 때만
  const iw=w-24,h=46+sheetHeight(rows,iw,12,19)+8;
  glass(x,y,w,h);
  txt(isUnit?(it.locked?'???':UNITS[it.unit].name):'베리',x+12,y+18,15,C.amber,'left','','normal');
  R(mg,C.glassLine,x+12,y+30,w-24,1);
  drawStatSheet2(x+12,y+48,iw,rows,12,19);
}
/* 어두운 패널용 표 (drawStatSheet의 밝은 글씨 버전) */
function drawStatSheet2(x,y,w,rows,size=12,rh=19){
  let cy=y;
  for(const r of rows){
    const val=String(r[1]);
    txt(r[0],x,cy,size,'#b9d3cf','left','','normal');
    const col=r[2]?'#8fe3c6':C.cream,fs=fitValueSize(r[0],val,w,size);
    if(fs){txt(val,x+w,cy,fs,col,'right','','normal');cy+=rh}
    else{const n=wrapText(val,x,cy+17,w,16,size,col,'left');cy+=17+Math.max(1,n)*16+4}
  }
  return cy;
}
function drawShop(){
  menuBg(G.time);
  txt('업그레이드',480,42,36,C.cream,'center',C.deep);
  R(mg,C.amber,462,66,36,4);
  coinPill(16,12,130);
  drawShopStatus();
  button(...BACK_BTN(),'돌아가기',()=>{G.state=G.shopFrom},{style:'secondary',size:15});
  ['베리','꿈 친구들'].forEach((n,i)=>button(300+i*190,tz(84,76),170,tz(34,46),n,()=>{G.shopTab=i;G.shopMsg='';sfx.click()},{style:G.shopTab===i?'primary':'secondary',size:16}));
  const items=shopItems(G.shopTab),n=items.length,sel=G.shopSel[G.shopTab]=clamp(G.shopSel[G.shopTab],0,n-1);
  const it=items[sel],prev=items[(sel-1+n)%n],next=items[(sel+1)%n];
  drawShopFigure(it,G.time);
  // 캐러셀: [작은 카드] [큰 카드] [작은 카드]
  const cy=392,px=375,pw=210,ph=104;
  shopCardSmall(px-8-130,cy+20,130,64,prev,()=>shopMove(-1));
  shopCardSmall(px+pw+8,cy+20,130,64,next,()=>shopMove(1));
  panel(px,cy,pw,ph,C.cream,BW.small+1);
  txt(it.name,px+pw/2,cy+18,17,C.ink,'center','');
  const words=it.locked?it.lockTxt:it.desc;
  if(it.pv&&shopBuyHover())txt(it.pv,px+pw/2,cy+ph-36,fitSize(it.pv,pw-14,11,8),C.teal,'center','','normal');   // 박스를 넘으면 글자 크기를 줄임
  const maxW=pw-24;mg.font=fnt(12,'normal');let line='',ly=cy+40;
  for(const ch of words){if(mg.measureText(line+ch).width>maxW){txt(line,px+pw/2,ly,12,C.ink,'center','','normal');line=ch;ly+=15}else line+=ch}
  if(line)txt(line,px+pw/2,ly,12,C.ink,'center','','normal');
  if(!it.locked){
    /* 레벨 막대: 칸이 이어진 7칸, 레벨만큼 무지개색(청록→빨강, Lv7=빨강)으로 채움. Lv1에서도 1칸은 채워져 있음 */
    const np=it.max,sw=18,w0=np*sw,x0=Math.round(px+(pw-w0)/2-20),by=Math.round(cy+ph-22),RB=['#17b3a3','#4cc46a','#9bd24a','#f2d03b','#f5a83a','#f07a38','#e8504a'];
    mg.fillStyle=C.deep;mg.fillRect(x0,by,w0,12);   // 테두리(바탕) 안쪽 2px 에만 색을 채워 밖으로 번지지 않게 함
    for(let k=0;k<np;k++){
      const on=k<it.lv,sx0=Math.max(x0+k*sw,x0+2),sx1=Math.min(x0+(k+1)*sw,x0+w0-2);
      mg.fillStyle=on?RB[Math.round(k*(RB.length-1)/Math.max(1,np-1))]:C.line;mg.fillRect(sx0,by+2,sx1-sx0,8);
      if(on){mg.fillStyle='rgba(255,255,255,.35)';mg.fillRect(sx0,by+2,sx1-sx0,2)}
    }
    borderRect(x0,by,w0,12,2,C.deep);
    txt(lvText(it.lv),x0+w0+10,cy+ph-16,13,C.sub,'left','','normal');
  }
  const maxed=it.lv>=it.max,can=!it.locked&&!maxed&&G.coins>=it.price;
  button(SHOP_BUY_BTN.x,SHOP_BUY_BTN.y,SHOP_BUY_BTN.w,SHOP_BUY_BTN.h,'',shopBuy,{style:can?'primary':'soft',disabled:!!it.locked,
    draw:(x,y,w,h)=>{
      if(it.locked)txt('잠김',x+w/2,y+h/2+1,15,C.sub,'center','');
      else if(maxed)txt('MAX',x+w/2,y+h/2+1,16,C.teal,'center','');
      else{coinIcon(x+w/2-34,y+h/2,7);txt(`${it.price}  강화`,x+w/2-20,y+h/2+1,15,can?C.ink:C.sub,'left','')}
    }});
  if(G.shopMsg)txt(G.shopMsg,480,556,14,SUBTXT,'center',SUBSTROKE,'normal');
}

/* ---------- 라운드 결과 ---------- */
function drawResult(){
  const r=G.result,t=G.time,win=r.win;
  menuBg(t,win?undefined:'lose');
  if(win){
    const cc=[C.amber,C.mint,C.cream,C.coral,'#6cc3d5'];
    for(let i=0;i<46;i++){const x=hash2(i,3,5)*960,y=((t*70+hash2(i,4,5)*600)%640)-30;
      mg.save();mg.translate(Math.round(x),Math.round(y));mg.fillStyle=cc[i%5];mg.globalAlpha=0.85;mg.fillRect(-5,-3,10,6);mg.restore()}
  }
  const W=WORLDS[r.info.w];
  txt(win?'전구 점등!':'다시 도전해 보자',480,86,44,win?C.amber:C.cream,'center',C.deep);
  txt(r.info.w===0?W.name:`${W.name}  ${r.info.name}`,480,130,17,SUBTXT,'center',SUBSTROKE,'normal');
  if(win){
    for(let i=0;i<3;i++)txt('★',414+i*66,186,50,i<r.stars?'#f2c14e':'#3b4a52','center',C.deep);   // 조건을 달성한 개수만큼 별
  }
  // 꿈조각 획득 내역 (처치 / 클리어 / 보스 / 첫 클리어 따로)
  const rows=r.rewards.filter(x=>x.val>0||x.always),rh=24,ph=rows.length*rh+66,py=win?252:170,px=310,pw=340;
  glass(px,py,pw,ph);
  txt('획득한 꿈조각',px+16,py+17,13,C.amber,'left','','normal');
  rows.forEach((x,i)=>{const y=py+40+i*rh;txt(x.label,px+16,y,15,'#cfe3df','left','','normal');coinIcon(px+pw-70,y,6);txt(`+ ${x.val}`,px+pw-16,y,15,x.val>0?C.cream:C.sub,'right','','normal')});
  const ty=py+ph-16;R(mg,C.glassLine,px+12,ty-17,pw-24,1);
  txt('합계',px+16,ty+2,16,C.cream,'left','');coinIcon(px+pw-82,ty+2,8);txt(`+ ${r.coins}`,px+pw-16,ty+2,19,C.amber,'right','');
  const hasNext=win&&(r.info.r<W.rounds-1||r.info.w<WORLDS.length-1);
  const by=py+ph+18,x0=213;
  if(r.scenes&&r.scenes.length)txt('새로운 이야기가 열렸어요! 아래 버튼을 누르면 이어서 볼 수 있어요',480,by+108,15,C.amber,'center',C.deep,'normal');
  if(hasNext)button(x0,by,170,44,'다음',()=>askUpgradeFirst(()=>withScenes(nextRound)),{style:'primary',size:18});
  else button(x0,by,170,44,'다시 도전',()=>withScenes(()=>startRound(r.info.w,r.info.r)),{style:'primary',size:18});
  button(x0+182,by,170,44,'업그레이드',()=>withScenes(openShop),{style:'soft',size:17});
  button(x0+364,by,170,44,'레벨 선택',()=>withScenes(()=>{G.state='levels'}),{style:'soft',size:17});
  if(hasNext){
    button(x0+91,by+52,170,tz(36,46),'다시 도전',()=>withScenes(()=>startRound(r.info.w,r.info.r)),{style:'secondary',size:15});
    button(x0+273,by+52,170,tz(36,46),'메인 메뉴',()=>withScenes(()=>{G.state='title'}),{style:'secondary',size:15});
  }else button(x0+182,by+52,170,tz(36,46),'메인 메뉴',()=>withScenes(()=>{G.state='title'}),{style:'secondary',size:15});
}

/* ---------- 도감 (꿈 친구들 / 적) ---------- */
function wrapText(s,x,y,maxW,lh,size,col,align='left'){
  mg.font=fnt(size,'normal');let line='',n=0;
  for(const ch of s){if(mg.measureText(line+ch).width>maxW){txt(line,x,y+n*lh,size,col,align,'','normal');line='';n++;if(ch===' ')continue}line+=ch}
  if(line){txt(line,x,y+n*lh,size,col,align,'','normal');n++}
  return n;
}
/* 줄바꿈 계산(컷신 대사용): 낱말(띄어쓰기) 단위로 줄을 바꾸고, 마지막 줄에 한두 글자만 남는 경우엔 줄 길이를 고르게 맞춤.
   글자가 하나씩 찍혀도 줄이 바뀌지 않도록 전체 글로 한 번만 계산. 반환: [{t:줄 글, st:원문에서의 시작 위치}] */
function wrapLines(s,maxW,size){
  mg.font=fnt(size,'normal');const mw=t=>mg.measureText(t).width;
  const toks=[];for(const m of s.matchAll(/\S+/g)){   // 한 낱말이 한 줄보다 길면 글자 단위로 쪼갬
    let a=m.index,w=m[0];
    while(mw(w)>maxW){let k=1;while(k<w.length&&mw(w.slice(0,k+1))<=maxW)k++;toks.push({a,b:a+k});a+=k;w=w.slice(k)}
    toks.push({a,b:a+w.length});
  }
  const fit=W=>{const L=[];let cur=null;
    for(const k of toks){
      if(cur&&mw(s.slice(cur.a,k.b))>W){L.push(cur);cur=null}
      cur=cur?{a:cur.a,b:k.b}:{a:k.a,b:k.b};
    }
    if(cur)L.push(cur);return L};
  let L=fit(maxW);
  if(L.length>1&&mw(s.slice(L[L.length-1].a,L[L.length-1].b))<maxW*0.3){   // 마지막 줄이 너무 짧음 → 같은 줄 수로 가장 좁은 폭을 찾아 고르게
    let lo=maxW*0.4,hi=maxW;
    while(hi-lo>2){const mid=(lo+hi)/2;if(fit(mid).length<=L.length)hi=mid;else lo=mid}
    L=fit(hi);
  }
  return L.map(r=>({t:s.slice(r.a,r.b),st:r.a}));
}
function codexEntries(tab){
  if(tab===0)return UNITS.map((u,i)=>({tab:0,i,id:u.id,known:unitUnlocked(i),name:u.name,d:u}));
  const order=ENEMIES.filter(e=>e.kind==='generic');   // 범용 → 월드 1~5(일반·일반·미니 보스·보스) → 월드 6(보스)
  for(let w=1;w<=5;w++)order.push(...ENEMIES.filter(e=>e.world===w&&(e.kind==='world'||e.kind==='elite')),...ENEMIES.filter(e=>e.world===w&&e.kind==='boss'));
  order.push(...ENEMIES.filter(e=>e.world===6&&e.kind==='boss'));
  return order.map(e=>({tab:1,id:e.id,known:!!(G.seen[e.id]&&e.impl),name:e.name,d:e}));
}
const cdc=document.createElement('canvas');cdc.width=64;cdc.height=64;const cdg=cdc.getContext('2d',{willReadFrequently:true});   // 적 도감용 (키 큰 적도 안 잘리게 spr보다 크게)
const CODEX_SC={b6:1.7},CODEX_BB={};
const CODEX_TILE={};   // 도감 적 칸 정지 그림 캐시
function codexSprite(en,t){   // 도감 항목 그림을 그리고 (캔버스, 잘라낼 영역 sx/sy/sw/sh)를 돌려줌. 적은 실제 그려진 영역만 잘라 정수 배율로 확대(번짐 없음)
  if(en.tab===1){
    cdg.clearRect(0,0,64,64);
    if(en.known)drawEnemy(cdg,en.id,32,58,t,false,CODEX_SC[en.id]||1);
    const key=en.id+(en.known?'':'?'),bb=CODEX_BB[key];   // 잘라낼 영역은 처음 한 번만 계산 (매 프레임 getImageData 방지)
    if(bb)return {cv:cdc,sx:bb.sx,sy:bb.sy,sw:bb.sw,sh:bb.sh};
    let x0=64,x1=-1,y0=64,y1=-1;   // 애니메이션 여러 프레임을 합쳐서 잘라낼 영역을 한 번만 계산
    for(let k=0;k<8;k++){
      cdg.clearRect(0,0,64,64);if(en.known)drawEnemy(cdg,en.id,32,58,k*0.3,false,CODEX_SC[en.id]||1);
      const d=cdg.getImageData(0,0,64,64).data;
      for(let y=0;y<64;y++)for(let x=0;x<64;x++)if(d[(y*64+x)*4+3]>40){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
      if(!en.known)break;
    }
    cdg.clearRect(0,0,64,64);if(en.known)drawEnemy(cdg,en.id,32,58,t,false,CODEX_SC[en.id]||1);
    const r=x1<0?{sx:0,sy:0,sw:1,sh:1}:{sx:x0,sy:y0,sw:x1-x0+1,sh:y1-y0+1};
    CODEX_BB[key]=r;
    return {cv:cdc,...r};
  }
  sg.clearRect(0,0,48,24);
  if(en.known)drawPlush(sg,{i:en.i,x:24,ph:t*0.6,hit:true,atkT:0,hurt:0},0,22);
  return {cv:spr,sx:8,sy:0,sw:32,sh:24};
}
/* 도감 줄 구성: 적 탭은 [범용 6 · 월드 1~5(각 일반2+미니 보스1) · 보스 6]을 줄로 나눠 한눈에 보이게 */
function codexRows(tab){
  if(tab===0)return [{label:'꿈 친구들',sub:'',start:0,len:7}];
  const names=['범용 적','월드 1','월드 2','월드 3','월드 4','월드 5','월드 6'];
  const subs=['',...[1,2,3,4,5,6].map(w=>worldUnlocked(w)?WORLDS[w].name:'???')];   // 아직 열리지 않은 월드는 이름도 ???
  const cnt=w=>ENEMIES.filter(e=>e.world===w&&(e.kind==='world'||e.kind==='elite'||e.kind==='boss')).length;
  const lens=[ENEMIES.filter(e=>e.kind==='generic').length,cnt(1),cnt(2),cnt(3),cnt(4),cnt(5),cnt(6)];   // 칸 수는 적 데이터에서 계산 (월드 2는 모래 병사 포함 5칸)
  let start=0;return lens.map((len,i)=>{const r={label:names[i],sub:subs[i],start,len};start+=len;return r});
}
function codexFront(){G.codexInfo=false;G.cfT=null}   // 도감에 처음 들어올 때는 앞면부터 (뒷면을 보던 중 다른 항목을 고르면 뒷면 유지)
function codexMoveRow(dir){   // ↑↓: 같은 칸 번호의 윗줄/아랫줄로
  const rows=codexRows(G.codexTab),s=G.codexSel,cur=s[G.codexTab];
  const ri=rows.findIndex(r=>cur>=r.start&&cur<r.start+r.len),nr=rows[ri+dir];
  if(!nr)return;
  s[G.codexTab]=nr.start+Math.min(cur-rows[ri].start,nr.len-1);sfx.click();
}
function codexMove(d){
  const n=codexEntries(G.codexTab).length,s=G.codexSel;
  s[G.codexTab]=clamp(s[G.codexTab]+d,0,n-1);sfx.click();
}
function drawCodex(){
  menuBg(G.time);
  txt('도감',480,42,36,C.cream,'center',C.deep);
  R(mg,C.amber,462,66,36,4);
  coinPill(16,12,130);
  button(...tz([16,528,130,38],[16,528,150,44]),'돌아가기',()=>{G.state='title'},{style:'secondary',size:15});
  ['꿈 친구들','적'].forEach((n,i)=>button(300+i*190,tz(84,76),170,tz(34,46),n,()=>{G.codexTab=i;sfx.click()},{style:G.codexTab===i?'primary':'secondary',size:16}));
  const tab=G.codexTab,list=codexEntries(tab),sel=G.codexSel[tab]=clamp(G.codexSel[tab],0,list.length-1),cur=list[sel];
  const found=list.filter(e=>e.known).length;
  txt(`발견 ${found} / ${list.length}`,24,104,14,SUBTXT,'left',SUBSTROKE,'normal');
  // 왼쪽: 그림 격자. 적 탭은 줄마다 이름표가 붙은 구성 (범용 / 월드별 / 보스)
  const enemy=tab===1,ts=enemy?52:72,pitch=enemy?57:80,gx=enemy?106:24,gy=enemy?126:130;
  const tile=(en,i,x,y)=>{
    const on=i===sel;
    button(x,y,ts,ts,'',()=>{G.codexSel[tab]=i;sfx.click()},{style:on?'primary':(en.known?'card':'soft'),
      draw:(bx,by,bw,bh)=>{
        if(!en.known){txt('?',bx+bw/2,by+bh/2+1,enemy?24:30,C.sub,'center','','normal');return}
        mg.imageSmoothingEnabled=false;
        if(enemy&&!on){   // 선택되지 않은 적 칸은 첫 프레임을 한 번만 만들어 두고 재사용 (매 프레임 37마리를 다시 그리지 않도록)
          const key=en.id+(en.known?'':'?');let c=CODEX_TILE[key];
          if(!c){const cs0=codexSprite(en,0.4);c=CODEX_TILE[key]=document.createElement('canvas');c.width=cs0.sw;c.height=cs0.sh;c.getContext('2d').drawImage(cs0.cv,cs0.sx,cs0.sy,cs0.sw,cs0.sh,0,0,cs0.sw,cs0.sh)}
          const k=Math.min(2,46/c.width,46/c.height),dw=Math.round(c.width*k),dh=Math.round(c.height*k);mg.drawImage(c,Math.round(bx+bw/2-dw/2),Math.round(by+bh-3-dh),dw,dh);return;
        }
        const cs=codexSprite(en,G.time*0.8);
        if(enemy){const k=Math.min(2,46/cs.sw,46/cs.sh),dw=Math.round(cs.sw*k),dh=Math.round(cs.sh*k);mg.drawImage(cs.cv,cs.sx,cs.sy,cs.sw,cs.sh,Math.round(bx+bw/2-dw/2),Math.round(by+bh-3-dh),dw,dh)}
        else mg.drawImage(spr,12,1,24,22,bx+8,by+8,56,51);
      }});
  };
  codexRows(tab).forEach((row,ri)=>{
    const y=gy+ri*(enemy?pitch:0);
    if(enemy){
      txt(row.label,24,y+ts/2-8,14,SUBTXT,'left',SUBSTROKE,'normal');
      if(row.sub)txt(row.sub,24,y+ts/2+10,11,SUBTXT,'left',SUBSTROKE,'normal');
      R(mg,'rgba(255,255,255,.35)',gx-8,y+ts+2,row.len*pitch+4,1);   // 줄 구분선
    }
    for(let c=0;c<row.len;c++){const i=row.start+c;tile(list[i],i,gx+c*(enemy?pitch:80),y)}
  });
  // 오른쪽: 상세 카드. 누르면 뒤집어서 뒷면(모든 수치)을 보여줌
  const px=598,py=122,pw=338,ph=440,cxm=px+pw/2,cym=py+ph/2;
  let p=1;if(G.cfT!=null){p=clamp((performance.now()-G.cfT)/320,0,1);if(p>=1)G.cfT=null}
  const showBack=cur.known&&(p<0.5&&G.cfT!=null?!G.codexInfo:G.codexInfo);
  mg.save();mg.translate(cxm,cym);mg.scale(Math.max(0.03,Math.abs(Math.cos(Math.PI*p))),1);mg.translate(-cxm,-cym);
  panel(px,py,pw,ph,C.cream,BW.small+1);
  if(showBack)drawCodexBack(cur,px,py,pw,ph);else drawCodexFront(cur,px,py,pw,ph);
  mg.restore();
  if(cur.known&&!(UI.settingsOpen||UI.confirm)){
    const m=UI.mouse;if(m.x>=px&&m.x<=px+pw&&m.y>=py&&m.y<=py+ph)UI.hover=true;
    UI.buttons.push({x:px,y:py,w:pw,h:ph,onClick:()=>{G.cfT=performance.now();G.codexInfo=!G.codexInfo;sfx.click()},modal:false,disabled:false});
  }
}
function drawCodexBack(cur,px,py,pw,ph){   // 뒷면: 모든 수치 + 설명 + 메모
  const tab=cur.tab,cx2=px+pw/2,d0=cur.d;
  txt(cur.name,cx2,py+30,22,C.ink,'center','');
  txt(tab===0?d0.role:`${ENEMY_KIND_NAME[d0.kind]}${d0.world?`  ·  월드 ${d0.world}`:''}`,cx2,py+54,13,C.teal,'center','','normal');
  R(mg,C.line,px+24,py+68,pw-48,2);
  const rows=tab===0?infoRowsUnit(cur.i,true,false):infoRowsEnemy(d0);
  let y=drawStatSheet(px+24,py+90,pw-48,rows,13,21);
  if(tab===1){   // 적: 베리의 한마디 (설명 문구는 앞면에 있음)
    R(mg,C.line,px+24,y-6,pw-48,2);
    txt('베리의 한마디',px+24,y+12,12,C.sub,'left','','normal');
    wrapText(`"${d0.callout}"`,px+24,y+34,pw-48,17,13,C.ink,'left');
  }
  txt('카드를 누르면 앞면으로 돌아가요',cx2,py+ph-22,12,C.sub,'center','','normal');
}
function drawCodexFront(cur,px,py,pw,ph){   // 앞면: 그림 · 이름 · 체력/공격력/근접·원거리 · 설명
  const tab=cur.tab,cs0=codexSprite(cur,G.time);
  mg.imageSmoothingEnabled=false;
  if(cur.known){
    if(cur.tab===1){const k=Math.max(1,Math.min(7,Math.floor(Math.min(224/cs0.sw,176/cs0.sh))));mg.drawImage(cs0.cv,cs0.sx,cs0.sy,cs0.sw,cs0.sh,Math.round(px+pw/2-cs0.sw*k/2),Math.round(py+8+176-cs0.sh*k),cs0.sw*k,cs0.sh*k)}
    else mg.drawImage(cs0.cv,8,cs0.sy,32,cs0.sh,px+(pw-224)/2,py+8,224,cs0.sh*7);
  }
  else txt('?',px+pw/2,py+100,90,C.line,'center','','normal');
  const cx=px+pw/2,d=cur.d;
  txt(cur.known?cur.name:'???',cx,py+208,24,C.ink,'center','');
  if(!cur.known){wrapText('아직 만나지 못했어요',cx,py+252,pw-40,18,15,C.sub,'center');return}
  const hp=tab===0?Math.round(d.hp*stat.unitScale(cur.i)):d.hp,atk=tab===0?Math.round(d.atk*stat.unitScale(cur.i)):d.atk,kind=tab===0?(d.kind==='melee'||d.kind==='bomb'?'근접':'원거리'):d.rtype;   // 요약엔 근접/원거리만 (자폭·범위 설명은 뒷면)
  txt(`체력 ${hp}   ·   공격력 ${atk}   ·   ${kind}`,cx,py+256,16,C.ink,'center','','normal');
  R(mg,C.line,px+24,py+280,pw-48,2);
  wrapText(tab===0?d.flavor:d.desc,px+24,py+306,pw-48,18,14,C.ink,'left');   // 설명 문구: 왼쪽 정렬
  txt('카드를 누르면 뒤집어서 자세히 볼 수 있어요',cx,py+ph-22,12,C.sub,'center','','normal');
}

/* ---------- 상세 정보 (업그레이드 · 도감 공용) ---------- */
const KIND_NAME={melee:'근접',ranged:'원거리',bomb:'자폭',aoe:'범위 원거리'};
const f1=v=>String(Math.round(v*10)/10);
/* 꿈 친구 정보. known=false면 전부 ??? */
function infoRowsUnit(i,known=true,withNext=false){
  const LABELS=['역할','레벨','체력','공격력','공격 속도','사거리','이동 속도','비용','쿨다운','수명'];
  if(!known)return [...LABELS,'특수 능력'].map(l=>[l,'???']);
  const u=UNITS[i],k=stat.unitScale(i),lv=G.unitLv[i],bomb=u.kind==='bomb';
  const hp=Math.round(u.hp*k),atk=Math.round(u.atk*k);
  const nx=withNext&&lv<CFG.UP_MAX,k2=1+CFG.UNIT_LV_STAT*lv,hpN=Math.round(u.hp*k2),atkN=Math.round(u.atk*k2),cdN=u.cd*(1-CFG.UNIT_LV_CD*lv);   // 업그레이드 화면: 다음 레벨 수치 미리보기
  const rows=[
    ['역할',u.role],
    ['레벨',lv>=CFG.UP_MAX?'Lv MAX':`Lv ${lv} / ${CFG.UP_MAX}`],
    ['체력',nx?`${hp} → ${hpN}`:hp,nx],
    ['공격력',bomb?`${atk}${nx?` → ${atkN}`:''} (폭발)`:(nx?`${atk} → ${atkN}`:`${atk} (${f1(atk/u.int)}/초)`),nx],
    ['공격 속도',bomb?'-':`${u.int}초`],
    ['사거리',`${KIND_NAME[u.kind]} · ${bomb?'접촉':u.range}`],
    ['이동 속도',u.spd],
    ['비용',u.cost],
    ['쿨다운',nx?`${f1(stat.unitCd(i))} → ${f1(cdN)}초`:`${f1(stat.unitCd(i))}초`,nx],
    ['수명',stat.life(i)?(nx?`${f1(stat.life(i))} → ${f1(stat.lifeAt(i,lv+1))}초`:`${f1(stat.life(i))}초`):'없음',nx&&stat.life(i)>0],
  ];
  rows.push(['특수 능력',lv>=4?u.lv4:'??? (Lv4 해금)',lv>=4]);
  return rows;
}
/* 적 정보 (월드 0 기준 기본 수치) */
function infoRowsEnemy(d){
  return [
    ['분류',`${ENEMY_KIND_NAME[d.kind]}${d.world?` · 월드 ${d.world}`:''}`],
    ['체력',d.hp],
    ['공격력',`${d.atk} (${f1(d.atk/d.int)}/초)`],
    ['공격 속도',`${d.int}초마다`],
    ['사거리',`${d.rtype} · ${d.range}`],
    ['이동 속도',d.spd],
  ];
}
/* 베리 정보 (현재 강화 반영) */
function infoRowsBerry(up=null,withNext=false){   // up = 지금 고른 강화 항목 id, withNext = 다음 레벨 미리보기 (강화 버튼에 마우스를 올렸을 때)
  const lv=up?G.up[up]:0,nx=!!(up&&withNext&&lv<CFG.UP_MAX),n=lv+1;
  const ch=(id,cur,next)=>nx&&up===id?`${cur} → ${next}`:cur,hl=id=>nx&&up===id;
  return [
    ['최대 체력',ch('hp',stat.berryHp(),stat.berryHpAt(n)),hl('hp')],
    ['체력 재생',ch('hp',`${(stat.regenAt(G.up.hp)*100).toFixed(1)}%/초`,`${(stat.regenAt(n)*100).toFixed(1)}%/초`),hl('hp')],
    ['근접 공격력',ch('weapon',stat.meleeDmg(),stat.meleeDmgAt(n)),hl('weapon')],
    ['원거리 사거리',stat.rangedRange()],
    ['원거리 공격력',ch('weapon',stat.rangedDmg(),stat.rangedDmgAt(n)),hl('weapon')],
    ['원거리 관통',ch('weapon',`${stat.pierce()}마리`,`${n-1}마리`),hl('weapon')],
    ['공격 간격',ch('aspd',`${stat.atkInt().toFixed(2)}초`,`${stat.atkIntAt(n).toFixed(2)}초`),hl('aspd')],
    ['이동 속도',CFG.BERRY_SPEED],
    ['꿈 에너지',ch('energy',`${stat.energyRate().toFixed(2)}/초`,`${stat.energyRateAt(n).toFixed(2)}/초`),hl('energy')],
    ['스킬 피해',ch('skill',stat.skillDmg(),stat.skillDmgAt(n)),hl('skill')],
    ['스킬 쿨다운',ch('skill',`${stat.skillCd().toFixed(1)}초`,`${stat.skillCdAt(n).toFixed(1)}초`),hl('skill')],
  ];
}
/* 표: 왼쪽 이름, 오른쪽 값 (값이 길면 오른쪽 정렬로 줄바꿈). 끝난 y 반환 */
/* 이름과 같은 줄에 값이 들어가도록 글자 크기를 줄여 맞춤. 최소 크기로도 안 들어가면 0 */
function fitValueSize(label,val,w,size){
  mg.font=fnt(size,'normal');const lw=mg.measureText(label).width;
  for(let sz=size;sz>=9;sz--){mg.font=fnt(sz,'normal');if(mg.measureText(val).width<=w-lw-12)return sz}
  return 0;
}
function drawStatSheet(x,y,w,rows,size=13,rh=19){
  let cy=y;
  for(const r of rows){
    const val=String(r[1]);
    txt(r[0],x,cy,size,C.sub,'left','','normal');
    const col=r[2]?C.teal:C.ink,fs=fitValueSize(r[0],val,w,size);
    if(fs){txt(val,x+w,cy,fs,col,'right','','normal');cy+=rh}
    else{const n=wrapText(val,x,cy+17,w,16,size,col,'left');cy+=17+Math.max(1,n)*16+4}   // 긴 값: 이름 아래 줄에 왼쪽 정렬로 줄바꿈
  }
  return cy;
}
function sheetHeight(rows,w,size=13,rh=19){
  mg.font=fnt(size,'normal');let h=0;
  for(const r of rows){
    const val=String(r[1]);
    if(fitValueSize(r[0],val,w,size)){h+=rh;continue}
    mg.font=fnt(size,'normal');
    let line='',n=0;for(const ch of val){if(mg.measureText(line+ch).width>w){n++;line=''}line+=ch}if(line)n++;
    h+=17+Math.max(1,n)*16+4;
  }
  return h;
}

/* ---------- 조작법 ---------- */
/* 키캡: (x, cy) = 왼쪽 끝, 세로 가운데. 높이 28 (그림자 포함해도 한 줄(50px) 안에 들어감) */
function keycap(x,cy,label,w=30){
  const y=cy-15;
  mg.fillStyle='#b9b09c';mg.fillRect(x,y+4,w,26);                       // 아래 두께
  mg.fillStyle='#fffdf7';mg.fillRect(x,y,w,26);borderRect(x,y,w,30,2,C.deep);
  mg.fillStyle='#fffdf7';mg.fillRect(x+2,y+2,w-4,22);                    // 윗면
  R(mg,'#ece6d6',x+2,y+20,w-4,4);R(mg,'#fff',x+3,y+3,w-6,1);
  txt(label,x+w/2,y+12,label.length>2?12:15,C.ink,'center','','normal');
  return w+6;
}
function chip(x,cy,label,w,col=C.teal){
  mg.fillStyle=col;mg.fillRect(x,cy-12,w,24);borderRect(x,cy-12,w,24,2,C.deep);
  R(mg,'rgba(255,255,255,.25)',x+2,cy-10,w-4,2);
  txt(label,x+w/2,cy+1,13,C.cream,'center','');
  return w+8;
}
function mouseIcon(x,cy){   // 마우스 + 가운데 휠 (위아래 화살표는 오른쪽에 붙여서 칸 안에 유지)
  const y=cy-19;
  mg.fillStyle='#b9b09c';mg.fillRect(x,y+3,26,38);
  mg.fillStyle='#fffdf7';mg.fillRect(x,y,26,38);borderRect(x,y,26,38,2,C.deep);
  R(mg,C.deep,x+2,y+14,22,2);R(mg,C.deep,x+12,y+2,2,12);                                   // 버튼 구분선
  R(mg,'#ece6d6',x+2,y+16,22,20);
  R(mg,C.amber,x+10,y+4,6,9);borderRect(x+10,y+4,6,9,1,C.deep);                            // 휠
  mg.fillStyle=C.teal;
  mg.beginPath();mg.moveTo(x+34,y+10);mg.lineTo(x+40,y+17);mg.lineTo(x+28,y+17);mg.closePath();mg.fill();       // ▲
  mg.beginPath();mg.moveTo(x+34,y+36);mg.lineTo(x+40,y+29);mg.lineTo(x+28,y+29);mg.closePath();mg.fill();       // ▼
  return 48;
}
function mouseRightIcon(x,cy){   // 마우스 그림에서 오른쪽 버튼만 강조 + 클릭 표시
  const y=cy-19;
  mg.fillStyle='#b9b09c';mg.fillRect(x,y+3,26,38);
  mg.fillStyle='#fffdf7';mg.fillRect(x,y,26,38);borderRect(x,y,26,38,2,C.deep);
  R(mg,'#ece6d6',x+2,y+16,22,20);
  R(mg,C.teal,x+13,y+2,11,12);                                                              // 눌린 오른쪽 버튼
  R(mg,'#ffffff',x+15,y+4,3,2);
  R(mg,C.deep,x+2,y+14,22,2);R(mg,C.deep,x+12,y+2,2,12);                                   // 버튼 구분선
  R(mg,C.amber,x+10,y+4,0,0);
  mg.strokeStyle=C.teal;mg.lineWidth=2;                                                      // 클릭 효과선
  for(const [dx,dy,ex,ey] of [[30,6,36,2],[31,12,38,12],[30,18,36,22]]){mg.beginPath();mg.moveTo(x+dx,y+dy);mg.lineTo(x+ex,y+ey);mg.stroke()}
  return 44;
}
function minimapIcon(x,cy){   // 미니맵 클릭 아이콘
  const y=cy-8;
  mg.fillStyle='#2b3b44';mg.fillRect(x,y,60,16);borderRect(x,y,60,16,2,C.deep);
  R(mg,C.mint,x+2,y+2,3,12);R(mg,'#8fd0ee',x+55,y+2,3,12);
  R(mg,C.amber,x+22,y+5,3,6);R(mg,'#b08ae8',x+42,y+5,2,6);
  borderRect(x+16,y+1,22,14,2,'#ffffff');                                                  // 카메라 프레임
  mg.fillStyle=C.deep;mg.beginPath();mg.moveTo(x+44,y+14);mg.lineTo(x+44,y+27);mg.lineTo(x+48,y+23);mg.lineTo(x+53,y+23);mg.closePath();mg.fill();   // 마우스 포인터
  mg.fillStyle='#fff';mg.beginPath();mg.moveTo(x+45,y+17);mg.lineTo(x+45,y+24);mg.lineTo(x+47,y+22);mg.lineTo(x+50,y+22);mg.closePath();mg.fill();
  return 68;
}
function drawHelp(){
  menuBg(G.time);
  txt('조작법',480,42,36,C.cream,'center','#1f5560');
  R(mg,C.amber,462,66,36,4);
  button(...BACK_BTN(),'돌아가기',()=>{G.state='title'},{style:'secondary',size:15});
  const px=100,py=84,pw=760,ph=428,rowH=50,iconX=px+30;
  panel(px,py,pw,ph,C.cream,BW.small+1);
  const rows=TOUCH?[
    {k:cy=>{const x=iconX+chip(iconX,cy,'◀ 왼쪽',72);chip(x,cy,'오른쪽 ▶',84)},h:'베리 이동',d:'화면 왼쪽/오른쪽 절반을 누르고 있으면 그쪽으로 움직여요.'},
    {k:cy=>{chip(iconX,cy,'자동',52)},h:'뼈다귀 공격',d:'가까우면 휘두르고, 멀면 던져서 공격해요'},
    {k:cy=>{chip(iconX,cy,'땅 터치',76,'#c58a22')},h:'베리 스킬 (휠윈드)',d:'땅의 노란 띠가 보일 때 그 근처를 누르면 달려가 휠윈드 후 돌아와요.'},
    {k:cy=>{chip(iconX,cy,'카드 터치',90)},h:'꿈 친구 소환',d:'하단 카드를 눌러 불러요. 꿈 에너지가 필요하고 쿨다운이 있어요.'},
    {k:cy=>{minimapIcon(iconX,cy)},h:'맵 둘러보기',d:'위쪽 미니맵을 누르거나 끌면 베리가 없는 곳도 볼 수 있어요.'},
    {k:cy=>{chip(iconX,cy,'베리 시점으로',112)},h:'베리 시점으로',d:'맵을 둘러본 뒤 이 버튼을 누르면 바로 베리에게 돌아와요.'},
    {k:cy=>{mg.fillStyle=C.deep;mg.fillRect(iconX,cy-17,34,34);drawGear(iconX+17,cy,8.5,C.cream)},h:'일시정지',d:'오른쪽 위 톱니 버튼. 소리 조절·라운드 나가기 (나가면 꿈조각은 사라져요).'},
  ]:[
    {k:cy=>{let x=iconX;x+=keycap(x,cy,'A');x+=keycap(x,cy,'D');x+=8;x+=keycap(x,cy,'←');keycap(x,cy,'→')},h:'베리 이동',d:'베리를 좌우로 움직여요. 공격은 자동으로 해요.'},
    {k:cy=>{chip(iconX,cy,'자동',52)},h:'뼈다귀 공격',d:'가까우면 휘두르고, 멀면 던져서 공격해요'},
    {k:cy=>{mouseRightIcon(iconX,cy)},h:'베리 스킬 (휠윈드)',d:'가까운 곳을 우클릭하면 달려가 휠윈드 후 복귀 (땅의 노란 띠 안)'},
    {k:cy=>{let x=iconX;x+=keycap(x,cy,'1');x+=keycap(x,cy,'2');txt('···',x+2,cy,14,C.sub,'left','','normal');x+=30;keycap(x,cy,'7')},h:'꿈 친구 소환',d:'하단 버튼을 누르거나 숫자 키로 불러요. 꿈 에너지가 필요하고 쿨다운이 있어요.'},
    {k:cy=>{let x=iconX;x+=mouseIcon(x,cy);txt('또는',x+2,cy,12,C.sub,'left','','normal');x+=34;minimapIcon(x,cy)},h:'맵 둘러보기',d:'휠 또는 미니맵 클릭·드래그로 베리가 없는 곳도 볼 수 있어요.'},
    {k:cy=>{keycap(iconX,cy,'Space',92)},h:'베리 시점으로',d:'맵을 둘러본 뒤 스페이스 바를 누르면 바로 베리에게 돌아와요.'},
    {k:cy=>{keycap(iconX,cy,'Esc',48)},h:'일시정지',d:'소리 조절과 라운드 나가기. 나가면 이번 라운드의 꿈조각은 사라져요.'},
  ];
  rows.forEach((r,i)=>{
    const y=py+18+i*rowH,cy=y+25;
    r.k(cy);
    txt(r.h,px+250,y+10,17,C.ink,'left','');
    wrapText(r.d,px+250,y+32,pw-280,17,13,C.sub,'left');
    if(i<rows.length-1)R(mg,C.line,px+24,y+rowH-4,pw-48,1);
  });
  const gy=py+ph-48;
  R(mg,C.deep,px+24,gy-14,pw-48,2);
  chip(px+30,gy+14,'목표',52,C.coral);
  wrapText('전구를 덮은 얼음을 깨뜨려 불을 켜요! 적이 근령이에게 닿거나 베리의 체력이 0이 되면 실패해요.',px+100,gy+10,pw-130,17,14,C.ink,'left');
}
