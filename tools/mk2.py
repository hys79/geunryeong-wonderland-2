"""밸런스 엑셀 생성 (밸런스 패치 후).  python tools/mk2.py [출력경로]
입력: tools/export.json (현재 게임 수치), tools/old.json (패치 전 수치), tools/econ.json, tools/evalref.json, tools/value.json(선택)"""
import json, os, sys
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter as L

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '..', 'balance_data.xlsx')
J = lambda f: json.load(open(os.path.join(HERE, f), encoding='utf-8'))
EX = J('export.json'); OLD = J('old.json')
ECON = J('econ.json') if os.path.exists(os.path.join(HERE, 'econ.json')) else None
EVAL = J('evalref_final.json') if os.path.exists(os.path.join(HERE, 'evalref_final.json')) else (J('evalref.json') if os.path.exists(os.path.join(HERE, 'evalref.json')) else None)
VAL = J('value.json') if os.path.exists(os.path.join(HERE, 'value.json')) else None
CFG = EX['CFG']; UNITS = EX['UNITS']; ENEMIES = EX['ENEMIES']; WORLDS = EX['WORLDS']
NAMES = {e['id']: e['name'] for e in ENEMIES}

F = 'Arial'
f_norm = Font(name=F, size=10); f_b = Font(name=F, size=10, bold=True); f_in = Font(name=F, size=10, color='0000FF')
f_h = Font(name=F, size=10, bold=True, color='FFFFFF'); f_t = Font(name=F, size=14, bold=True); f_note = Font(name=F, size=9, italic=True, color='595959')
f_up = Font(name=F, size=10, color='C00000', bold=True); f_dn = Font(name=F, size=10, color='1F6FB5', bold=True); f_st = Font(name=F, size=10, color='007A33')
fill_h = PatternFill('solid', fgColor='1F4E5F'); fill_in = PatternFill('solid', fgColor='FFF2CC'); fill_sub = PatternFill('solid', fgColor='DDEBF0'); fill_sim = PatternFill('solid', fgColor='EEEEEE')
thin = Side(style='thin', color='BFBFBF'); bd = Border(left=thin, right=thin, top=thin, bottom=thin)
ctr = Alignment(horizontal='center', vertical='center', wrap_text=True); lft = Alignment(horizontal='left', vertical='center', wrap_text=True)

wb = Workbook(); wb.remove(wb.active)
def sheet(name, title, note=None):
    ws = wb.create_sheet(name); ws['A1'] = title; ws['A1'].font = f_t
    if note: ws['A2'] = note; ws['A2'].font = f_note
    ws.sheet_view.showGridLines = False
    return ws
def header(ws, row, cols, start=1):
    for i, c in enumerate(cols):
        x = ws.cell(row=row, column=start + i, value=c); x.font = f_h; x.fill = fill_h; x.alignment = ctr; x.border = bd
def put(ws, r, c, v, fmt=None, font=None, fill=None, al=None):
    x = ws.cell(row=r, column=c, value=v); x.font = font or f_norm; x.border = bd; x.alignment = al or ctr
    if fmt: x.number_format = fmt
    if fill: x.fill = fill
    return x
def inp(ws, r, c, v, fmt=None): return put(ws, r, c, v, fmt, f_in, fill_in)
def widths(ws, w):
    for i, x in enumerate(w, 1): ws.column_dimensions[L(i)].width = x
def mmss(s): s = int(round(s)); return f'{s // 60:02d}:{s % 60:02d}'

# =============== 기준값 ===============
P = sheet('기준값', '기준값 (게임 코드 js/config.js 의 CFG)', '파란 글씨(노란 칸) = 입력값. 바꾸면 다른 시트의 수식 결과가 같이 바뀝니다. (게임에 반영하려면 config.js 도 같이 수정)')
header(P, 4, ['항목', '값', '설명 / 코드 위치'])
SC = [
 ('베리 기본 체력', CFG['BERRY_HP'], 'CFG.BERRY_HP', None),
 ('베리 체력 강화 (레벨당 +)', CFG['UP']['hp'], 'CFG.UP.hp  → 체력 = 기본 + 값×Lv', None),
 ('베리 근접 기본 공격력', CFG['BERRY_MELEE'], 'CFG.BERRY_MELEE', None),
 ('근접 무기 강화 (레벨당 +비율)', CFG['UP']['melee'], 'CFG.UP.melee → 공격력 = 기본×(1+값×Lv)', '0.00'),
 ('베리 원거리 기본 공격력', CFG['BERRY_RANGED'], 'CFG.BERRY_RANGED', None),
 ('원거리 무기 강화 (레벨당 +비율)', CFG['UP']['ranged'], 'CFG.UP.ranged (원거리 관통 수 = Lv)', '0.00'),
 ('베리 기본 공격 간격 (초)', CFG['BERRY_INT'], 'CFG.BERRY_INT', '0.00'),
 ('공격 속도 강화 (레벨당 +비율)', CFG['UP']['aspd'], 'CFG.UP.aspd → 간격 = 기본÷(1+값×Lv)', '0.00'),
 ('꿈 에너지 기본 생성 (초당)', CFG['ENERGY_RATE'], 'CFG.ENERGY_RATE', '0.00'),
 ('꿈 에너지 강화 (레벨당 +)', CFG['UP']['energy'], 'CFG.UP.energy', '0.00'),
 ('꿈 에너지 최대치', 100, 'CFG.ENERGY_MAX', None),
 ('베리 근접 사거리', 36, 'CFG.BERRY_MELEE_RANGE', None),
 ('베리 원거리 사거리', 84, 'CFG.BERRY_RANGE', None),
 ('베리 체력 자연 회복 (초당, 최대체력 비율)', CFG['BERRY_REGEN'], 'CFG.BERRY_REGEN (0.005 = 2초당 1%)', '0.000'),
 ('근령이(침대) 체력', CFG['BED_HP'], 'CFG.BED_HP', None),
 ('강화 최대 레벨', 6, 'CFG.UP_MAX', None),
 ('유닛 레벨당 체력·공격력 증가', CFG['UNIT_LV_STAT'], 'CFG.UNIT_LV_STAT → ×(1+값×(Lv−1))', '0.00'),
 ('유닛 레벨당 소환 쿨다운 감소', CFG['UNIT_LV_CD'], 'CFG.UNIT_LV_CD → ×(1−값×(Lv−1))', '0.00'),
 ('첫 클리어 보너스', CFG['FIRST_CLEAR'], 'CFG.FIRST_CLEAR (처음 클리어할 때 1회)', None),
 ('목표 시간 배수 한계', CFG['PAR_LIMIT'], 'CFG.PAR_LIMIT: 목표 시간 × 이 값을 넘기면 시간 보상 0', None),
 ('전구 체력 기본', CFG['ICE']['base'], 'CFG.ICE.base', None),
 ('전구 체력 월드당 +', CFG['ICE']['perWorld'], 'CFG.ICE.perWorld', None),
 ('전구 체력 라운드당 +', CFG['ICE']['perRound'], 'CFG.ICE.perRound', None),
 ('보스 라운드 전구 배율', CFG['ICE']['boss'], 'CFG.ICE.boss', '0.0'),
 ('튜토리얼 전구 배율', CFG['ICE']['tutorial'], 'CFG.ICE.tutorial', '0.0'),
 ('스폰 간격 기본 (초)', CFG['SPAWN']['base'], 'CFG.SPAWN.base: 간격 = base − perRound×라운드 − perWorld×월드', '0.00'),
 ('스폰 간격 라운드당 −', CFG['SPAWN']['perRound'], 'CFG.SPAWN.perRound', '0.00'),
 ('스폰 간격 월드당 −', CFG['SPAWN']['perWorld'], 'CFG.SPAWN.perWorld', '0.00'),
 ('튜토리얼 스폰 간격', CFG['SPAWN']['tutorial'], 'CFG.SPAWN.tutorial', '0.0'),
 ('보스 라운드 스폰 간격 배율', CFG['SPAWN']['boss'], 'CFG.SPAWN.boss (일반 적이 드물게)', '0.0'),
 ('스폰 간격 하한 (초)', CFG['SPAWN']['min'], 'CFG.SPAWN.min', '0.0'),
 ('웨이브 중 스폰 간격 하한 (초)', CFG['SPAWN']['waveMin'], 'CFG.SPAWN.waveMin', '0.0'),
 ('시간에 따른 가속 기준 (초)', CFG['SPAWN']['rampT'], 'CFG.SPAWN.rampT: 가속 = 1 − 경과/값 (하한 rampMin)', None),
 ('시간 가속 하한', CFG['SPAWN']['rampMin'], 'CFG.SPAWN.rampMin', '0.00'),
 ('웨이브 첫 발생 (초)', CFG['WAVE']['first'], 'CFG.WAVE.first', None),
 ('웨이브 주기 (초)', CFG['WAVE']['every'], 'CFG.WAVE.every', None),
 ('웨이브 지속 (초)', CFG['WAVE']['dur'], 'CFG.WAVE.dur', None),
 ('웨이브 직후 숨 돌리기 (초)', CFG['WAVE']['calm'], 'CFG.WAVE.calm', None),
 ('웨이브 중 스폰 간격 배율', CFG['WAVE']['rush'], 'CFG.WAVE.rush (작을수록 많이 몰려옴)', '0.00'),
 ('웨이브 직후 스폰 간격 배율', CFG['WAVE']['breath'], 'CFG.WAVE.breath', '0.00'),
 ('월드 6 어둠 졸개 체력 배율', CFG['DARK_HP'], 'CFG.DARK_HP', '0.00'),
 ('월드 6 어둠 졸개 공격력 배율', CFG['DARK_ATK'], 'CFG.DARK_ATK', '0.00'),
]
PR = {}
for i, (n, v, d, fm) in enumerate(SC):
    r = 5 + i; put(P, r, 1, n, al=lft); inp(P, r, 2, v, fm); put(P, r, 3, d, al=lft); PR[n] = f"'기준값'!$B${r}"
widths(P, [42, 12, 70])
pr = lambda n: PR[n]

# =============== 월드 배율 ===============
W = sheet('월드 배율', '월드별 적 배율 · 보상', '월드 특수·정예·보스 적은 이 배율이 데이터에 미리 곱해져 도감 = 인게임. 범용 적 4종은 월드 1 기준값이며 다른 월드에서는 (해당 월드 ÷ 월드 1) 만큼 런타임에 보정됩니다.')
header(W, 4, ['월드', '이름', '적 체력 배율', '적 공격력 배율', '처치 보상 배율', '시간 보상 최대(CLEAR_MAX)', '범용 적 체력 보정', '범용 적 공격력 보정', '범용 적 보상 보정'])
for w in range(7):
    r = 5 + w
    put(W, r, 1, w); put(W, r, 2, WORLDS[w]['name'], al=lft)
    inp(W, r, 3, CFG['WORLD_HP'][w], '0.000'); inp(W, r, 4, CFG['WORLD_ATK'][w], '0.000'); inp(W, r, 5, CFG['WORLD_REWARD'][w], '0.00'); inp(W, r, 6, CFG['CLEAR_MAX'][w], '#,##0')
    put(W, r, 7, f'=C{r}/$C$6', fmt='0.000'); put(W, r, 8, f'=D{r}/$D$6', fmt='0.000'); put(W, r, 9, f'=E{r}/$E$6', fmt='0.000')
W['A13'] = '※ 월드 0(튜토리얼)의 체력·공격력 배율은 범용 적 보정에만 쓰입니다. 월드 6 어둠 졸개는 위 보정에 추가로 기준값의 어둠 배율이 곱해집니다.'; W['A13'].font = f_note
widths(W, [8, 18, 14, 14, 14, 22, 16, 18, 16])
WH = "'월드 배율'!$C$5:$C$11"; WA = "'월드 배율'!$D$5:$D$11"; WRW = "'월드 배율'!$E$5:$E$11"; WCM = "'월드 배율'!$F$5:$F$11"

# =============== 업그레이드 비용 ===============
U = sheet('업그레이드 비용', '업그레이드 비용 (꿈조각)', '가격 = ROUND(가격표 × 항목별 배율). 베리 강화는 Lv0에서, 꿈 친구는 Lv1에서 시작합니다. 노란 칸이 입력값.')
header(U, 4, ['베리: 현재 레벨', '베리 가격표(기본)', '', '친구: 현재 레벨', '친구 가격표(기본)'])
for i in range(6):
    r = 5 + i; put(U, r, 1, i); inp(U, r, 2, CFG['PRICE_BERRY'][i], '#,##0')
    if i < 5: put(U, r, 4, i + 1); inp(U, r, 5, CFG['PRICE_UNIT'][i], '#,##0')
header(U, 13, ['항목', '종류', '가격 배율', '→Lv1(친구 →Lv2)', '→Lv2(→Lv3)', '→Lv3(→Lv4)', '→Lv4(→Lv5)', '→Lv5(→Lv6)', '→Lv6', '최대까지 총비용', '패치 전 총비용'])
BK = [('hp', '체력'), ('melee', '근접 무기'), ('ranged', '원거리 무기'), ('aspd', '공격 속도'), ('energy', '꿈 에너지')]
items = [(k, n, '베리') for k, n in BK] + [(u['id'], u['name'], '꿈 친구') for u in UNITS]
UR = {}
oldc = [30, 63, 132, 237, 378, 555]
for i, (k, n, kind) in enumerate(items):
    r = 14 + i; UR[k] = r
    put(U, r, 1, n, font=f_b, al=lft); put(U, r, 2, kind); inp(U, r, 3, CFG['PRICE_MUL'][k], '0.00')
    if kind == '베리':
        for lv in range(6): put(U, r, 4 + lv, f'=ROUND(INDEX($B$5:$B$10,{lv + 1})*$C{r},0)', '#,##0')
        put(U, r, 10, f'=SUM(D{r}:I{r})', '#,##0', f_b); put(U, r, 11, sum(oldc), '#,##0', fill=fill_sim)
    else:
        for lv in range(5): put(U, r, 4 + lv, f'=ROUND(INDEX($E$5:$E$9,{lv + 1})*$C{r},0)', '#,##0')
        put(U, r, 9, None); put(U, r, 10, f'=SUM(D{r}:H{r})', '#,##0', f_b); put(U, r, 11, sum(oldc[1:]), '#,##0', fill=fill_sim)
last = 14 + len(items) - 1
put(U, last + 1, 1, '합계 (전부 최대)', font=f_b, al=lft); U.merge_cells(start_row=last + 1, start_column=1, end_row=last + 1, end_column=9)
put(U, last + 1, 10, f'=SUM(J14:J{last})', '#,##0', f_b); put(U, last + 1, 11, f'=SUM(K14:K{last})', '#,##0', fill=fill_sim)
U.cell(row=last + 3, column=1, value='※ 회색 칸은 패치 전(모든 항목 같은 가격표) 값입니다. 근령이(침대) 강화는 업그레이드 화면에서 삭제됨.').font = f_note
widths(U, [16, 16, 12, 16, 14, 14, 14, 14, 10, 16, 16])
UTOT = f"'업그레이드 비용'!$J${last + 1}"

# =============== 베리 강화 효과 ===============
B = sheet('베리 강화 효과', '베리 강화 단계별 능력치', '레벨 0~6 (그 항목만 N레벨 올렸을 때). 기준값 시트 수식.')
header(B, 4, ['강화 레벨', '최대 체력', '근접 공격력', '원거리 공격력', '원거리 관통 수', '공격 간격 (초)', '초당 공격 횟수', '꿈 에너지 (초당)', '에너지 가득까지 (초)'])
for lv in range(7):
    r = 5 + lv; put(B, r, 1, lv)
    put(B, r, 2, f"={pr('베리 기본 체력')}+{pr('베리 체력 강화 (레벨당 +)')}*A{r}")
    put(B, r, 3, f"=ROUND({pr('베리 근접 기본 공격력')}*(1+{pr('근접 무기 강화 (레벨당 +비율)')}*A{r}),0)")
    put(B, r, 4, f"=ROUND({pr('베리 원거리 기본 공격력')}*(1+{pr('원거리 무기 강화 (레벨당 +비율)')}*A{r}),0)")
    put(B, r, 5, f'=A{r}')
    put(B, r, 6, f"={pr('베리 기본 공격 간격 (초)')}/(1+{pr('공격 속도 강화 (레벨당 +비율)')}*A{r})", '0.000')
    put(B, r, 7, f'=1/F{r}', '0.00')
    put(B, r, 8, f"={pr('꿈 에너지 기본 생성 (초당)')}+{pr('꿈 에너지 강화 (레벨당 +)')}*A{r}", '0.00')
    put(B, r, 9, f"={pr('꿈 에너지 최대치')}/H{r}", '0.0')
widths(B, [12, 12, 14, 14, 14, 14, 14, 16, 18])

# =============== 꿈 친구 ===============
Q = sheet('꿈 친구 (아군)', '꿈 친구 (아군 유닛) 스탯', '체력·공격력은 Lv1 기준값(노란 칸) × (1+증가율×(Lv−1)), 쿨다운은 Lv1 기준 × (1−감소율×(Lv−1)). 핫팩 폭탄병 공격력 = 폭발 피해(범위).')
cols = ['이름', '역할', '해금 월드', '소환 비용', '기본 쿨다운 (초)', '유형', '사거리', '이동속도', '공격 간격', '기본 체력(Lv1)', '기본 공격력(Lv1)'] + [f'체력 Lv{i}' for i in range(1, 7)] + [f'공격력 Lv{i}' for i in range(1, 7)] + ['쿨다운 Lv1', '쿨다운 Lv6', 'Lv1 DPS', 'Lv6 DPS', '비용당 체력 (Lv1)', '비용당 DPS (Lv1)', 'Lv2~6 강화 총비용', 'Lv4 특수 능력', '패치 전 (비용/쿨/체력/공격)']
header(Q, 4, cols)
KIND = {'melee': '근접', 'ranged': '원거리', 'bomb': '자폭', 'aoe': '범위 원거리'}
OU = {u['id']: u for u in OLD['UNITS']}
for i, u in enumerate(UNITS):
    r = 5 + i; o = OU[u['id']]
    put(Q, r, 1, u['name'], font=f_b); put(Q, r, 2, u['role']); put(Q, r, 3, u['unlock'] if u['unlock'] else '시작')
    inp(Q, r, 4, u['cost']); inp(Q, r, 5, u['cd']); put(Q, r, 6, KIND.get(u['kind'], '')); inp(Q, r, 7, u['range']); inp(Q, r, 8, u['spd']); inp(Q, r, 9, u['int'], '0.0')
    inp(Q, r, 10, u['hp']); inp(Q, r, 11, u['atk'])
    for lv in range(1, 7):
        put(Q, r, 11 + lv, f"=ROUND($J{r}*(1+{pr('유닛 레벨당 체력·공격력 증가')}*({lv}-1)),0)")
        put(Q, r, 17 + lv, f"=ROUND($K{r}*(1+{pr('유닛 레벨당 체력·공격력 증가')}*({lv}-1)),0)")
    put(Q, r, 24, f"=$E{r}*(1-{pr('유닛 레벨당 소환 쿨다운 감소')}*(1-1))", '0.0'); put(Q, r, 25, f"=$E{r}*(1-{pr('유닛 레벨당 소환 쿨다운 감소')}*(6-1))", '0.0')
    put(Q, r, 26, f'=IF(I{r}>0,R{r}/I{r},0)', '0.0'); put(Q, r, 27, f'=IF(I{r}>0,W{r}/I{r},0)', '0.0')
    put(Q, r, 28, f'=L{r}/D{r}', '0.0'); put(Q, r, 29, f'=IF(D{r}>0,Z{r}/D{r},0)', '0.00')
    put(Q, r, 30, f"='업그레이드 비용'!$J${UR[u['id']]}", '#,##0'); put(Q, r, 31, u['lv4'], al=lft)
    put(Q, r, 32, f"{o['cost']} / {o['cd']} / {o['hp']} / {o['atk']}", fill=fill_sim)
Q['A13'] = '※ DPS = 공격력 ÷ 공격 간격 (단일 대상). 핫팩 폭탄병은 1회 폭발이라 참고용. 다람쥐 바드 DPS는 파란 음표 기준(실제 평균은 약 75%).'; Q['A13'].font = f_note
widths(Q, [16, 16, 9, 9, 11, 10, 8, 8, 8, 11, 11] + [9] * 12 + [9, 9, 9, 9, 12, 12, 14, 36, 22])

# =============== 적 스탯 ===============
E = sheet('적 스탯', '적 스탯 (인게임 실제 값 = 도감)', '원본값(노란 칸) × 월드 배율(월드 배율 시트) = 인게임 값. 범용 적 4종은 월드 1 기준, 다른 월드에서는 추가 보정(월드 배율 시트).')
cols = ['번호', '이름', '분류', '적용 월드', '원본 체력', '원본 공격력', '원본 보상', '체력', '공격력', '처치 보상', '사거리', '이동속도', '공격 간격 (초)', 'DPS', '위협도 (체력×DPS)', '넉백 저항', '근·원거리', '패치 전 체력/공격력/보상', '특수 능력']
header(E, 4, cols)
KN = {'generic': '범용', 'world': '월드 특수', 'elite': '정예', 'boss': '보스'}
oe = {e['id']: e for e in OLD['ENEMIES']}
def ab(e):
    t = []
    if e.get('slam'): s = e['slam']; t.append(f"내려찍기 {s['every']}초마다·범위 {s['range']}·기절 {s['stun']}초·공격력×{s['mul']}")
    if e.get('summon'): s = e['summon']; t.append(f"소환 {s['every']}초마다 {NAMES.get(s['id'], s['id'])} {s['n']}기(수명·보상 없음)")
    if e.get('breath'): s = e['breath']; t.append(f"얼음 숨결 {s['every']}초마다·범위 {s['range']}·둔화 {s['slow']}초")
    if e.get('aegis'): s = e['aegis']; t.append(f"보호막 {s['every']}초마다 범위 {s['range']} {'1명' if s.get('one') else '전체'} 체력 {int(s['pct'] * 100)}%")
    if e.get('leap'): s = e['leap']; t.append(f"도약 킥 {s['every']}초마다·착지 범위 {s['area']}·기절 {s['stun']}초")
    if e.get('charge'): s = e['charge']; t.append(f"돌진 폭발 경고 {s['wind']}초·속도 {s['spd']}·반경 {s['r']}·공격력×{s['mul']}")
    if e.get('deathBoom'): s = e['deathBoom']; t.append(f"사망 폭발 반경 {s['r']}·공격력×{s['mul']}·화상 {s['burn']}초")
    if e.get('hook'): s = e['hook']; t.append(f"갈고리 {s['every']}초마다 사거리 {s['range']} 원거리 아군 우선 끌어당김")
    if e.get('bombs'): s = e['bombs']; t.append(f"폭탄 투하 {s['every']}초마다 {s['n']}발·반경 {s['r']}·경고 {s['wind']}초·공격력×{s['mul']}")
    if e.get('ambush'): s = e['ambush']; t.append(f"기습 접근 {s['range']} 이내·첫 공격 ×{s['mul']}")
    if e.get('rage'): s = e['rage']; t.append(f"분노 체력 {int(s['hp'] * 100)}% 이하·{s['dur']}초간 공격력×{s['mul']}")
    if e.get('double'): t.append('2연타')
    if e.get('rush'): t.append('돌격: 아군 무시, 베리·근령이만 노림')
    if e.get('shot'): t.append(f"투사체 {e['shot']}")
    if e.get('melee'): t.append(f"근접 전환 {e['melee']['range']} 이내")
    if e.get('noReward'): t.append('처치 보상 없음')
    return ' / '.join(t)
rows = [e for e in ENEMIES if e.get('impl')]
ER = {}
for i, e in enumerate(rows):
    r = 5 + i; ER[e['id']] = r; o = oe.get(e['id'], {})
    wuse = 1 if e['kind'] == 'generic' else e['world']
    put(E, r, 1, i + 1); put(E, r, 2, e['name'], font=f_b); put(E, r, 3, KN[e['kind']]); put(E, r, 4, wuse)
    inp(E, r, 5, e['rawHp'], '#,##0'); inp(E, r, 6, e['rawAtk']); inp(E, r, 7, e['rawReward'])
    put(E, r, 8, f'=ROUND(E{r}*INDEX({WH},D{r}+1),0)', '#,##0'); put(E, r, 9, f'=ROUND(F{r}*INDEX({WA},D{r}+1),0)'); put(E, r, 10, f'=ROUND(G{r}*INDEX({WRW},D{r}+1),0)')
    inp(E, r, 11, e['range']); inp(E, r, 12, e['spd']); inp(E, r, 13, e['int'], '0.0')
    put(E, r, 14, f'=ROUND(I{r}/M{r},1)', '0.0'); put(E, r, 15, f'=ROUND(H{r}*N{r},0)', '#,##0'); put(E, r, 16, e.get('kbResist', 0), '0%'); put(E, r, 17, e.get('rtype', ''))
    put(E, r, 18, f"{o.get('hp', '-')} / {o.get('atk', '-')} / {o.get('reward', '-')}", fill=fill_sim); put(E, r, 19, ab(e), al=lft)
E.freeze_panes = 'C5'; E.auto_filter.ref = f'A4:S{4 + len(rows)}'
widths(E, [6, 18, 10, 9, 11, 11, 9, 10, 10, 10, 8, 9, 11, 9, 14, 9, 11, 22, 90])
E.cell(row=6 + len(rows), column=1, value='※ 월드 6 어둠 졸개는 추가로 체력 ×어둠 체력 배율, 공격력 ×어둠 공격력 배율이 인게임에서만 적용됩니다(도감 미반영). 보스 소환수·미니언은 수명·보상 없음.').font = f_note

# =============== 범용 적 월드 보정 ===============
G_ = sheet('범용 적 월드 보정', '범용 적 4종: 월드별 실제 스탯', '월드 1 기준값 × 월드 배율 시트의 "범용 적 보정". 월드 6은 어둠 졸개 추가 배율(기준값 시트) 적용.')
header(G_, 4, ['적', '구분'] + [f'월드 {w}' for w in range(7)])
gen = [e for e in rows if e['kind'] == 'generic']
for gi, e in enumerate(gen):
    for j, (kind, col, mc) in enumerate([('체력', 'H', 'G'), ('공격력', 'I', 'H'), ('처치 보상', 'J', 'I')]):
        r = 5 + gi * 3 + j
        put(G_, r, 1, e['name'], font=f_b); put(G_, r, 2, kind)
        for w in range(7):
            extra = ''
            if w == 6 and kind == '체력': extra = f"*{pr('월드 6 어둠 졸개 체력 배율')}"
            if w == 6 and kind == '공격력': extra = f"*{pr('월드 6 어둠 졸개 공격력 배율')}"
            put(G_, r, 3 + w, f"=ROUND('적 스탯'!${col}${ER[e['id']]}*'월드 배율'!${mc}${5 + w}{extra},0)", '#,##0')
widths(G_, [18, 12] + [11] * 7)

# =============== 라운드 구성 ===============
R = sheet('라운드 구성', '라운드별 난이도 · 시간 · 보상', '전구 체력·스폰 간격은 기준값 시트의 수식. 라운드 배율(스폰 간격 배율, 작을수록 적이 빨리 나옴)과 목표 시간은 시뮬레이션으로 보정한 입력값입니다.')
header(R, 4, ['라운드', '월드', '라운드 번호', '보스전', '전구 체력', '기본 스폰 간격 (초)', '라운드 배율', '실제 스폰 간격 (초)', '목표 시간 (초)', '목표 시간', '시간 보상 최대', '첫 클리어 보너스', '시뮬 승률', '시뮬 승리시간(중앙)', '정예 (4라운드~)', '악몽의 가호', '적 구성 (가중치 w, 무리 g)'])
WR = EX['WORLD_RATE']; RULES = EX['WORLD_RULES']; ELITE = EX['WORLD_ELITE']; POOLS = EX['ROUND_POOLS']
evmap = {(x['w'], x['r']): x for x in EVAL} if EVAL else {}
r = 5; RR = {}
for w in range(7):
    nr = WORLDS[w]['rounds']
    for ri in range(nr):
        boss = bool(WORLDS[w]['boss']) and (w == 6 or ri == nr - 1)
        RR[(w, ri)] = r
        put(R, r, 1, '꿈의 입구' if w == 0 else f'{w}-{ri + 1}', font=f_b); put(R, r, 2, w); put(R, r, 3, ri); put(R, r, 4, '보스' if boss else '')
        put(R, r, 5, f"=ROUND(({pr('전구 체력 기본')}+{pr('전구 체력 월드당 +')}*B{r}+{pr('전구 체력 라운드당 +')}*C{r})*IF(D{r}=\"보스\",{pr('보스 라운드 전구 배율')},1)*IF(B{r}=0,{pr('튜토리얼 전구 배율')},1),0)", '#,##0')
        put(R, r, 6, f"=IF(B{r}=0,{pr('튜토리얼 스폰 간격')},({pr('스폰 간격 기본 (초)')}-{pr('스폰 간격 라운드당 −')}*C{r}-{pr('스폰 간격 월드당 −')}*B{r})*IF(D{r}=\"보스\",{pr('보스 라운드 스폰 간격 배율')},1))", '0.00')
        rate = (WR.get(str(w)) or [1] * 6)
        inp(R, r, 7, rate[ri] if ri < len(rate) else 1, '0.00')
        put(R, r, 8, f"=MAX({pr('스폰 간격 하한 (초)')},F{r}*G{r})", '0.00')
        inp(R, r, 9, CFG['PAR'][w][ri]); put(R, r, 10, f'=INT(I{r}/60)&":"&IF(MOD(I{r},60)<10,"0","")&MOD(I{r},60)')
        put(R, r, 11, f"=INDEX({WCM},B{r}+1)", '#,##0'); put(R, r, 12, f"={pr('첫 클리어 보너스')}", '#,##0')
        ev = evmap.get((w, ri))
        put(R, r, 13, ev['wr'] if ev else None, '0%', fill=fill_sim); put(R, r, 14, ev['tm'] if ev else None, '0', fill=fill_sim)
        el = ELITE.get(str(w)); put(R, r, 15, NAMES.get(el, '') if (el and ri >= 3) else '')
        rl = (RULES.get(str(w)) or {}).get('nm'); put(R, r, 16, rl['name'] if rl and ri in rl['rounds'] else '', al=lft)
        pool = POOLS.get(str(w)) or []
        txt = ', '.join(f"{NAMES.get(p['id'], p['id'])} w{p['w']}" + (f"g{p['group']}" if p.get('group') else '') for p in pool[ri]) if ri < len(pool) else '범용 적 기본'
        if w == 0: txt = '졸음 슬라임'
        put(R, r, 17, txt, al=lft); r += 1
R.freeze_panes = 'B5'; widths(R, [10, 6, 8, 8, 11, 14, 10, 14, 12, 10, 12, 14, 10, 14, 16, 16, 80]); R.auto_filter.ref = f'A4:Q{r - 1}'

# =============== 경제 (기대 수입) ===============
if ECON:
    C_ = sheet('경제 (기대 수입)', '라운드별 꿈조각 기대 수입 vs 기준 강화 비용', '기대 수입 = 시도 횟수 × 킬 코인/시도 + 시간 보상 최대 × 시간 보상 비율 + 첫 클리어 보너스. 파란 칸(시뮬레이션 측정값) 외에는 수식이라 시간 보상 최대·첫 클리어 보너스를 바꾸면 바로 갱신됩니다.')
    header(C_, 4, ['라운드', '월드', '기준 강화 단계(시작 시)', '기준 누적 비용(시작 시)', '승률', '예상 시도 횟수', '킬 코인/시도 (보상 배율 1 기준)', '시간 보상 비율(승리 시)', '킬 코인 합 (×월드 보상 배율)', '시간 보상', '첫 클리어', '라운드 기대 수입', '누적 기대 수입', '누적 수입 − 기준 비용'])
    for i, x in enumerate(ECON['rows']):
        r = 5 + i; w = x['w']
        put(C_, r, 1, '꿈의 입구' if w == 0 else f"{w}-{x['r'] + 1}", font=f_b); put(C_, r, 2, w)
        inp(C_, r, 3, ECON['steps'][i]); inp(C_, r, 4, round(x['cost']), '#,##0')
        inp(C_, r, 5, round(x['p'], 3), '0%'); put(C_, r, 6, f'=MIN(6,1/E{r})', '0.00'); inp(C_, r, 7, round(x['kc'], 1), '0.0'); inp(C_, r, 8, round(x['pct'], 3), '0%')
        put(C_, r, 9, f'=F{r}*G{r}*INDEX({WRW},B{r}+1)', '#,##0'); put(C_, r, 10, f"=INDEX({WCM},B{r}+1)*H{r}", '#,##0'); put(C_, r, 11, f"={pr('첫 클리어 보너스')}", '#,##0')
        put(C_, r, 12, f'=I{r}+J{r}+K{r}', '#,##0', f_b); put(C_, r, 13, f'=SUM($L$5:L{r})', '#,##0')
        put(C_, r, 14, f'=M{r}-D{r+1}' if i < len(ECON['rows']) - 1 else None, '#,##0;[Red]-#,##0')
    n = len(ECON['rows'])
    C_.cell(row=6 + n, column=1, value='※ "누적 수입 − 기준 비용"은 그 라운드를 마친 뒤 모인 꿈조각이 다음 라운드 시작 시점의 기준 강화 비용을 얼마나 넘는지(음수면 부족)입니다. 0 근처면 "첫 플레이만으로 기준 강화 속도를 유지"한다는 뜻.').font = f_note
    C_.cell(row=7 + n, column=1, value=f"※ 기준 강화 단계 = 전체 강화 65단계 중 라운드 진행 비율에 따라 보유하는 단계(Nmax={ECON['Nmax']}, 지수 {ECON['p']}). 기준 비용은 업그레이드 비용 시트의 가격과 동일한 규칙으로 계산.").font = f_note
    C_.freeze_panes = 'C5'; widths(C_, [10, 6, 14, 16, 8, 12, 12, 18, 12, 12, 12, 16, 16, 18])

# =============== 시뮬레이션 결과 ===============
if EVAL:
    S = sheet('시뮬레이션 결과', '봇 시뮬레이션: 기준 상태에서의 라운드 결과', '각 라운드를 기준 강화 상태로 80회씩 시뮬레이션(평균 실력의 봇). 목표 승률은 보정 목표, 별2 = 근령이 체력 100%, 별3 = 목표 시간 이내.')
    header(S, 4, ['라운드', '강화 단계', '목표 승률', '시뮬 승률', '승리 시간(중앙, 초)', '목표 시간(초)', '별2 비율(승리 중)', '별3 비율(승리 중)', '킬 코인/시도', '타임아웃'])
    for i, x in enumerate(EVAL):
        r = 5 + i
        put(S, r, 1, '꿈의 입구' if x['w'] == 0 else f"{x['w']}-{x['r'] + 1}", font=f_b); put(S, r, 2, x['steps']); put(S, r, 3, x['tg'], '0%'); put(S, r, 4, x['wr'], '0%')
        put(S, r, 5, x['tm'], '0'); put(S, r, 6, x['par']); put(S, r, 7, x['full'], '0%'); put(S, r, 8, x['fast'], '0%'); put(S, r, 9, x['kc'], '0'); put(S, r, 10, x['to'], '0%')
    widths(S, [10, 10, 10, 10, 16, 12, 16, 16, 12, 10])
    if VAL:
        r0 = 8 + len(EVAL)
        S.cell(row=r0, column=1, value='강화 항목 한계 가치: 기준 상태에서 해당 항목만 +2레벨 했을 때 승률 변화(%p) / 승리 시간 변화(%)').font = f_b
        keys = [k for k, _, _ in items]
        header(S, r0 + 1, ['라운드', '기준 승률'] + [n for _, n, _ in items])
        for j, v in enumerate(VAL):
            rr = r0 + 2 + j
            put(S, rr, 1, f"{v['w']}-{v['r'] + 1}", font=f_b); put(S, rr, 2, v['base']['wr'], '0%')
            for k2, key in enumerate(keys):
                it = v['items'].get(key)
                put(S, rr, 3 + k2, (f"{it['dWr'] * 100:+.0f}%p / {it['dT'] * 100:+.0f}%t" if it else '-'))
        for k2 in range(len(keys)): S.column_dimensions[L(3 + k2)].width = 16

# =============== 캠페인 시뮬 (첫 플레이) ===============
CAMP = J('campaign.json') if os.path.exists(os.path.join(HERE, 'campaign.json')) else None
if CAMP:
    K_ = sheet('캠페인 시뮬 (첫 플레이)', '첫 플레이 시뮬레이션: 월드 0 → 6-6 순서대로 진행 (실패 시 재도전, 번 꿈조각은 바로 강화)', '봇이 12번 처음부터 끝까지 진행한 평균. 강화는 번 즉시 구매(가격·보상·난이도 모두 실제 게임 값). 재도전·파밍으로 쌓인 꿈조각 포함.')
    header(K_, 4, ['라운드', '1회차 승률', '평균 시도 횟수', '1회차 승리 시간(초)', '라운드 총 수입(재도전 포함)', '누적 수입', '시작 시 강화: 베리 합(0~30)', '시작 시 강화: 친구 합(0~35)', '강화 합계(0~65)', '1회차 별 평균'])
    cum = 0
    for i, x in enumerate(CAMP):
        r = 5 + i; cum += x['coins']
        put(K_, r, 1, '꿈의 입구' if x['w'] == 0 else f"{x['w']}-{x['r'] + 1}", font=f_b); put(K_, r, 2, x['p1'], '0%'); put(K_, r, 3, x['att'], '0.00'); put(K_, r, 4, x['t'], '0')
        put(K_, r, 5, x['coins'], '#,##0'); put(K_, r, 6, cum, '#,##0'); put(K_, r, 7, x['berry'], '0.0'); put(K_, r, 8, x['unit'], '0.0'); put(K_, r, 9, x['lv'], '0.0'); put(K_, r, 10, x['stars'], '0.0')
    widths(K_, [10, 12, 14, 18, 22, 14, 20, 20, 14, 12]); K_.freeze_panes = 'B5'

# =============== 규칙 ===============
Ru = sheet('규칙 (웨이브·가호)', '웨이브 / 악몽의 가호 / 스폰 규칙')
header(Ru, 3, ['구분', '이름', '내용'])
rules = [
 ('웨이브', '웨이브 주기', f"첫 웨이브 {CFG['WAVE']['first']}초, 이후 약 {CFG['WAVE']['every']}초마다. 배너 \"적들이 몰려와요!\""),
 ('웨이브', '웨이브 지속', f"{CFG['WAVE']['dur']}초 동안 스폰 간격 ×{CFG['WAVE']['rush']} (최소 {CFG['SPAWN']['waveMin']}초). 보스 라운드는 ×{CFG['WAVE']['rush'] * 1.5:.2f}. 강한 적 비중 +15% 가산"),
 ('웨이브', '웨이브 직후', f"{CFG['WAVE']['calm']}초간 스폰 간격 ×{CFG['WAVE']['breath']} (숨 돌리기)"),
 ('스폰', '강한 적 비중', '적을 체력×공격력 기준 약함/보통/강함 3등급으로 나눔. 라운드가 진행될수록(약 170초, 보스전 150초) 약함 ×1.7→×0.6, 보통 ×0.75→×1.25, 강함 ×0.12→×2.0'),
 ('스폰', '보스 라운드', '시작 4초 후 보스 1회 등장. 일반 적은 간격 ×1.5. 월드 6: 6-1~6-5 그림자 보스, 6-6 그림자 베리'),
 ('스폰', '정예', '월드 4번째 라운드부터, 전구 체력 50% 이하일 때 1회 (보스전은 보스 체력 50%에서)'),
 ('보상', '시간 보상', f"목표 시간(라운드별) 이내 클리어 시 월드별 최대치, 목표의 {CFG['PAR_LIMIT']}배를 넘기면 0, 사이는 직선 감소. 보스전은 보스를 쓰러뜨린 시점 기준"),
 ('보상', '별 3개 조건', '① 클리어 ② 근령이 체력 100% 보존 ③ 목표 시간 이내 클리어 — 달성한 개수만큼 별'),
 ('보상', '첫 클리어 보너스', f"처음 클리어할 때 1회 {CFG['FIRST_CLEAR']}꿈조각 (시간 보상과 별개)"),
]
for w, rl in RULES.items():
    n = rl['nm']; rules.append(('악몽의 가호', f"월드 {w} · {n['name']}", f"{n['desc']} / 주기 {n['every']}초(발동 중에는 타이머 정지), 지속 {n['dur']}초, 적용 라운드(0부터) {n['rounds']}"))
for i, (a, b, c) in enumerate(rules):
    r = 4 + i; put(Ru, r, 1, a, font=f_b); put(Ru, r, 2, b, al=lft); put(Ru, r, 3, c, al=lft)
widths(Ru, [14, 28, 120])

# =============== 패치 노트 ===============
N = sheet('패치 노트', '밸런스 패치 내역 (패치 전 → 후)', '변경이 있는 항목만 정리. 빨강 = 상향(수치 증가), 파랑 = 하향.')
header(N, 3, ['구분', '항목', '패치 전', '패치 후', '변화', '비고'])
nr = [4]
def note(cat, name, a, b, memo=''):
    r = nr[0]
    put(N, r, 1, cat, font=f_b); put(N, r, 2, name, al=lft); put(N, r, 3, a, al=lft, fill=fill_sim); put(N, r, 4, b, al=lft)
    ch = ''; fnt = f_norm
    try:
        fa, fb = float(a), float(b)
        if fa != fb:
            ch = f'{(fb - fa) / fa * 100:+.0f}%' if fa else '신규'; fnt = f_up if fb > fa else f_dn
    except Exception:
        if str(a) != str(b): ch = '변경'
    put(N, r, 5, ch, font=fnt); put(N, r, 6, memo, al=lft); nr[0] += 1
for u in UNITS:
    o = OU[u['id']]
    for k, lab in (('cost', '소환 비용'), ('cd', '쿨다운'), ('hp', '체력'), ('atk', '공격력')):
        if o[k] != u[k]: note('꿈 친구', f"{u['name']} {lab}", o[k], u[k])
oc = {'hp': 20, 'melee': 0.18, 'ranged': 0.18, 'aspd': 0.10, 'energy': 0.25}
for k, lab in (('hp', '베리 체력 강화(레벨당 +)'), ('melee', '근접 무기 강화(레벨당 +비율)'), ('ranged', '원거리 무기 강화(레벨당 +비율)'), ('aspd', '공격 속도 강화(레벨당 +비율)'), ('energy', '꿈 에너지 강화(레벨당 +)')):
    if oc[k] != CFG['UP'][k]: note('베리 강화', lab, oc[k], CFG['UP'][k])
for k, v in CFG['PRICE_MUL'].items():
    if abs(v - 1) > 1e-9: note('강화 가격', f"{ {**{a: b for a, b, _ in items} }.get(k, k) } 가격 배율", 1.0, v, '가격표 × 배율')
for w in range(7):
    oh = [1.1, 1.45, 1.75, 2.05, 2.35, 2.65, 2.95][w]; oa = [1, 1.15, 1.3, 1.45, 1.6, 1.75, 1.9][w]
    if abs(oh - CFG['WORLD_HP'][w]) > 1e-6: note('월드 배율', f'월드 {w} 적 체력 배율', oh, CFG['WORLD_HP'][w])
    if abs(oa - CFG['WORLD_ATK'][w]) > 1e-6: note('월드 배율', f'월드 {w} 적 공격력 배율', oa, CFG['WORLD_ATK'][w])
    if CFG['WORLD_REWARD'][w] != 1: note('월드 배율', f'월드 {w} 처치 보상 배율', 1, CFG['WORLD_REWARD'][w])
for e in ENEMIES:
    o = oe.get(e['id'])
    if not o or not e.get('impl') or e['kind'] != 'boss': continue
    for k, lab in (('hp', '체력'), ('atk', '공격력')):
        if o[k] != e[k]: note('보스', f"{e['name']} {lab} (도감)", o[k], e[k])
    for sk, sl in (('slam', '내려찍기 주기'), ('summon', '소환 주기'), ('bombs', '폭탄 주기')):
        if e.get(sk) and o.get(sk) and o[sk]['every'] != e[sk]['every']: note('보스', f"{e['name']} {sl}(초)", o[sk]['every'], e[sk]['every'])
for e in ENEMIES:
    o = oe.get(e['id'])
    if not o or not e.get('impl') or e['kind'] == 'boss': continue
    if (o['hp'], o['atk'], o['reward']) != (e['hp'], e['atk'], e['reward']):
        note('적 (도감 수치)', e['name'], f"{o['hp']} / {o['atk']} / {o['reward']}", f"{e['hp']} / {e['atk']} / {e['reward']}", '체력 / 공격력 / 처치 보상' + (' · 범용 적은 월드 1 기준값' if e['kind'] == 'generic' else ''))
oi = {'base': 900, 'perWorld': 150, 'perRound': 150}
for k, lab in (('base', '전구 체력 기본'), ('perWorld', '전구 체력 월드당'), ('perRound', '전구 체력 라운드당')):
    if oi[k] != CFG['ICE'][k]: note('라운드', lab, oi[k], CFG['ICE'][k])
oldpar = [[45]] + [[round((70 + 8 * r + 6 * w) * (1.6 if (r == 5 or w == 6) else 1)) for r in range(6)] for w in range(1, 7)]
for w in range(7):
    for ri in range(len(oldpar[w])):
        if oldpar[w][ri] != CFG['PAR'][w][ri]: note('목표 시간', f"{'튜토리얼' if w == 0 else f'{w}-{ri + 1}'} 목표 시간(초)", oldpar[w][ri], CFG['PAR'][w][ri])
for w in range(7):
    ocm = 30 + 30 * w
    if ocm != CFG['CLEAR_MAX'][w]: note('보상', f'월드 {w} 시간 보상 최대', ocm, CFG['CLEAR_MAX'][w])
if CFG['FIRST_CLEAR'] != 70: note('보상', '첫 클리어 보너스', 70, CFG['FIRST_CLEAR'])
orate = OLD['WORLD_RATE']
for w in range(1, 7):
    for ri in range(6):
        a = (orate.get(str(w)) or [1] * 6)[ri]; b = (WR.get(str(w)) or [1] * 6)[ri]
        if abs(a - b) > 1e-9: note('라운드', f'{w}-{ri + 1} 스폰 간격 배율', a, b, '작을수록 적이 빨리 나옴')
widths(N, [12, 42, 16, 16, 10, 34]); N.freeze_panes = 'A4'

# =============== 안내 ===============
I = wb.create_sheet('안내', 0); I.sheet_view.showGridLines = False
I['A1'] = '이상한 나라의 근령이 2 — 밸런스 데이터 (밸런스 패치 반영)'; I['A1'].font = f_t
lines = ['생성: 게임 코드(js/config.js, data.js) 기준 · 시뮬레이션 도구: tools/ (node tools/calib.js 등)', '',
 '시트 구성',
 '  패치 노트 — 이번 밸런스 패치의 변경 전/후',
 '  기준값 — CFG 상수 (노란 칸 입력값 → 다른 시트 수식이 참조)',
 '  월드 배율 — 월드별 적 체력/공격력/처치 보상 배율, 시간 보상 최대',
 '  업그레이드 비용 — 가격표 × 항목별 배율, 최대까지 총비용',
 '  베리 강화 효과 / 꿈 친구 (아군) / 적 스탯 / 범용 적 월드 보정',
 '  라운드 구성 — 전구 체력, 스폰 간격(라운드 배율), 목표 시간, 보상',
 '  경제 (기대 수입) — 라운드별 기대 꿈조각과 기준 강화 비용 비교',
 '  캠페인 시뮬 (첫 플레이) — 처음부터 끝까지 진행했을 때의 승률·재도전·강화 속도',
 '  시뮬레이션 결과 — 기준 상태 승률·시간·별 비율, 강화 항목 한계 가치',
 '  규칙 (웨이브·가호)', '',
 '주의',
 '  · 엑셀에서 수치를 바꿔도 게임에는 자동 반영되지 않습니다 (js/config.js · data.js 수정 필요).',
 '  · 회색 칸 = 패치 전 값 또는 시뮬레이션 측정값(정적), 노란 칸 = 입력값, 나머지는 수식.',
 '  · 시뮬레이션은 "평균 실력의 봇" 기준이므로 실제 플레이 후 조정이 필요합니다.']
for i, t in enumerate(lines):
    c = I.cell(row=3 + i, column=1, value=t); c.font = f_b if t in ('시트 구성', '주의') else f_norm
I.column_dimensions['A'].width = 110

# 시트 순서 정리
order = ['안내', '패치 노트', '기준값', '월드 배율', '업그레이드 비용', '베리 강화 효과', '꿈 친구 (아군)', '적 스탯', '범용 적 월드 보정', '라운드 구성', '경제 (기대 수입)', '캠페인 시뮬 (첫 플레이)', '시뮬레이션 결과', '규칙 (웨이브·가호)']
wb._sheets = [wb[n] for n in order if n in wb.sheetnames]
for ws in wb.worksheets:
    for row in ws.iter_rows():
        for c in row:
            if c.font is None or c.font.name != F:
                c.font = Font(name=F, size=(c.font.size if c.font else 10), bold=(c.font.bold if c.font else False), color=(c.font.color if c.font else None), italic=(c.font.italic if c.font else False))
wb.calculation.fullCalcOnLoad = True
wb.save(OUT); print('saved', OUT)
