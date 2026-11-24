'use strict';
/* 도트 그래픽: 근령이/베리 (1편에서 가져옴) */
const R=(g,c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
/* ---------- 스프라이트 (코드로 그리는 8bit) ---------- */
/* ---------- 근령이: 4방향 걷기(팔·몸 흔들림), 숨쉬기, 깜빡임, 지침(어깨 처짐), 앉기 전환, 줄에 끌려가는 기울기 ---------- */
function drawGeun(g,x,y,dir,moving,t,tired,sit,lean,gt){
  const sa=typeof sit==='number'?sit:(sit?1:0),sy=Math.round(2*sa);   // 앉으면 몸이 아래로
  lean=lean|0;gt=gt||0;
  const ox=Math.round(x-8),oy=Math.round(y-16)+sy;
  const ph=moving?Math.floor(t*9)%4:0;                          // 걷기 4단계
  const bob=moving&&(ph===1||ph===3)?1:0;                       // 걸을 때 몸이 살짝 위아래로
  const br=(!moving&&sa<0.5&&Math.floor(gt*1.1)%2===1)?1:0;     // 가만히 있을 때 숨쉬기
  const droop=tired?1:0;                                        // 지치면 어깨·머리가 처짐
  const hood='#e0715a',hoodS='#c45a45',skin='#f3cfb0',pants='#2f3b52';
  R(g,'rgba(20,38,44,.25)',ox+2,oy-sy+14,12,2);
  // 다리 (앉으면 가려짐)
  if(sa<0.6){
    if(dir==='l'||dir==='r'){
      const s=dir==='r'?1:-1,fa=[-2,0,2,0][ph]*s,ba=[2,0,-2,0][ph]*s;
      R(g,'#252f44',ox+7+ba,oy+13,3,3);R(g,pants,ox+6+fa,oy+13,3,3);
    }else{
      R(g,pants,ox+4,oy+13-(ph===1?1:0),3,3);R(g,pants,ox+9,oy+13-(ph===3?1:0),3,3);
    }
  }
  // 몸통
  R(g,hood,ox+3+lean,oy+6+bob,10,1);R(g,hood,ox+2+lean,oy+7+bob,12,6);R(g,hood,ox+3,oy+13+bob,10,1);
  R(g,hoodS,ox+3,oy+12+bob,10,1);
  if(dir==='d')R(g,'#f09a85',ox+6+lean,oy+9+bob,4,1);
  // 팔
  if(dir==='d'||dir==='u'){
    const al=moving?(ph===1?-1:ph===3?1:0):0;
    R(g,hoodS,ox+1+lean,oy+9+bob+al+droop,2,4);R(g,hoodS,ox+13+lean,oy+9+bob-al+droop,2,4);
    R(g,skin,ox+1+lean,oy+13+bob+al+droop,2,1);R(g,skin,ox+13+lean,oy+13+bob-al+droop,2,1);
  }else{
    const aa=moving?[-2,0,2,0][ph]*(dir==='r'?1:-1):0;
    R(g,hoodS,ox+7+aa,oy+8+bob+droop,2,4);R(g,skin,ox+7+aa,oy+12+bob+droop,2,1);
  }
  // 머리
  const hy=oy+bob+br+droop,hx=ox+lean;
  R(g,skin,hx+4,hy+1,8,6);R(g,skin,hx+3,hy+2,10,4);
  const blink=(gt%3.4)<0.12,eh=(blink||tired)?1:2;                // 깜빡임 / 졸린 눈
  if(dir==='u'){R(g,'#2b2420',hx+3,hy,10,7)}
  else{
    R(g,'#2b2420',hx+3,hy,10,3);R(g,'#2b2420',hx+4,hy,8,1);
    if(dir==='d'&&tired===2){R(g,'#241c1c',hx+4,hy+5,3,1);R(g,'#241c1c',hx+9,hy+5,3,1);R(g,'#c97a6a',hx+7,hy+6,2,1)}   // 자는 중: 감은 눈(가로선)
    else if(dir==='d'){R(g,'#241c1c',hx+5,hy+4+(2-eh),2,eh);R(g,'#241c1c',hx+9,hy+4+(2-eh),2,eh);R(g,'#c97a6a',hx+7,hy+6,2,1)}
    if(dir==='l'){R(g,'#2b2420',hx+9,hy+3,4,3);R(g,'#241c1c',hx+4,hy+4+(2-eh),2,eh)}
    if(dir==='r'){R(g,'#2b2420',hx+3,hy+3,4,3);R(g,'#241c1c',hx+10,hy+4+(2-eh),2,eh)}
  }
}

/* ---------- 베리: 4방향, 걷기 4단계(다리·귀·꼬리), 가만히 있을 때 꼬리 흔들기/킁킁/앉기, 땅 파기, 기뻐하기(점프+하트) ----------
   face: 'l' | 'r' | 'u' | 'd' (숫자 1/-1도 허용) · mode: 'dig' | 'happy' | 'sit' | null · t: 걷기 위상 · gt: 전체 시간 */
function drawBerry(g,x,y,face,moving,t,mode,gt){
  gt=gt||0;
  if(face===1||face===undefined)face='r';else if(face===-1)face='l';
  const k='#1f2226',k2='#3a3f46',amber='#f2b84b',pink='#ff8aa8';
  const dig=mode==='dig',happy=mode==='happy',sit=mode==='sit';
  const ph=moving?Math.floor(t*14)%4:0,bob=moving&&(ph===1||ph===3)?1:0;
  const hop=happy?Math.round(Math.abs(Math.sin(gt*11))*3):0;                   // 기뻐서 폴짝
  const ox=Math.round(x-6),oy=Math.round(y-10)-hop;
  const wag=happy?Math.floor(gt*22)%2:(moving?Math.floor(gt*16)%2:Math.floor(gt*3.2)%2);   // 꼬리 흔들기
  const earFl=(moving||happy)?Math.floor(gt*14)%2:0;                           // 귀 펄럭
  const sniff=(!moving&&!mode&&Math.floor(gt*1.6)%7===0)?1:0;                  // 가끔 킁킁
  const hd=dig?2:sniff;
  const blink=(gt%3.1)<0.12;
  R(g,'rgba(20,38,44,.25)',ox,oy+10+hop,12,2);
  if(face==='l'||face==='r'){
    const fl=face==='l';
    const r=(c,lx,ly,w,h)=>R(g,c,fl?ox+12-lx-w:ox+lx,oy+ly,w,h);
    if(sit){r(k,5,7,2,5);r(k,1,9,4,3)}   // 앉은 자세: 앞다리는 곧게, 뒷다리는 접힘
    else{
      const fa=dig?(Math.floor(gt*18)%2?2:-1):[2,0,-2,0][ph],ba=[-2,0,2,0][ph];
      r(k2,6-fa,10,2,2);r(k2,2-ba,10,2,2);   // 먼 쪽 다리
      r(k,5+fa,10,2,2);r(k,1+ba,10,2,2);     // 가까운 쪽 다리
    }
    if(sit){r(k,0,8,6,4);r(k,4,5,4,6)}else{r(k,0,5-bob,8,5);r(k2,1,6-bob,5,2)}
    if(sit)r(k,-1,10,3,2);else{r(k,-1,3-bob-wag,3,3);r(k2,-1,3-bob-wag,2,1)}            // 꼬리 방울
    r(k,6,1-bob+hd,6,6);r(k2,7,1-bob+hd,3,2);r(k,8,0-bob+hd,3,1);                        // 머리 + 위쪽 털뭉치
    r(k,10,4-bob+hd,2,2);r(k2,5,2-bob+hd+earFl,2,5);                                    // 주둥이, 귀
    r(amber,5,5-bob,3,1);                                                               // 목걸이
    if(!blink)r('#f0f0ff',9,3-bob+hd,1,1);
    r(pink,10,6-bob+hd,1,(moving||happy)?2:1);                                          // 혀
    if(dig){for(let i=0;i<3;i++){const d=Math.floor(gt*30+i*5)%6;R(g,'#b8946a',fl?ox+13+d:ox-2-d,oy+8-Math.floor(gt*40+i*7)%5,2,2)}}   // 튀는 흙
  }else{
    const down=face==='d',lu=ph===1?1:0,ru=ph===3?1:0;
    if(sit){R(g,k,ox+3,oy+9,2,3);R(g,k,ox+7,oy+9,2,3)}
    else{R(g,k,ox+3,oy+10-lu,2,2);R(g,k,ox+7,oy+10-ru,2,2)}
    R(g,k,ox+3,oy+6-bob,6,5);R(g,k2,ox+4,oy+7-bob,4,2);
    if(!down){const tx=ox+4+(wag?1:0);R(g,k,tx,oy+8-bob,3,3);R(g,k2,tx,oy+8-bob,2,1)}   // 뒷모습: 꼬리 방울이 좌우로 흔들림
    R(g,k,ox+2,oy-bob+hd,8,7);R(g,k2,ox+4,oy-bob+hd,4,1);R(g,k,ox+4,oy-1-bob+hd,4,1);
    R(g,k2,ox,oy+2-bob+hd+earFl,2,5);R(g,k2,ox+10,oy+2-bob+hd+earFl,2,5);
    if(down){
      if(!blink){R(g,'#f0f0ff',ox+4,oy+3-bob+hd,1,1);R(g,'#f0f0ff',ox+7,oy+3-bob+hd,1,1)}
      R(g,pink,ox+5,oy+5-bob+hd,2,1);if(moving||happy)R(g,pink,ox+6,oy+6-bob+hd,1,2);
    }
    R(g,amber,ox+4,oy+7-bob,4,1);
    if(dig){for(let i=0;i<3;i++){const d=Math.floor(gt*30+i*5)%6;R(g,'#b8946a',ox+(i%2?-2-d:12+d),oy+8-Math.floor(gt*40+i*7)%5,2,2)}}
  }
  if(happy){   // 머리 위로 떠오르는 하트
    const hy2=oy-8-(Math.floor(gt*6)%3);
    R(g,pink,ox+3,hy2,2,1);R(g,pink,ox+6,hy2,2,1);R(g,pink,ox+2,hy2+1,7,1);R(g,pink,ox+3,hy2+2,5,1);R(g,pink,ox+4,hy2+3,3,1);R(g,pink,ox+5,hy2+4,1,1);
  }
}


/* ---------- 베리 공격 모션 (뼈다귀 무기) ----------
   kind: 'melee' = 뼈다귀 휘두르기(전방 범위) / 'ranged' = 뼈다귀 던지기. 오른쪽을 보고 서 있고, (x,y)는 발 위치.
   t: 시간(초). 전투에서도 같은 함수를 쓰면 됨 (M2). */
const BONE_C='#f4ecd8', BONE_S='#c9bfa6';
function drawBone(g,cx,cy,ang,len){   // 한쪽 끝 (cx,cy)에서 ang 방향으로 len칸짜리 뼈다귀. 양 끝에 마디
  const dx=Math.cos(ang),dy=Math.sin(ang);
  for(let i=1;i<len;i++)R(g,i%2?BONE_C:BONE_S,Math.round(cx+dx*i),Math.round(cy+dy*i),1,1);
  for(const e of [0,len]){const ex=Math.round(cx+dx*e),ey=Math.round(cy+dy*e);R(g,BONE_C,ex-1,ey-1,2,2);R(g,BONE_S,ex,ey,1,1)}
}
function holdBone(g,mx,my,ang,len){   // 입(mx,my)이 뼈다귀 앞쪽 1/3 지점을 물고 있는 모양
  const o=len*0.3;drawBone(g,mx-Math.cos(ang)*o,my-Math.sin(ang)*o,ang,len);
}
/* p = 공격 진행도(0~1), face = 'r'|'l', noFlight = true면 던진 뼈다귀는 그리지 않음(전투에서는 실제 투사체가 따로 날아감) */
function drawBerryAtkP(g,x,y,kind,p,t,face,noFlight){
  g.save();if(face==='l'){g.translate(2*x,0);g.scale(-1,1)}
  const mx=x+4,my=y-3;   // 입 (왼쪽 아래: 주둥이 끝)
  if(kind==='melee'){
    let a,lunge=0,swing=0;
    if(p<0.4){a=0.1-2.2*(p/0.4)}                                    // 물고 있다가 뒤로 젖히기
    else if(p<0.58){swing=(p-0.4)/0.18;a=-2.1+3.0*swing;lunge=1}   // 내려치기 (빠르게)
    else if(p<0.8){a=0.9;lunge=1}                                   // 잠깐 멈춤
    else{a=0.9-0.8*((p-0.8)/0.2)}                                   // 제자리로 (물고 있는 자세)
    drawBerry(g,x+lunge,y,'r',false,0,null,t);
    if(swing>0){   // 휘두른 궤적(범위 공격 느낌)
      for(let k=0;k<16;k++){const aa=-2.1+3.0*Math.max(0,swing-k*0.03);const al=(0.75-k*0.045).toFixed(2);
        for(const r of [9,10,11,12,13])R(g,`rgba(255,255,255,${al})`,Math.round(mx+lunge+Math.cos(aa)*r),Math.round(my+Math.sin(aa)*r),1,1)}
    }
    holdBone(g,mx+lunge,my,a,9);
  }else{
    drawBerry(g,x,y,'r',false,0,null,t);
    if(p<0.3)holdBone(g,mx,my,0.1-1.0*(p/0.3),8);                  // 입에 물고 고개 들어 겨냥
    else if(p<0.8){                                                // 던짐: 포물선 + 회전
      if(!noFlight){const q=(p-0.3)/0.5,bx=mx+4+q*18,by=my-Math.sin(Math.PI*q)*9,ang=t*22;
        drawBone(g,Math.round(bx-Math.cos(ang)*4),Math.round(by-Math.sin(ang)*4),ang,8)}
    }else if(p>0.93)holdBone(g,mx,my,0.1,8);                      // 새 뼈다귀를 다시 뭄
  }
  g.restore();
}
/* 베리 스킬 자세: 달리는 중에는 뼈다귀를 물고, 회전(휠윈드) 중에는 뼈다귀가 빙글빙글 돈다 */
function drawBerryRun(g,x,y,face,ph,t){
  drawBerry(g,x,y,face,true,ph,null,t);
  const f=face==='l'?-1:1;holdBone(g,x+4*f,y-3,f>0?0.1:Math.PI-0.1,9);
}
function drawBerrySpin(g,x,y,t,face){
  drawBerry(g,x,y,face||'r',false,0,null,t);
  const f=face==='l'?-1:1,mx=x+4*f,my=y-3,a=t*20;
  for(let k=1;k<=12;k++){const aa=a-k*0.22,al=(0.7-k*0.055).toFixed(2);   // 회전 궤적
    for(const r of [8,10,12,14])R(g,`rgba(255,255,255,${al})`,Math.round(mx+Math.cos(aa)*r),Math.round(my+Math.sin(aa)*r*0.8),1,1)}
  holdBone(g,mx,my,a,11);
}
function drawBerryAtk(g,x,y,kind,t){   // 반복 재생용 (업그레이드 화면 등)
  const T=kind==='melee'?0.9:1.3;drawBerryAtkP(g,x,y,kind,(t%T)/T,t,'r',false);
}

/* ---------- 베리 잠자는 모습 (꿈 에너지): 웅크려 누워 숨쉬고, zZ가 떠오름. (x,y)는 바닥 중앙 ---------- */
function drawBerrySleep(g,x,y,t){
  const k='#1f2226',k2='#3a3f46',amber='#f2b84b',br=Math.floor(t*1.1)%2;   // br: 숨쉴 때 등이 살짝 올라감
  R(g,'rgba(20,38,44,.25)',x-9,y-1,19,2);
  R(g,k,x-7,y-6-br,10,5+br);R(g,k,x-6,y-7-br,8,1);R(g,k2,x-5,y-6-br,6,1);   // 몸통(등) + 하이라이트
  R(g,k,x-9,y-5,3,4);R(g,k2,x-9,y-5,2,1);                                    // 뒷다리(웅크린 엉덩이)
  const tw=Math.floor(t*0.8)%2;R(g,k,x-11,y-3-tw,3,2);R(g,k2,x-11,y-3-tw,2,1);   // 꼬리 방울이 살짝 흔들림
  R(g,k,x+2,y-6,7,5);R(g,k,x+3,y-7,5,1);R(g,k2,x+3,y-7,3,1);                // 머리(앞발 위에 올려놓음)
  R(g,k,x+8,y-4,2,2);R(g,'#8a93a3',x+9,y-4,1,1);                             // 주둥이 + 코
  R(g,k2,x+2,y-5,2,4);                                                       // 늘어진 귀
  R(g,k,x+3,y-2,7,2);R(g,k2,x+5,y-2,2,1);                                    // 앞발
  R(g,amber,x+1,y-5-br,1,3);                                                 // 목걸이
  R(g,'#c9d3e6',x+6,y-4,2,1);                                                // 감은 눈
  for(let i=0;i<3;i++){   // zZ: 작은 것 → 큰 것, 위로 떠오르며 사라짐
    const life=(t*0.45+i/3)%1,gx=Math.round(x+7+life*9),gy=Math.round(y-10-life*11),a=Math.sin(life*Math.PI).toFixed(2),s=i===2?3:2;
    const c=`rgba(207,227,255,${a})`;
    R(g,c,gx,gy,s+1,1);R(g,c,gx+s-1,gy+1,1,s>2?2:1);if(s>2)R(g,c,gx+1,gy+2,1,1);R(g,c,gx,gy+s,s+1,1);
  }
}

/* ---------- 체력 업그레이드용: 베리는 가만히, 하트만 두근두근 떠다님 ---------- */
/* 5x4칸 아주 작은 하트: 윤곽선 없이 명암(하이라이트 h / 기본 m / 그림자 d)으로 입체감 */
const HEART_MINI=['.h.m.','hmmmd','.mmd.','..d..'];
const HEART_COL={h:'#ffb3ad',m:'#e8504a',d:'#a82a33'};
function drawHeartIcon(g,cx,cy,t){
  const beat=(t*2.2)%1<0.18;                                   // 두근: 짧게 한 칸 위로 튐
  const bob=-(Math.sin(t*2.6)>0.3?1:0)-(beat?1:0);             // 머리에서 위로만 떠오름 (머리에 파묻히지 않게)
  const x0=Math.round(cx-2.5),y0=Math.round(cy-2)+bob;
  for(let r=0;r<4;r++)for(let c=0;c<5;c++){const k=HEART_MINI[r][c];if(k!=='.')R(g,HEART_COL[k],x0+c,y0+r,1,1)}
  if(beat)R(g,'#fff1ee',x0+1,y0+1,1,1);                       // 두근 순간 반짝
  for(let i=0;i<3;i++){   // 반짝이 입자
    const life=(t*0.7+i/3)%1,a=Math.sin(life*Math.PI).toFixed(2),px=Math.round(cx+(i-1)*4),py=Math.round(y0-2-life*4);
    R(g,`rgba(255,200,200,${a})`,px,py,1,1);
  }
}

/* ---------- 적 도트 (왼쪽을 보고 서 있음). (x,gy)=발 밑 중앙. t=시간, hurt=피격 깜빡임 ---------- */
const ENEMY_SPRITE={
  slime(g,x,gy,t,atk){   // 졸음 슬라임: 눈이 반쯤 감긴 말랑한 덩어리
    const b=Math.floor(t*3.5)%2,l=atk?-2:0;
    R(g,'rgba(20,38,44,.25)',x-7,gy-1,14,2);
    R(g,'#5a5fb0',x-6+l,gy-8+b,12,8-b);R(g,'#7c82e0',x-5+l,gy-9+b,10,7-b);R(g,'#7c82e0',x-6+l,gy-7+b,12,5);
    R(g,'#a7acf2',x-4+l,gy-8+b,3,1);
    R(g,'#1f2240',x-4+l,gy-5+b,3,1);R(g,'#1f2240',x+1+l,gy-5+b,3,1);R(g,'#1f2240',x-1+l,gy-3+b,2,1);   // 졸린 눈 + 입
    if(Math.floor(t*1.2)%3===0){R(g,'#cfd3ff',x+4,gy-13,3,1);R(g,'#cfd3ff',x+5,gy-12,1,1);R(g,'#cfd3ff',x+4,gy-11,3,1)}   // z
  },
  pillow(g,x,gy,t,atk){  // 베개 방패병: 오염된 베개, 실밥, 성난 눈
    const st=Math.floor(t*2.5)%2,l=atk?-2:0;
    R(g,'rgba(20,38,44,.25)',x-8,gy-1,16,2);
    R(g,'#3b3470',x-4+l,gy-2,3,2-st);R(g,'#3b3470',x+1+l,gy-2,3,1+st);
    R(g,'#9a93cf',x-7+l,gy-16,14,15);R(g,'#d9d4f5',x-6+l,gy-15,12,13);R(g,'#eeeaff',x-5+l,gy-14,5,1);
    for(const [cx,cy] of [[-6,-15],[5,-15],[-6,-3],[5,-3]])R(g,'#6f68ad',x+cx+l,gy+cy,2,2);   // 모서리 매듭
    R(g,'#2b2450',x-4+l,gy-10,3,1);R(g,'#2b2450',x+1+l,gy-10,3,1);R(g,'#2b2450',x-5+l,gy-11,2,1);R(g,'#2b2450',x+3+l,gy-11,2,1);   // 성난 눈
    R(g,'#3b3470',x-3+l,gy-6,6,1);R(g,'#fbf8f3',x-1+l,gy-6,1,1);R(g,'#fbf8f3',x+1+l,gy-6,1,1);   // 지퍼 입
  },
  yawn(g,x,gy,t,atk){    // 하품 궁수: 큰 하품 입 + 작은 활
    const b=Math.floor(t*3)%2,l=atk?-1:0;
    R(g,'rgba(20,38,44,.25)',x-6,gy-1,12,2);
    R(g,'#5b3e86',x-3,gy-2,2,2-b);R(g,'#5b3e86',x+1,gy-2,2,1+b);
    R(g,'#8a63b8',x-5+l,gy-11+b,10,9);R(g,'#a07dc8',x-4+l,gy-12+b,8,9);R(g,'#c6a8e8',x-3+l,gy-11+b,3,1);
    R(g,'#1f1636',x-1+l,gy-6+b,5,4);R(g,'#e87a9a',x+l,gy-4+b,3,2);                       // 크게 벌린 입
    R(g,'#1f1636',x-4+l,gy-9+b,2,1);R(g,'#1f1636',x+2+l,gy-9+b,2,1);                     // 감은 눈
    R(g,'#8a5a3a',x-8+l,gy-11,1,1);R(g,'#8a5a3a',x-9+l,gy-10,1,4);R(g,'#8a5a3a',x-8+l,gy-6,1,1);R(g,'#e8e0d0',x-8+l,gy-10,1,4);   // 활
  },
};
/* 월드 1 (초원, 동물 군단): 멍덩이 · 구불뱀 · 뚱하마 · 냥코 대장 (왼쪽을 보고 있음) */
ENEMY_SPRITE.dog=function(g,x,gy,t,atk){   // 멍덩이: 둥근 기본 강아지. 빠르게 달려옴
  const f=Math.floor(t*10)%2,l=atk?-2:0,wag=Math.floor(t*14)%2;
  R(g,'rgba(20,38,44,.25)',x-8,gy-1,16,2);
  R(g,'#9a6a36',x-4,gy-2,2,2-f);R(g,'#9a6a36',x+2,gy-2,2,1+f);
  R(g,'#d9a66a',x-5+l,gy-9,11,7);R(g,'#f0d9b0',x-3+l,gy-4,6,2);R(g,'#b98248',x-5+l,gy-3,11,1);R(g,'#b98248',x+4+l,gy-8,2,5);
  R(g,'#b98248',x+6,gy-10-wag,2,4);                                                          // 꼬리
  R(g,'#d9a66a',x-9+l,gy-13,9,8);R(g,'#e8bb82',x-8+l,gy-13,7,1);
  R(g,'#8a5a2c',x-9+l,gy-15,3,4);R(g,'#8a5a2c',x-3+l,gy-15,3,4);                              // 쫑긋한 귀
  R(g,'#f0d9b0',x-12+l,gy-9,5,4);R(g,'#2b2420',x-13+l,gy-9,2,2);                              // 주둥이 + 코
  R(g,'#2b2420',x-8+l,gy-11,2,2);R(g,'#2b2420',x-4+l,gy-11,2,2);R(g,'#2b2420',x-9+l,gy-12,3,1);R(g,'#2b2420',x-5+l,gy-12,3,1);   // 눈 + 성난 눈썹
  R(g,'#7a5fc0',x-6+l,gy-5,6,1);                                                             // 악몽에 오염된 보라색 목줄
};
ENEMY_SPRITE.snake=function(g,x,gy,t,atk){   // 구불뱀: 똬리를 튼 몸 + 길게 솟은 목
  const sw=Math.round(Math.sin(t*3)),l=atk?-3:0;
  R(g,'rgba(20,38,44,.25)',x-8,gy-1,16,2);
  R(g,'#4f9a50',x-8,gy-4,16,4);R(g,'#6fc070',x-7,gy-6,14,3);R(g,'#4f9a50',x-5,gy-8,10,2);R(g,'#8ad88a',x-6,gy-6,5,1);   // 똬리
  R(g,'#6fc070',x+1,gy-14,5,8);R(g,'#4f9a50',x+5,gy-13,1,7);R(g,'#e8e0a0',x+1,gy-12,2,1);R(g,'#e8e0a0',x+1,gy-9,2,1);   // 목 + 배 무늬
  R(g,'#6fc070',x-6+sw+l,gy-18,10,5);R(g,'#8ad88a',x-6+sw+l,gy-18,10,1);R(g,'#4f9a50',x-2+sw+l,gy-14,6,1);   // 머리
  R(g,'#ffe27a',x-4+sw+l,gy-17,2,2);R(g,'#2b2420',x-4+sw+l,gy-17,1,2);                      // 노란 눈
  R(g,'#e8504a',x-9+sw+l,gy-15,3,1);R(g,'#e8504a',x-10+sw+l,gy-16,1,1);R(g,'#e8504a',x-10+sw+l,gy-14,1,1);   // 갈라진 혀
};
ENEMY_SPRITE.hippo=function(g,x,gy,t,atk){   // 뚱하마(미니 보스): 거대한 하마. 내려찍기 전에 머리를 번쩍 듦
  const w=Math.floor(t*3)%2,up=atk?3:0;
  R(g,'rgba(20,38,44,.25)',x-13,gy-1,28,2);
  R(g,'#6d6590',x-6,gy-4,4,4);R(g,'#6d6590',x+1,gy-4,4,4);R(g,'#6d6590',x+8,gy-4,4,4);
  R(g,'#8f86b0',x-4,gy-12,16,9);R(g,'#b3abcf',x-2,gy-6,12,3);R(g,'#6d6590',x-4,gy-12,16,1);R(g,'#6d6590',x+10,gy-11,2,8);
  R(g,'#6d6590',x+12,gy-10,2,2+w);                                                           // 꼬리
  R(g,'#8f86b0',x-12,gy-15-up,11,11);R(g,'#a69dc8',x-12,gy-15-up,11,1);
  R(g,'#a8a0c8',x-16,gy-10-up,7,6);R(g,'#4a4268',x-16,gy-9-up,2,2);R(g,'#4a4268',x-12,gy-9-up,2,2);   // 큰 주둥이 + 콧구멍
  R(g,'#4a4268',x-15,gy-6-up,6,1);R(g,'#fbf8f3',x-15,gy-6-up,1,2);R(g,'#fbf8f3',x-11,gy-6-up,1,2);     // 입 + 엄니
  R(g,'#6d6590',x-6,gy-17-up,3,3);                                                           // 귀
  R(g,'#2b2420',x-9,gy-13-up,2,2);R(g,'#2b2420',x-10,gy-14-up,4,1);                          // 성난 눈
};
ENEMY_SPRITE.quilt=function(g,x,gy,t,atk){   // 이불 돌격병: 이불을 둘둘 만 채 달려오는 악몽 이불
  const f=Math.floor(t*12)%2,l=atk?-2:0;
  R(g,'rgba(20,38,44,.25)',x-9,gy-1,19,2);
  R(g,'#3b2f6a',x-5,gy-2,3,2-f);R(g,'#3b2f6a',x+3,gy-2,3,1+f);                                // 달리는 다리
  R(g,'#7a5fc0',x-6+l,gy-10,16,8);R(g,'#9a80da',x-6+l,gy-10,16,1);R(g,'#5a4296',x-6+l,gy-3,16,1);   // 둘둘 만 이불 몸
  for(let i=0;i<3;i++){R(g,'#b8a0f0',x-2+l+i*4,gy-9,1,6);R(g,'#5a4296',x+l+i*4,gy-8,1,5)}       // 체크 스티치
  R(g,'#5a4296',x+9+l,gy-10,2,8);R(g,'#f2c14e',x+10+l,gy-8,1,1);R(g,'#f2c14e',x+10+l,gy-5,1,1);    // 묶은 끈 + 단추
  R(g,'#d9d4f5',x-11+l,gy-12,7,9);R(g,'#eeeaff',x-11+l,gy-12,7,1);                            // 이불 속에서 내민 베개 얼굴
  R(g,'#2b2450',x-10+l,gy-9,2,2);R(g,'#2b2450',x-7+l,gy-9,2,2);R(g,'#2b2450',x-11+l,gy-10,3,1);R(g,'#2b2450',x-8+l,gy-10,3,1);   // 성난 눈
  R(g,'#3b3470',x-10+l,gy-6,5,1);                                                           // 입
};
/* 월드 2 (모래시계 사막, 모래 제국) — 롤 사막 챔피언 패러디: 스카너(수정 전갈) · 아지르(매 머리 황제) · 나서스(자칼 수호자) · 레넥톤(악어 투사) */
ENEMY_SPRITE.scorp=function(g,x,gy,t,atk){   // 모래 전갈 (스카너풍): 갈색 껍질 등에 솟은 푸른 수정, 거대한 집게, 큰 수정이 달린 꼬리
  const f=Math.floor(t*8)%2,l=atk?-3:0,tl=atk?4:0,gl=Math.floor(t*5)%2;
  R(g,'rgba(20,38,44,.25)',x-10,gy-1,22,2);
  for(let i=0;i<4;i++)R(g,'#5a3d22',x-5+i*3,gy-3,1,3-((i+f)%2));
  R(g,'#8a6a3a',x-6+l,gy-8,15,5);R(g,'#b88f50',x-6+l,gy-8,15,1);R(g,'#5e4526',x-6+l,gy-4,15,1);R(g,'#5e4526',x+6+l,gy-7,3,3);       // 껍질 몸통
  for(let i=0;i<3;i++)R(g,'#5e4526',x-2+l+i*4,gy-7,1,3);
  const cr=(cx,cy,h)=>{R(g,'#2a9ac0',cx,cy-h+1,3,h);R(g,'#6fe0ff',cx,cy-h,2,h);R(g,'#d8f8ff',cx,cy-h,1,2)};   // 등의 푸른 수정
  cr(x-3+l,gy-8,3);cr(x+1+l,gy-8,4);cr(x+5+l,gy-8,3);
  R(g,'#8a6a3a',x-9+l,gy-6,4,3);R(g,'#b88f50',x-9+l,gy-6,4,1);                                                           // 집게 팔
  R(g,'#a07a40',x-16+l,gy-12,8,4);R(g,'#a07a40',x-16+l,gy-6,8,3);R(g,'#5e4526',x-16+l,gy-8,7,2);R(g,'#c9a060',x-16+l,gy-12,8,1);   // 거대한 집게
  R(g,'#6fe0ff',x-17+l,gy-12,1,3);R(g,'#6fe0ff',x-17+l,gy-6,1,2);                                                       // 집게 끝 수정
  R(g,'#6fe0ff',x-6+l,gy-7,2,1);R(g,'#6fe0ff',x-3+l,gy-7,2,1);                                                           // 빛나는 눈
  R(g,'#8a6a3a',x+8,gy-8,3,3);R(g,'#8a6a3a',x+10,gy-11,3,3);R(g,'#8a6a3a',x+9,gy-14,3,3);R(g,'#8a6a3a',x+5-tl,gy-16+tl,3,3);   // 꼬리
  R(g,'#2a9ac0',x+1-tl,gy-18+tl*2,4,4);R(g,'#6fe0ff',x+1-tl,gy-19+tl*2,3,4);R(g,gl||atk?'#ffffff':'#d8f8ff',x+1-tl,gy-19+tl*2,1,2);   // 꼬리 끝 큰 수정 침
};
ENEMY_SPRITE.emperor=function(g,x,gy,t,atk){   // 모래 비둘기 (아지르풍): 황금 관을 쓴 통통한 비둘기, 머리 뒤의 태양 원반, 모래 원반 위에 둥실
  const hv=Math.round(Math.sin(t*2)),fl=atk?-4:(Math.floor(t*4)%2?-1:0);
  g.fillStyle='rgba(255,226,140,.25)';g.beginPath();g.arc(x+1,gy-18+hv,8,0,Math.PI*2);g.fill();
  g.fillStyle='#f2c14e';g.beginPath();g.arc(x+1,gy-18+hv,6,0,Math.PI*2);g.fill();g.fillStyle='#ffe48a';g.beginPath();g.arc(x+1,gy-18+hv,4,0,Math.PI*2);g.fill();   // 태양 원반
  R(g,'rgba(20,38,44,.2)',x-8,gy-1,16,2);
  R(g,'#d9b45a',x-9,gy-3+hv,18,2);R(g,'#f0d080',x-8,gy-4+hv,16,1);R(g,'#a8863a',x-9,gy-2+hv,18,1);                                  // 떠 있는 모래 받침
  R(g,'#e88aa0',x-4,gy-5+hv,1,2);R(g,'#e88aa0',x+1,gy-5+hv,1,2);R(g,'#e88aa0',x-5,gy-4+hv,2,1);R(g,'#e88aa0',x,gy-4+hv,2,1);       // 분홍 발
  R(g,'#6e7a90',x+7,gy-10+hv,5,4);R(g,'#8a96ac',x+11,gy-9+hv,3,3);R(g,'#f2f4f8',x+13,gy-9+hv,1,3);                                   // 꼬리깃 (끝에 흰 띠)
  R(g,'#9aa6b8',x-6,gy-14+hv,13,10);R(g,'#b8c2d2',x-6,gy-14+hv,13,1);R(g,'#c8d0dc',x-6,gy-8+hv,9,4);R(g,'#6e7a90',x+4,gy-13+hv,3,8);   // 통통한 몸 + 배
  R(g,'#6e7a90',x-1,gy-13+hv+fl,8,6);R(g,'#8a96ac',x-1,gy-13+hv+fl,8,1);R(g,'#5a6580',x+1,gy-11+hv+fl,5,1);R(g,'#5a6580',x+1,gy-9+hv+fl,4,1);   // 날개 (공격 때 활짝 올림)
  R(g,'#4f9a8a',x-6,gy-17+hv,8,3);R(g,'#8a5ab0',x-4,gy-16+hv,5,2);R(g,'#4f9a8a',x-5,gy-17+hv,2,1);                                   // 무지갯빛 목덜미
  R(g,'#f2c14e',x-6,gy-14+hv,9,1);R(g,'#2f6fb8',x-3,gy-15+hv,2,2);                                                                   // 황금 목걸이 + 푸른 보석
  R(g,'#9aa6b8',x-7,gy-22+hv,9,6);R(g,'#b8c2d2',x-7,gy-22+hv,9,1);                                                                   // 둥근 머리
  R(g,'#e8a020',x-11,gy-19+hv,4,2);R(g,'#c88010',x-11,gy-18+hv,4,1);R(g,'#f8f0e0',x-9,gy-20+hv,2,1);                                  // 짧은 부리
  R(g,'#e8602a',x-6,gy-20+hv,2,2);R(g,'#2b2420',x-6,gy-20+hv,1,1);                                                                   // 주황 눈
  R(g,'#f2c14e',x-6,gy-25+hv,7,3);R(g,'#2f6fb8',x-4,gy-24+hv,2,2);R(g,'#f2c14e',x-6,gy-27+hv,2,2);R(g,'#f2c14e',x-3,gy-28+hv,2,3);R(g,'#f2c14e',x,gy-27+hv,2,2);   // 작은 금관
  if(atk){g.fillStyle='rgba(255,226,140,.6)';g.beginPath();g.arc(x-16,gy-17+hv,3,0,Math.PI*2);g.fill();R(g,'#fff1b8',x-17,gy-18+hv,2,2)}   // 부리 앞 모래 구슬
  if(Math.floor(t*6)%2)R(g,'#f0d080',x+9,gy-6+hv,2,1);
};
ENEMY_SPRITE.jackal=function(g,x,gy,t,atk){   // 자칼 수호자 (나서스풍): 길쭉한 주둥이와 쫑긋한 귀의 자칼, 푸른 천과 황금 갑옷, 초승달 지팡이
  const w=Math.floor(t*3)%2,up=atk?3:0;
  R(g,'rgba(20,38,44,.25)',x-10,gy-1,24,2);
  R(g,'#2f4f8f',x+3,gy-13,7,11);R(g,'#1f3a70',x+8,gy-12,2,10);for(let i=0;i<3;i++)R(g,'#1f3a70',x+3+i*2,gy-2+(i%2),2,2);                   // 너덜한 푸른 망토
  R(g,'#363c52',x-5,gy-5,4,5);R(g,'#363c52',x+1,gy-5,4,5);R(g,'#f2c14e',x-5,gy-2,4,2);R(g,'#f2c14e',x+1,gy-2,4,2);                       // 다리 + 황금 장화
  R(g,'#4a5068',x-6,gy-14,13,10);R(g,'#5c6482',x-6,gy-14,13,1);                                                                           // 근육질 몸
  R(g,'#f2c14e',x-5,gy-13,10,6);R(g,'#ffe48a',x-5,gy-13,10,1);R(g,'#c9a030',x-5,gy-8,10,1);R(g,'#2f6fb8',x-1,gy-11,3,3);               // 황금 흉갑 + 보석
  R(g,'#f2c14e',x-9,gy-15,5,3);R(g,'#f2c14e',x+4,gy-15,5,3);R(g,'#4a5068',x-9,gy-12,3,6);R(g,'#f2c14e',x-9,gy-8,3,2);                    // 어깨 + 팔 보호대
  R(g,'#4a5068',x-9,gy-21-up,9,7);R(g,'#5c6482',x-9,gy-21-up,9,1);R(g,'#5c6482',x-16,gy-18-up,8,3);R(g,'#2b2420',x-17,gy-18-up,2,2);   // 머리 + 길쭉한 주둥이
  R(g,'#4a5068',x-8,gy-25-up,2,4);R(g,'#4a5068',x-3,gy-25-up,2,4);R(g,'#f0a8a8',x-8,gy-24-up,1,2);R(g,'#f2c14e',x-8,gy-26-up,2,1);R(g,'#f2c14e',x-3,gy-26-up,2,1);   // 쫑긋한 귀
  R(g,'#ffcf4a',x-7,gy-18-up,2,1);R(g,'#f2c14e',x-9,gy-22-up,9,2);R(g,'#2f6fb8',x-5,gy-22-up,2,2);                                         // 눈 + 황금 이마띠
  R(g,'#8a5a2c',x+10,gy-27+w-up,1,26);R(g,'#f2c14e',x+8,gy-29-up,5,1);R(g,'#f2c14e',x+8,gy-28-up,1,2);R(g,'#f2c14e',x+12,gy-28-up,1,2);R(g,'#6fb8ff',x+10,gy-28-up,1,2);   // 초승달 지팡이
  R(g,'#4a5068',x+7,gy-12,3,2);
};
ENEMY_SPRITE.sandsoldier=function(g,x,gy,t,atk){   // 모래 병사 (아지르의 병사풍): 황금 투구와 푸른 깃의 모래 창병
  const f=Math.floor(t*10)%2,l=atk?-3:0;
  R(g,'rgba(20,38,44,.2)',x-5,gy-1,10,2);
  R(g,'#b8943c',x-2,gy-2,2,2-f);R(g,'#b8943c',x+1,gy-2,2,1+f);
  R(g,'#d9b45a',x-3,gy-8,6,6);R(g,'#f0d080',x-3,gy-8,6,1);R(g,'#2f6fb8',x-3,gy-5,6,1);
  R(g,'#e8c878',x-3,gy-13,6,5);R(g,'#2b2420',x-3,gy-11,2,1);R(g,'#2b2420',x,gy-11,2,1);
  R(g,'#f2c14e',x-3,gy-14,6,2);R(g,'#2f6fb8',x,gy-17,1,3);R(g,'#2f6fb8',x+1,gy-16,1,2);                                                   // 황금 투구 + 푸른 깃
  R(g,'#8a5a2c',x-7+l,gy-14,1,13);R(g,'#f2c14e',x-8+l,gy-16,3,2);R(g,'#dfe6ee',x-7+l,gy-17,1,1);
  R(g,'rgba(217,180,90,.6)',x+3,gy-3+f,2,1);R(g,'rgba(217,180,90,.5)',x+4,gy-6,1,1);
};
ENEMY_SPRITE.b2=function(g,x,gy,t,atk,k){   // 모래칼날 장군 (레넥톤풍): 황금 갑옷의 거대한 악어, 커다란 칼날, 이빨 가득한 입
  k=k||1;
  const Q=(c,ox,oy,w,h)=>R(g,c,x+ox*k,gy+oy*k,w*k,h*k),up=atk?-2:0,arm=atk?-6:0;
  Q('rgba(20,38,44,.25)',-12,-1,27,2);
  Q('#3f6a30',8,-5,7,4);Q('#5e8a4a',8,-6,6,2);Q('#3f6a30',14,-7,4,4);Q('#3a5a2a',16,-8,2,3);                                    // 굵은 꼬리
  Q('#3f6a30',-6,-3,4,3);Q('#3f6a30',2,-3,4,3);Q('#f2c14e',-6,-2,4,1);Q('#f2c14e',2,-2,4,1);                                    // 다리 + 황금 발목 보호대
  Q('#5e8a4a',-7,-11+up,14,8);Q('#7aa860',-7,-11+up,14,1);                                                                      // 초록 비늘 몸
  Q('#f2c14e',-8,-14+up,16,6);Q('#ffe48a',-8,-14+up,16,1);Q('#c9a030',-8,-9+up,16,1);Q('#c9a030',-1,-14+up,2,5);Q('#e0584a',-1,-12+up,2,2);   // 황금 흉갑 + 붉은 보석
  Q('#f2c14e',-11,-15+up,4,4);Q('#f2c14e',7,-15+up,4,4);Q('#e0584a',-10,-14+up,2,2);Q('#e0584a',8,-14+up,2,2);                    // 어깨 갑옷 + 보석
  Q('#5e8a4a',-14,-18+up,9,6);Q('#7aa860',-14,-18+up,9,1);Q('#3f6a30',-14,-12+up,10,3);                                          // 악어 머리와 아래턱
  for(let i=0;i<5;i++)Q('#fbf8f3',-14+i*2,-13+up,1,2);                                                                          // 이빨
  Q('#ffcf4a',-8,-17+up,2,2);Q('#2b2420',-8,-17+up,1,2);                                                                        // 눈
  Q('#f2c14e',-8,-20+up,6,2);Q('#e0584a',-6,-22+up,2,2);Q('#c9a030',-5,-20+up,1,2);                                              // 황금 머리장식 + 붉은 깃
  Q('#f2c14e',-13,-11+arm,3,3);Q('#dfe6ee',-17,-17+arm,3,9);Q('#ffffff',-17,-17+arm,1,9);Q('#9aa6b5',-15,-9+arm,3,2);              // 앞팔: 황금 보호대 + 커다란 칼날(칼날은 위로 솟음)
  Q('#f2c14e',10,-11+arm,3,3);Q('#dfe6ee',12,-9+arm,7,2);Q('#ffffff',12,-9+arm,7,1);                                             // 뒷팔 칼날
};
ENEMY_SPRITE.b1=function(g,x,gy,t,atk,k){   // 냥코 대장(보스): 각진 몸의 거대한 흰 고양이. 붉은 머리띠
  k=k||1;
  const Q=(c,ox,oy,w,h)=>R(g,c,x+ox*k,gy+oy*k,w*k,h*k),up=atk?-2:0,arm=atk?-4:0;
  Q('rgba(20,38,44,.25)',-11,-1,22,2);
  Q('#d8d2c4',-6,-2,4,2);Q('#d8d2c4',2,-2,4,2);                                               // 다리
  Q('#f4f0e8',-8,-14+up,16,12);Q('#ffffff',-8,-14+up,16,1);Q('#d8d2c4',-8,-3+up,16,1);Q('#d8d2c4',6,-13+up,2,10);   // 네모난 몸
  Q('#f4f0e8',-8,-17+up,3,3);Q('#f4f0e8',5,-17+up,3,3);Q('#f0a8a8',-7,-16+up,1,2);Q('#f0a8a8',6,-16+up,1,2);       // 고양이 귀
  Q('#c0392b',-8,-12+up,16,2);Q('#e0584a',-8,-12+up,16,1);Q('#c0392b',8,-12+up,3,3);                              // 붉은 머리띠
  Q('#2b2420',-6,-9+up,3,2);Q('#2b2420',-1,-9+up,3,2);Q('#2b2420',-7,-10+up,4,1);Q('#2b2420',-2,-10+up,4,1);       // 성난 눈
  Q('#e08a8a',-4,-6+up,2,1);Q('#2b2420',-6,-5+up,7,1);Q('#2b2420',-6,-4+up,1,1);Q('#2b2420',0,-4+up,1,1);           // 코 + 입
  Q('#2b2420',-12,-8+up,4,1);Q('#2b2420',-12,-6+up,4,1);                                                           // 수염
  Q('#d8d2c4',2,-8+up,4,3);                                                                                        // 꿰맨 천 조각
  Q('#f4f0e8',-11,-8+arm,3,5);Q('#f4f0e8',8,-8+arm,3,5);Q('#d8d2c4',-11,-4+arm,3,1);Q('#d8d2c4',8,-4+arm,3,1);       // 팔
};
/* ---------- 월드 3 (서릿발 설원, 얼음 왕국) — 커비 시리즈풍 패러디: 와들디 · 와들두 · 칠리 · 디디디 대왕 ---------- */
ENEMY_SPRITE.snowy=function(g,x,gy,t,atk){   // 눈뭉이 (와들디풍): 동글동글한 눈덩이, 파란 털모자, 고드름 창
  const f=Math.floor(t*8)%2,l=atk?-4:0;
  R(g,'rgba(20,38,44,.2)',x-6,gy-1,12,2);
  R(g,'#9fc4e0',x-4,gy-2,3,2-f);R(g,'#9fc4e0',x+1,gy-2,3,1+f);                                   // 발
  R(g,'#f4f8fc',x-6,gy-10,12,9);R(g,'#ffffff',x-5,gy-11,10,1);R(g,'#c5dcee',x-6,gy-3,12,2);R(g,'#c5dcee',x+4,gy-9,2,6);   // 눈덩이 몸
  R(g,'#2b3a58',x-4,gy-8,2,2);R(g,'#2b3a58',x-1,gy-8,2,2);R(g,'#ffffff',x-4,gy-8,1,1);R(g,'#ffffff',x-1,gy-8,1,1);     // 눈
  R(g,'#f0a0a8',x-6,gy-6,2,1);R(g,'#f0a0a8',x+1,gy-6,2,1);R(g,'#e8802a',x-3,gy-6,2,1);                                // 볼 + 당근 코
  R(g,'#3f78c0',x-5,gy-13,10,3);R(g,'#5c98e0',x-5,gy-13,10,1);R(g,'#eaf6ff',x-6,gy-11,12,1);R(g,'#eaf6ff',x-1,gy-15,2,2);   // 털모자 + 방울
  R(g,'#8a6a4a',x-10+l,gy-14,1,12);R(g,'#bfe9ff',x-11+l,gy-17,3,4);R(g,'#eaf6ff',x-10+l,gy-18,1,2);R(g,'#8fd0ee',x-11+l,gy-14,3,1);   // 고드름 창
  R(g,'#c5dcee',x-8+l,gy-8,3,2);
};
ENEMY_SPRITE.eye=function(g,x,gy,t,atk){   // 외눈 눈알이 (와들두풍): 둥둥 떠다니는 커다란 눈 하나, 얼음 가시
  const hv=Math.round(Math.sin(t*3)*1.5),ch=atk;
  R(g,'rgba(20,38,44,.18)',x-5,gy-1,10,2);
  R(g,'#bfe9ff',x-1,gy-17+hv,2,3);R(g,'#bfe9ff',x-7,gy-12+hv,3,2);R(g,'#bfe9ff',x+5,gy-12+hv,3,2);R(g,'#bfe9ff',x-1,gy-3+hv,2,3);   // 얼음 가시
  R(g,'#eaf2f8',x-6,gy-14+hv,12,12);R(g,'#ffffff',x-5,gy-15+hv,10,1);R(g,'#ffffff',x-4,gy-14+hv,8,1);R(g,'#c5d6e6',x-6,gy-5+hv,12,2);R(g,'#c5d6e6',x+4,gy-13+hv,2,8);   // 둥근 몸
  R(g,ch?'#ff5a4a':'#3fb8e8',x-5,gy-11+hv,6,6);R(g,ch?'#ffb0a0':'#9fe8ff',x-4,gy-10+hv,3,3);R(g,'#16223a',x-4,gy-9+hv,2,3);R(g,'#ffffff',x-5,gy-11+hv,2,1);   // 커다란 눈동자
  R(g,'#c0584a',x-6,gy-14+hv,12,1);R(g,'#c0584a',x-6,gy-3+hv,12,1);                                                                          // 충혈된 눈꺼풀 선
  if(ch){g.fillStyle='rgba(255,90,70,.35)';g.beginPath();g.arc(x-5,gy-9+hv,6,0,Math.PI*2);g.fill()}
};
ENEMY_SPRITE.snowman=function(g,x,gy,t,atk){   // 눈사람 파수병 (칠리풍): 두 덩이 눈사람, 빨간 목도리, 양동이 투구, 얼음 숨결
  const w=Math.floor(t*3)%2,up=atk?2:0;
  R(g,'rgba(20,38,44,.25)',x-10,gy-1,22,2);
  R(g,'#e8f2fa',x-9,gy-14,18,13);R(g,'#ffffff',x-8,gy-15,16,1);R(g,'#c0d6e8',x-9,gy-4,18,3);R(g,'#c0d6e8',x+7,gy-13,2,10);   // 아랫 눈덩이
  R(g,'#2b3a58',x-2,gy-10,2,2);R(g,'#2b3a58',x-2,gy-6,2,2);R(g,'#2b3a58',x-2,gy-2,2,1);                                          // 단추
  R(g,'#f4f8fc',x-7,gy-25-up,14,11);R(g,'#ffffff',x-6,gy-26-up,12,1);R(g,'#c8dcee',x-7,gy-16-up,14,2);R(g,'#c8dcee',x+5,gy-24-up,2,8);   // 윗 눈덩이 (머리)
  R(g,'#c8382c',x-8,gy-16-up,16,3);R(g,'#e8584a',x-8,gy-16-up,16,1);R(g,'#c8382c',x+5,gy-14,3,7);R(g,'#e8584a',x+5,gy-14,1,7);   // 빨간 목도리
  R(g,'#2b3a58',x-5,gy-21-up,2,2);R(g,'#2b3a58',x,gy-21-up,2,2);R(g,'#2b3a58',x-6,gy-22-up,3,1);R(g,'#2b3a58',x-1,gy-22-up,3,1);     // 성난 눈
  R(g,'#e8802a',x-12,gy-19-up,6,2);R(g,'#c8601a',x-12,gy-18-up,6,1);                                                             // 길쭉한 당근 코
  R(g,'#7a8aa0',x-8,gy-30-up,16,2);R(g,'#8a9ab0',x-6,gy-34-up,12,5);R(g,'#a8b6c8',x-6,gy-34-up,12,1);R(g,'#3f78c0',x-6,gy-31-up,12,1);   // 양동이 투구
  R(g,'#8a5a2c',x-14,gy-18+w,1,6);R(g,'#8a5a2c',x-16,gy-20+w,3,1);R(g,'#8a5a2c',x+9,gy-18,1,5);R(g,'#8a5a2c',x+10,gy-20,2,1);     // 나뭇가지 팔
  if(atk){for(let i=0;i<6;i++)R(g,i%2?'#eaf6ff':'#9fd8ff',x-16-i*3,gy-19-up+(i%3),3,2)}                                           // 얼음 숨결
};
ENEMY_SPRITE.penguin=function(g,x,gy,t,atk){   // 펭귄 친위병: 작은 펭귄, 파란 투구
  const f=Math.floor(t*8)%2,l=atk?-3:0;
  R(g,'rgba(20,38,44,.2)',x-5,gy-1,10,2);
  R(g,'#e8902a',x-4,gy-2,3,2-f);R(g,'#e8902a',x+1,gy-2,3,1+f);
  R(g,'#27324f',x-5,gy-11,10,9);R(g,'#37446a',x-5,gy-11,10,1);R(g,'#f4f8fc',x-3,gy-9,6,6);R(g,'#c8dcee',x-3,gy-4,6,1);
  R(g,'#27324f',x-5,gy-15,10,5);R(g,'#2b3a58',x-4,gy-14,2,2);R(g,'#ffffff',x-4,gy-14,1,1);R(g,'#e8902a',x-8,gy-12,4,2);R(g,'#c8701a',x-8,gy-11,4,1);   // 머리 + 눈 + 부리
  R(g,'#5c98e0',x-5,gy-17,10,3);R(g,'#8fc0f0',x-5,gy-17,10,1);R(g,'#eaf6ff',x-1,gy-19,2,2);                                     // 푸른 투구
  R(g,'#27324f',x-7+l,gy-9,2,4);R(g,'#27324f',x+5,gy-9,2,4);
  R(g,'#bfe9ff',x-9+l,gy-12,1,6);R(g,'#eaf6ff',x-9+l,gy-13,1,1);                                                              // 작은 고드름 창
};
ENEMY_SPRITE.b3=function(g,x,gy,t,atk,k){   // 얼음망치 대왕 (디디디 대왕풍): 둥글고 뚱뚱한 푸른 펭귄 왕, 붉은 망토와 왕관, 거대한 얼음 망치
  k=k||1;
  const Q=(c,ox,oy,w,h)=>R(g,c,x+ox*k,gy+oy*k,w*k,h*k),up=atk?-2:0,hm=atk?-9:0;
  Q('rgba(20,38,44,.25)',-13,-1,28,2);
  Q('#e8902a',-8,-2,6,2);Q('#e8902a',2,-2,6,2);Q('#c8701a',-8,-1,6,1);Q('#c8701a',2,-1,6,1);                                       // 발
  Q('#c8382c',6,-14+up,6,12);Q('#a82a20',10,-13+up,2,10);                                                                          // 망토 자락
  Q('#2f4f9a',-10,-15+up,20,13);Q('#3f62b8',-9,-16+up,18,1);Q('#243c78',-10,-4+up,20,2);Q('#243c78',8,-14+up,2,10);                // 뚱뚱한 몸
  Q('#eaf2fa',-7,-12+up,12,9);Q('#c8dcee',-7,-5+up,12,1);                                                                          // 하얀 배
  Q('#c8382c',-10,-16+up,20,2);Q('#e8584a',-10,-16+up,20,1);Q('#f2c14e',-1,-16+up,3,3);Q('#ffe48a',-1,-16+up,1,1);                // 붉은 망토 깃 + 금 단추
  Q('#2f4f9a',-9,-23+up,16,8);Q('#3f62b8',-8,-24+up,14,1);Q('#243c78',-9,-17+up,16,1);                                              // 머리
  Q('#eaf2fa',-8,-21+up,5,4);Q('#ffffff',-8,-21+up,5,1);                                                                            // 얼굴 하얀 부분
  Q('#2b2420',-7,-20+up,2,3);Q('#ffffff',-7,-20+up,1,1);Q('#2b2420',-9,-22+up,5,1);                                               // 성난 눈
  Q('#e8902a',-14,-19+up,7,3);Q('#c8701a',-14,-17+up,7,1);Q('#f2b84b',-13,-19+up,5,1);                                             // 큼직한 주황 부리
  Q('#f2c14e',-8,-27+up,14,3);Q('#ffe48a',-8,-27+up,14,1);Q('#f2c14e',-8,-30+up,3,3);Q('#f2c14e',-2,-31+up,3,4);Q('#f2c14e',4,-30+up,3,3);Q('#e0584a',-1,-26+up,2,2);   // 왕관
  Q('#2f4f9a',-13,-12+up,4,6);Q('#243c78',-13,-8+up,4,1);                                                                          // 앞 날개
  Q('#8a5a2c',-17,-11+hm,2,12);Q('#bfe9ff',-22,-17+hm,10,7);Q('#eaf6ff',-22,-17+hm,10,2);Q('#8fd0ee',-22,-11+hm,10,1);Q('#ffffff',-20,-16+hm,2,2);   // 거대한 얼음 망치
};
/* 그림자 보스: 원본 도트를 오프스크린에 그린 뒤 어두운 보랏빛으로 덮고 붉은 눈빛을 얹음 */
const shc=document.createElement('canvas');shc.width=112;shc.height=100;const shg=shc.getContext('2d');
function shadowOf(base){
  return function(g,x,gy,t,atk,k){
    shg.clearRect(0,0,112,100);ENEMY_SPRITE[base](shg,56,88,t,atk,k);
    shg.globalCompositeOperation='source-atop';shg.fillStyle='rgba(28,8,56,.66)';shg.fillRect(0,0,112,100);shg.globalCompositeOperation='source-over';
    g.drawImage(shc,Math.round(x)-56,gy-88);
  };
}
/* ---------- 월드 4 (몽환의 정글, 마술 극장) · 월드 5 (잿불 폐품장) ---------- */
let CUR_E=null;   // 지금 그리는 적 (스프라이트가 상태(숨김/경고)를 읽을 때 사용)
ENEMY_SPRITE.hatbox=function(g,x,gy,t,atk){   // 모자 상자 (마술사의 모자 미믹): 평범한 모자인 척 → 뚜껑이 열리며 이빨이 드러남
  const e=CUR_E,hid=!!(e&&e.hidden),hop=hid?0:(Math.floor(t*8)%2),open=atk?3:0;
  R(g,'rgba(20,38,44,.22)',x-8,gy-1,16,2);
  R(g,'#2a2144',x-9,gy-3-hop,18,2);R(g,'#3a2f5a',x-9,gy-3-hop,18,1);                                                          // 챙
  R(g,'#3a2f5a',x-6,gy-13-hop,12,10);R(g,'#4c3f74',x-6,gy-13-hop,12,1);R(g,'#2a2144',x+4,gy-12-hop,2,9);                        // 모자 몸통
  R(g,'#c8382c',x-6,gy-7-hop,12,2);R(g,'#f2c14e',x-1,gy-7-hop,3,2);                                                            // 붉은 띠 + 금 버클
  R(g,'#3a2f5a',x-5,gy-15-hop,10,2);R(g,'#4c3f74',x-5,gy-15-hop,10,1);                                                         // 윗면
  if(!hid){
    R(g,'#fbf8f3',x-5,gy-12-hop,3,3);R(g,'#fbf8f3',x,gy-12-hop,3,3);R(g,'#e0584a',x-4,gy-11-hop,2,2);R(g,'#e0584a',x+1,gy-11-hop,2,2);R(g,'#2b2420',x-4,gy-11-hop,1,1);R(g,'#2b2420',x+1,gy-11-hop,1,1);   // 번쩍 뜬 눈
    R(g,'#1a1224',x-7,gy-8-hop,10,2+open);R(g,'#e0584a',x-6,gy-7-hop,8,1+open);for(let i=0;i<4;i++)R(g,'#fbf8f3',x-6+i*2,gy-8-hop,1,2);   // 이빨 가득한 입
    R(g,'#b080e0',x-8,gy-17-hop,2,3);R(g,'#f2c14e',x-9,gy-18-hop,2,1);                                                          // 튀어나온 별 장식
  }else{R(g,'#2a2144',x-3,gy-11,6,1)}                                                                                           // 평범한 모자 (이음새만)
};
ENEMY_SPRITE.rabbit=function(g,x,gy,t,atk){   // 솜털 파이터 (이어롭풍): 갈색 털, 귀 끝·손목·발목·가슴의 솜털 뭉치, 길게 늘어진 귀, 가늘고 긴 다리 — 걸을 때 다리가 번갈아 움직이고 몸이 통통 튐
  const w=Math.floor(t*8)%4,s=[-1,0,1,0][w],lA=w===1?1:0,lB=w===3?1:0,b=(w===1||w===3)?1:0,gb=gy-b,ear=atk?2:0,sw=w<2?1:0;   // w: 걸음 4단계, s: 다리 벌어짐, l: 다리 들림, b: 몸 튀어오름
  const BR='#a67c52',BL='#c39a6b',BD='#7c5a3a',CR='#f6ead2',CS='#e3d1ae',PK='#f0a8b0';
  R(g,'rgba(20,38,44,.2)',x-6,gy-1,13,2);
  // 다리: 가늘고 긴 갈색 다리 + 발목의 큼직한 솜털
  R(g,BR,x-4+s,gy-9,3,9-lA);R(g,BR,x+1-s,gy-9,3,9-lB);R(g,BD,x-2+s,gy-9,1,9-lA);R(g,BD,x+3-s,gy-9,1,9-lB);
  R(g,CR,x-6+s,gy-4-lA,6,4);R(g,CS,x-6+s,gy-2-lA,6,1);R(g,CR,x+0-s,gy-4-lB,6,4);R(g,CS,x+0-s,gy-2-lB,6,1);
  R(g,CR,x+4,gb-13,4,5);R(g,CS,x+4,gb-10,4,1);                                                           // 꼬리 솜털
  // 몸통: 날씬한 갈색 + 가슴의 크림색 솜털
  R(g,BR,x-4,gb-17,9,9);R(g,BL,x-4,gb-17,9,1);R(g,BD,x+3,gb-16,2,7);
  R(g,CR,x-5,gb-17,6,6);R(g,CS,x-5,gb-13,6,1);R(g,CR,x-3,gb-12,3,2);                                      // 가슴 솜털
  // 팔: 가는 갈색 팔 + 손목의 큼직한 솜털 (걸을 때 번갈아 흔들림)
  R(g,BR,x-8,gb-15+sw,4,2);R(g,CR,x-12,gb-17+sw,5,5);R(g,CS,x-12,gb-13+sw,5,1);                          // 앞팔
  R(g,BR,x+5,gb-14-sw+1,4,2);R(g,CR,x+8,gb-16-sw+1,5,5);R(g,CS,x+8,gb-12-sw+1,5,1);                      // 뒷팔
  // 머리
  R(g,BR,x-5,gb-24,10,8);R(g,BL,x-5,gb-24,10,1);R(g,CR,x-4,gb-20,3,3);                                   // 머리 + 볼 쪽 크림 털
  R(g,'#e0584a',x-6,gb-23,12,2);                                                                            // 붉은 머리띠 (매듭 점은 없앰)
  R(g,'#2b2420',x-4,gb-21,2,2);R(g,'#2b2420',x,gb-21,2,2);R(g,'#fbf8f3',x-4,gb-21,1,1);R(g,'#fbf8f3',x,gb-21,1,1);R(g,PK,x-2,gb-18,2,1);   // 눈 + 코
  // 귀: 길게 올라갔다가 아래로 휘어 늘어지고, 끝에 크림색 솜털 뭉치
  const eb=b?1:0;
  R(g,BR,x-5,gb-35+ear+eb,3,12);R(g,PK,x-4,gb-34+ear+eb,1,9);R(g,BR,x-9,gb-35+ear+eb,5,2);R(g,BR,x-9,gb-33+ear+eb,2,7);R(g,CR,x-11,gb-28+ear+eb,5,6);R(g,CS,x-11,gb-24+ear+eb,5,1);   // 앞귀 (왼쪽으로 늘어짐)
  R(g,BD,x+1,gb-33-ear-eb,3,10);R(g,BD,x+3,gb-33-ear-eb,4,2);R(g,BD,x+5,gb-31-ear-eb,2,6);R(g,CR,x+4,gb-26-ear-eb,5,5);R(g,CS,x+4,gb-22-ear-eb,5,1);   // 뒷귀
};

ENEMY_SPRITE.dancer=function(g,x,gy,t,atk){   // 몽환 무희 (가디안풍 실루엣): 하얀 드레스, 초록 단발머리, 가슴의 붉은 뿔, 붉은 눈, 가는 팔
  const hv=Math.round(Math.sin(t*2.4)),gb=gy+hv,arm=atk?-3:0,sway=Math.floor(t*2.4)%2;
  const W='#f6f4fb',WS='#c6cae2',WD='#a8aecb',GH='#3fb27a',GL='#6fd9a0',GD='#2a8a5a',RD='#e0404a';
  R(g,'rgba(20,38,44,.18)',x-9,gy-1,18,2);
  // 드레스: 아래로 갈수록 넓게 퍼지는 하얀 가운
  R(g,W,x-9,gb-5,18,4);R(g,WS,x-9,gb-2,18,1);R(g,WD,x-9,gb-1,18,1);                                       // 치맛자락
  R(g,W,x-7,gb-9,14,4);R(g,WS,x-7,gb-6,14,1);                                                             // 치마 중간
  R(g,W,x-5,gb-13,10,4);R(g,WS,x+2,gb-12,3,6);                                                            // 허리
  R(g,W,x-4,gb-17,8,5);R(g,WS,x+2,gb-16,2,4);                                                             // 가슴
  R(g,RD,x-1,gb-16,2,3);R(g,'#ff7a80',x-1,gb-16,1,1);R(g,RD,x-1,gb-13,1,1);                              // 가슴의 붉은 뿔
  for(let i=0;i<3;i++)R(g,W,x-8+i*6+sway,gb-1,3,1);                                                       // 치맛자락이 살랑
  // 팔: 앞으로 내민 가늘고 긴 팔 (공격할 때 앞으로 쭉)
  R(g,W,x-8,gb-16+arm,4,2);R(g,W,x-11,gb-15+arm,4,1);R(g,WS,x-8,gb-14+arm,4,1);R(g,GL,x-12,gb-16+arm,2,2);   // 앞팔 + 초록 손끝
  R(g,W,x+4,gb-16,4,2);R(g,WS,x+4,gb-14,4,1);R(g,GL,x+7,gb-17,2,2);                                        // 뒷팔
  // 머리: 초록 단발머리가 얼굴을 감싸고 한쪽으로 휘어짐
  R(g,GD,x+2,gb-25,6,9);R(g,GH,x+3,gb-24,4,7);                                                            // 뒷머리
  R(g,'#fdfbf8',x-3,gb-23,7,6);R(g,WS,x+2,gb-22,2,4);                                                    // 얼굴
  R(g,GH,x-5,gb-27,11,5);R(g,GL,x-4,gb-27,9,1);R(g,GL,x-5,gb-25,2,1);                                    // 머리 윗부분
  R(g,GH,x-6,gb-24,3,8);R(g,GD,x-6,gb-18,3,2);R(g,GH,x-8,gb-20,2,3);                                     // 앞머리 옆선 + 바깥으로 말린 끝
  R(g,GH,x-2,gb-23,6,2);                                                                                  // 비스듬한 앞머리
  R(g,RD,x-3,gb-20,2,2);R(g,'#ffd0d4',x-3,gb-20,1,1);R(g,RD,x+1,gb-20,2,2);                              // 붉은 눈
  R(g,'#e88a9a',x-2,gb-17,2,1);                                                                           // 입
  if(atk){g.fillStyle='rgba(255,120,200,.5)';g.beginPath();g.arc(x-14,gb-15,4,0,Math.PI*2);g.fill()}      // 사이킥 빛
};

ENEMY_SPRITE.tire=function(g,x,gy,t,atk){   // 고철 톱날병: 팔에 둥근 톱날을 단 폐품 병정 (연속 공격할수록 톱날이 빨라지고 눈이 밝아짐)
  const e=CUR_E,cb=e?Math.min(6,e.combo||0):0,f=Math.floor(t*8)%2,l=atk?-2:0,sp=t*(8+cb*4);
  R(g,'rgba(20,38,44,.25)',x-7,gy-1,14,2);
  R(g,'#3a3f48',x-3,gy-3,2,3-f);R(g,'#3a3f48',x+2,gy-3,2,2+f);                                      // 다리
  R(g,'#6a7080',x-4,gy-12,9,9);R(g,'#8a909c',x-3,gy-12,7,1);R(g,'#4a505c',x-4,gy-5,9,1);R(g,'#b8893a',x+2,gy-9,1,1);R(g,'#b8893a',x-3,gy-7,1,1);   // 몸통 + 녹슨 리벳
  R(g,'#8a909c',x-4,gy-17,8,5);R(g,'#6a7080',x-4,gy-12,8,1);R(g,cb>=3?'#ffd24a':'#ff5a4a',x-5,gy-15,5,2);R(g,'#2b2f38',x-5,gy-16,5,1);   // 머리 + 눈
  R(g,'#4a505c',x+1,gy-20,1,3);R(g,'#f7d85a',x+1,gy-21,1,1);                                            // 안테나
  R(g,'#4a505c',x-8+l,gy-10,5,2);                                                                       // 팔
  const cx=Math.round(x-11+l),cy=gy-9;
  g.fillStyle='#c9d0da';g.beginPath();g.arc(cx,cy,4,0,Math.PI*2);g.fill();
  g.fillStyle='#8a909c';g.beginPath();g.arc(cx,cy,2,0,Math.PI*2);g.fill();
  for(let i=0;i<6;i++){const an=sp+i*Math.PI/3;R(g,'#e8eef5',Math.round(cx+Math.cos(an)*5),Math.round(cy+Math.sin(an)*5),1,1)}   // 돌아가는 톱니
  if(atk||cb>=2){R(g,'#ffd24a',cx-5,cy-1+(Math.floor(t*20)%3),1,1);R(g,'#fff1b8',cx-6,cy+1,1,1)}      // 불꽃
};
ENEMY_SPRITE.golem=function(g,x,gy,t,atk){   // 용암 골렘: 폐품으로 짠 덩어리 몸에 용암이 흐르는 틈
  const w=Math.floor(t*2)%2,up=atk?-2:0,gl=Math.floor(t*5)%2;
  R(g,'rgba(20,38,44,.25)',x-11,gy-1,24,2);
  R(g,'#3a3440',x-8,gy-6,6,6);R(g,'#3a3440',x+3,gy-6,6,6);R(g,'#ff7a2a',x-7,gy-2,4,1);R(g,'#ff7a2a',x+4,gy-2,4,1);                     // 다리
  R(g,'#4a4452',x-10,gy-19+up,20,14);R(g,'#5c5668',x-10,gy-19+up,20,1);R(g,'#2f2a38',x+8,gy-18+up,2,11);R(g,'#2f2a38',x-10,gy-7+up,20,2);   // 몸통
  R(g,'#ff7a2a',x-7,gy-16+up,2,9);R(g,'#ff7a2a',x+2,gy-17+up,2,8);   // 용암 틈
  R(g,'#4a4452',x-7,gy-25+up,13,7);R(g,'#5c5668',x-7,gy-25+up,13,1);R(g,'#2f2a38',x+4,gy-24+up,2,5);                                    // 머리
  R(g,'#ff7a2a',x-6,gy-22+up,3,2);R(g,'#ffe27a',x-5,gy-22+up,1,1);R(g,'#ff7a2a',x-1,gy-22+up,3,2);R(g,'#ffe27a',x,gy-22+up,1,1);R(g,'#ff7a2a',x-5,gy-19+up,7,1);   // 이글거리는 눈 + 입
  R(g,'#3a3440',x-14,gy-17+up+w,4,9);R(g,'#ff7a2a',x-14,gy-9+up+w,4,2);R(g,'#3a3440',x+10,gy-17+up,4,8);                                // 팔
};
ENEMY_SPRITE.hook=function(g,x,gy,t,atk){   // 갈고리 정비공 (정크랫풍 오마주): 주황 작업복, 고글, 커다란 갈고리
  const w=Math.floor(t*3)%2,up=atk?2:0;
  R(g,'rgba(20,38,44,.25)',x-9,gy-1,19,2);
  R(g,'#3a3440',x-5,gy-7,4,7);R(g,'#3a3440',x+1,gy-7,4,7);R(g,'#6a6474',x-6,gy-2,5,2);R(g,'#6a6474',x+1,gy-2,5,2);                       // 다리 + 철 장화
  R(g,'#e8782a',x-7,gy-18,14,12);R(g,'#f89a4a',x-7,gy-18,14,1);R(g,'#b85a1a',x+5,gy-17,2,10);R(g,'#4a4a54',x-7,gy-12,14,2);R(g,'#f2c14e',x-1,gy-12,3,2);   // 작업복 + 허리띠
  R(g,'#e8782a',x-6,gy-26-up,12,8);R(g,'#f89a4a',x-6,gy-26-up,12,1);R(g,'#d8a880',x-5,gy-23-up,7,5);R(g,'#2b2420',x-4,gy-21-up,5,1);      // 머리 + 얼굴
  R(g,'#4a4a54',x-6,gy-25-up,12,3);R(g,'#8fd0ee',x-5,gy-25-up,4,2);R(g,'#8fd0ee',x,gy-25-up,4,2);R(g,'#ffffff',x-5,gy-25-up,1,1);R(g,'#6a6474',x-7,gy-28-up,14,2);   // 고글 + 헬멧 챙
  R(g,'#e8782a',x-12,gy-17+w,4,7);R(g,'#6a6474',x-14,gy-12+w,3,2);R(g,'#c9c9d6',x-18,gy-14+w,5,1);R(g,'#c9c9d6',x-18,gy-14+w,1,5);R(g,'#c9c9d6',x-17,gy-10+w,2,1);R(g,'#8a8a96',x-15,gy-13+w,1,3);   // 갈고리 팔
  R(g,'#e8782a',x+7,gy-17,4,7);R(g,'#4a4a54',x+9,gy-11,3,2);
};
ENEMY_SPRITE.b4=function(g,x,gy,t,atk,k){   // 덩굴 가면술사 (마스카나 패러디): 짙은 초록 털 + 검은 모자/망토 + 분홍 꽃 스카프·꽃 장식 + 크림색 가면
  k=k||1;
  const Q=(c,ox,oy,w,h)=>R(g,c,x+ox*k,gy+oy*k,w*k,h*k),up=atk?-2:0,arm=atk?-6:0,sw=Math.floor(t*3)%2;
  Q('rgba(20,38,44,.25)',-12,-1,26,2);
  Q('#1f4d33',-7,-3,4,3);Q('#1f4d33',3,-3,4,3);Q('#f6efe0',-7,-1,4,1);Q('#f6efe0',3,-1,4,1);                                           // 다리 + 크림색 발끝
  Q('#2a6b43',8,-10+up,6,2);Q('#3f9a5c',12,-13+up,2,4);Q('#e8407a',12,-16+up,3,3);Q('#ff7aa8',13,-15+up,1,1);                              // 꼬리 + 분홍 꽃봉오리
  Q('#14141c',3,-24+up,9,20+sw);Q('#e8407a',10,-23+up,2,18+sw);                                                                       // 검은 망토 + 분홍 안감
  Q('#2a6b43',-8,-14+up,16,11);Q('#3f9a5c',-8,-14+up,16,1);Q('#1f4d33',6,-13+up,2,9);Q('#f6efe0',-5,-11+up,8,7);                         // 몸통 + 크림색 배
  Q('#e8407a',-9,-16+up,18,3);Q('#ff7aa8',-9,-16+up,18,1);Q('#e8407a',-11,-18+up,3,3);Q('#e8407a',7,-18+up,3,3);Q('#f7d85a',-1,-15+up,3,2);   // 분홍 꽃 스카프
  Q('#2a6b43',-8,-23+up,13,8);Q('#3f9a5c',-8,-23+up,13,1);Q('#2a6b43',-9,-26+up,3,3);Q('#2a6b43',1,-26+up,3,3);Q('#e8407a',-8,-25+up,1,1);   // 머리 + 귀
  Q('#f6efe0',-9,-21+up,9,7);Q('#ffffff',-9,-21+up,9,1);Q('#e8407a',-9,-21+up,1,7);Q('#e8407a',-1,-21+up,1,3);                              // 크림색 가면 + 분홍 테두리
  Q('#14141c',-8,-19+up,3,2);Q('#f7d85a',-7,-19+up,1,1);Q('#14141c',-4,-19+up,3,2);Q('#f7d85a',-3,-19+up,1,1);Q('#14141c',-7,-15+up,5,1);   // 눈 + 입
  Q('#14141c',-10,-27+up,15,2);Q('#1c1c26',-8,-35+up,11,8);Q('#2a6b43',-8,-29+up,11,2);                                               // 검은 모자(챙 + 몸통) + 초록 띠
  Q('#e8407a',-3,-34+up,4,4);Q('#ff7aa8',-2,-33+up,2,2);Q('#3f9a5c',1,-33+up,3,2);                                                     // 모자의 분홍 장미 + 잎
  Q('#2a6b43',-14,-12+arm,4,5);Q('#f6efe0',-15,-12+arm,2,3);Q('#3f9a5c',-18,-14+arm,5,2);Q('#2a6b43',-19,-15+arm,3,5);Q('#e8407a',-19,-16+arm,2,2);   // 앞 팔 + 덩굴 채찍
  Q('#2a6b43',10,-12,4,5);Q('#fbf8f3',12,-15,3,4);Q('#e8407a',13,-14,1,1);                                                             // 뒷 팔 + 마술 카드
};
ENEMY_SPRITE.b5=function(g,x,gy,t,atk,k){   // 폐품 폭탄 두더지 (정크랫 패러디): 노랑·주황 뾰족머리 + 누런 고철 옷 + 폭탄 띠 + 의족
  k=k||1;
  const Q=(c,ox,oy,w,h)=>R(g,c,x+ox*k,gy+oy*k,w*k,h*k),up=atk?-2:0,arm=atk?-7:0,fl=Math.floor(t*8)%2;
  Q('rgba(20,38,44,.25)',-12,-1,26,2);
  Q('#4a3a2a',-7,-3,5,3);Q('#c9c9d0',-8,-2,1,1);                                                                                     // 왼발 (낡은 부츠)
  Q('#6a6a74',3,-9,2,9);Q('#8a8a94',3,-9,2,1);Q('#8a6a4a',2,-1,4,1);                                                                  // 의족 (금속 기둥)
  Q('#a88848',-8,-14+up,16,11);Q('#c8a860',-8,-14+up,16,1);Q('#7a6030',6,-13+up,2,9);Q('#7a6030',-8,-4+up,16,1);                         // 누런 고철 옷
  Q('#4a3a2a',-8,-12+up,16,2);Q('#2b2a30',-7,-10+up,3,3);Q('#2b2a30',-3,-10+up,3,3);Q('#2b2a30',1,-10+up,3,3);                         // 폭탄 띠 + 폭탄들
  Q('#f27a3a',-6,-11+up,1,1);Q('#f27a3a',-2,-11+up,1,1);Q('#f27a3a',2,-11+up,1,1);                                                    // 폭탄 심지
  Q('#6a6a74',8,-17+up,5,4);Q('#8a8a94',8,-17+up,5,1);Q('#2b2a30',10,-16+up,1,1);                                                      // 어깨 고철 보호대
  Q('#c8a078',-9,-21+up,13,8);Q('#d8b898',-9,-21+up,13,1);Q('#d8b898',-12,-18+up,5,3);Q('#e8806a',-14,-18+up,3,2);                       // 두더지 얼굴 + 뾰족한 주둥이/코
  Q('#4a3a2a',-8,-21+up,5,3);Q('#4a3a2a',-3,-21+up,5,3);Q('#fbf8f3',-7,-20+up,3,2);Q('#2b2420',-6,-19+up,1,1);Q('#fbf8f3',-2,-20+up,3,2);Q('#2b2420',-1,-19+up,2,2);   // 퀭한 눈 + 미친 눈동자
  Q('#2b2420',-9,-15+up,8,3);Q('#fbf8f3',-8,-15+up,1,2);Q('#fbf8f3',-6,-15+up,1,2);Q('#f2c14e',-4,-15+up,1,2);Q('#fbf8f3',-2,-15+up,1,2);   // 이빠진 큰 웃음 + 금니
  Q('#f2c14e',-10,-24+up,3,4);Q('#ffe27a',-7,-28+up,3,7);Q('#f2c14e',-3,-27+up,3,6);Q('#f27a3a',0,-25+up,3,4);Q('#ffe27a',3,-22+up,3,3);Q('#f27a3a',-7,-29+up,3,1);   // 노랑·주황 뾰족머리
  Q('#c8a078',-14,-13+arm,4,6);Q('#2b2a30',-19,-19+arm,8,8);Q('#4a4a54',-19,-19+arm,8,1);Q('#f2c14e',-19,-15+arm,8,1);Q('#8a6a4a',-16,-21+arm,2,2);Q(fl?'#ffe27a':'#f27a3a',-17,-24+arm,2,3);   // 앞 팔 + 노란 줄무늬 큰 폭탄 + 심지
  Q('#6a6a74',10,-12,4,6);Q('#8a8a94',13,-14,4,2);Q('#6a6a74',16,-14,1,3);                                                            // 뒷 팔 (고철 의수 갈고리)
};
ENEMY_SPRITE.b6=function(g,x,gy,t,atk,k){   // 그림자 베리(최종보스): 크게 부풀고 붉은 눈이 번뜩이는 베리의 그림자
  k=k||1;
  shg.clearRect(0,0,112,100);shg.save();shg.translate(56,88);shg.scale(k,k);shg.translate(-56,-88);
  drawBerry(shg,56,88,'l',!!CUR_E,t*4,null,t);shg.restore();
  shg.globalCompositeOperation='source-atop';shg.fillStyle='rgba(12,0,30,.78)';shg.fillRect(0,0,112,100);shg.globalCompositeOperation='source-over';
  const ex=Math.round(56-4.5*k),ey=Math.round(88-7.5*k),es=Math.max(2,Math.round(1.6*k));R(shg,'rgba(255,40,40,.35)',ex-1,ey-1,es+2,es+2);R(shg,'#ff3a3a',ex,ey,es,es);R(shg,'#ffd0d0',ex,ey,1,1);
  g.drawImage(shc,Math.round(x)-56,gy-88);
};
ENEMY_SPRITE.s1=shadowOf('b1');ENEMY_SPRITE.s2=shadowOf('b2');ENEMY_SPRITE.s3=shadowOf('b3');ENEMY_SPRITE.s4=shadowOf('b4');ENEMY_SPRITE.s5=shadowOf('b5');
/* ---------- 광역 딜 적 5종 (왼쪽을 보고 있음): 고슴도치 포수(월드1) · 모래폭풍 마법사(월드2) · 눈덩이 투석기(월드3) · 폭죽 광대(월드4) · 고철 박격포(월드5) ---------- */
ENEMY_SPRITE.hedge=function(g,x,gy,t,atk){   // 고슴도치 포수: 등에 도토리 대포를 멘 고슴도치
  const f=Math.floor(t*6)%2,l=atk?-2:0;
  R(g,'rgba(20,38,44,.25)',x-8,gy-1,16,2);
  R(g,'#5a3a22',x-4,gy-2,2,2-f);R(g,'#5a3a22',x+2,gy-2,2,1+f);
  R(g,'#6a4428',x-6+l,gy-11,13,9);R(g,'#8a5c34',x-5+l,gy-10,11,7);R(g,'#b98248',x-4+l,gy-6,7,3);
  for(let i=0;i<6;i++)R(g,'#3a2414',x-5+i*2+l,gy-13+(i%2),1,3);
  R(g,'#f0d9b0',x-10+l,gy-8,5,4);R(g,'#2b2420',x-11+l,gy-8,2,2);
  R(g,'#2b2420',x-7+l,gy-10,2,2);R(g,'#2b2420',x-8+l,gy-11,3,1);
  R(g,'#3a3f48',x+2,gy-15,4,3);                                                           // 등 위 포대(받침)
  R(g,'#5a5f6b',x-11+l,gy-17,15,4);R(g,'#7a808c',x-10+l,gy-17,13,1);R(g,'#3a3f48',x-6+l,gy-14,1,1);   // 포신: 앞(왼쪽)을 향함
  R(g,'#3a3f48',x-13+l,gy-18,3,6);R(g,'#1f2228',x-13+l,gy-16,1,2);                         // 포구
  if(atk){R(g,'#ffd24a',x-16+l,gy-17,2,3);R(g,'#fff1b8',x-17+l,gy-16,1,1)}                  // 발사 불꽃
};
ENEMY_SPRITE.sandmage=function(g,x,gy,t,atk){   // 모래폭풍 마법사: 모래빛 후드 로브 + 모래 구슬 지팡이
  const b=Math.floor(t*2.5)%2,l=atk?-2:0;
  R(g,'rgba(20,38,44,.25)',x-7,gy-1,14,2);
  R(g,'#b8893a',x-5+l,gy-9,11,8);R(g,'#d9b46a',x-4+l,gy-10,9,8);R(g,'#8a5a2c',x-4+l,gy-5,9,1);
  R(g,'#b8893a',x-4+l,gy-17+b,8,7);R(g,'#d9b46a',x-3+l,gy-18+b,6,7);R(g,'#b8893a',x-1+l,gy-20+b,3,2);
  R(g,'#3a2a1a',x-4+l,gy-14+b,4,3);R(g,'#fff1b8',x-4+l,gy-13+b,1,1);R(g,'#fff1b8',x-2+l,gy-13+b,1,1);
  R(g,'#8a5a2c',x-9+l,gy-15,1,14);R(g,'#f0d080',x-11+l,gy-19-b,4,4);R(g,'#fff1b8',x-10+l,gy-18-b,2,2);
  if(Math.floor(t*8)%2)R(g,'#e8c878',x-12+l,gy-16,1,1);else R(g,'#e8c878',x-8+l,gy-21,1,1);
};
ENEMY_SPRITE.catapult=function(g,x,gy,t,atk){   // 눈덩이 투석기: 눈덩이를 던지는 나무 투석기
  const l=atk?3:0,a=atk?3:0;
  R(g,'rgba(20,38,44,.25)',x-9,gy-1,18,2);
  R(g,'#6f4a2a',x-8,gy-6,15,3);R(g,'#8a6a4a',x-7,gy-7,13,1);
  R(g,'#3a2a1a',x-7,gy-4,4,4);R(g,'#3a2a1a',x+3,gy-4,4,4);R(g,'#8a6a4a',x-6,gy-3,2,2);R(g,'#8a6a4a',x+4,gy-3,2,2);
  R(g,'#8a6a4a',x-1,gy-13,3,8);R(g,'#a07a4a',x,gy-13,1,8);
  R(g,'#a07a4a',x-9+l,gy-15+a,10,2);R(g,'#6f4a2a',x-11+l,gy-17+a,5,3);
  R(g,'#eaf6ff',x-10+l,gy-21+a,4,4);R(g,'#bfe9ff',x-9+l,gy-20+a,2,2);
  R(g,'#e8504a',x-2,gy-9,5,2);R(g,'#2b2420',x-1,gy-11,1,1);R(g,'#2b2420',x+1,gy-11,1,1);
};
{const _cat=ENEMY_SPRITE.catapult;   // 눈덩이 투석기: 좌우 반전
  ENEMY_SPRITE.catapult=function(g,x,gy,t,atk){g.save();g.translate(x*2,0);g.scale(-1,1);_cat(g,x,gy,t,atk);g.restore()};}
ENEMY_SPRITE.clown=function(g,x,gy,t,atk){   // 폭죽 광대: 알록달록 광대 + 폭죽 다발
  const f=Math.floor(t*5)%2,l=atk?-2:0;
  R(g,'rgba(20,38,44,.25)',x-7,gy-1,14,2);
  R(g,'#3a2a5a',x-4,gy-2,3,2-f);R(g,'#3a2a5a',x+1,gy-2,3,1+f);
  for(let i=0;i<4;i++)R(g,i%2?'#fbf8f3':'#e8504a',x-4+l,gy-11+i*2,8,2);
  R(g,'#fbf0e6',x-4+l,gy-17,8,6);R(g,'#ffd8c0',x-3+l,gy-17,6,1);
  R(g,'#ff6ad0',x-6+l,gy-18,3,3);R(g,'#6ad0ff',x+3+l,gy-18,3,3);R(g,'#f7d85a',x-1+l,gy-19,3,2);
  R(g,'#e8504a',x-6+l,gy-14,2,2);R(g,'#1f1636',x-3+l,gy-15,1,2);R(g,'#1f1636',x+l,gy-15,1,2);R(g,'#e8504a',x-3+l,gy-12,5,1);
  R(g,'#6a3fa8',x-3+l,gy-21,6,3);R(g,'#f7d85a',x+l,gy-22,2,1);
  R(g,'#e8504a',x-10+l,gy-9,4,5);R(g,'#4f9ae8',x-11+l,gy-8,2,4);R(g,'#f7d85a',x-9+l,gy-10,2,1);
  if(Math.floor(t*9)%2)R(g,'#fff1b8',x-11+l,gy-11,1,1);
};
ENEMY_SPRITE.mortar=function(g,x,gy,t,atk){   // 고철 박격포: 폐품으로 만든 박격포
  const l=atk?2:0;
  R(g,'rgba(20,38,44,.28)',x-9,gy-1,18,2);
  R(g,'#2b2f38',x-8,gy-4,16,4);R(g,'#4a505c',x-7,gy-3,3,2);R(g,'#4a505c',x-1,gy-3,3,2);R(g,'#4a505c',x+5,gy-3,3,2);
  R(g,'#6a7080',x-6,gy-10,12,6);R(g,'#8a909c',x-5,gy-10,10,1);R(g,'#4a505c',x-6,gy-5,12,1);
  R(g,'#8a909c',x-10+l,gy-16,4,9);R(g,'#4a505c',x-11+l,gy-17,6,2);R(g,'#6a7080',x-9+l,gy-15,1,6);
  R(g,atk||Math.floor(t*6)%2?'#ff9a3a':'#c9602a',x-10+l,gy-18,4,1);
  R(g,'#ff5a4a',x-4,gy-8,2,2);R(g,'#ff5a4a',x,gy-8,2,2);R(g,'#2b2f38',x-5,gy-9,4,1);R(g,'#2b2f38',x,gy-9,4,1);
  R(g,'#b8893a',x+3,gy-9,1,1);R(g,'#b8893a',x-6,gy-5,1,1);
};
/* ---------- 깔끔한 톤 정리 ----------
   적 스프라이트를 한 번 오프스크린에 그린 뒤, 비슷한 색(음영·하이라이트로 쓴 미세한 명도 차이)을 대표색 하나로 합쳐
   면이 깔끔하게 보이게 한다. 눈·테두리·장식처럼 대비가 뚜렷한 색은 그대로 남는다. (CLEAN_THR 가 클수록 더 납작해짐) */
const CLEAN_THR=72;
const CLN=document.createElement('canvas');CLN.width=112;CLN.height=100;const clg=CLN.getContext('2d',{willReadFrequently:true});
const CLEAN_MAP={};
function cleanWrap(id){
  const f=ENEMY_SPRITE[id];
  return function(g,x,gy,t,atk,k){
    clg.clearRect(0,0,112,100);f(clg,56,88,t,atk,k);
    const im=clg.getImageData(0,0,112,100),d=im.data,m=CLEAN_MAP[id]||(CLEAN_MAP[id]={reps:[],cache:new Map(),first:true});
    if(m.first){   // 첫 프레임: 많이 쓰인 색부터 대표색으로 삼는다
      m.first=false;const cnt=new Map();
      for(let i=0;i<d.length;i+=4)if(d[i+3]>0){const key=(d[i]<<16)|(d[i+1]<<8)|d[i+2];cnt.set(key,(cnt.get(key)||0)+1)}
      for(const [key] of [...cnt].sort((a,b)=>b[1]-a[1]))cleanColor(m,key);
    }
    for(let i=0;i<d.length;i+=4)if(d[i+3]>0){
      const r=cleanColor(m,(d[i]<<16)|(d[i+1]<<8)|d[i+2]);d[i]=r>>16;d[i+1]=(r>>8)&255;d[i+2]=r&255;
    }
    clg.putImageData(im,0,0);
    g.drawImage(CLN,Math.round(x)-56,gy-88);
  };
}
function cleanColor(m,key){
  let v=m.cache.get(key);if(v!==undefined)return v;
  const r=key>>16,g2=(key>>8)&255,b=key&255;
  for(const q of m.reps){const dr=(q>>16)-r,dg=((q>>8)&255)-g2,db=(q&255)-b;if(dr*dr+dg*dg+db*db<CLEAN_THR*CLEAN_THR){v=q;break}}
  if(v===undefined){v=key;m.reps.push(key)}
  m.cache.set(key,v);return v;
}
for(const id of Object.keys(ENEMY_SPRITE))if(!/^s\d$/.test(id)&&id!=='b6')ENEMY_SPRITE[id]=cleanWrap(id);

const DARK_SPR={};
function drawEnemy(g,id,x,gy,t,atk,sc,dark){let f=ENEMY_SPRITE[id];if(dark){f=DARK_SPR[id]||(DARK_SPR[id]=shadowOf(id))}if(f)f(g,Math.round(x),gy,t,atk,sc||1)}

/* ---------- 투사체 도트 (y = 바닥 기준 높이) ---------- */
function drawShot(g,s,sx,gy,t){
  const y=gy-(s.h||7);
  if(s.kind==='bone'){const ang=s.spin*22;drawBone(g,Math.round(sx-Math.cos(ang)*3),Math.round(y-Math.sin(ang)*3),ang,6)}
  else if(s.kind==='arrow'){R(g,'#c9a36a',sx-4,y,8,1);R(g,'#dfe6ee',sx+4,y-1,2,3);R(g,'#6bbf74',sx-5,y-1,2,1);R(g,'#6bbf74',sx-5,y+1,2,1)}   // 양말 궁수의 화살
  else if(s.kind==='snow'){const f=Math.floor(s.spin*10)%2;R(g,'rgba(160,220,255,.4)',sx-3,y-3,6,6);R(g,'#eaf6ff',sx-1,y-2,3,5);R(g,'#eaf6ff',sx-2,y-1,5,3);R(g,'#8fd0ee',sx,y-1+f,1,1)}   // 얼음 구슬
  else if(s.kind==='note'||s.kind==='note_r'||s.kind==='note_y'||s.kind==='note_p'){   // 다람쥐 바드의 음표: 파랑 · 빨강 · 노랑 · (Lv4) 보라
    const f=Math.floor(s.spin*8)%2,c=({note:['#4f9ae8','#bfe0ff'],note_r:['#e8504a','#ffb8a8'],note_y:['#f7d85a','#fff1b8'],note_p:['#a070e0','#e0c8ff']})[s.kind];
    R(g,c[0],sx-2,y+1-f,3,2);R(g,c[0],sx,y-4-f,1,6);R(g,c[0],sx+1,y-4-f,2,1);R(g,c[1],sx-1,y+1-f,1,1)}
  else if(s.kind==='star'){   // 야광별 마법사: 빙글빙글 도는 별
    g.save();g.translate(sx,y);g.rotate(s.spin*9);
    g.fillStyle='rgba(255,230,140,.32)';g.beginPath();g.arc(0,0,7,0,Math.PI*2);g.fill();
    g.fillStyle='#ffe48a';g.beginPath();for(let i=0;i<10;i++){const r=i%2?2.6:5.6,a=-Math.PI/2+i*Math.PI/5;g.lineTo(Math.cos(a)*r,Math.sin(a)*r)}g.closePath();g.fill();
    g.fillStyle='#fff6c8';g.beginPath();g.arc(0,0,1.3,0,Math.PI*2);g.fill();
    g.restore();
  }
  else if(s.kind==='sand'){const f=Math.floor(s.spin*8)%2;R(g,'#e8c878',sx-2,y-2,5,4);R(g,'#f0d080',sx-1,y-2,2,1);R(g,'#c9a850',sx-2,y+1,5,1);R(g,'rgba(217,180,90,.5)',sx+3,y-1+f,3,1)}   // 모래 비둘기의 모래 구슬
  else if(s.kind==='spear'){R(g,'#8a6a4a',sx-5,y,7,1);R(g,'#bfe9ff',sx+2,y-1,4,3);R(g,'#eaf6ff',sx+3,y-1,3,1);R(g,'#8fd0ee',sx+2,y+1,3,1)}   // 눈뭉이의 고드름 창
  else if(s.kind==='beam'){R(g,'rgba(255,90,70,.4)',sx-8,y-2,18,5);R(g,'#ff5a4a',sx-7,y-1,16,3);R(g,'#ffd0c0',sx-6,y,14,1)}   // 외눈 눈알이의 빔
  else if(s.kind==='psy'){const f=Math.floor(s.spin*8)%2;g.fillStyle='rgba(216,130,255,.35)';g.beginPath();g.arc(sx,y,5,0,Math.PI*2);g.fill();R(g,'#d882ff',sx-2,y-2,5,5);R(g,'#f4d8ff',sx-1,y-1,3,3);R(g,'#ffffff',sx,y,1,1);R(g,'#a850e0',sx+3,y-1+f,2,1)}   // 몽환 무희의 사이킥 구슬
  else if(s.kind==='spit'){const f=Math.floor(s.spin*8)%2;R(g,'#7cc87c',sx-2,y-1,5,3);R(g,'#bff0a8',sx-1,y-1,2,1);R(g,'#4f9a50',sx-2,y+1+f,4,1);R(g,'#7cc87c',sx+3,y+f,1,1)}   // 구불뱀의 독침
  else if(s.kind==='orb'){   // 광역 적의 포탄: 색깔 구슬 (s.col)
    const f=Math.floor(s.spin*8)%2;g.fillStyle='rgba(255,255,255,.22)';g.beginPath();g.arc(sx,y,5.5,0,Math.PI*2);g.fill();
    R(g,s.col||'#ff8ad8',sx-3,y-3,7,7);R(g,s.col||'#ff8ad8',sx-4,y-2,9,5);R(g,'#ffffff',sx-2,y-2,2,2);R(g,'rgba(20,38,44,.45)',sx-1+f,y+2,3,1)}
  else if(s.kind==='yawn'){const f=Math.floor(s.spin*8)%2;R(g,'rgba(180,150,230,.5)',sx-3,y-3,6,6);R(g,'#c6a8e8',sx-2,y-2,4,4);R(g,'#8a63b8',sx-1+f,y-1,2,2)}
}
