'use strict';
/* 공통 그리기(메뉴 배경, 말풍선 등) + 전투 장면 그리기 */

function bubble(text,sx,sy,free=false){   // free=true: 화면 안으로 끌어오지 않고 sx(말하는 캐릭터 위치)에 고정 → 캐릭터가 화면 밖이면 잘리거나 안 보임
  mg.font=fnt(16);
  const w=Math.round(mg.measureText(text).width+26),h=30,x=Math.round(free?sx-w/2:clamp(sx-w/2,8,952-w)),y=Math.round(sy-h-8);
  const tx=Math.round(free?sx:clamp(sx,x+12,x+w-12));
  mg.fillStyle='rgba(0,0,0,.3)';mg.fillRect(x+3,y+3,w,h);
  mg.beginPath();mg.moveTo(x,y);mg.lineTo(x+w,y);mg.lineTo(x+w,y+h);mg.lineTo(tx+7,y+h);mg.lineTo(tx,y+h+8);mg.lineTo(tx-7,y+h);mg.lineTo(x,y+h);mg.closePath();
  mg.fillStyle=C.cream;mg.fill();mg.lineWidth=2;mg.lineJoin='miter';mg.strokeStyle=C.deep;mg.stroke();
  txt(text,x+w/2,y+h/2+1,16,C.ink,'center','');
}
function coinPill(x,y,w){
  glass(x,y,w,38);
  coinIcon(x+22,y+19,8);txt(String(G.coins),x+40,y+20,20,C.cream,'left','');
}
/* ---------- 아침 풍경 (메인 메뉴 배경): 떠오르는 해, 구름, 새, 연한 초록 언덕 ---------- */
function pixCloud(x,y,s,a){
  mg.fillStyle=`rgba(255,255,255,${a})`;
  mg.fillRect(x,y+12*s,72*s,12*s);mg.fillRect(x+10*s,y+4*s,34*s,12*s);mg.fillRect(x+30*s,y,28*s,16*s);
  mg.fillStyle='rgba(190,222,236,.55)';mg.fillRect(x+2*s,y+20*s,68*s,4*s);
}
function skyGradient(mode){
  const gr=mg.createLinearGradient(0,0,0,576);
  if(mode==='lose'){gr.addColorStop(0,'#8e9ab9');gr.addColorStop(0.55,'#c3c9dc');gr.addColorStop(1,'#e6d9d2')}
  else{gr.addColorStop(0,'#7cc6ec');gr.addColorStop(0.5,'#cdeaf1');gr.addColorStop(0.8,'#fde6c0');gr.addColorStop(1,'#f9cd93')}
  mg.fillStyle=gr;mg.fillRect(0,0,960,576);
}
function drawClouds(t,n=6,a=0.92){
  for(let i=0;i<n;i++){
    const sp=5+i*2.2,x=((hash2(i,1,11)*1300+t*sp)%1300)-170,y=40+hash2(i,2,11)*210,s=1+hash2(i,3,11)*1.1;
    pixCloud(Math.round(x),Math.round(y),s*1.4,a-0.12*hash2(i,4,11));
  }
}
function drawMorning(t){
  skyGradient();
  const sx=480,sy=350;
  const rg=mg.createRadialGradient(sx,sy,20,sx,sy,330);   // 해 번짐
  rg.addColorStop(0,'rgba(255,246,196,.95)');rg.addColorStop(0.35,'rgba(255,236,170,.45)');rg.addColorStop(1,'rgba(255,236,170,0)');
  mg.fillStyle=rg;mg.fillRect(0,0,960,576);
  mg.save();mg.translate(sx,sy);mg.rotate(t*0.04);   // 천천히 도는 햇살
  for(let i=0;i<14;i++){mg.rotate(Math.PI*2/14);mg.fillStyle='rgba(255,250,214,.17)';mg.beginPath();mg.moveTo(0,0);mg.lineTo(900,-34);mg.lineTo(900,34);mg.closePath();mg.fill()}
  mg.restore();
  mg.fillStyle='#fff4b8';mg.beginPath();mg.arc(sx,sy,74,0,Math.PI*2);mg.fill();
  mg.fillStyle='#ffe98a';mg.beginPath();mg.arc(sx,sy,60,0,Math.PI*2);mg.fill();
  mg.fillStyle='#fffbe0';mg.beginPath();mg.arc(sx-16,sy-18,22,0,Math.PI*2);mg.fill();
  drawClouds(t);
  // 새
  for(let i=0;i<3;i++){
    const x=((t*28+i*330)%1100)-80,y=120+i*46+Math.sin(t*1.5+i)*8,f=Math.floor(t*5+i)%2;
    mg.fillStyle='#3a5a66';mg.fillRect(Math.round(x),Math.round(y)+f*2,5,2);mg.fillRect(Math.round(x)+6,Math.round(y)+f*2,5,2);mg.fillRect(Math.round(x)+5,Math.round(y)+2-f*2,2,2);
  }
  // 언덕 (먼 곳 → 가까운 곳)
  const hills=[['#bfe3a8',200,600,520,170],['#a3d48f',760,610,520,180],['#86c47c',480,640,760,170]];
  for(const [c,hx,hy,rx,ry] of hills){mg.fillStyle=c;mg.beginPath();mg.ellipse(hx,hy,rx,ry,0,0,Math.PI*2);mg.fill()}
  // 나무
  for(const [tx,ty,r] of [[90,452,30],[170,468,22],[800,448,34],[880,466,24],[722,470,18]]){
    mg.fillStyle='#7a5a3c';mg.fillRect(tx-3,ty,6,22);
    mg.fillStyle='#5fa862';mg.beginPath();mg.arc(tx,ty-4,r,0,Math.PI*2);mg.fill();
    mg.fillStyle='#7fc27a';mg.beginPath();mg.arc(tx-r*0.3,ty-r*0.4,r*0.45,0,Math.PI*2);mg.fill();
  }
  mg.fillStyle='#6fb36a';mg.beginPath();mg.ellipse(480,660,820,190,0,0,Math.PI*2);mg.fill();   // 앞쪽 풀밭
  for(let i=0;i<46;i++){   // 풀꽃
    const x=Math.round(hash2(i,5,9)*960),y=476+Math.round(hash2(i,6,9)*96),c=['#fffdf2','#ffd86b','#ff9d8a','#c9b6f2'][i%4];
    mg.fillStyle='#4f9a55';mg.fillRect(x,y+3,1,4);mg.fillStyle=c;mg.fillRect(x-1,y,3,3);
  }
  for(let i=0;i<22;i++){   // 이슬 반짝임
    const x=Math.round(hash2(i,7,9)*960),y=Math.round(hash2(i,8,9)*576),a=0.2+0.6*Math.abs(Math.sin(t*1.4+i*1.7));
    if(y>180){mg.fillStyle=`rgba(255,255,255,${a.toFixed(2)})`;mg.fillRect(x,y,2,2);mg.fillRect(x-1,y+0,4,1)}
  }
}

/* 자는 근령이 + 곁을 지키는 베리 (메뉴 장면). spr 캔버스에 그림 */
function paintDuo(t){
  sg.clearRect(0,0,48,24);
  drawGeun(sg,14,22,'d',false,t,2,1,0,t);
  drawBerry(sg,36,22,'l',false,t,'sit',t);
}

/* ---------- 도트 소품 (wg 320x192, 카메라 cx) ---------- */
/* 침대 + 자고 있는 근령이(본체): 베개에 파묻힌 얼굴, 몸 모양으로 솟은 파자마 체크 이불, 이불 위로 나온 팔, zZ */
function drawBed(g,x,gy,t=0,zr=13,pain=0){
  const br=Math.floor(t*0.9)%2;   // 숨쉴 때 가슴께 이불이 살짝 올라감
  R(g,'rgba(20,38,44,.25)',x-2,gy-1,41,3);
  R(g,'#6b4e3a',x,gy-20,3,20);R(g,'#8a6a4e',x,gy-21,3,2);R(g,'#7d5d46',x+1,gy-18,1,15);   // 머리판
  R(g,'#6b4e3a',x+34,gy-12,3,12);R(g,'#8a6a4e',x+34,gy-13,3,2);                          // 발판
  R(g,'#8a6a4e',x+3,gy-9,31,2);                                                           // 옆면 프레임
  R(g,'#e8dfce',x+3,gy-13,31,5);R(g,'#cfc5b0',x+3,gy-9,31,1);                             // 매트리스
  R(g,'#fbf8f3',x+3,gy-17,10,5);R(g,'#ffffff',x+4,gy-17,7,1);R(g,'#d9d0bd',x+3,gy-13,10,1);R(g,'#ece6d6',x+11,gy-16,2,3);   // 베개
  // 얼굴 (위를 보고 누운 모습) + 헝클어진 머리
  R(g,'#f3cfb0',x+5,gy-22,8,6);R(g,'#f3cfb0',x+6,gy-16,6,1);
  R(g,'#2b2420',x+4,gy-24,10,3);R(g,'#2b2420',x+4,gy-22,1,5);R(g,'#2b2420',x+5,gy-22,3,1);R(g,'#2b2420',x+10,gy-22,3,1);
  R(g,'#2b2420',x+6,gy-25,2,1);R(g,'#2b2420',x+10,gy-25,1,1);R(g,'#2b2420',x+12,gy-24,1,1);R(g,'#2b2420',x+3,gy-23,1,2);   // 까치집
  if(pain>0){   // 아픈 표정: > < 로 질끈 감은 눈, 벌어진 입, 식은땀
    for(const [ex,d] of [[6,1],[11,-1]]){R(g,'#241c1c',x+ex,gy-20,1,1);R(g,'#241c1c',x+ex+d,gy-19,1,1);R(g,'#241c1c',x+ex,gy-18,1,1)}
    R(g,'#bfe9ff',x+14,gy-23,1,2);R(g,'#bfe9ff',x+3,gy-18,1,2);
  }else{R(g,'#241c1c',x+6,gy-19,2,1);R(g,'#241c1c',x+10,gy-19,2,1)}                          // 감은 눈
  R(g,'#d8b295',x+6,gy-20,2,1);R(g,'#d8b295',x+10,gy-20,2,1);                              // 눈썹 그늘
  R(g,'#f09a85',x+5,gy-18,1,1);R(g,'#f09a85',x+12,gy-18,1,1);                              // 볼
  if(pain>0)R(g,'#7a3b32',x+8,gy-17,2,2);else R(g,'#c97a6a',x+8,gy-17,2,1);                // 입 (아프면 크게 벌림)
  // 이불: 어깨 · 가슴 · 허리 · 엉덩이 · 무릎 · 발 모양으로 솟음
  const prof=[6,7,7,7,6,6,6,6,5,5,5,5,5,6,6,6,7,8,8,8,7,6,5];
  for(let i=0;i<prof.length;i++){
    const h=prof[i]+((i>=3&&i<=8)?br:0),cx=x+12+i,top=gy-13-h;
    R(g,'#1f7a7a',cx,top,1,h+4);R(g,'#2b9a98',cx,top,1,1);R(g,'#14595a',cx,gy-10,1,1);
    if(i%5===2)R(g,'#14595a',cx,top+1,1,h+2);                                              // 세로 체크
  }
  for(let k=0;k<2;k++)R(g,'#14595a',x+12,gy-13-6+3+k*5,23,1);                               // 가로 체크
  R(g,'#fbf8f3',x+12,gy-19-br*0,3,2);R(g,'#e4dccb',x+12,gy-17,3,1);                         // 이불 위로 접힌 시트
  // 이불 위에 올려놓은 팔 (후드 소매 + 손)
  const ay=gy-20-br;R(g,'#e0715a',x+16,ay,6,2);R(g,'#c45a45',x+16,ay+1,6,1);R(g,'#f3cfb0',x+22,ay+1,2,2);   // 이불 윗면에 걸쳐 놓은 팔
  for(let i=0;i<(zr>0&&!pain?3:0);i++){   // zZ (뒤로 갈수록 커짐). zr=0이면 그리지 않음 (메인 메뉴)
    const life=(t*0.35+i/3)%1,a=Math.sin(life*Math.PI).toFixed(2),zx=Math.round(x+15+life*11),zy=Math.round(gy-27-life*zr),s=2+i,c=`rgba(255,255,255,${a})`;
    R(g,c,zx,zy,s+1,1);R(g,c,zx+s-1,zy+1,1,s>3?2:1);if(s>2)R(g,c,zx+1,zy+2,1,1);R(g,c,zx,zy+s,s+1,1);
  }
}
/* ---------- 전구를 덮은 얼음 ----------
   4x4 얼음 조각(7x9칸)이 맞을수록 하나씩 깨져 나가고, 5단계로 금이 늘어남.
   ratio = 남은 얼음 비율(0~1), lit = 점등(0~1), jx = 맞은 순간 떨림(px) */
const ICE_W=7,ICE_H=9;
const iceHas=(i,j)=>{if(j===0)return i>=2&&i<=4;if(j===1||j===ICE_H-1)return i>=1&&i<=5;return true};   // 둥근 모서리 모양
const ICE_CRACKS=[   // 단계(1~4)마다 추가되는 금: 얼음 왼쪽 위 기준 픽셀 좌표 (28x36)
  [],
  [[[14,3],[13,8],[15,13],[12,18],[13,23]]],
  [[[15,13],[19,15],[22,19],[21,25]],[[13,8],[8,10],[6,14]]],
  [[[12,18],[8,21],[5,27]],[[21,25],[24,29],[23,34]]],
  [[[14,3],[19,6],[24,5]],[[13,23],[15,29],[12,35]],[[19,15],[24,13]]],
];
function linePts(a,b){const p=[];let [x,y]=a;const dx=Math.abs(b[0]-x),dy=Math.abs(b[1]-y),sx=x<b[0]?1:-1,sy=y<b[1]?1:-1;let e=dx-dy;
  for(;;){p.push([x,y]);if(x===b[0]&&y===b[1])break;const e2=2*e;if(e2>-dy){e-=dy;x+=sx}if(e2<dx){e+=dx;y+=sy}}return p}
function drawIce(g,x0,y0,ratio){
  const cut=(1-ratio)*0.9,st=iceStage(ratio);
  const has=(i,j)=>i>=0&&j>=0&&i<ICE_W&&j<ICE_H&&iceHas(i,j)&&hash2(i,j,77)>=cut;
  for(let j=0;j<ICE_H;j++)for(let i=0;i<ICE_W;i++){
    if(!has(i,j))continue;
    const x=x0+i*4,y=y0+j*4,v=hash2(i,j,5);
    g.fillStyle=v<.33?'rgba(160,214,240,.92)':v<.66?'rgba(146,206,236,.92)':'rgba(172,222,246,.92)';g.fillRect(x,y,4,4);
    if(!has(i-1,j))R(g,'#e8f9ff',x,y,1,4);            // 깨진 단면은 밝은 윤곽
    if(!has(i,j-1))R(g,'#e8f9ff',x,y,4,1);
    if(!has(i+1,j))R(g,'#5fa4cc',x+3,y,1,4);
    if(!has(i,j+1))R(g,'#5fa4cc',x,y+3,4,1);
    if((i+j)%3===0)R(g,'rgba(255,255,255,.7)',x+1,y+1,2,1);   // 반짝이는 면
  }
  for(let s=1;s<=Math.min(4,st);s++)for(const poly of ICE_CRACKS[s])for(let k=0;k<poly.length-1;k++)for(const [px,py] of linePts(poly[k],poly[k+1])){
    if(!has(Math.floor(px/4),Math.floor(py/4)))continue;
    R(g,'rgba(60,120,165,.65)',x0+px+1,y0+py,1,1);R(g,'#f6fdff',x0+px,y0+py,1,1);
  }
}
const mixHex=(a,b,t)=>{const p=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),A=p(a),B=p(b);return `rgb(${A.map((v,i)=>Math.round(v+(B[i]-v)*t)).join(',')})`};
function drawBulb(g,x,gy,ratio,lit,t=0,jx=0){
  const cx=x+16,cy=gy-34,warm=clamp(1-ratio,0,1);
  R(g,'rgba(20,38,44,.25)',x-2,gy-1,36,3);
  R(g,'#5a5f6b',x+10,gy-12,12,12);R(g,'#7a808c',x+10,gy-12,12,2);R(g,'#4a4f5a',x+12,gy-8,8,1);   // 소켓
  R(g,'#6b717e',cx-4,cy+10,8,gy-12-(cy+10));R(g,'#868c99',cx-4,cy+10,2,gy-12-(cy+10));   // 소켓과 유리를 잇는 목
  const glow=Math.max(lit,warm*0.55*(0.8+0.2*Math.sin(t*5)));      // 얼음이 깨질수록 안쪽에서 빛이 새어 나옴
  if(glow>0.03)for(let r=46;r>8;r-=6){g.fillStyle=`rgba(255,226,140,${(0.07*glow).toFixed(3)})`;g.beginPath();g.arc(cx,cy,r,0,Math.PI*2);g.fill()}
  const glass=lit>0?'#ffe48a':mixHex('#5b6b7a','#e8d78a',warm*0.8);
  R(g,glass,cx-9,cy-14,18,22);R(g,glass,cx-12,cy-10,24,14);R(g,glass,cx-6,cy+6,12,5);   // 전구 유리
  R(g,lit>0?'#fff6c8':mixHex('#7d8da0','#fff6c8',warm),cx-7,cy-10,3,6);                   // 하이라이트
  if(ratio>0)drawIce(g,cx-14+jx,cy-20,ratio);
}
/* 보스가 변한 전구: 탑 없이 공중에 둥실 떠 있음 (까딱거리며 위아래로 흔들리고, 켜지면 따뜻하게 빛남) */
function drawFloatBulb(g,x,gy,lit,t,rise=1){
  const bob=Math.sin(t*2.2)*1.5,h=Math.round(20+2*rise+bob),cx=x,cy=gy-h,warm=lit>0?1:0.25+0.1*Math.sin(t*5);
  const sd=Math.max(0.6,1-(h-20)/30);
  g.fillStyle=`rgba(20,38,44,${(0.22*sd).toFixed(2)})`;g.beginPath();g.ellipse(x,gy+3,10*sd,2.5*sd,0,0,Math.PI*2);g.fill();   // 바닥 그림자 (높이 따라 작아짐)
  const glow=Math.max(lit,warm*0.45);
  if(glow>0.03)for(let r=44;r>7;r-=6){g.fillStyle=`rgba(255,226,140,${(0.075*glow).toFixed(3)})`;g.beginPath();g.arc(cx,cy,r,0,Math.PI*2);g.fill()}
  const glass=mixHex('#8fa0b4','#ffe48a',lit>0?Math.min(1,0.35+lit):warm*0.8);
  R(g,glass,cx-9,cy-14,18,22);R(g,glass,cx-12,cy-10,24,14);R(g,glass,cx-6,cy+6,12,5);   // 유리
  R(g,mixHex('#c7d3e0','#fff6c8',lit),cx-7,cy-10,3,6);                                      // 하이라이트
  R(g,lit>0?'#ffb23c':'#6b7685',cx-1,cy-4,2,9);R(g,lit>0?'#ffb23c':'#6b7685',cx-4,cy-6,2,3);R(g,lit>0?'#ffb23c':'#6b7685',cx+2,cy-6,2,3);   // 필라멘트
  R(g,'#868c99',cx-5,cy+11,10,3);R(g,'#a6acb8',cx-5,cy+11,10,1);R(g,'#6b717e',cx-4,cy+14,8,2);R(g,'#5a5f6b',cx-3,cy+16,6,2);   // 소켓 꼭지(밑부분)
  if(lit>0)for(let i=0;i<4;i++){const a=t*1.6+i*1.57,r=17+Math.sin(t*3+i)*2;R(g,'#fff6c8',Math.round(cx+Math.cos(a)*r),Math.round(cy+Math.sin(a)*r*0.7),1,1)}   // 맴도는 빛알갱이
}
/* 꿈 친구들 (임시 도트): 단추 눈 + 지퍼 입 + 실밥. 유닛마다 몸집/소품만 조금씩 다르게 */
function drawPlush(g,u,cx,gy){   // 꿈 친구 그리기 (유닛마다 다른 도트: unitsprites.js)
  const id=UNITS[u.i].id,x=Math.round(u.x-cx)+(u.atkT>0?2:0),bob=(Math.floor(u.ph*8)%2)&&!u.hit?1:0;
  if(u.hurt>0&&Math.floor(u.hurt*40)%2)g.globalAlpha=0.55;
  UNIT_SPRITES[id](g,x,gy,{t:u.ph,bob,atk:u.atkT>0,puff:u.puff>0,haste:u.haste>0});
  g.globalAlpha=1;
}
/* 꿈 친구 아이콘 (소환 버튼 등): 그림을 작게 축소 */
function drawUnitIcon(i,x,y,w=36,h=33){
  sg.clearRect(0,0,48,24);drawPlush(sg,{i,x:24,ph:G.time*0.5,hit:true,atkT:0,hurt:0},0,23);
  mg.imageSmoothingEnabled=false;mg.drawImage(spr,12,1,24,23,x,y,w,h);
}
/* 상태이상 / 버프 표시: 둔화(눈꽃+얼음), 화상(불꽃), 기절(빙글 도는 별), 공속 버프(번개) */
function statusMarks(g,x,gy,e,t,top){
  if(hasFx(e,'slow')){
    R(g,'rgba(160,215,255,.55)',x-6,gy-2,12,2);
    R(g,'#bfe9ff',x-1,top,3,1);R(g,'#bfe9ff',x,top-1,1,3);R(g,'#fff',x,top,1,1);
    const f=Math.floor(t*6)%2;R(g,'#e8f9ff',x-5+f*8,top+3+f,1,1);
  }
  if(hasFx(e,'burn'))for(let i=0;i<4;i++){const ph=(t*7+i*1.7)%1;R(g,i%2?'#ffcf4a':'#ff7a2a',x-5+i*3,gy-5-Math.floor(ph*10),2,2)}
  if(hasFx(e,'stun'))for(let i=0;i<3;i++){const a=t*6+i*2.1,sx=Math.round(x+Math.cos(a)*6),sy=Math.round(top+Math.sin(a)*2);R(g,'#ffe27a',sx-1,sy,3,1);R(g,'#ffe27a',sx,sy-1,1,3)}
  const BB=G.B,ar=BB&&nmRule();if(e.side==='e'&&ar&&ar.type!=='slow'){const f=Math.floor(t*8)%2;R(g,'#b08ae8',x-3,top-1+f,2,2);R(g,'#7a5fc0',x+1,top-2-f,2,2);R(g,'#d9c9ff',x-1,top-4,1,1)}
  if(e.haste>0){R(g,'#f7d85a',x+4,top-2,2,2);R(g,'#f7d85a',x+3,top,2,1);R(g,'#fff1b8',x+4,top+1,2,2)}
}
function hpBar(g,x,gy,hp,max,col,top=20,elite=false,ally=false,force=false){   // 미니 보스는 금색 + 더 굵은 바로 구분
  if(hp>=max&&!force)return;
  if(ally){   // 아군: 작고 외곽선 없는 반투명 바 (여러 명이 겹쳐도 구분되게)
    const w=8,v=Math.max(1,Math.round(w*hp/max));
    R(g,'rgba(20,38,44,.3)',x-w/2,gy-top+1,w,1);g.globalAlpha=0.8;R(g,col,x-w/2,gy-top+1,v,1);g.globalAlpha=1;return;
  }
  const w=elite?14:10,v=Math.max(1,Math.round(w*hp/max)),h=elite?2:1;
  R(g,"#14262c",x-w/2-1,gy-top,w+2,h+2);R(g,col,x-w/2,gy-top+1,v,h);
}

/* ---------- 전투 장면 ---------- */
const BATTLE_GY=90;
function camX(){return Math.round(G.B.camX)}

/* 피격 순간 하얗게 번쩍이는 실루엣 (원본을 작은 캔버스에 그린 뒤 흰색으로 덮어서 wg에 찍음) */
const fc=document.createElement('canvas');fc.width=96;fc.height=72;const fg=fc.getContext('2d');
function drawFlash(draw,x,gy,dy=0){
  fg.clearRect(0,0,96,72);draw(fg,48,56);
  fg.globalCompositeOperation='source-atop';fg.fillStyle='rgba(255,255,255,.9)';fg.fillRect(0,0,96,72);fg.globalCompositeOperation='source-over';
  wg.drawImage(fc,Math.round(x-48),Math.round(gy-56+dy));
}
const flashing=e=>e.hurt>0.08;
const bdc=document.createElement('canvas');bdc.width=56;bdc.height=48;const bdg=bdc.getContext('2d');   // 근령이(침대) 피격 번쩍임용
const bfc=document.createElement('canvas');bfc.width=56;bfc.height=64;const bfg=bfc.getContext('2d');   // 전구(얼음) 피격 번쩍임용

function drawBattleWorld(){
  const B=G.B,W=WORLDS[B.info.w],cx=camX(),gy=BATTLE_GY,t=B.t;
  const sky=wg.createLinearGradient(0,0,0,gy);sky.addColorStop(0,W.sky[0]);sky.addColorStop(1,W.sky[1]);
  wg.fillStyle=sky;wg.fillRect(0,0,VW,VH);
  for(let k=0;k<2;k++){   // 먼 언덕 (시차)
    wg.fillStyle=k?'rgba(0,0,0,.14)':'rgba(255,255,255,.12)';
    for(let x=0;x<VW;x+=2){const wx=x+cx*(0.25+k*0.2),h=Math.round(18+k*8+Math.sin(wx*0.022+k*2)*10+Math.sin(wx*0.07)*3);wg.fillRect(x,gy-h-8*k,2,h+8*k)}
  }
  R(wg,W.ground,0,gy,VW,VH-gy);
  for(let x=-(cx%16);x<VW;x+=16)R(wg,W.ground2,x,gy,8,2);
  R(wg,'rgba(0,0,0,.15)',0,gy+14,VW,VH);
  for(let i=0;i<40;i++){const wx=hash2(i,9,3)*CFG.LANE_LEN,x=Math.round(wx-cx),y=gy+6+Math.round(hash2(i,8,3)*30);if(x>-4&&x<VW)R(wg,W.ground2,x,y,3,1)}
  {  // 근령이(침대): 맞으면 실루엣이 하얗게 번쩍 → 붉게 물들며 떨림 + 아픈 표정
    const bh=B.bed.hurt,pn=B.bed.pain;
    if(bh>0){
      const bj=bh>0.04?(Math.floor(B.t*60)%2?1:-1):0;
      bdg.clearRect(0,0,56,48);drawBed(bdg,8,44,t,0,pn);
      bdg.globalCompositeOperation='source-atop';
      bdg.fillStyle=bh>0.09?'rgba(255,255,255,.8)':`rgba(255,70,60,${(0.55*bh/0.09).toFixed(2)})`;bdg.fillRect(0,0,56,48);bdg.globalCompositeOperation='source-over';
      wg.drawImage(bdc,22-cx-8+bj,gy-44);
    }else drawBed(wg,22-cx,gy,t,13,pn);
  }
  const jx=B.ice.hurt>0.04?(Math.floor(B.t*60)%2?1:-1):0,ir=B.ice.hp/B.ice.max;
  if(!B.info.boss)drawBulb(wg,bulbFront()-cx,gy+6,ir,B.lit,t,jx);
  else if(B.finale&&B.finale.bulbA>0){   // 보스 라운드: 보스가 변한 전구 (얼음 없음, 쓰러진 자리에 나타남)
    wg.globalAlpha=B.finale.bulbA;drawFloatBulb(wg,Math.round(B.bossPos-cx),gy,B.lit,t,B.finale.bulbA);wg.globalAlpha=1;
  }
  if(!B.info.boss&&B.ice.hurt>0.09){   // 맞은 순간 얼음이 하얗게 번쩍
    bfg.clearRect(0,0,56,64);drawBulb(bfg,12,60,ir,0,t,jx);
    bfg.globalCompositeOperation='source-atop';bfg.fillStyle='rgba(255,255,255,.7)';bfg.fillRect(0,0,56,64);bfg.globalCompositeOperation='source-over';
    wg.drawImage(bfc,bulbFront()-cx-12,gy-54);
  }
  for(const z of B.lava){   // 용암 웅덩이
    const zx=Math.round(z.x-cx),fl=0.5+0.5*Math.sin(B.t*10+z.x),a=Math.min(1,z.t/0.8);
    wg.fillStyle=`rgba(255,${100+Math.round(fl*70)},30,${(0.5*a).toFixed(2)})`;wg.beginPath();wg.ellipse(zx,gy+3,z.r,Math.max(4,z.r*0.28),0,0,Math.PI*2);wg.fill();
    wg.fillStyle=`rgba(255,220,90,${(0.55*a).toFixed(2)})`;wg.beginPath();wg.ellipse(zx,gy+3,z.r*0.5,Math.max(2,z.r*0.12),0,0,Math.PI*2);wg.fill();
    for(let i=0;i<3;i++){const ph=(B.t*0.8+i*0.33+z.x*0.1)%1;R(wg,`rgba(255,200,80,${(1-ph).toFixed(2)})`,zx-z.r*0.5+i*z.r*0.5,gy+1-Math.floor(ph*10),1,1)}
  }
  for(const m of B.marks){   // 폭탄 표식: 점점 선명해지는 붉은 경고 원 + 떨어지는 폭탄
    const mx=Math.round(m.x-cx),p=1-m.t/m.max;
    wg.fillStyle=`rgba(255,70,50,${(0.18+0.3*p).toFixed(2)})`;wg.beginPath();wg.ellipse(mx,gy+3,m.r,Math.max(4,m.r*0.3),0,0,Math.PI*2);wg.fill();
    wg.strokeStyle=`rgba(255,120,90,${(0.5+0.4*Math.floor(B.t*10)%2*0.5).toFixed(2)})`;wg.lineWidth=1;wg.beginPath();wg.ellipse(mx,gy+3,m.r*p,Math.max(2,m.r*0.3*p),0,0,Math.PI*2);wg.stroke();
    const by=Math.round(gy-40*(1-p)*(1-p)-4);R(wg,'#2b2a30',mx-2,by-3,5,5);R(wg,'#f2c14e',mx,by-5,1,2);
  }
  for(const z of B.zones){   // 야광별 Lv4: 지속 피해 빛 영역
    const zx=Math.round(z.x-cx),a=clamp(z.t/2,0,1),pl=0.5+0.5*Math.sin(B.t*8);
    wg.fillStyle=`rgba(255,238,150,${(0.16+0.1*pl)*Math.min(1,a*2)})`;wg.beginPath();wg.ellipse(zx,gy+4,z.r,Math.max(5,z.r*0.24),0,0,Math.PI*2);wg.fill();
    wg.strokeStyle=`rgba(255,250,200,${0.5*Math.min(1,a*2)})`;wg.lineWidth=1;wg.beginPath();wg.ellipse(zx,gy+4,z.r,Math.max(5,z.r*0.24),0,0,Math.PI*2);wg.stroke();
    for(let i=0;i<4;i++){const ph=(B.t*0.9+i*0.27)%1;R(wg,`rgba(255,250,210,${(1-ph).toFixed(2)})`,zx-z.r*0.6+i*z.r*0.4,gy+2-Math.floor(ph*14),1,1)}
  }
  if(B.finale&&B.finale.boss&&B.bossCorpse&&!B.corpseGone){   // 보스 쓰러짐: 번쩍이며 흔들리다 주저앉고, 빛으로 변해 사라짐
    const c=B.bossCorpse,f=B.finale,D=ENEMY_BY_ID[c.id],gy=BATTLE_GY+c.yo,sh=f.t<1.5?(Math.floor(f.t*30)%2?1:-1):0,x=Math.round(c.x-cx)+sh;
    const sq=f.t<1.5?1-0.15*Math.min(1,f.t/1.5):0.85-0.55*clamp((f.t-1.5)/1.3,0,1),al=f.t<1.5?1:1-clamp((f.t-1.5)/1.3,0,1);
    wg.save();wg.globalAlpha=al;wg.translate(x,gy);wg.scale(1,sq);wg.translate(-x,-gy);
    if(f.t<1.5&&Math.floor(f.t*12)%2===0)drawFlash((g,fx,fy)=>drawEnemy(g,c.id,fx,fy,c.ph,false,D.scale||1,c.dark),x,gy);
    else drawEnemy(wg,c.id,x,gy,c.ph,false,D.scale||1,c.dark);
    wg.restore();
  }
  for(const e of B.enemies.slice().sort((a,c)=>(a.yo||0)-(c.yo||0))){
    const gy=BATTLE_GY+(e.yo||0),x=e.x-cx;if(x<-20||x>VW+20)continue;
    const D=ENEMY_BY_ID[e.id],sc=D.scale||1,atkF=e.atkT>0||e.slamT>0;
    if(e.slamT>0&&D.slam)R(wg,`rgba(255,70,50,${Math.floor(B.t*16)%2?0.4:0.22})`,Math.round(x-D.slam.range),gy-1,D.slam.range+4,5);   // 내려찍기 예고 (붉은 경고 구역)
    const lp=e.leapT>0?Math.round(Math.sin(Math.PI*(1-e.leapT/0.45))*16):0;   // 솜털 파이터 도약: 포물선
    CUR_E=e;
    if(e.leapT>0)R(wg,'rgba(20,38,44,.2)',Math.round(x)-6,gy-1,12,2);
    if(flashing(e))drawFlash((g,fx,fy)=>drawEnemy(g,e.id,fx,fy-lp,e.ph,atkF,sc,e.dark),x,gy);
    else{const vt=e.vt==null?0:clamp((e.vt-e.vd)/VANISH_T,0,1);   // 클리어 소멸 연출: 떠오르며 투명해짐
      if(vt>=1){CUR_E=null;continue}
      wg.globalAlpha=(e.protect>0?0.4+0.2*Math.sin(B.t*18):(e.sp>0?1-e.sp/0.3:1))*(1-vt);drawEnemy(wg,e.id,x,gy+Math.round((e.sp||0)/0.3*5)-lp-Math.round(vt*10),e.ph,atkF,sc,e.dark);wg.globalAlpha=1}
    CUR_E=null;
    if(e.vt!=null&&e.vt>=e.vd)continue;   // 소멸 중에는 상태 표시·체력바 숨김
    statusMarks(wg,Math.round(x),gy,e,B.t,gy-(D.barY?D.barY-8:(e.id==='pillow'||e.id==='snake'?20:e.id==='hippo'?21:15)));
    if(e.shield>0){   // 신기루 방벽: 푸른 보호막 방울
      const rr=Math.round(10*sc),cy2=gy-Math.round(8*sc);
      wg.save();wg.fillStyle='rgba(140,220,255,.16)';wg.strokeStyle=`rgba(160,230,255,${(0.5+0.25*Math.sin(B.t*8)).toFixed(2)})`;wg.lineWidth=1;
      wg.beginPath();wg.arc(Math.round(x),cy2,rr,0,Math.PI*2);wg.fill();wg.stroke();wg.restore();
    }
    if(e.rageT>0)for(let i=0;i<4;i++)R(wg,i%2?'#ff7a2a':'#ffcf4a',Math.round(x)-5+i*3,gy-12-Math.floor(((B.t*8+i*1.3)%1)*8),2,2);   // 분노: 붉은 불꽃
    if(D.kind!=='boss'&&D.kind!=='elite')hpBar(wg,Math.round(x),gy,e.hp,e.max,D.kind==='elite'?'#ffc83c':'#b08ae8',e.id==='hippo'?24:(e.id==='snake'||e.id==='emperor'||e.id==='jackal'?27:20),D.kind==='elite',D.kind!=='elite');
  }
  for(const u of B.units.slice().sort((a,c)=>(a.yo||0)-(c.yo||0))){
    const gy=BATTLE_GY+(u.yo||0),x=u.x-cx;if(x<-20||x>VW+20)continue;
    const lw=u.lifeMax>0&&!u.dying&&u.life<=CFG.LIFE_WARN;   // 수명이 얼마 안 남으면 점멸, 다 되면 서서히 투명해짐
    const al=u.dying?clamp(u.fade/CFG.LIFE_FADE,0,1):(lw?(Math.floor(B.t*(5+(CFG.LIFE_WARN-u.life)*1.6))%2?0.35:1):1);
    const spf=(u.sp||0)/0.35,spy=Math.round(spf*spf*7);   // 소환 연출: 위에서 살짝 내려오며 또렷해짐 (+소환 순간 번쩍)
    wg.globalAlpha=al*(1-spf*0.85);
    if(flashing(u))drawFlash((g,fx,fy)=>drawPlush(g,{...u,x:fx,hurt:0},0,fy),x,gy);
    else drawPlush(wg,u,cx,gy-spy);
    if(spf>0.5){const a=(spf-0.5)*2;wg.fillStyle=`rgba(255,246,200,${(0.55*a).toFixed(2)})`;wg.beginPath();wg.ellipse(Math.round(x),gy-6-spy,6+a*4,8,0,0,Math.PI*2);wg.fill()}   // 소환 순간의 빛 번쩍임
    statusMarks(wg,Math.round(x),gy,u,B.t,gy-27);
    hpBar(wg,Math.round(x),gy,u.hp,u.max,'#7fcfb0',26,false,true,tutShowHp(B));
    if(u.lifeMax>0&&!u.dying){   // 체력바 아래의 가는 수명 줄
      const w=8,v=Math.max(1,Math.round(w*u.life/u.lifeMax)),lx=Math.round(x)-w/2,ly=gy-26+2;
      R(wg,'rgba(20,38,44,.3)',lx,ly,w,1);wg.globalAlpha=al*0.85;R(wg,lw?'#ffb06a':'#8fd0ee',lx,ly,v,1);
    }
    wg.globalAlpha=1;
  }
  const b=B.berry,bx=Math.round(b.x-cx);
  const drawB=(g,x,y)=>{if(b.sk){if(b.sk.phase==='spin')drawBerrySpin(g,x,y,B.t,b.face);else drawBerryRun(g,x,y,b.face,b.ph,B.t)}else if(b.atk)drawBerryAtkP(g,x,y,b.atk.kind,b.atk.t/b.atk.dur,B.t,b.face,true);else drawBerry(g,x,y,b.face,b.moving,b.ph,null,B.t)};
  if(b.skCd<=0&&!b.sk&&!B.over&&!B.finale){   // 스킬 준비 완료: 사용 가능한 범위를 땅에 간략히 표시
    const x0=Math.round(Math.max(12,b.x-CFG.SKILL.reach)-cx),x1=Math.round(Math.min(bulbFront(),b.x+CFG.SKILL.reach)-cx),pl=0.5+0.5*Math.sin(G.time*5);
    R(wg,`rgba(255,226,122,${(0.16+0.08*pl).toFixed(2)})`,x0,gy+3,x1-x0,4);
  }
  if(b.sk&&b.sk.phase==='spin'){   // 휠윈드 범위 표시: 바닥의 흰 타원
    const R2=stat.skillRadius(),pl=0.5+0.5*Math.sin(B.t*30);wg.save();wg.strokeStyle=`rgba(255,255,255,${(0.35+0.3*pl).toFixed(2)})`;wg.fillStyle='rgba(255,255,255,.10)';wg.lineWidth=1;
    wg.beginPath();wg.ellipse(bx,gy+5,R2,R2*0.3,0,0,Math.PI*2);wg.fill();wg.stroke();wg.restore();
  }
  if(flashing(b))drawFlash((g,fx,fy)=>drawB(g,fx,fy),bx,gy,4);else drawB(wg,bx,gy+4);
  statusMarks(wg,bx,gy+4,b,B.t,gy-12);
  for(const l of B.lines){const a=clamp(l.life/l.max,0,1),x1=Math.round(l.x1-cx),x2=Math.round(l.x2-cx);R(wg,`rgba(210,210,225,${a.toFixed(2)})`,Math.min(x1,x2),gy-9,Math.abs(x2-x1),1);R(wg,`rgba(255,255,255,${a.toFixed(2)})`,x2-1,gy-11,2,5)}   // 갈고리 줄
  for(const s of B.shots){const x=Math.round(s.x-cx);if(x>-6&&x<VW+6)drawShot(wg,s,x,gy,t)}
  if(B.shockT>0||(B.boss&&B.boss.shockT>0)){   // 충격파 예고: 바닥 전체에 붉은 경고띠
    const pl=Math.floor(B.t*14)%2;R(wg,`rgba(255,70,50,${pl?0.42:0.2})`,0,gy-1,VW,6);R(wg,`rgba(255,200,120,${pl?0.5:0.25})`,0,gy-2,VW,1);
  }
  for(const p of B.parts){
    if(p.num)continue;
    const x=Math.round(p.x-cx),y=Math.round(gy+p.y),a=clamp(p.life/p.max,0,1);
    if(p.wave){   // 충격파: 바닥을 따라 퍼지는 타원 고리
      const rr=p.r*(1-a)+6;wg.save();
      wg.globalAlpha=a*0.45;wg.fillStyle=p.col;wg.beginPath();wg.ellipse(x,gy+4,rr,Math.max(4,rr*0.16),0,0,Math.PI*2);wg.fill();
      wg.globalAlpha=Math.min(1,a*1.4);wg.strokeStyle='#ffffff';wg.lineWidth=2;wg.beginPath();wg.ellipse(x,gy+4,rr,Math.max(4,rr*0.16),0,0,Math.PI*2);wg.stroke();wg.restore();continue;
    }
    if(p.rays){   // 폭죽: 중심에서 사방으로 뻗는 불꽃 줄기
      const t=1-a,len=p.r*(0.3+0.9*t);wg.save();wg.globalAlpha=a;wg.strokeStyle=p.col;wg.lineWidth=1.5;
      for(let i=0;i<p.n;i++){const an=p.a0+i*Math.PI*2/p.n,c=Math.cos(an),sn=Math.sin(an);wg.beginPath();wg.moveTo(x+c*len*0.45,y+sn*len*0.45);wg.lineTo(x+c*len,y+sn*len);wg.stroke()}
      wg.restore();continue}
    if(p.orbit){   // 모래 폭풍: 중심 둘레를 도는 모래알
      const t=1-a,an=p.a0+t*p.w,rad=p.rad*(0.4+0.8*t);wg.globalAlpha=a;R(wg,p.col,Math.round(x+Math.cos(an)*rad),Math.round(y+Math.sin(an)*rad*0.45),p.sz,p.sz);wg.globalAlpha=1;continue}
    if(p.quill){   // 가시·쇠 파편: 날아가는 방향으로 뻗은 짧은 선
      const an=Math.atan2(p.vy,p.vx),c=Math.cos(an),sn=Math.sin(an);wg.save();wg.globalAlpha=a;wg.strokeStyle=p.col;wg.lineWidth=1.5;
      wg.beginPath();wg.moveTo(x-c*p.len,y-sn*p.len);wg.lineTo(x,y);wg.stroke();R(wg,p.tip,Math.round(x),Math.round(y),1,1);wg.restore();continue}
    if(p.flake){wg.globalAlpha=a;R(wg,p.col,x-1,y,3,1);R(wg,p.col,x,y-1,1,3);wg.globalAlpha=1;continue}   // 눈꽃
    if(p.smoke){const t=1-a,sz=p.sz+Math.round(t*p.grow);wg.globalAlpha=a*0.6;R(wg,p.col,x-Math.round(sz/2),y-Math.round(sz/2),sz,sz);wg.globalAlpha=1;continue}   // 연기
    if(p.glow){wg.save();wg.globalAlpha=a;wg.fillStyle=p.col;wg.beginPath();wg.arc(x,y,p.r*(1.2-0.5*a),0,Math.PI*2);wg.fill();wg.restore();continue}
    if(p.ring){   // 폭발: 불덩이가 커지며 사라지고, 흰 충격파 고리가 퍼져 나감
      const t=1-a,rr=p.r*(0.3+0.7*t);
      wg.save();wg.globalAlpha=Math.min(1,a*1.3);wg.fillStyle=p.col;wg.beginPath();wg.arc(x,y,rr*0.85,0,Math.PI*2);wg.fill();
      wg.fillStyle=p.core;wg.globalAlpha=a;wg.beginPath();wg.arc(x,y,rr*0.45,0,Math.PI*2);wg.fill();
      wg.globalAlpha=Math.min(1,a*1.6);wg.strokeStyle='#ffffff';wg.lineWidth=2;wg.beginPath();wg.arc(x,y,rr*1.05,0,Math.PI*2);wg.stroke();
      wg.restore();continue}
    if(p.starburst){   // 별 모양 섬광이 돌면서 커졌다 사라짐
      const t=1-a;wg.save();wg.translate(x,y);wg.rotate(t*2.2);wg.globalAlpha=a;wg.fillStyle='#fff6c8';wg.beginPath();
      for(let i=0;i<10;i++){const rr=(i%2?0.45:1)*p.r*(0.5+0.8*t),an=-Math.PI/2+i*Math.PI/5;wg.lineTo(Math.cos(an)*rr,Math.sin(an)*rr)}
      wg.closePath();wg.fill();wg.restore();continue}
    if(p.burst){   // 타격 순간 십자 불꽃
      const r=(p.big?4:2)+Math.round((1-a)*(p.big?3:2));
      R(wg,'#ffe27a',x-r,y,r*2+1,1);R(wg,'#ffe27a',x,y-r,1,r*2+1);R(wg,'#fff',x-1,y-1,3,3);
      R(wg,'#fff6c8',x-r+1,y-r+1,1,1);R(wg,'#fff6c8',x+r-1,y-r+1,1,1);R(wg,'#fff6c8',x-r+1,y+r-1,1,1);R(wg,'#fff6c8',x+r-1,y+r-1,1,1);continue;
    }
    if(p.coin){R(wg,`rgba(242,193,78,${a.toFixed(2)})`,x-1,y,3,3);R(wg,`rgba(255,241,184,${a.toFixed(2)})`,x,y,1,1);continue}
    if(p.roll){R(wg,`rgba(43,36,32,${a.toFixed(2)})`,x,y-1,2,2);continue}
    wg.globalAlpha=a;R(wg,p.col,x,y,p.sz,p.sz);wg.globalAlpha=1;
  }
  if(B.lit>0){wg.fillStyle=`rgba(255,240,180,${(0.25*Math.min(1,B.lit)).toFixed(2)})`;wg.fillRect(0,0,VW,VH)}
}
function bar(x,y,w,h,v,col){
  mg.fillStyle='rgba(0,0,0,.45)';mg.fillRect(x,y,w,h);
  if(v>0){mg.fillStyle=col;mg.fillRect(x,y,Math.max(2,Math.round(w*clamp(v,0,1))),h)}
  borderRect(x,y,w,h,BW.small,C.deep);
}
function energyIcon(x,y){mg.fillStyle='#f2b84b';mg.fillRect(x-4,y-5,8,10);mg.fillStyle='#fff1b8';mg.fillRect(x-2,y-3,2,3)}
/* 라운드 전체를 한눈에 보는 미니맵 */
function drawMinimap(x,y,w,h=10){
  const B=G.B,L=CFG.LANE_LEN,px=v=>Math.round(x+clamp(v/L,0,1)*w);
  const lookAt=mx=>camLookAt((mx-x)/w*L);   // 미니맵 클릭/드래그 → 그 위치로 카메라 이동
  UI.buttons.push({x:x-(TOUCH?10:0),y:y-8,w:w+(TOUCH?20:0),h:h+(TOUCH?28:16),disabled:false,modal:false,onClick:()=>{lookAt(UI.mouse.x);G.mmDrag={x,w,L}}});
  if(UI.mouse.x>=x&&UI.mouse.x<=x+w&&UI.mouse.y>=y-8&&UI.mouse.y<=y+h+8&&!UI.settingsOpen)UI.hover=true;
  mg.fillStyle='rgba(0,0,0,.45)';mg.fillRect(x,y,w,h);
  mg.fillStyle=B.warnOn&&Math.floor(G.time*6)%2?'#ff4a3a':C.mint;mg.fillRect(x,y,B.warnOn?5:3,h);   // 왼쪽 끝 = 근령이 (적이 가까우면 붉게 깜빡)mg.fillStyle='#8fd0ee';mg.fillRect(x+w-3,y,3,h);
  for(const e of B.enemies){if(ENEMY_BY_ID[e.id].kind==='boss'||ENEMY_BY_ID[e.id].kind==='elite')continue;mg.fillStyle='#b08ae8';mg.fillRect(px(e.x)-1,y+1,2,h-2)}
  for(const u of B.units){mg.fillStyle='#fbf8f3';mg.fillRect(px(u.x)-1,y+1,2,h-2)}
  for(const e of B.enemies){   // 미니 보스(금색)와 보스(붉은색)는 더 굵고 눈에 띄게, 맨 위에 표시
    const k=ENEMY_BY_ID[e.id].kind;if(k==='elite'){mg.fillStyle='#ffc83c';mg.fillRect(px(e.x)-1,y,3,h)}
    else if(k==='boss'){mg.fillStyle='#ff4a3a';mg.fillRect(px(e.x)-2,y-1,5,h+2)}
  }
  mg.fillStyle=C.amber;mg.fillRect(px(B.berry.x)-1,y,3,h);
  const cx=camX();borderRect(px(cx),y,Math.max(6,Math.round(VW/L*w)),h,1,'rgba(255,255,255,.7)');
}
/* 꿈 에너지·대기열 줄: y·높이·대기열 칸 간격·칸 크기 (터치 기기는 누르기 좋게 크게) */
const QROW=TOUCH?{y:424,h:46,step:44,w:42,sh:42}:{y:430,h:34,step:36,w:32,sh:30};
function drawBattleHUD(){
  const B=G.B,W=WORLDS[B.info.w],pct=v=>Math.max(0,Math.ceil(clamp(v,0,1)*100))+'%';
  glass(330,8,300,50);   // 가운데 UI (얇게): 라운드명 · 얼음/보스 체력 · 미니맵 (근령이는 체력이 없고, 적이 닿으면 바로 패배)
  txt(B.info.w===0?W.name:`${W.name}  ${B.info.name}${B.info.boss?'  보스':''}`,480,19,12,C.cream,'center','','normal');
  const iv=B.info.boss?(B.boss?B.boss.hp/B.boss.max:(B.bossDead?0:1)):B.ice.hp/B.ice.max,bc=B.info.boss?'#e0715a':'#8fd0ee';
  txt(B.info.boss?'보스':'얼음',346,33,11,C.cream,'left','','normal');
  mg.fillStyle='rgba(0,0,0,.5)';mg.fillRect(380,29,196,8);mg.fillStyle=bc;mg.fillRect(380,29,Math.round(196*clamp(iv,0,1)),8);borderRect(380,29,196,8,1,C.deep);
  txt(pct(iv),614,33,11,C.cream,'right','','normal');
  drawMinimap(346,45,268,6);
  if(B.camFree&&!(B.tut&&B.tut.cam))button(395,B.tut?174:94,170,TOUCH?40:24,TOUCH?'베리 시점으로':'베리 시점으로 (Space)',()=>{B.camFree=false},{style:'dark',size:12});   // 카메라를 자유롭게 옮긴 상태에서만 표시
  const BOX_H=34;   // 타이머 박스와 꿈조각 박스는 같은 높이
  {const tt=B.tClear!=null?B.tClear:B.t,mm=Math.floor(tt/60),ss=Math.floor(tt%60),par=parTime(B.info);   // 클리어한 순간(보스는 처치 순간)부터 타이머가 그 시간에 멈춤   // 경과 시간 (왼쪽 위) + 목표 시간은 오른쪽에
    txt(`${String(mm).padStart(2,'0')}:${String(ss).padStart(2,'0')}`,20,22,16,C.cream,'left',C.deep);   // 박스 없이 테두리 글자
    mg.save();mg.globalAlpha=0.6;txt(`목표: ${String(Math.floor(par/60)).padStart(2,'0')}:${String(par%60).padStart(2,'0')}`,78,24,11,tt<=par?C.cream:C.sub,'left','','normal');mg.restore()}   // 목표 시간: 테두리 없이 흐릿하게
  {/* 지금 클리어하면 받을 별: 클리어(항상) · 베리 체력 60% 미만으로 내려간 적 없음 · 목표 시간 이내. 조건이 깨지면 하나씩 꺼짐 */
    const tt=B.tClear!=null?B.tClear:B.t,par=parTime(B.info),okB=(B.berryMin==null?1:B.berryMin)>=0.6,okT=Math.floor(tt)<=par,n=B.over==='lose'?0:1+(okB?1:0)+(okT?1:0);
    for(let i=0;i<3;i++)txt('★',26+i*18,42,15,i<n?'#f2c14e':'#3b4a52','center',C.deep);
    if(UI.mouse.x>=14&&UI.mouse.x<=80&&UI.mouse.y>=32&&UI.mouse.y<=52&&!UI.settingsOpen){
      glass(16,58,310,58);
      txt('★ 라운드 클리어',26,72,12,C.cream,'left','','normal');
      txt('★ 베리 체력이 60% 미만으로 내려가지 않고 클리어',26,88,12,okB?C.cream:C.sub,'left','','normal');
      txt(`★ 목표 시간 이내 클리어${okT?'':'  (시간 초과)'}`,26,104,12,okT?C.cream:C.sub,'left','','normal');
    }
  }
  const qy=QROW.y,qm=qy+QROW.h/2;
  glass(16,qy,330,QROW.h);  // 꿈 에너지
  txt('꿈 에너지',26,qm,13,C.cream,'left','','normal');
  bar(108,qm-8,170,16,B.energy/CFG.ENERGY_MAX,C.amber);
  txt(`${Math.floor(B.energy)}/${CFG.ENERGY_MAX}`,334,qm,14,C.cream,'right','','normal');
  {/* 소환 대기열: 꿈 에너지 오른쪽. 빈 칸이 아닌 아이콘을 누르면 취소, 맨 앞 칸이 다음 소환 차례 */
    const qx=356,qw=64+CFG.QUEUE_MAX*QROW.step+4,sw=QROW.w,sh=QROW.sh;
    glass(qx,qy,qw,QROW.h);txt('대기열',qx+10,qm,13,C.cream,'left','','normal');
    for(let k=0;k<CFG.QUEUE_MAX;k++){
      const sx=qx+64+k*QROW.step,sy=qy+2,ui=B.queue[k];
      if(ui===undefined){mg.fillStyle='rgba(255,255,255,.08)';mg.fillRect(sx,sy,sw,sh);borderRect(sx,sy,sw,sh,1,'rgba(255,255,255,.18)');continue}
      button(sx,sy,sw,sh,'',()=>cancelOrder(k),{style:'dark',border:k===0?C.amber:undefined,
        draw:(bx,by)=>{drawUnitIcon(ui,bx+(sw-24)/2,by+(sh-22)/2-1,24,22);
          if(k===0&&(B.cd[ui]>0||B.energy<UNITS[ui].cost)){mg.fillStyle='rgba(20,38,44,.45)';mg.fillRect(bx+1,by+1,sw-2,sh-2);txt(B.cd[ui]>0?String(Math.ceil(B.cd[ui])):'⚡',bx+sw/2,by+sh/2,13,C.cream,'center','')}}});
    }
    const has=B.queue.length>0;   // 대기열 전체 비우기 (X)
    button(qx+qw+6,qy,QROW.h,QROW.h,'X',()=>{if(B.queue.length){B.queue.length=0;sfx.click()}},{style:'dark',size:16,disabled:!has,...(has?{}:{color:'rgba(20,38,44,.5)',text:'#6b7d80'})});
  }
  const bw=112,gap=8,x0=(960-(bw*7+gap*6))/2,y0=476;   // 소환 버튼 7개
  UNITS.forEach((u,i)=>{
    const x=x0+i*(bw+gap),open=unitUnlocked(i),cd=B.cd[i],ok=open&&!cd&&B.energy>=u.cost&&!B.over;
    button(x,y0,bw,86,'',()=>orderUnit(i),{style:ok?'card':'soft',disabled:!open,
      draw:(bx,by,w,h)=>{
        txt(String(i+1),bx+10,by+13,11,C.sub,'left','','normal');
        if(!open){txt('???',bx+w/2,by+h/2,22,C.sub,'center','','normal');return}   // 잠긴 친구: 해금 조건은 비밀
        drawUnitIcon(i,bx+w/2-18,by+5);
        txt(u.name,bx+w/2,by+46,12,C.ink,'center','','normal');
        energyIcon(bx+w/2-30,by+68);txt(String(u.cost),bx+w/2-22,by+69,15,ok?C.ink:C.sub,'left','');
        {const lf=stat.life(i);{   // 수명 (작게): 시계 아이콘 + 초
          const cx2=bx+w-43,cy2=by+69;mg.save();mg.strokeStyle=C.sub;mg.lineWidth=1.5;mg.beginPath();mg.arc(cx2,cy2,4.5,0,Math.PI*2);mg.stroke();
          mg.beginPath();mg.moveTo(cx2,cy2-3);mg.lineTo(cx2,cy2);mg.lineTo(cx2+2.5,cy2+1.5);mg.stroke();mg.restore();
          if(lf>0)txt(`${Math.round(lf)}초`,bx+w-8,cy2+1,11,C.sub,'right','','normal');else txt('-',cx2+9,cy2+1,11,C.sub,'left','','normal');   // 수명 없음: 시계 바로 옆에 '-'
        }}
        if(cd>0){mg.fillStyle='rgba(20,38,44,.6)';mg.fillRect(bx+2,by+2,w-4,Math.round((h-4)*cd/(B.cdMax[i]||u.cd)));txt(String(Math.ceil(cd)),bx+w/2,by+h/2,18,C.cream,'center','')}   // 쿨다운은 정수 초로 표기
      }});
  });
}
/* 악몽의 가호 상태 표시 (왼쪽 위): 다음 발동까지 / 발동 중 남은 시간. 발동 2초 전에는 경고 */
function drawNmHud(B){   // 간소화: 미니맵 아래 중앙에 한 줄 + 얇은 막대
  const n=B.nm,w=200,h=22,x=480-w/2,y=66,act=n.active>0;
  glass(x,y,w,h);
  const warn=n.warn&&Math.floor(B.t*6)%2===0;
  txt('악몽의 가호',x+10,y+10,11,warn?'#ff9a8a':'#d9c9ff','left','','normal');
  txt(act?`발동 중 ${Math.ceil(n.active)}`:(n.warn?'곧 발동!':`${Math.ceil(n.next)}초`),x+w-10,y+10,11,act?'#e8d8ff':(warn?'#ff9a8a':C.cream),'right','','normal');
  const v=act?n.active/(n.cur||n.rule).dur:1-n.next/n.rule.every;
  mg.fillStyle='rgba(0,0,0,.5)';mg.fillRect(x+6,y+17,w-12,3);mg.fillStyle=act?'#b08ae8':(warn?'#ff7a6a':'#7a5fc0');mg.fillRect(x+6,y+17,Math.round((w-12)*clamp(v,0,1)),3);
}
/* 머리 위에 뜨는 체력 바 + % (베리 · 전구 얼음 · 보스 공통). sx = 가운데 x, top = 바의 위쪽 y */
function floatHp(sx,top,v,col,w=64,label,inside=false,slim=false){
  v=clamp(v,0,1);const h=slim?7:9,x=Math.round(sx-w/2),ga=mg.globalAlpha;if(slim)mg.globalAlpha=0.8;
  if(slim)top+=1;
  mg.fillStyle='rgba(0,0,0,.6)';mg.fillRect(x-2,top-2,w+4,h+4);
  mg.fillStyle=col;mg.fillRect(x,top,Math.round(w*v),h);
  borderRect(x-2,top-2,w+4,h+4,2,C.deep);
  if(inside)txt(Math.max(0,Math.ceil(v*100))+'%',x+w+8,top+h/2+1,13,C.cream,'left',C.deep);   // 체력바 바로 오른쪽에 %
  else txt(Math.max(0,Math.ceil(v*100))+'%',sx,top-12,13,C.cream,'center',C.deep);
  if(label)txt(label,sx,top-(inside?14:28),15,C.cream,'center',C.deep);   // % 가 바 오른쪽에 있으면 이름을 바로 위에 붙임
  mg.globalAlpha=ga;
}
/* 적 스프라이트의 머리 높이(바닥 기준 px). 체력바를 머리 위에 붙이려고 몇 프레임을 그려 보고 한 번만 계산 */
const ENEMY_TOP={};const etc=document.createElement('canvas');etc.width=112;etc.height=120;const etg=etc.getContext('2d',{willReadFrequently:true});
function enemyTop(id,sc){
  if(ENEMY_TOP[id]!==undefined)return ENEMY_TOP[id];
  let top=0;
  for(let i=0;i<6;i++){
    etg.clearRect(0,0,112,120);drawEnemy(etg,id,56,100,i*0.37,false,sc,false);
    const d=etg.getImageData(0,0,112,120).data;let y0=120;
    for(let y=0;y<120&&y0===120;y++)for(let x=0;x<112;x++)if(d[(y*112+x)*4+3]>40){y0=y;break}
    top=Math.max(top,100-y0);
  }
  return ENEMY_TOP[id]=top;
}
function drawBerryHp(ox,oy){
  const B=G.B,b=B.berry,v=clamp(b.hp/b.max,0,1),cx=camX();
  floatHp(Math.round((b.x-cx)*ZOOM+ox),Math.round((BATTLE_GY-14)*ZOOM+oy)-9,v,v>0.5?'#7fcfb0':v>0.25?'#f2b84b':'#e8504a',64,null,true,true);   // 베리: 약간 얇고 반투명
  {   // 체력바 아래의 가는 줄: 스킬 쿨타임 (준비되면 노랑)
    const sx=Math.round((b.x-cx)*ZOOM+ox),ty=Math.round((BATTLE_GY-14)*ZOOM+oy)-9+12,f=b.skCd>0?1-b.skCd/(b.skCdMax||1):1,rd=b.skCd<=0&&!b.sk;
    mg.save();mg.globalAlpha=0.9;mg.fillStyle='rgba(20,38,44,.7)';mg.fillRect(sx-33,ty-1,66,6);
    mg.fillStyle=rd?(Math.floor(G.time*4)%2?'#ffe27a':'#ffd24a'):'#6fa8c8';mg.fillRect(sx-32,ty,Math.round(64*clamp(f,0,1)),4);mg.restore();
  }
  // 전구 얼음: 전구 바로 위
  if(!B.info.boss)floatHp(Math.round((bulbFront()+16-cx)*ZOOM+ox),Math.round((BATTLE_GY-53)*ZOOM+oy)-9,B.ice.hp/B.ice.max,'#8fd0ee',72);
  // 보스: 머리 위에 이름과 함께 (보스 적이 추가되면 자동 표시)
  for(const e of B.enemies){
    const D=ENEMY_BY_ID[e.id];if(!D||(D.kind!=='boss'&&D.kind!=='elite'))continue;
    const el=D.kind==='elite',top=enemyTop(e.id,D.scale||1);   // 스프라이트 머리 바로 위에 붙임
    floatHp(Math.round((e.x-cx)*ZOOM+ox),Math.round((BATTLE_GY+(e.yo||0)-top)*ZOOM+oy)-20,e.hp/e.max,el?'#ffc83c':'#e0715a',el?56:96,D.name,true,true);   // 미니 보스: 금색·짧은 바 / 보스: 빨간색·긴 바
  }
}
/* 떠오르는 데미지 숫자 */
function drawDamageNums(ox,oy){
  const B=G.B,cx=camX();
  for(const p of B.parts){
    if(!p.num)continue;
    const a=clamp(p.life/p.max,0,1),pop=1+0.5*Math.max(0,(a-0.8)*5),size=Math.round((p.big?22:15)*pop);
    mg.globalAlpha=Math.min(1,a*1.6);
    txt(String(p.num),(p.x-cx)*ZOOM+ox,(BATTLE_GY+p.y)*ZOOM+oy,size,p.col,'center','#1b2a33');
    mg.globalAlpha=1;
  }
}
function drawPlay(){
  const B=G.B,sh=B.shake;
  const ox=sh>0.05?(Math.random()*2-1)*sh*2.2:0,oy=sh>0.05?(Math.random()*2-1)*sh*2.2:0;
  drawBattleWorld();
  mg.imageSmoothingEnabled=false;
  if(sh>0.05)mg.drawImage(wc,0,0,VW,VH,-8+ox,-8+oy,976,592);   // 흔들릴 때만 살짝 확대해서 가장자리 틈이 안 보이게
  else mg.drawImage(wc,0,0,960,576);
  if(B.red>0){   // 근령이/베리가 맞으면 화면 가장자리가 붉게 번쩍임
    const g=mg.createRadialGradient(480,288,220,480,288,580);g.addColorStop(0,'rgba(232,60,60,0)');g.addColorStop(1,`rgba(232,60,60,${Math.min(0.55,B.red*1.4).toFixed(2)})`);
    mg.fillStyle=g;mg.fillRect(0,0,960,576);
  }
  drawDamageNums(ox,oy);
  if(!B.over)drawBerryHp(ox,oy);
  drawBattleHUD();
  if(B.nm)drawNmHud(B);
  if(B.tut)drawTutorial();   // 튜토리얼 안내
  if(B.warnOn&&!B.over){   // 적이 근령이에게 가까워짐: 화면 왼쪽이 붉게 깜빡이고 경고 문구
    const al=0.16+0.14*Math.sin(G.time*8),gr=mg.createLinearGradient(0,0,330,0);gr.addColorStop(0,`rgba(255,40,30,${al.toFixed(2)})`);gr.addColorStop(1,'rgba(255,40,30,0)');
    mg.fillStyle=gr;mg.fillRect(0,0,330,576);
    if(Math.floor(G.time*3)%2===0)txt('근령이가 위험해요!',480,106,18,'#ff9a8a','center','#3b1010');
  }
  if(B.banner&&B.banner.t>0&&!B.over){   // 중앙 배너 (악몽의 가호 / 보스 등장)
    mg.save();mg.globalAlpha=Math.min(1,B.banner.t*2);
    txt(B.banner.text,480,186,36,C.cream,'center','#3b2a66');txt(B.banner.sub,480,224,16,'#e8d8ff','center','#3b2a66');mg.restore();
  }
  if(B.bubble&&!B.over)bubble(B.bubble.text,(B.berry.x-camX())*ZOOM+ox,(BATTLE_GY-36)*ZOOM+oy,true);   // 처음 만난 적에 대한 베리의 한마디
  if(B.over&&!B.cutPending){
    mg.fillStyle='rgba(10,22,27,.5)';mg.fillRect(0,0,960,576);
    if(B.overT>1.0){
      const win=B.over==='win';
      txt(win?'전구가 켜졌다!':'근령이를 깨우지 못했어...',480,230,40,win?C.amber:C.cream,'center',C.deep);
      if(!win)txt(B.loseWhy==='bed'?'적이 근령이를 공격했어요':'베리가 쓰러졌어요',480,262,16,C.cream,'center',C.deep,'normal');
      button(400,290,160,46,'결과 보기',openResult,{style:'primary',size:18});
    }
  }
}
