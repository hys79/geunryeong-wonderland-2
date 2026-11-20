// 사용: node campaign.js [시드수] [patch.js 경로]
const fs=require('fs');
const N=+process.argv[2]||12;
const patch=process.argv[3]?fs.readFileSync(process.argv[3],'utf8'):'';
const sim=require('./simcore')(patch);
const logs=[];
const t0=Date.now();
for(let s=1;s<=N;s++)logs.push(sim.campaign(1000+s*37));
const rows=[];
const R=logs[0].length;
for(let i=0;i<R;i++){
  const L=logs.map(l=>l[i]);
  const avg=f=>L.reduce((a,x)=>a+f(x),0)/L.length;
  const lvSum=x=>Object.values(x.before.up).reduce((a,c)=>a+c-1,0)+x.before.unitLv.reduce((a,c)=>a+c-1,0);
  rows.push({w:L[0].w,r:L[0].r,att:avg(x=>x.attempts),p1:avg(x=>x.firstWin?1:0),stuck:avg(x=>x.stuck?1:0),t:avg(x=>x.firstT),kill:avg(x=>x.killIn/x.attempts),coins:avg(x=>x.coinsIn),lv:avg(lvSum),berry:avg(x=>Object.values(x.before.up).reduce((a,c)=>a+c-1,0)),unit:avg(x=>x.before.unitLv.reduce((a,c)=>a+c-1,0)),stars:avg(x=>x.firstStars)});
}
const f=(v,d=1)=>v.toFixed(d).padStart(6);
console.log('월드-라운드 | 시도 | 1회승률 | 정체 | 1회시간 | 킬코인/시도 | 라운드총코인 | 강화(베리/유닛 합) | ★');
let cum=0;
for(const x of rows){cum+=x.coins;console.log(`${x.w}-${x.r+1}`.padEnd(6),f(x.att),f(x.p1*100,0)+'%',f(x.stuck*100,0)+'%',f(x.t,0)+'s',f(x.kill,0),f(x.coins,0),` cum${f(cum,0)}  Lv ${f(x.berry,1)}/${f(x.unit,1)}  ★${f(x.stars,1)}`)}
require('fs').writeFileSync(__dirname+'/campaign.json',JSON.stringify(rows));
console.log('elapsed',Date.now()-t0,'ms');
