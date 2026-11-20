"""final.json 의 최종 수치를 게임 파일(config.js / data.js)에 기록한다.  python tools/apply.py"""
import json, re, os, sys
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
F = json.load(open(os.path.join(ROOT, 'tools', 'final.json'), encoding='utf-8'))
C = F['CFG']

def num(v):
    if isinstance(v, float):
        s = ('%.4f' % v).rstrip('0').rstrip('.')
        return s if s else '0'
    return str(v)
def arr(a): return '[' + ', '.join(num(x) for x in a) + ']'
def obj(d): return '{ ' + ', '.join('%s: %s' % (k, (arr(v) if isinstance(v, list) else num(v))) for k, v in d.items()) + ' }'

# ---------------- config.js ----------------
p = os.path.join(ROOT, 'js', 'config.js')
s = open(p, encoding='utf-8').read()
a = s.index('  /* ===== 밸런스 수치')
b = s.index('\n};', a)
par_lines = ',\n'.join('    ' + arr(row) for row in C['PAR'])
block = f"""  /* ===== 밸런스 수치 (tools/ 의 시뮬레이션으로 조정. 엑셀 balance_data.xlsx 와 같은 값) ===== */
  UP: {obj(C['UP'])},   // 베리 강화 1레벨당 증가 (체력 +값 / 공격력·공격속도 +비율 / 에너지 +값)
  BERRY_MELEE: {num(C['BERRY_MELEE'])}, BERRY_RANGED: {num(C['BERRY_RANGED'])}, BERRY_INT: {num(C['BERRY_INT'])}, BERRY_RANGE: 84,        // 베리 기본 근접·원거리 공격력, 기본 공격 간격(초), 원거리 사거리
  UNIT_LV_STAT: {num(C['UNIT_LV_STAT'])}, UNIT_LV_CD: {num(C['UNIT_LV_CD'])},                                       // 꿈 친구 1레벨당 체력·공격력 증가율, 소환 쿨다운 감소율
  PRICE_BERRY: {arr(C['PRICE_BERRY'])},                                  // 베리 강화 가격 (현재 레벨 0→1, 1→2, …, 5→6)
  PRICE_UNIT: {arr(C['PRICE_UNIT'])},                                       // 꿈 친구 강화 가격 (현재 레벨 1→2, …, 5→6)
  PRICE_MUL: {obj(C['PRICE_MUL'])},   // 항목별 가격 배율
  WORLD_HP: {arr(C['WORLD_HP'])},                        // 월드별 적 체력 배율 (인덱스 = 월드). 월드 특수·정예·보스는 데이터에 미리 곱해 도감 = 인게임. 범용 적은 월드 1 기준값에서 (해당 월드 ÷ 월드 1)만큼 런타임 보정
  WORLD_ATK: {arr(C['WORLD_ATK'])},                            // 월드별 적 공격력 배율
  WORLD_REWARD: {arr(C['WORLD_REWARD'])},                                        // 월드별 처치 보상 배율
  DARK_HP: {num(C['DARK_HP'])}, DARK_ATK: {num(C['DARK_ATK'])},                                              // 월드 6 어둠 오염 졸개 추가 배율 (보스 제외)
  ICE: {obj(C['ICE'])}, // 전구 얼음 체력 = (base + perWorld×월드 + perRound×라운드) × 보스 배율 × 튜토리얼 배율
  SPAWN: {obj(C['SPAWN'])},   // 일반 스폰 간격(초)
  WAVE: {obj(C['WAVE'])},   // 웨이브 (몰려옴 중 간격 배율 rush, 직후 숨 돌리기 배율 breath)
  CLEAR_MAX: {arr(C['CLEAR_MAX'])},                                // 월드별 시간 보상(클리어 보상) 최대치
  FIRST_CLEAR: {num(C['FIRST_CLEAR'])},                                                            // 첫 클리어 보너스
  PAR_LIMIT: {num(C['PAR_LIMIT'])},                                                               // 목표 시간 × 이 값을 넘기면 시간 보상 0
  PAR: [   // 라운드별 목표 시간(초) [월드][라운드]
{par_lines}
  ],"""
s = s[:a] + block + s[b:]
# 기본값 (에너지/베리 기본 체력 등)도 반영
s = re.sub(r'(BERRY_HP:\s*)[\d.]+', r'\g<1>' + num(C['BERRY_HP']), s, count=1)
s = re.sub(r'(BED_HP:\s*)[\d.]+', r'\g<1>' + num(C['BED_HP']), s, count=1)
s = re.sub(r'(ENERGY_RATE:\s*)[\d.]+', r'\g<1>' + num(C['ENERGY_RATE']), s, count=1)
s = re.sub(r'(BERRY_REGEN:\s*)[\d.]+', r'\g<1>' + num(C['BERRY_REGEN']), s, count=1)
open(p, 'w', encoding='utf-8').write(s)

# ---------------- data.js ----------------
p = os.path.join(ROOT, 'js', 'data.js')
d = open(p, encoding='utf-8').read()
for u in F['units']:
    pat = re.compile(r"(\{id:'%s',[^\n]*?)hp:\s*\d+,\s*atk:\s*\d+,\s*cost:\s*\d+,\s*cd:\s*\d+," % u['id'])
    assert pat.search(d), u['id']
    d = pat.sub(lambda m: "%shp:%d, atk:%d, cost:%d, cd:%s," % (m.group(1), u['hp'], u['atk'], u['cost'], num(u['cd'])), d, count=1)
for bid, o in F['bosses'].items():
    i = d.index("{id:'%s'," % bid)
    j = d.index('desc:', i)
    seg = d[i:j]
    seg2 = re.sub(r'(hp:)\d+(,atk:)\d+', lambda m: '%s%d%s%d' % (m.group(1), o['rawHp'], m.group(2), o['rawAtk']), seg, count=1)
    for k in ('slam', 'summon', 'bombs'):
        if k in o:
            seg2 = re.sub(r'(%s:\{every:)[\d.]+' % k, lambda m: m.group(1) + num(o[k]['every']), seg2, count=1)
    d = d[:i] + seg2 + d[j:]
for eid, o in F.get('enemies', {}).items():   # 일반/특수/정예 적 원본 체력·공격력 (+소환 주기)
    i = d.index("{id:'%s'," % eid)
    j = d.index('desc:', i)
    seg = d[i:j]
    seg = re.sub(r'(hp:\s*)\d+(,\s*atk:\s*)\d+', lambda m: '%s%d%s%d' % (m.group(1), o['rawHp'], m.group(2), o['rawAtk']), seg, count=1)
    if 'summon' in o:
        seg = re.sub(r'(summon:\{every:)[\d.]+', lambda m: m.group(1) + num(o['summon']['every']), seg, count=1)
    d = d[:i] + seg + d[j:]
rate = F['rates']
rate_txt = 'const WORLD_RATE={' + ','.join('%s:%s' % (w, arr(rate[w])) for w in sorted(rate)) + '};'
assert re.search(r'const WORLD_RATE=\{.*?\};', d)
d = re.sub(r'const WORLD_RATE=\{.*?\};', lambda m: rate_txt, d, count=1)
open(p, 'w', encoding='utf-8').write(d)
print('적용 완료')
