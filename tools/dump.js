'use strict';
/* 게임 데이터(config.js + data.js)를 읽어 mkbook.py 가 쓸 dump.json 으로 저장.  node tools/dump.js */
const fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..','js');
const src=['config.js','data.js'].map(f=>fs.readFileSync(path.join(root,f),'utf8').replace(/^'use strict';/,'')).join('\n');
const g=new Function(src+';return {CFG,UNITS,ENEMIES,WORLDS,ROUND_POOLS,WORLD_RATE,BERRY_UPS,WORLD_RULES,CH_ELITES,CH_BOSSES,WORLD_ELITE}')();
const E=g.ENEMIES.filter(e=>e.impl).map(e=>({id:e.id,name:e.name,kind:e.kind,world:e.world,rtype:e.rtype,range:e.range,int:e.int,
  rawHp:e.rawHp,rawAtk:e.rawAtk,rawSpd:e.rawSpd,hp:e.hp,atk:e.atk,spd:e.spd,noReward:!!e.noReward,aoe:e.aoe?e.aoe.r:0,desc:e.desc}));
const out={CFG:g.CFG,UNITS:g.UNITS.map(u=>({id:u.id,name:u.name,role:u.role,unlock:u.unlock,hp:u.hp,atk:u.atk,cost:u.cost,cd:u.cd,range:u.range,spd:u.spd,int:u.int,kind:u.kind,lv4:u.lv4})),
  ENEMIES:E,WORLDS:g.WORLDS.map(w=>({id:w.id,name:w.name,sub:w.sub,rounds:w.rounds})),ROUND_POOLS:g.ROUND_POOLS,WORLD_RATE:g.WORLD_RATE,
  BERRY_UPS:g.BERRY_UPS,WORLD_RULES:Object.fromEntries(Object.entries(g.WORLD_RULES).map(([k,v])=>[k,{name:v.nm.name,desc:v.nm.desc,every:v.nm.every,dur:v.nm.dur||null,type:v.nm.type||'mul',rounds:v.nm.rounds}])),
  CH_ELITES:g.CH_ELITES,CH_BOSSES:g.CH_BOSSES};
fs.writeFileSync(path.join(__dirname,'dump.json'),JSON.stringify(out));
console.log('dump.json 저장: 적 '+E.length+'종, 유닛 '+out.UNITS.length+'종');
