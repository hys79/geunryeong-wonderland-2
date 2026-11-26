'use strict';
/* 화면 크기 맞춤, 입력, 메인 루프 */

try{if(document.fonts&&document.fonts.load){document.fonts.load("20px 'GameFont'").then(fs=>{HAVE_FONT=!!(fs&&fs.length)}).catch(()=>{})}}catch(e){}

function resize(){
  const dpr=Math.min(window.devicePixelRatio||1,2);
  const w=Math.min(innerWidth,innerHeight*960/576),h=w*576/960;
  cv.style.width=w+'px';cv.style.height=h+'px';
  cv.width=Math.max(1,Math.round(w*dpr));cv.height=Math.max(1,Math.round(h*dpr));
  G.ui=cv.width/960;
}
addEventListener('resize',resize);
resize();
/* 스마트폰을 세로로 들면 안내를 띄우고(index.html) 전투·컷신은 일시정지 */
if(TOUCH){const m=matchMedia('(orientation: portrait)'),f=()=>{if(m.matches)autoPause()};if(m.addEventListener)m.addEventListener('change',f)}

/* ---------- 입력 (PC: 키보드·마우스 / 스마트폰: 화면 좌우 누르기·땅 터치) ---------- */
const KEYMAP={KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right'};
addEventListener('keydown',e=>{
  ensureAudio();
  if(e.code==='Escape'){
    e.preventDefault();
    if(UI.confirm)UI.confirm=null;
    else if(UI.settingsOpen)closeSettings();
    else if(G.state==='shop')G.state=G.shopFrom;
    else if(G.state==='levels'||G.state==='codex'||G.state==='help'||G.state==='story')G.state='title';
    else UI.settingsOpen=true;
    return;
  }
  if(UI.settingsOpen||UI.confirm)return;
  if(KEYMAP[e.code]){K[KEYMAP[e.code]]=true;e.preventDefault()}
  if(G.state==='codex'){
    if(e.code==='ArrowLeft'||e.code==='KeyA')codexMove(-1);
    else if(e.code==='ArrowRight'||e.code==='KeyD')codexMove(1);
    else if(e.code==='ArrowUp'||e.code==='KeyW')codexMoveRow(-1);
    else if(e.code==='ArrowDown'||e.code==='KeyS')codexMoveRow(1);
  }
  if(G.state==='cutscene'&&(e.code==='Space'||e.code==='Enter'||e.code==='ArrowRight')){e.preventDefault();cutAdvance();return}
  if(G.state==='play'&&e.code==='Space'){e.preventDefault();if(G.B)G.B.camFree=false}   // 스페이스: 베리 시점으로 즉시 복귀
  if(G.state==='shop'){
    if(e.code==='ArrowLeft'||e.code==='KeyA')shopMove(-1);
    else if(e.code==='ArrowRight'||e.code==='KeyD')shopMove(1);
    else if(e.code==='Enter'||e.code==='Space'){e.preventDefault();shopBuy()}
  }
  if(G.state==='play'){
    const m=e.code.match(/^Digit([1-7])$/);
    if(m)orderUnit(+m[1]-1);
  }
});
addEventListener('keyup',e=>{if(KEYMAP[e.code])K[KEYMAP[e.code]]=false});
function autoPause(){   // 창을 벗어나거나 다른 탭으로 가면 전투·컷신을 자동으로 일시정지 (설정 창이 열린 상태)
  for(const k in K)K[k]=false;
  touchMoves.length=0;
  if((G.state==='play'||G.state==='cutscene')&&!UI.settingsOpen)UI.settingsOpen=true;
}
addEventListener('blur',autoPause);
document.addEventListener('visibilitychange',()=>{if(document.hidden)autoPause()});

function toLogical(e){const r=cv.getBoundingClientRect();return{x:(e.clientX-r.left)/r.width*960,y:(e.clientY-r.top)/r.height*576}}
/* ---------- 터치 이동·스킬 ---------- */
const touchMoves=[];   // 이동 중인 손가락들 {id, dir}. 여러 개면 가장 나중에 누른 쪽을 따름
function applyTouchMove(){const m=touchMoves[touchMoves.length-1];K.left=!!m&&m.dir<0;K.right=!!m&&m.dir>0}
/* HUD(위쪽 가운데·타이머와 별·에너지와 대기열·소환 카드·튜토리얼 안내) 위나 그 틈을 누른 것은 이동·스킬로 치지 않음 */
function onHud(p){
  const hit=(x,y,w,h)=>p.x>=x&&p.x<=x+w&&p.y>=y&&p.y<=y+h;
  return hit(324,0,312,72)||hit(0,0,110,60)||hit(8,420,696,50)||hit(60,470,840,100)||!!(G.B.tut&&hit(120,62,640,156));
}
/* 스킬이 다 찼고 사용 가능한 영역의 땅(여유 포함)을 눌렀는지. 튜토리얼에서는 스킬 안내 단계부터 (그 전에는 이동으로 처리) */
function onSkillGround(p){
  const B=G.B,b=B.berry,Z=CFG.TOUCH_SKILL;
  if(b.skCd>0||b.sk||b.hp<=0||B.finale||(B.tut&&B.tut.i<TUT_SKILL_STEP))return false;
  const x0=(Math.max(12,b.x-CFG.SKILL.reach)-camX())*ZOOM-Z.pad,x1=(Math.min(bulbFront(),b.x+CFG.SKILL.reach)-camX())*ZOOM+Z.pad;
  return p.y>=Z.top&&p.y<=Z.bottom&&p.x>=x0&&p.x<=x1;
}
function touchPlay(e,p){
  if(G.state!=='play'||!G.B||G.B.over||UI.settingsOpen||UI.confirm||onHud(p))return;
  if(onSkillGround(p)&&useSkill(camX()+p.x/ZOOM))return;
  touchMoves.push({id:e.pointerId,dir:p.x<480?-1:1});applyTouchMove();
}
addEventListener('pointermove',e=>{
  const m=touchMoves.find(t=>t.id===e.pointerId);
  if(m){m.dir=toLogical(e).x<480?-1:1;applyTouchMove();return}   // 누른 채 가운데를 넘어가면 방향 전환
  const p=UI.mouse=toLogical(e);
  if(UI.drag&&UI.dragId===e.pointerId)applySlider(UI.drag,p.x);
  if(G.mmDrag&&G.B&&(G.mmDrag.id===undefined||G.mmDrag.id===e.pointerId))camLookAt((p.x-G.mmDrag.x)/G.mmDrag.w*G.mmDrag.L);   // 미니맵 드래그
});
/* 누른 위치의 버튼 (겹치면 위에 그린 것). 터치는 정확히 맞은 버튼이 없으면 TOUCH_PAD 안에서 가장 가까운 버튼.
   비활성 버튼 위를 정확히 눌렀을 때는 옆 버튼으로 넘기지 않음 */
function findButton(p,touch){
  let near=null,nd=CFG.TOUCH_PAD,onDisabled=false;
  for(let i=UI.buttons.length-1;i>=0;i--){
    const b=UI.buttons[i];
    if((UI.settingsOpen||UI.confirm)&&!b.modal)continue;
    const d=Math.hypot(Math.max(b.x-p.x,0,p.x-b.x-b.w),Math.max(b.y-p.y,0,p.y-b.y-b.h));   // 버튼 가장자리까지의 거리 (안쪽이면 0)
    if(d===0){if(!b.disabled)return b;onDisabled=true}
    else if(touch&&!b.disabled&&d<=nd&&(!near||d<nd)){near=b;nd=d}
  }
  return onDisabled?null:near;
}
cv.addEventListener('pointerdown',e=>{
  if(e.pointerType==='mouse'&&e.button===2){   // 우클릭: 베리 스킬 (클릭한 방향으로 달려감)
    e.preventDefault();ensureAudio();
    if(G.state==='play'&&G.B&&!UI.settingsOpen&&!UI.confirm){const p=toLogical(e);useSkill(camX()+p.x/ZOOM)}
    return;
  }
  if(e.pointerType==='mouse'&&e.button!==0)return;
  e.preventDefault();ensureAudio();
  const p=UI.mouse=toLogical(e);
  if(UI.settingsOpen)for(const s of UI.sliders){
    if(p.x>=s.x-14&&p.x<=s.x+s.w+14&&Math.abs(p.y-s.y)<=18){UI.drag=s;UI.dragId=e.pointerId;applySlider(s,p.x);return}
  }
  const hit=findButton(p,e.pointerType!=='mouse');
  if(hit){sfx.click();hit.onClick();if(G.mmDrag&&G.mmDrag.id===undefined)G.mmDrag.id=e.pointerId;return}
  if(G.state==='cutscene'&&!UI.settingsOpen&&!UI.confirm)cutAdvance();   // 버튼이 아닌 곳을 누르면 대사 넘기기
  else if(e.pointerType!=='mouse')touchPlay(e,p);
});
function pointerEnd(e){
  const i=touchMoves.findIndex(t=>t.id===e.pointerId);
  if(i>=0){touchMoves.splice(i,1);applyTouchMove();ensureAudio();return}
  if(UI.drag&&UI.dragId===e.pointerId){if(UI.drag.id==='sfx')sfx.coin();UI.drag=null;save()}
  if(G.mmDrag&&(G.mmDrag.id===undefined||G.mmDrag.id===e.pointerId))G.mmDrag=null;
  if(e.pointerType==='touch')UI.mouse={x:-99,y:-99};
  ensureAudio();
}
addEventListener('pointerup',pointerEnd);
addEventListener('pointercancel',pointerEnd);
/* 스마트폰: 손가락을 뗄 때 전체 화면으로 전환해 주소창을 가림. 뒤로 가기 등으로 풀리면 다음 터치에 다시 전환.
   (브라우저가 사용자 터치 직후에만 허용. 아이폰 사파리처럼 지원하지 않는 곳에서는 아무 일도 안 함) */
function goFullscreen(){
  const el=document.documentElement,req=el.requestFullscreen||el.webkitRequestFullscreen;
  if(!req||document.fullscreenElement||document.webkitFullscreenElement)return;
  try{const r=req.call(el,{navigationUI:'hide'});if(r&&r.catch)r.catch(()=>{})}catch(e){}
}
if(TOUCH)addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')goFullscreen()});
cv.addEventListener('contextmenu',e=>e.preventDefault());
/* 마우스 휠: 인게임에서 카메라를 좌우로 이동 (베리 중심이 아닌 곳도 확인) */
addEventListener('wheel',e=>{
  if(G.state!=='play'||!G.B||UI.settingsOpen||UI.confirm)return;
  e.preventDefault();camScroll((e.deltaY+e.deltaX)*0.25);
},{passive:false});

/* ---------- 메인 루프 ---------- */
/* 화면별 배경음악: 메뉴 / 월드 1~5 곡 / 보스 라운드 · 월드 6·7(boss battle) */
function moodFor(){
  if(G.state==='cutscene'&&typeof CUT!=='undefined'&&CUT){   // 컷신: 지금 배경이 속한 월드의 곡 (방 안은 메뉴 곡, 월드 6·7은 boss battle)
    const bg=CUT.bg;
    if(!bg||bg.kind==='room')return 'menu';
    return bg.world>=6?'boss':'w'+Math.max(1,bg.world);
  }
  if(G.state!=='play'||!G.B)return 'menu';
  const i=G.B.info;
  if(i.boss||i.w>=6)return 'boss';
  return 'w'+Math.max(1,i.w);
}
let last=performance.now();
let frameErr=0;
/* 한 프레임에서 예외가 나도 루프가 멈추지 않게 보호: 다음 프레임을 먼저 예약하고, 연속으로 오류가 나면 안전하게 메인 화면으로 복귀 */
function frame(now){
  requestAnimationFrame(frame);
  try{frameBody(now);frameErr=0}catch(e){
    console.error(e);
    if(++frameErr>=5){frameErr=0;UI.settingsOpen=false;UI.confirm=null;CUT=null;G.B=null;G.state='title'}
  }
}
function frameBody(now){
  const dt=Math.min(0.05,(now-last)/1000);last=now;
  mg.setTransform(G.ui,0,0,G.ui,0,0);mg.imageSmoothingEnabled=false;
  UI.buttons.length=0;UI.sliders.length=0;UI.hover=false;
  setMood(moodFor());
  G.time+=G.state==='play'?0:dt;
  switch(G.state){
    case 'title':drawTitle();break;
    case 'levels':drawLevels();break;
    case 'shop':drawShop();break;
    case 'codex':drawCodex();break;
    case 'help':drawHelp();break;
    case 'result':drawResult();break;
    case 'cutscene':drawCutscene();break;
    case 'story':drawStory();break;
    case 'play':if(!UI.settingsOpen)updateBattle(dt);if(G.state==='play'&&G.B)drawPlay();break;
  }
  drawSettingsButton();drawSettingsPanel();drawConfirm();
  cv.style.cursor=UI.hover?'pointer':'default';
}
requestAnimationFrame(frame);
