'use strict';
/* 효과음(Web Audio) + 배경음악(mp3 파일 우선, 없으면 내장 칩튠) + 음량 조절 */

/* ★ 배경음악 mp3 설정 ★
   audio 폴더에 아래 이름으로 mp3를 넣으면 자동으로 재생돼요. 앞에 있는 파일이 우선이고, 파일이 없으면 다음 후보 → 그래도 없으면 내장 음악.
   - menu : 메인 메뉴 / 결과 / 업그레이드 화면
   - play : 플레이 중
   bgm.mp3 하나만 넣으면 모든 화면에서 같은 곡이 반복돼요. */
const MUSIC_FILES={
  menu:['audio/background.mp3'],
  play:['audio/game.mp3'],
  w1:['audio/world1.mp3','audio/game.mp3'],   // 월드별 배경음악 (튜토리얼은 월드 1 곡). 파일이 없으면 game.mp3 → 내장 음악
  w2:['audio/world2.mp3','audio/game.mp3'],
  w3:['audio/world3.mp3','audio/game.mp3'],
  w4:['audio/world4.mp3','audio/game.mp3'],
  w5:['audio/world5.mp3','audio/game.mp3'],
  boss:['audio/boss battle.mp3'],   // 보스 라운드 + 월드 6·7 (악몽 챌린지)
};
const MUSIC_START={};   // 필요하면 {menu:초} 로 처음 재생 시작 시점을 지정
const BGM_GAIN=0.25;   // 배경음악 기본 음량 배율 (슬라이더 100% = 이 값). 더 줄이려면 숫자를 낮추세요.

let AC=null, masterGain=null, musGain=null, sfxGain=null, unlocked=false;
const audioEls={};   // src -> {el, ok, cbs}
const fileTrack={};  // mood -> HTMLAudioElement | null(파일 없음)

function applyVolumes(){
  if(AC){masterGain.gain.value=1;musGain.gain.value=AUD.musicMuted?0:AUD.music*0.55*BGM_GAIN;sfxGain.gain.value=AUD.sfxMuted?0:AUD.sfx}
  for(const k in audioEls)audioEls[k].el.volume=AUD.musicMuted?0:clamp(AUD.music*BGM_GAIN,0,1);
}
function ensureAudio(){
  unlocked=true;   // 브라우저는 사용자 입력 후에만 소리를 허용
  if(!AC){
    try{AC=new (window.AudioContext||window.webkitAudioContext)()}catch(e){AC=null}
    if(AC){
      masterGain=AC.createGain();musGain=AC.createGain();sfxGain=AC.createGain();
      musGain.connect(masterGain);sfxGain.connect(masterGain);masterGain.connect(AC.destination);
      startMusic();
    }
  }
  if(AC&&AC.state==='suspended')AC.resume();
  applyVolumes();refreshMusic();
}

/* ---------- 효과음 ---------- */
let sfxBoost=1;   // 효과음 배율 (sfx 호출 동안만 적용)
/* 0.1초 동안 동시에 울릴 수 있는 소리 수 제한 (난전에서 소리가 과하게 쌓여 끊기거나 지직거리는 것 방지) */
let sfxWin=0,sfxCnt=0;
function sfxOk(){const t=AC.currentTime;if(t-sfxWin>0.1){sfxWin=t;sfxCnt=0}return ++sfxCnt<=16}
function beep(f,d,type='square',v=0.07,slide=0){
  if(!AC||!sfxOk())return;v*=sfxBoost;
  const t=AC.currentTime,o=AC.createOscillator(),g=AC.createGain();
  o.type=type;o.frequency.setValueAtTime(f,t);
  if(slide)o.frequency.linearRampToValueAtTime(f+slide,t+d);
  g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(0.0001,t+d);
  o.connect(g);g.connect(sfxGain);o.start(t);o.stop(t+d);
}
/* 잡음(흙 긁는 소리 등): 필터를 거친 짧은 노이즈 */
let noiseBuf=null;
function noise(d,v=0.08,freq=900,q=1,slideTo=0){
  if(!AC||!sfxOk())return;v*=sfxBoost;
  if(!noiseBuf){noiseBuf=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const a=noiseBuf.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1}
  const t=AC.currentTime,s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();
  s.buffer=noiseBuf;f.type='bandpass';f.Q.value=q;f.frequency.setValueAtTime(freq,t);
  if(slideTo)f.frequency.linearRampToValueAtTime(slideTo,t+d);
  g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(0.0001,t+d);
  s.connect(f);f.connect(g);g.connect(sfxGain);s.start(t);s.stop(t+d);
}
const later=(ms,fn)=>{const b=sfxBoost;setTimeout(()=>{const p=sfxBoost;sfxBoost=b;try{fn()}finally{sfxBoost=p}},ms)};
const sfx={
  coin:(combo=0)=>{const k=Math.pow(2,Math.min(combo,7)/12*2);beep(988*k,.06);later(55,()=>beep(1319*k,.09))},
  win:()=>{[523,659,784,1046].forEach((f,i)=>later(i*110,()=>beep(f,.16)))},
  lose:()=>{[392,330,262,196].forEach((f,i)=>later(i*160,()=>beep(f,.22,'triangle',.1)))},
  buy:()=>{beep(660,.07);later(60,()=>beep(880,.1))},
  no:()=>beep(160,.12,'square',.06),
  start:()=>{beep(440,.08);later(80,()=>beep(660,.12))},
  click:()=>beep(720,.04,'triangle',.06),
  summon:()=>{beep(523,.06,'triangle',.07);later(55,()=>beep(784,.09,'triangle',.07))},
  hit:()=>{noise(.07,.06,600,1,300)},
  smack:()=>{noise(.1,.1,380,.8,160);beep(120,.12,'square',.09,-70)},   // 강타: 퍽
  crack:()=>{noise(.14,.1,2600,1.5,900);beep(1500,.05,'triangle',.05,-500);later(40,()=>beep(1100,.06,'triangle',.05,-400))},   // 얼음 금 가는 소리
  pop:()=>{beep(520,.05,'triangle',.05,-160)},
  /* 베리 스킬(휠윈드): 달려감 · 회전 타격 · 복귀 */
  skillGo:()=>{noise(.2,.08,500,1.2,2800);beep(260,.16,'sawtooth',.05,520)},
  skillSpin:()=>{beep(430,.07,'square',.05,-140);noise(.07,.06,1900,1.5)},
  skillBack:()=>{noise(.18,.07,2400,1.2,600);beep(520,.12,'triangle',.04,-260)},
  /* 충격파: 예고(웅웅) → 폭발 */
  shockWarn:()=>{noise(.55,.07,220,.8,110);beep(110,.5,'sawtooth',.05,-30)},
  shockBoom:()=>{noise(.4,.15,320,.6,70);beep(70,.32,'square',.12,-40)},
  /* 광역 적의 종류별 폭발 */
  boom_firework:()=>{beep(1200,.05,'triangle',.06);later(45,()=>beep(1800,.06,'triangle',.05));noise(.14,.06,3600,2,1800)},
  boom_spike:()=>{beep(230,.09,'square',.08,-130);noise(.1,.07,950,1)},
  boom_sandstorm:()=>{noise(.45,.08,800,.7,260)},
  boom_snow:()=>{noise(.16,.07,3000,2,1500);beep(900,.05,'triangle',.05)},
  boom_confetti:()=>{beep(700,.05,'triangle',.06);later(40,()=>beep(1100,.05,'triangle',.05));noise(.12,.05,2200)},
  boom_scrap:()=>{noise(.28,.13,420,.8,120);beep(110,.22,'square',.1,-60)},
  poof:()=>{beep(640,.16,'sine',.04,-280)},   // 꿈 친구 수명이 다해 사라질 때
};
/* 컷신 대사 블립: 글자가 찍힐 때 나는 짧은 소리. 말하는 사람마다 높이·음색이 달라요 (효과음 크기 보정은 받지 않음) */
const BLIP={'베리':[520,'square'],'근령이':[250,'triangle'],'그림자 베리':[150,'sawtooth'],'안내 방송':[340,'square'],
  '인형 병정':[360,'square'],'푹신 방패':[180,'sine'],'양말 궁수':[440,'triangle'],'아이스팩 마법사':[610,'sine'],
  '다람쥐 바드':[660,'triangle'],'핫팩 폭탄병':[300,'sawtooth'],'야광별 마법사':[800,'sine']};
function blip(who){
  const b=BLIP[who]||(who&&who.indexOf('근령이')===0?BLIP['근령이']:null),f=b?b[0]:300,type=b?b[1]:'triangle';
  beep(f*(0.94+Math.random()*0.12),.045,type,who?.035:.02);
}
/* 꿈조각 줍기·구덩이 꿈조각 소리는 그대로 두고, 나머지 효과음은 크게 */
const SFX_BOOST=2.4;
for(const k of Object.keys(sfx)){if(k==='coin')continue;const f=sfx[k];sfx[k]=(...args)=>{const p=sfxBoost;sfxBoost=SFX_BOOST;try{f(...args)}finally{sfxBoost=p}}}

/* ---------- mp3 배경음악 ---------- */
function probe(src,cb){
  const have=audioEls[src];
  if(have){if(have.ok===undefined)have.cbs.push(cb);else cb(have.ok?have.el:null);return}
  const el=new Audio();el.loop=true;el.preload='auto';
  const rec=audioEls[src]={el,ok:undefined,cbs:[cb]};
  const done=ok=>{if(rec.ok!==undefined)return;rec.ok=ok;rec.cbs.splice(0).forEach(f=>f(ok?el:null))};
  el.addEventListener('canplay',()=>done(true));
  el.addEventListener('error',()=>done(false));
  el.src=src;
}
function resolveTrack(mood,i=0){
  const list=MUSIC_FILES[mood];
  if(i>=list.length){fileTrack[mood]=null;refreshMusic();return}
  probe(list[i],el=>{if(el){fileTrack[mood]=el;applyVolumes();refreshMusic()}else resolveTrack(mood,i+1)});
}
function refreshMusic(){
  const target=fileTrack[mus.mood]||null;
  for(const k in audioEls){const e=audioEls[k].el;if(e!==target&&!e.paused){e.pause();try{e.currentTime=0}catch(_){}}}   // 다른 곡으로 바뀌면 멈춘 곡은 처음으로 되감기 (다시 틀면 맨 처음부터)
  if(target&&unlocked&&target.paused){
    if(!target._started){target._started=true;if(MUSIC_START[mus.mood])target.currentTime=MUSIC_START[mus.mood]}
    const p=target.play();if(p&&p.catch)p.catch(()=>{})}
}

/* ---------- 내장 배경음악 (mp3가 없을 때) ---------- */
const N=null;
const MUSIC={
  menu:{bpm:92,
    mel :[72,N,76,N,79,N,76,N, 69,N,72,N,76,N,72,N, 72,N,77,N,81,N,77,N, 71,N,74,N,79,N,76,74],
    bass:[48,N,N,N,55,N,N,N, 45,N,N,N,52,N,N,N, 41,N,N,N,48,N,N,N, 43,N,N,N,50,N,N,N]},
  play:{bpm:118,
    mel :[76,79,76,72, 74,76,72,N, 77,76,74,72, 69,72,74,N, 72,76,79,76, 77,81,77,74, 79,77,76,74, 72,N,67,N],
    bass:[48,N,55,N,48,N,55,N, 45,N,52,N,45,N,52,N, 41,N,48,N,41,N,48,N, 43,N,50,N,43,N,50,N]},
};
MUSIC.boss={bpm:140,
  mel :[69,72,76,72, 69,72,77,72, 67,71,74,71, 67,71,76,74, 69,72,76,81, 79,77,76,72, 71,74,77,74, 76,N,69,N],
  bass:[45,N,45,N,45,N,45,N, 43,N,43,N,43,N,43,N, 41,N,41,N,41,N,41,N, 40,N,40,N,43,N,40,N]};
const mus={mood:'menu',step:0,next:0,timer:null};
const midi=n=>440*Math.pow(2,(n-69)/12);
function tone(f,t,d,type,v){
  const o=AC.createOscillator(),g=AC.createGain();
  o.type=type;o.frequency.value=f;
  g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(v*0.25,t+0.012);g.gain.exponentialRampToValueAtTime(0.0001,t+d);
  o.connect(g);g.connect(musGain);o.start(t);o.stop(t+d+0.03);
}
function scheduleMusic(){
  if(!AC)return;
  const m=MUSIC[mus.mood]||MUSIC.play,dur=60/m.bpm/2;   // 내장 음악은 월드별 곡이 없으므로 play 를 대신 씀
  if(mus.next<AC.currentTime-0.5)mus.next=AC.currentTime+0.05;   // 탭이 멈췄다 돌아온 경우 따라잡기 방지
  if(fileTrack[mus.mood]){mus.next=AC.currentTime+0.1;return}      // mp3가 있으면 내장 음악은 쉬기
  while(mus.next<AC.currentTime+0.35){
    const s=mus.step%m.mel.length;
    if(m.mel[s]!=null)tone(midi(m.mel[s]),mus.next,dur*0.95,'triangle',1);
    if(m.bass[s]!=null)tone(midi(m.bass[s]),mus.next,dur*1.9,'sine',0.9);
    mus.step++;mus.next+=dur;
  }
}
function startMusic(){mus.next=AC.currentTime+0.1;mus.timer=setInterval(scheduleMusic,100)}
const musResolving={};
function setMood(name){
  if(fileTrack[name]===undefined&&!musResolving[name]&&MUSIC_FILES[name]){musResolving[name]=true;resolveTrack(name)}   // 곡 파일은 처음 필요할 때 불러옴 (한꺼번에 내려받지 않음)
  if(mus.mood!==name){mus.mood=name;mus.step=0;refreshMusic()}
}

try{musResolving.menu=true;resolveTrack('menu')}catch(e){}
