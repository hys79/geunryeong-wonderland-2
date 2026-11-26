'use strict';
/* 컷신: 대본(STORY)을 한 단계씩 실행하고 도트 장면 + 대사창을 그린다.
   입력: 클릭 / Space / Enter = 다음, "건너뛰기" = 이 장면 끝내기 */

const CUT_GY=90;   // 컷신 바닥 높이 (월드 픽셀)
let CUT=null;

const cutSpeakerColor=name=>{
  if(name==='베리')return '#f2b84b';
  if(name.indexOf('근령이')===0)return '#7fcfb0';
  if(name==='그림자 베리')return '#a58be8';
  const u=UNITS.find(x=>x.name===name);return u?u.color:'#cfd8e8';
};

/* 컷신 재생 시작. ids = 장면 id 목록(순서대로), after = 모두 끝난 뒤 실행할 함수 */
function playScenes(ids,after){
  ids=ids.filter(id=>STORY[id]);
  if(!ids.length){if(after)after();return}
  CUT={queue:ids.slice(),after,closing:false,last:performance.now()};
  G.state='cutscene';
  loadScene();
}
function loadScene(){
  const id=CUT.queue.shift(),sc=STORY[id];
  G.sc[id]=1;save();
  Object.assign(CUT,{id,sc,i:0,bg:sc.bg,light:sc.light||null,say:null,block:null,wait:0,flash:0,shake:0,title:null,emotes:[],closing:false,fade:1,fadeTo:0,t:0});
  CUT.actors=makeActors(sc.actors);
  if(sc.hold){CUT.holdT=sc.hold;return}   // 장면 시작 전에 화면을 잠시 암전 상태로 뜸들임 (끝나면 페이드인과 함께 시작)
  runSteps();
}
function makeActors(list){
  return (list||[]).map(a=>Object.assign({face:'r',pose:null,vis:true,alpha:1,ph:Math.random()*5,mv:null,moving:false,dy:0},a));
}
const cutActor=id=>CUT.actors.find(a=>a.id===id);

/* 대본을 읽어 나가다가 기다려야 하는 단계(대사·이동·시간…)에서 멈춤 */
function runSteps(){
  for(let guard=0;guard<200;guard++){
    const s=CUT.sc.steps[CUT.i];
    if(!s){finishScene();return}
    const [op,...a]=s;
    switch(op){
      case 'narr':CUT.say={who:null,text:a[0],n:0};CUT.block='say';return;
      case 'say':CUT.say={who:a[0],text:a[1],n:0};CUT.block='say';return;
      case 'title':CUT.title={main:a[0],sub:a[1]||'',t:0};CUT.block='title';return;
      case 'wait':CUT.wait=a[0];CUT.block='wait';return;
      case 'sync':if(cutMoving()){CUT.block='move';return}break;
      case 'enter':{const ac=cutActor(a[0]);if(ac){ac.vis=true;ac.x=a[1];cutMove(ac,a[2],a[3])}if(a[4]===true){CUT.block='move';CUT.i++;return}break}
      case 'move':{const ac=cutActor(a[0]);if(ac)cutMove(ac,a[1],a[2]);if(a[3]===true){CUT.block='move';CUT.i++;return}break}
      case 'drop':{   // 위에서 아래로 내려오며 등장: ['drop', id, 도착x, 시작 높이, 속도, true?]
        const ac=cutActor(a[0]);if(ac){ac.vis=true;ac.x=a[1];ac.dy=-a[2];ac.dm={spd:a[3]};sfx.summon&&sfx.summon()}
        if(a[4]===true){CUT.block='move';CUT.i++;return}break}
      case 'face':{const ac=cutActor(a[0]);if(ac)ac.face=a[1];break}
      case 'pose':{const ac=cutActor(a[0]);if(ac)ac.pose=a[1];break}
      case 'set':{const ac=cutActor(a[0]);if(ac)Object.assign(ac,a[1]);break}
      case 'emote':{CUT.emotes.push({id:a[0],ch:a[1],t:0});break}
      case 'flash':CUT.flash=1;sfx.crack();break;
      case 'shake':CUT.shake=a[0];break;
      case 'sfx':if(sfx[a[0]])sfx[a[0]]();break;
      case 'bg':CUT.bg=a[0];break;
      case 'light':CUT.light=a[0];break;
      case 'actors':CUT.actors=makeActors(a[0]);break;
      case 'bossfall':{   // 보스가 쓰러져 빛으로 흩어지며 공중에 뜬 전구로 변함: ['bossfall', 보스id, 전구id, 'soft'?]
        const ac=cutActor(a[0]),bu=cutActor(a[1]);
        if(ac&&bu){ac.fall=0;ac.soft=a[2]==='soft';ac.done=false;ac.hitT=0;bu.vis=false;bu.alpha=0;bu.lit=0;bu.rise=0;CUT.fallAc=ac;CUT.fallBulb=bu;CUT.block='fall';if(!ac.soft)sfx.crack();CUT.i++;return}
        break}
      case 'vanish':{const ac=cutActor(a[0]);if(ac){ac.vanish=true;CUT.block='vanish';CUT.i++;return}break}
    }
    CUT.i++;
  }
}
function cutMove(ac,x,spd){ac.mv={to:x,spd:spd||(ac.kind==='berry'?60:46)}}
const cutMoving=()=>CUT.actors.some(a=>(a.mv||a.dm)&&a.vis);

/* 클릭 / Space / Enter */
function cutAdvance(){
  if(!CUT||CUT.closing)return;
  if(CUT.block==='say'){
    const s=CUT.say;
    if(s.n<s.text.length){s.n=s.text.length;return}
    sfx.click();CUT.say=null;CUT.block=null;CUT.i++;runSteps();
  }else if(CUT.block==='move'){for(const a of CUT.actors){if(a.mv){a.x=a.mv.to;a.mv=null;a.moving=false}if(a.dm){a.dy=0;a.dm=null}}}
  else if(CUT.block==='wait')CUT.wait=0;
  else if(CUT.block==='title')CUT.title.t=99;
  else if(CUT.block==='vanish'){for(const a of CUT.actors)if(a.vanish){a.alpha=0}}
}
function skipScene(){if(CUT&&!CUT.closing){sfx.click();finishScene(true)}}
function skipAllScenes(){if(CUT&&!CUT.closing){sfx.click();for(const id of CUT.queue)G.sc[id]=1;CUT.queue=[];save();finishScene(true)}}   // 남은 장면을 모두 본 것으로 치고 건너뜀
function finishScene(fast){
  CUT.closing=true;CUT.fadeTo=1;CUT.fastClose=!!fast;CUT.say=null;CUT.block=null;
}
function nextScene(){
  if(CUT.queue.length){loadScene();return}
  const after=CUT.after;CUT=null;
  if(after)after();else G.state='levels';
}

/* ---------- 갱신 ---------- */
function updateCut(dt){
  const C=CUT;C.t+=dt;
  if(C.holdT>0){if(C.closing){C.holdT=0;nextScene();return}   // 암전 중 건너뛰기
    C.holdT-=dt;C.fade=1;C.fadeTo=0;if(C.holdT<=0){C.holdT=0;runSteps()}return}   // 암전 뜸들이기 중
  // 화면 페이드 (검정)
  const fs=C.fastClose?4:1.6;
  if(C.fade<C.fadeTo)C.fade=Math.min(C.fadeTo,C.fade+dt*fs);else if(C.fade>C.fadeTo)C.fade=Math.max(C.fadeTo,C.fade-dt*fs);
  if(C.closing){if(C.fade>=1)nextScene();return}
  C.flash=Math.max(0,C.flash-dt*1.6);C.shake=Math.max(0,C.shake-dt*6);
  for(const e of C.emotes)e.t+=dt;C.emotes=C.emotes.filter(e=>e.t<1.3);
  for(const a of C.actors){
    a.ph+=dt;
    if(a.mv){
      const d=a.mv.to-a.x,st=a.mv.spd*dt;
      a.face=d>=0?'r':'l';a.moving=true;
      if(Math.abs(d)<=st){a.x=a.mv.to;a.mv=null;a.moving=false}else a.x+=Math.sign(d)*st;
    }else a.moving=false;
    if(a.dm){a.dy+=a.dm.spd*dt;if(a.dy>=0){a.dy=0;a.dm=null}}   // 내려오는 중
    if(a.vanish){a.alpha=Math.max(0,a.alpha-dt*0.8);if(a.alpha<=0){a.vis=false;a.vanish=false}}
  }
  // 막힌 단계가 풀렸는지
  const b=C.block;
  if(b==='say'){
    const s=C.say;
    if(s&&s.n<s.text.length){
      const a=Math.floor(s.n);s.n=Math.min(s.text.length,s.n+dt*40);
      for(let i=a;i<Math.floor(s.n);i++)if(i%2===0&&s.text[i]!==' ')blip(s.who);   // 두 글자마다 한 번, 공백은 쉼
    }
  }
  else if(b==='wait'){C.wait-=dt;if(C.wait<=0){C.block=null;C.i++;runSteps()}}
  else if(b==='title'){if(C.fade<0.25||C.title.t>=99)C.title.t+=dt;if(C.title.t>=2.6){C.title=null;C.block=null;C.i++;runSteps()}}
  else if(b==='move'){if(!cutMoving()){C.block=null;runSteps()}}
  else if(b==='vanish'){if(!C.actors.some(a=>a.vanish)){C.block=null;runSteps()}}
  else if(b==='fall'){   // 실제 보스 라운드와 같은 흐름: 번쩍이며 주저앉음(1.5초) → 빛으로 흩어지며 전구로 변함(1.3초) → 점등
    const ac=C.fallAc,bu=C.fallBulb;ac.fall+=dt;const f=ac.fall,T1=ac.soft?0.8:1.5,T2=T1+1.3;
    if(f<T1){if(!ac.soft){C.shake=Math.max(C.shake,1.8);ac.hitT-=dt;if(ac.hitT<=0){ac.hitT=0.18;sfx.hit()}}}
    else if(f<T2){const p=(f-T1)/1.3;ac.alpha=1-p;bu.vis=true;bu.alpha=Math.min(1,p*1.3);bu.rise=p}
    else if(!ac.done){ac.done=true;ac.vis=false;bu.alpha=1;bu.rise=1;bu.lit=1;C.flash=1;sfx.win()}
    if(f>=T2+0.6){ac.fall=null;C.block=null;runSteps()}
  }
}

/* ---------- 배경 ---------- */
function cutBgWorld(w,t){
  const W=WORLDS[w],gy=CUT_GY;
  const sky=wg.createLinearGradient(0,0,0,gy);sky.addColorStop(0,W.sky[0]);sky.addColorStop(1,W.sky[1]);
  wg.fillStyle=sky;wg.fillRect(0,0,VW,VH);
  for(let k=0;k<2;k++){   // 먼 언덕
    wg.fillStyle=k?'rgba(0,0,0,.14)':'rgba(255,255,255,.12)';
    for(let x=0;x<VW;x+=2){const wx=x+k*60,h=Math.round(18+k*8+Math.sin(wx*0.022+k*2)*10+Math.sin(wx*0.07)*3);wg.fillRect(x,gy-h-8*k,2,h+8*k)}
  }
  R(wg,W.ground,0,gy,VW,VH-gy);
  for(let x=0;x<VW;x+=16)R(wg,W.ground2,x,gy,8,2);
  R(wg,'rgba(0,0,0,.15)',0,gy+14,VW,VH);
}
function cutBgRoom(time,t){
  const gy=CUT_GY,morning=time!=='night';
  R(wg,morning?'#eadfc6':'#3a3350',0,0,VW,VH);
  for(let x=0;x<VW;x+=12)R(wg,morning?'#e2d3b6':'#352f49',x,0,6,gy);   // 벽지 줄무늬
  R(wg,morning?'#b98a5e':'#4a3a4a',0,gy,VW,VH-gy);
  for(let x=0;x<VW;x+=24)R(wg,morning?'#a8794f':'#3e3041',x,gy,1,VH-gy);
  R(wg,morning?'#8a6a4e':'#2f2640',0,gy-3,VW,3);                        // 걸레받이
  // 창문
  const wx=172,wy=14;
  R(wg,'#8a6a4e',wx-3,wy-3,52,46);
  const sky=wg.createLinearGradient(0,wy,0,wy+40);
  if(morning){sky.addColorStop(0,'#9bd3f0');sky.addColorStop(1,'#fde6c0')}else{sky.addColorStop(0,'#0d1630');sky.addColorStop(1,'#2a3a66')}
  wg.fillStyle=sky;wg.fillRect(wx,wy,46,40);
  if(morning){R(wg,'#fff4b8',wx+28,wy+6,12,12);R(wg,'#ffe98a',wx+30,wy+8,8,8)}else{R(wg,'#f4f0d0',wx+30,wy+6,9,9)}
  R(wg,'#8a6a4e',wx+22,wy,2,40);R(wg,'#8a6a4e',wx,wy+19,46,2);
  if(morning){   // 방 안으로 들어오는 아침 햇빛
    wg.fillStyle='rgba(255,240,180,.14)';wg.beginPath();wg.moveTo(wx,wy+40);wg.lineTo(wx+46,wy+40);wg.lineTo(wx+10,gy+30);wg.lineTo(wx-60,gy+30);wg.closePath();wg.fill();
  }
  // 선반 + 꿈 친구들의 본체 (쿠션 · 양말 · 아이스팩 · 다람쥐 인형 · 핫팩)
  R(wg,'#8a6a4e',10,52,76,3);R(wg,'#6b4e3a',10,55,76,1);
  R(wg,'#f2b84b',13,43,10,9);R(wg,'#ffd47a',14,44,8,1);                                  // 쿠션
  for(let i=0;i<5;i++)R(wg,i%2?'#fbf8f3':'#6bbf74',27,42+i*2,6,2);R(wg,'#6bbf74',30,50,5,2);   // 양말 (초록색 줄무늬)
  R(wg,'#8fc6e8',39,45,9,7);R(wg,'#bfe9ff',40,46,7,1);                                    // 아이스팩
  R(wg,'#c98a4a',53,44,8,8);R(wg,'#e0b070',54,45,6,2);R(wg,'#2b2420',55,47,1,1);R(wg,'#2b2420',58,47,1,1);   // 다람쥐 인형
  R(wg,'#e8504a',66,45,10,7);R(wg,'#ff8a70',67,46,8,1);                                   // 핫팩
  // 천장 야광별 스티커 (밤에는 빛남)
  for(const [sx,sy] of [[20,10],[46,22],[74,8],[100,26],[132,10],[150,24]]){
    const c=morning?'#efe6a0':`rgba(255,236,130,${(0.7+0.3*Math.sin(t*2+sx)).toFixed(2)})`;
    R(wg,c,sx,sy,3,1);R(wg,c,sx+1,sy-1,1,3);
  }
}
function drawCutBgOf(bg,t){if(bg.kind==='room')cutBgRoom(bg.time,t);else cutBgWorld(bg.world,t)}
function drawCutBg(){drawCutBgOf(CUT.bg,CUT.t)}

/* ---------- 스토리 목록용 썸네일: 장면의 배경 + 등장 캐릭터를 한 장으로 그려 캐시 ---------- */
const THUMB_W=168,THUMB_H=76,THUMB_CACHE={};
function storyThumb(id){
  if(THUMB_CACHE[id])return THUMB_CACHE[id];
  const sc=STORY[id];if(!sc)return null;
  const cvs=document.createElement('canvas');cvs.width=THUMB_W;cvs.height=THUMB_H;
  let off=0;   // 화면 밖에서 걸어 들어오는 캐릭터는 보기 좋게 적당한 자리에 세움
  const actors=makeActors(sc.actors).filter(a=>a.thumb!==false).map(a=>{
    a.vis=true;a.alpha=1;if(a.kind==='fbulb'&&a.thumbLit){a.lit=1;a.rise=1}
    if(a.x>240){a.x=128;a.face='l'}
    else if(a.x<0){a.x=34+13*off++}
    return a;
  });
  drawCutBgOf(sc.bg,1.2);
  for(const a of actors)drawCutActor(a,1.2);
  const g=cvs.getContext('2d');g.imageSmoothingEnabled=false;
  const xs=actors.map(a=>a.x),mn=Math.min(...xs)-16,mx=Math.max(...xs)+36;   // 캐릭터가 모인 가로 범위 (전구·침대 폭 포함)
  const cw=clamp(mx-mn,104,205),ch=cw*THUMB_H/THUMB_W;                          // 최소 104 → 캐릭터가 크게 보이도록 확대
  const sx=clamp((mn+mx)/2-cw/2,0,VW-cw),sy=clamp(CUT_GY-ch*0.74,0,VH-ch);
  g.drawImage(wc,sx,sy,cw,ch,0,0,THUMB_W,THUMB_H);
  if(sc.light==='night'){g.fillStyle='rgba(18,26,70,.32)';g.fillRect(0,0,THUMB_W,THUMB_H)}
  else if(sc.light==='dark'){g.fillStyle='rgba(6,6,26,.45)';g.fillRect(0,0,THUMB_W,THUMB_H)}
  return THUMB_CACHE[id]=cvs;
}

/* ---------- 캐릭터 ---------- */
const withFlip=(g,x,flip,fn)=>{if(flip){g.save();g.translate(x*2,0);g.scale(-1,1);fn();g.restore()}else fn()};
function drawCutActor(a,t){
  const g=wg,x=Math.round(a.x),gy=CUT_GY+Math.round(a.dy||0);
  g.globalAlpha=a.alpha;
  switch(a.kind){
    case 'bed':drawBed(g,x,gy,t,13,0);break;
    case 'berry':{const mode=a.pose==='happy'?'happy':a.pose==='sit'?'sit':null;drawBerry(g,x,gy+4,a.face,a.moving,a.ph,mode,t);break}
    case 'geun':drawGeun(g,x,gy,a.face,a.moving,a.ph,false,false,0,t);break;
    case 'unit':{
      const fy=(UNITS[a.unit].id==='star')?-5+Math.round(Math.sin(t*2.4)*2):0;   // 야광별은 둥실 떠 있음
      withFlip(g,x,a.face==='l',()=>drawPlush(g,{i:a.unit,x,ph:a.ph,hit:!a.moving,atkT:0,hurt:0},0,gy+fy));break}
    case 'enemy':{
      if(a.fall!=null){   // 쓰러지는 중: 번쩍임 + 흔들림 + 점점 주저앉음
        const T1=a.soft?0.8:1.5,sq=a.fall<T1?1-0.15*Math.min(1,a.fall/T1):0.85-0.55*clamp((a.fall-T1)/1.3,0,1),sh=(!a.soft&&a.fall<T1)?(Math.floor(a.fall*30)%2?1:-1):0,ex=x+sh;
        g.save();g.translate(ex,gy);g.scale(1,sq);g.translate(-ex,-gy);
        if(!a.soft&&a.fall<T1&&Math.floor(a.fall*12)%2===0)drawFlash((gg,fx,fy)=>drawEnemy(gg,a.enemy,fx,fy,t,false,a.scale||1,false),ex,gy);
        else withFlip(g,ex,a.face==='r',()=>drawEnemy(g,a.enemy,ex,gy,t,false,a.scale||1,false));
        g.restore();break}
      withFlip(g,x,a.face==='r',()=>drawEnemy(g,a.enemy,x,gy,t,false,a.scale||1,false));break}
    case 'fbulb':drawFloatBulb(g,x,gy,a.lit,t,a.rise==null?1:a.rise);break;   // 공중에 뜬 전구 (보스가 변한 모습)
    case 'bulb':drawBulb(g,x,gy,a.ratio,a.lit,t,0);break;
  }
  g.globalAlpha=1;
}
const EMOTE_COL={'!':'#ffe27a','?':'#bfe9ff','♥':'#ff8aa8'};

/* ---------- 그리기 ---------- */
function drawCutscene(){
  const C=CUT;if(!C)return;
  const now=performance.now();let dt=Math.min(0.05,(now-C.last)/1000);C.last=now;
  if(UI.settingsOpen)dt=0;
  updateCut(dt);
  if(!CUT)return;
  drawCutBg();
  for(const a of C.actors)if(a.vis)drawCutActor(a,C.t);
  const sh=C.shake,ox=sh>0.05?(Math.random()*2-1)*sh*2:0,oy=sh>0.05?(Math.random()*2-1)*sh*2:0;
  mg.imageSmoothingEnabled=false;
  mg.drawImage(wc,0,0,VW,VH,-8+ox,-8+oy,976,592);
  if(C.light==='night'){mg.fillStyle='rgba(18,26,70,.32)';mg.fillRect(0,0,960,576)}
  else if(C.light==='dark'){mg.fillStyle='rgba(6,6,26,.55)';mg.fillRect(0,0,960,576)}
  else if(C.light==='morning'){mg.fillStyle='rgba(255,236,170,.18)';mg.fillRect(0,0,960,576)}
  // 감정 표현
  for(const e of C.emotes){
    const a=cutActor(e.id);if(!a||!a.vis)continue;
    const sx=a.x*ZOOM,sy=(CUT_GY-30-Math.min(8,e.t*20))*ZOOM;
    mg.save();mg.globalAlpha=Math.min(1,(1.3-e.t)*3);txt(e.ch,Math.round(sx),Math.round(sy),30,EMOTE_COL[e.ch]||'#fff','center',C.deepStroke||'#14262c');mg.restore();
  }
  if(C.flash>0){mg.fillStyle=`rgba(255,255,255,${Math.min(1,C.flash*1.2).toFixed(2)})`;mg.fillRect(0,0,960,576)}
  if(C.fade>0){mg.fillStyle=`rgba(4,8,12,${Math.min(1,C.fade).toFixed(2)})`;mg.fillRect(0,0,960,576)}   // 화면 페이드 (글자 아래)
  // 제목 카드
  if(C.title){
    const t=C.title.t,a=Math.min(1,t*2.2,(2.6-t)*2.2);
    mg.fillStyle=`rgba(8,16,22,${(0.78*Math.max(0,a)).toFixed(2)})`;mg.fillRect(0,0,960,576);
    mg.save();mg.globalAlpha=Math.max(0,a);
    txt(C.title.main,480,262,42,'#ffffff','center','#1f5560');R(mg,C.amber,438,292,84,4);
    if(C.title.sub)txt(C.title.sub,480,328,19,'#f1f7f5','center','#1f5560','normal');
    mg.restore();
  }
  if(C.say)drawCutDialogue(C.say);
  if(!C.closing){
    button(...tz([776,16,108,34],[748,10,136,52]),'건너뛰기',skipScene,{style:'secondary',size:14});
    if(C.queue.length>0)button(...tz([740,56,144,30],[708,70,176,46]),'모두 건너뛰기',skipAllScenes,{style:'secondary',size:13});
  }
}
function drawCutDialogue(s){
  const x=40,y=396,w=880,h=156;
  mg.fillStyle='rgba(0,0,0,.35)';mg.fillRect(x+4,y+4,w,h);
  mg.fillStyle='rgba(18,34,42,.92)';mg.fillRect(x,y,w,h);
  borderRect(x,y,w,h,3,'rgba(251,248,243,.75)');
  if(s.who){   // 이름표
    const col=cutSpeakerColor(s.who);mg.font=fnt(20);const tw=Math.round(mg.measureText(s.who).width)+38;
    mg.fillStyle=col;mg.fillRect(x+22,y-18,tw,36);borderRect(x+22,y-18,tw,36,3,C.deep);
    txt(s.who,x+22+tw/2,y+1,20,C.ink,'center','');
  }
  if(!s.lines)s.lines=wrapLines(s.text,w-68,22);   // 줄바꿈은 전체 글로 한 번만 계산 (끝에 한두 글자만 남지 않게 고르게)
  const nShown=Math.floor(s.n);
  s.lines.forEach((ln,i)=>{const part=ln.t.slice(0,Math.max(0,nShown-ln.st));if(part)txt(part,x+34,y+(s.who?58:42)+i*34,22,s.who?C.cream:'#d9e8e4','left','','normal')});
  if(s.n>=s.text.length&&Math.floor(G.time*3)%2===0)txt('▼',x+w-36,y+h-26,18,C.amber,'center','');
}
