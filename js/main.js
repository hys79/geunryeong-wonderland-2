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

/* ---------- 입력 (PC 우선: 터치는 이후 단계에서 추가) ---------- */
const KEYMAP={KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right'};
addEventListener('keydown',e=>{
  ensureAudio();
  if(e.code==='F2'){e.preventDefault();if(typeof toggleDebug==='function')toggleDebug();return}   // 개발자 모드 켜기/끄기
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
  if((G.state==='play'||G.state==='cutscene')&&!UI.settingsOpen)UI.settingsOpen=true;
}
addEventListener('blur',autoPause);
document.addEventListener('visibilitychange',()=>{if(document.hidden)autoPause()});

function toLogical(e){const r=cv.getBoundingClientRect();return{x:(e.clientX-r.left)/r.width*960,y:(e.clientY-r.top)/r.height*576}}
addEventListener('pointermove',e=>{
  const p=UI.mouse=toLogical(e);
  if(UI.drag)applySlider(UI.drag,p.x);
  if(G.mmDrag&&G.B)camLookAt((p.x-G.mmDrag.x)/G.mmDrag.w*G.mmDrag.L);   // 미니맵 드래그
});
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
    if(p.x>=s.x-14&&p.x<=s.x+s.w+14&&Math.abs(p.y-s.y)<=18){UI.drag=s;applySlider(s,p.x);return}
  }
  for(let i=UI.buttons.length-1;i>=0;i--){
    const b=UI.buttons[i];
    if((UI.settingsOpen||UI.confirm)&&!b.modal)continue;
    if(!b.disabled&&p.x>=b.x&&p.x<=b.x+b.w&&p.y>=b.y&&p.y<=b.y+b.h){sfx.click();b.onClick();return}
  }
  if(G.state==='cutscene'&&!UI.settingsOpen&&!UI.confirm)cutAdvance();   // 버튼이 아닌 곳을 누르면 대사 넘기기
});
function pointerEnd(e){
  if(UI.drag){if(UI.drag.id==='sfx')sfx.coin();UI.drag=null;save()}
  G.mmDrag=null;
  if(e.pointerType==='touch')UI.mouse={x:-99,y:-99};
  ensureAudio();
}
addEventListener('pointerup',pointerEnd);
addEventListener('pointercancel',pointerEnd);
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
    case 'play':if(!UI.settingsOpen)updateBattle(dt*(DBG.enabled?DBG.speed:1));if(G.state==='play'&&G.B)drawPlay();break;
  }
  drawSettingsButton();drawSettingsPanel();drawConfirm();
  if(DBG.enabled)drawDebug();
  cv.style.cursor=UI.hover?'pointer':'default';
}
requestAnimationFrame(frame);
