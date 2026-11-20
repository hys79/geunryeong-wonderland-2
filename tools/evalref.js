'use strict';
/* 보정 결과 확인: 기준 상태에서 라운드별 승률/시간/별 분포. node evalref.js [n] */
const createGame=require('./simcore'),makePool=require('./pool'),refStates=require('./ref');
const {TARGET,loadState,patchOf}=require('./calib');
(async()=>{
  const N=+process.argv[2]||80;
  const FINAL=!!process.env.FINAL;   // FINAL=1: 패치 없이 게임 파일(config/data) 그대로 평가 (apply 후 검증용)
  const P=loadState(),patch=FINAL?'':patchOf(P),base=createGame(FINAL?'':require('fs').readFileSync(__dirname+'/unit_patch.js','utf8'));
  const refs=refStates(base,FINAL&&process.env.NMAX?{Nmax:+process.env.NMAX}:undefined),pool=makePool();
  const tasks=refs.map(x=>pool.run({patch,w:x.w,r:x.r,st:x,n:N,seed:9000+x.k}));
  const res=await Promise.all(tasks);
  const med=a=>{a=a.slice().sort((x,y)=>x-y);return a.length?a[Math.floor(a.length/2)]:0};
  console.log('라운드  steps  목표   승률  승리시간(중앙)  par  ★2비율  ★3비율  킬코인  시간보상(승)  타임아웃');
  const rows=[];
  refs.forEach((x,i)=>{
    const a=res[i],wins=a.filter(q=>q[0]===1),n=a.length;
    const wr=wins.length/n,tm=med(wins.map(q=>q[1])),par=a[0][9];
    const full=wins.filter(q=>q[2]>=0.999).length/Math.max(1,wins.length),fast=wins.filter(q=>q[1]<=par).length/Math.max(1,wins.length);
    const kc=a.reduce((s,q)=>s+q[5],0)/n,cc=wins.reduce((s,q)=>s+q[6],0)/Math.max(1,wins.length);
    const boss=x.w===6||x.r===5||(x.w===0);
    const tg=x.w===0?1:TARGET(x.w,x.r,boss);
    rows.push({w:x.w,r:x.r,steps:x.steps,tg,wr,tm,par,full,fast,kc,cc,to:a.reduce((s,q)=>s+q[8],0)/n});
    console.log(`${(x.w+'-'+(x.r+1)).padEnd(5)} ${String(x.steps).padStart(4)}  ${(tg*100).toFixed(0).padStart(4)}% ${(wr*100).toFixed(0).padStart(4)}%  ${tm.toFixed(0).padStart(6)}s ${String(par).padStart(6)}s  ${(full*100).toFixed(0).padStart(4)}%  ${(fast*100).toFixed(0).padStart(4)}%  ${kc.toFixed(0).padStart(5)}  ${cc.toFixed(0).padStart(6)}  ${(rows[rows.length-1].to*100).toFixed(0)}%`);
  });
  require('fs').writeFileSync(__dirname+(FINAL?'/evalref_final.json':'/evalref.json'),JSON.stringify(rows));
  require('fs').writeFileSync(__dirname+(FINAL?'/evalref_final_raw.json':'/evalref_raw.json'),JSON.stringify(refs.map((x,i)=>({k:x.k,w:x.w,r:x.r,steps:x.steps,runs:res[i]}))));
  pool.close();
})();
