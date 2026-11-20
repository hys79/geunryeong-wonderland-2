/* 플레이어 쪽 밸런스 (v1): 유닛 스탯·비용, 베리 강화 증가량 + 월드별 적 배율(단조 증가) */
(function(){
  const P=(id,o)=>Object.assign(UNITS.find(u=>u.id===id),o);
  P('bear',{hp:55,atk:13});
  P('cushion',{atk:7,cost:11});
  P('slipper',{cost:12,atk:15});
  P('squirrel',{cost:16,cd:8,atk:12});
  P('hotpack',{cost:22,cd:12,atk:140});
  Object.assign(CFG.UP,{hp:25,melee:0.20,ranged:0.20,aspd:0.10,energy:0.20});
  CFG.WORLD_HP=[0.8,1.0,1.36,1.85,2.52,3.43,4.67];
  CFG.WORLD_ATK=[0.9,1.0,1.15,1.32,1.51,1.72,1.98];
  bakeEnemies();
})();
