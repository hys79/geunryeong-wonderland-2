"""balance_data.xlsx 생성.  사용: node tools/dump.js && python tools/mkbook.py && python tools/inject_cache.py balance_data.xlsx
게임 데이터(dump.json)를 읽어 수식이 들어간 엑셀을 만든다. 파란 글자 = 게임 설정값(입력), 검정 글자 = 수식(결과).
수치를 바꾸려면 js/config.js · js/data.js 를 고치고 이 과정을 다시 실행한다. (엑셀을 고쳐도 게임에는 반영되지 않는다)"""
import json, os, sys
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter as L

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
D = json.load(open(os.path.join(ROOT, 'tools', 'dump.json'), encoding='utf-8'))
C = D['CFG']; WORLDS = D['WORLDS']; UNITS = D['UNITS']; ENEMIES = D['ENEMIES']

FN = 'Arial'
f_norm = Font(name=FN, size=10); f_bold = Font(name=FN, size=10, bold=True)
f_in = Font(name=FN, size=10, color='0000FF'); f_head = Font(name=FN, size=10, bold=True, color='FFFFFF')
f_title = Font(name=FN, size=14, bold=True); f_note = Font(name=FN, size=9, color='666666')
fill_head = PatternFill('solid', fgColor='1F5560'); fill_sub = PatternFill('solid', fgColor='E8F0EE')
fill_key = PatternFill('solid', fgColor='FFF4C2')
thin = Side(style='thin', color='CCCCCC'); box = Border(left=thin, right=thin, top=thin, bottom=thin)

wb = Workbook(); wb.remove(wb.active)
def sheet(name, widths):
    ws = wb.create_sheet(name)
    for i, w in enumerate(widths, 1): ws.column_dimensions[L(i)].width = w
    ws.sheet_view.showGridLines = False
    return ws
def put(ws, r, c, v, font=f_norm, fmt=None, fill=None, al=None, border=True):
    cell = ws.cell(r, c, v); cell.font = font
    if fmt: cell.number_format = fmt
    if fill: cell.fill = fill
    cell.alignment = al or Alignment(vertical='center', wrap_text=isinstance(v, str) and len(str(v)) > 40)
    if border: cell.border = box
    return cell
def head(ws, r, labels, c0=1):
    for i, t in enumerate(labels):
        put(ws, r, c0 + i, t, f_head, fill=fill_head, al=Alignment(horizontal='center', vertical='center', wrap_text=True))
def title(ws, t, sub=None):
    ws.cell(1, 1, t).font = f_title
    if sub: ws.cell(2, 1, sub).font = f_note

# ============================================================ 안내
ws = sheet('안내', [26, 100]); title(ws, '이상한 나라의 근령이 2 — 밸런스 수치표', '게임 코드의 현재 값을 그대로 옮긴 표예요. 수식으로 레벨별·월드별 결과를 계산합니다.')
rows = [
 ('파란 글자', '게임 설정값(js/config.js · js/data.js 에서 읽어 온 입력값). 이 엑셀에서 바꿔도 게임에는 반영되지 않아요.'),
 ('검정 글자', '수식 결과. 기준값 시트의 값을 바꾸면 자동으로 다시 계산돼요 (미리보기: 엑셀로 열면 재계산).'),
 ('갱신 방법', '게임 수치를 고친 뒤  node tools/dump.js → python tools/mkbook.py → python tools/inject_cache.py balance_data.xlsx  순서로 실행.'),
 ('시트 구성', '기준값 · 월드 배율 · 업그레이드 비용 · 베리 강화 효과 · 꿈 친구 · 적 스탯 · 보상·목표 시간 · 스폰 · 라운드 구성 · 악몽의 가호 · 패치 노트'),
 ('주의', '시뮬레이션 봇은 충격파(얼음·보스 체력 25%) 이후 보스 라운드를 깨지 못해 자동 밸런스 검증 결과는 더 이상 싣지 않아요. 수치는 직접 플레이한 느낌으로 조정하세요.'),
]
for i, (a, b) in enumerate(rows, 4):
    put(ws, i, 1, a, f_bold, fill=fill_sub); put(ws, i, 2, b, al=Alignment(wrap_text=True, vertical='center')); ws.row_dimensions[i].height = 32

# ============================================================ 기준값
ws = sheet('기준값', [34, 14, 70]); title(ws, '기준값 (게임 설정)', 'js/config.js 의 값. 다른 시트의 수식이 이 값을 참조해요.')
REF = {}   # 이름 → 'ʼ기준값ʼ!$B$n'
r = 4
def sect(name):
    global r
    put(ws, r, 1, name, f_bold, fill=fill_sub); put(ws, r, 2, '', fill=fill_sub); put(ws, r, 3, '', fill=fill_sub); r += 1
def val(key, label, v, note='', fmt=None):
    global r
    put(ws, r, 1, label); put(ws, r, 2, v, f_in, fmt=fmt, al=Alignment(horizontal='right')); put(ws, r, 3, note, f_note)
    REF[key] = "'기준값'!$B$%d" % r; r += 1
head(ws, 3, ['항목', '값', '설명'])
sect('맵 · 시점')
val('LANE', '라운드 길이(px)', C['LANE_LEN'], '예전 480 → 336 → 400')
val('BOSS_HP_MUL', '보스 체력 배율', C['BOSS_HP_MUL'], '보스 체력에 곱함. 보스 라운드 목표 시간 = 0.045 × 보스 체력 + 20')
val('ENEMY_HP_MUL', '적 체력 추가 배율 (보스 제외)', C['ENEMY_HP_MUL'], '일반·월드 특수·미니 보스 체력에 곱함. 보스는 목표 시간 공식과 묶여 제외')
val('ENEMY_SPEED', '적 이동 속도 배율', C['ENEMY_SPEED'], '맵 길이에 맞춰 줄여 침대까지 걸리는 시간 유지. 적 데이터의 이동 속도에 미리 곱함')
val('CAM', '기본 시점에서 베리의 화면 위치', C['CAM_BERRY'], '0.5 = 중앙, 작을수록 왼쪽(앞이 더 보임)')
sect('베리')
val('BERRY_HP', '베리 기본 체력', C['BERRY_HP'])
val('BERRY_MELEE', '기본 근접 공격력', C['BERRY_MELEE']); val('BERRY_RANGED', '기본 원거리 공격력', C['BERRY_RANGED'])
val('BERRY_INT', '기본 공격 간격(초)', C['BERRY_INT']); val('BERRY_RANGE', '원거리 사거리(px)', C['BERRY_RANGE'], '업그레이드로 늘어나지 않는 고정값')
val('BERRY_SPEED', '이동 속도', C['BERRY_SPEED']); val('BERRY_REGEN', '베리 체력 재생 기본(최대 체력 비율/초)', C['BERRY_REGEN']); val('UP_regen', '체력 강화 1레벨당 재생 +(비율/초)', C['UP']['regen']); val('ENERGY_RATE', '꿈 에너지 기본 생성량(초당)', C['ENERGY_RATE']); val('ENERGY_MAX', '꿈 에너지 최대', C['ENERGY_MAX'])
sect('베리 강화 (레벨당 증가)')
val('UP_hp', '체력 +', C['UP']['hp']); val('UP_weapon', '무기(근접·원거리 공격력) +비율', C['UP']['weapon'], '관통 수 = 레벨 − 1'); val('UP_aspd', '공격 속도 +비율', C['UP']['aspd']); val('UP_energy', '꿈 에너지 +(초당)', C['UP']['energy'])
sect('베리 스킬 (우클릭 휠윈드)')
S = C['SKILL']
val('SK_cd', '기본 쿨다운(초)', S['cd']); val('SK_cdLv', '레벨당 쿨다운 감소(초)', S['cdLv'])
val('SK_dmg', '한 번 타격 피해 배율 (× 근접 공격력)', S['dmg']); val('SK_dmgLv', '레벨당 피해 증가 비율', S['dmgLv'])
val('SK_radius', '타격 범위(px, 고정)', S['radius']); val('SK_reach', '사용 가능 거리(px, 베리 기준 좌우)', S['reach'])
val('SK_ticks', '회전 중 타격 횟수', S['ticks']); val('SK_spinT', '회전 시간(초)', S['spinT']); val('SK_dash', '달리는 속도', S['dashSpd'])
sect('꿈 친구')
val('UNIT_LV_STAT', '레벨당 체력·공격력 증가율', C['UNIT_LV_STAT']); val('UNIT_LV_CD', '레벨당 소환 쿨다운 감소율', C['UNIT_LV_CD'])
val('LIFE_LV', '레벨당 수명 증가율', C['LIFE_LV']); val('LIFE_WARN', '수명 점멸 시작(남은 초)', C['LIFE_WARN']); val('LIFE_FADE', '사라지는 시간(초)', C['LIFE_FADE'])
val('ALLY_KB', '아군 피격 시 최소 넉백', C['ALLY_KB'])
sect('충격파 (얼음·보스 체력 25%에서 1회)')
val('SH_pct', '아군 최대 체력 비례 피해', C['SHOCK']['pct']); val('SH_stun', '기절(초)', C['SHOCK']['stun']); val('SH_kb', '넉백 세기', C['SHOCK']['kb']); val('SH_wind', '예고 시간(초)', C['SHOCK']['windup'])
sect('적 스폰')
P = C['SPAWN']
val('SP_base', '기본 간격(초)', P['base']); val('SP_round', '라운드당 감소(초)', P['perRound']); val('SP_world', '월드당 감소(초)', P['perWorld'])
val('SP_tut', '튜토리얼 간격(초)', P['tutorial']); val('SP_boss', '보스 라운드 간격 배율', P['boss']); val('SP_min', '최소 간격(초)', P['min'])
val('SP_wmin', '웨이브 중 최소 간격(초)', P['waveMin']); val('SP_prot', '스폰 직후 무적(초)', P['protect'])
sect('보상')
RW = C['REWARD']
val('RW_base', '처치 보상 상수', RW['base'], '보상 = 상수 × 스테이지 번호 × 종류 배율 (소수 그대로 누적, 합계만 반올림)')
val('RW_normal', '일반·월드 특수 배율', RW['normal']); val('RW_elite', '미니 보스 배율', RW['elite']); val('RW_boss', '보스 배율', RW['boss'])
KD = C['KILL_DECAY']
val('KD_from', '처치 보상 감소 시작 (목표 시간 ×)', KD['from']); val('KD_to', '처치 보상이 최저가 되는 시점 (목표 시간 ×)', KD['to']); val('KD_min', '처치 보상 최저 배율', KD['min'], '시작~최저 시점 사이는 직선 감소')
val('FIRST', '첫 클리어 보너스', C['FIRST_CLEAR']); val('PAR_LIMIT', '시간 보상 0이 되는 배수 (목표 시간 ×)', C['PAR_LIMIT'])
sect('전구 얼음 체력')
I = C['ICE']
val('ICE_base', '기본', I['base']); val('ICE_world', '월드당', I['perWorld']); val('ICE_round', '라운드당', I['perRound']); val('ICE_boss', '보스 라운드 배율', I['boss']); val('ICE_tut', '튜토리얼 배율', I['tutorial'])
sect('월드 6 · 악몽 챌린지 추가 배율')
val('DARK_HP', '월드 6 졸개 체력', C['DARK_HP']); val('DARK_ATK', '월드 6 졸개 공격력', C['DARK_ATK'])
CH = C['CHALLENGE']
val('CH_mob_hp', '챌린지 일반 적 체력', CH['mob']['hp']); val('CH_mob_atk', '챌린지 일반 적 공격력', CH['mob']['atk'])
val('CH_el_hp', '챌린지 미니 보스 체력', CH['elite']['hp']); val('CH_el_atk', '챌린지 미니 보스 공격력', CH['elite']['atk'])
val('CH_bo_hp', '챌린지 보스 체력', CH['boss']['hp']); val('CH_bo_atk', '챌린지 보스 공격력', CH['boss']['atk'])
val('CH_nm', '챌린지 가호 주기(초)', CH['nmEvery'])

# ============================================================ 월드 배율
ws = sheet('월드 배율', [10, 18, 12, 12, 12, 12, 12, 12, 12, 12]); title(ws, '월드별 배율 · 전구 얼음 체력', '월드 특수·미니 보스·보스는 데이터에 이미 곱해져 있고, 범용 적만 월드 1 기준에서 (해당 월드 ÷ 월드 1)만큼 런타임 보정돼요.')
head(ws, 4, ['월드', '이름', '적 체력 배율', '적 공격력 배율', '범용 적 체력 보정', '범용 적 공격 보정'])
for w, W in enumerate(WORLDS):
    rr = 5 + w
    put(ws, rr, 1, w); put(ws, rr, 2, W['name'])
    put(ws, rr, 3, C['WORLD_HP'][w], f_in, '0.00'); put(ws, rr, 4, C['WORLD_ATK'][w], f_in, '0.00')
    put(ws, rr, 5, f'=C{rr}/$C$6', fmt='0.00'); put(ws, rr, 6, f'=D{rr}/$D$6', fmt='0.00')
WROW = {w: 5 + w for w in range(len(WORLDS))}
r0 = 5 + len(WORLDS) + 2
ws.cell(r0 - 1, 1, '전구 얼음 체력 (라운드 1~6, 보스 라운드는 ×배율)').font = f_bold
head(ws, r0, ['월드'] + [f'{i}라운드' for i in range(1, 7)])
for w, W in enumerate(WORLDS):
    rr = r0 + 1 + w; put(ws, rr, 1, w)
    for k in range(W['rounds']):
        boss = (W['id'] >= 1 and (W['id'] == 6 or k == W['rounds'] - 1))
        f = f"=ROUND(({REF['ICE_base']}+{REF['ICE_world']}*$A{rr}+{REF['ICE_round']}*{k})*{REF['ICE_boss'] if boss else 1}*{REF['ICE_tut'] if w == 0 else 1},0)"
        put(ws, rr, 2 + k, f, fmt='#,##0')

# ============================================================ 업그레이드 비용
ws = sheet('업그레이드 비용', [18, 12, 12, 12, 12, 12, 12, 14]); title(ws, '업그레이드 비용', f"베리 {len(D['BERRY_UPS'])}종 + 꿈 친구 {len(UNITS)}종 = {len(D['BERRY_UPS'])+len(UNITS)}종이 모두 같은 가격표를 써요 (한 항목 Lv1 → Lv7 = 6단계).")
head(ws, 4, ['단계', '1→2', '2→3', '3→4', '4→5', '5→6', '6→7', '한 항목 합계'])
put(ws, 5, 1, '가격', f_bold)
for i, v in enumerate(C['PRICE']): put(ws, 5, 2 + i, v, f_in, '#,##0')
put(ws, 5, 8, '=SUM(B5:G5)', f_bold, '#,##0')
put(ws, 7, 1, '강화 항목 수', f_bold); put(ws, 7, 2, 11, f_in)
put(ws, 8, 1, '전부 최대 비용', f_bold); put(ws, 8, 2, '=H5*B7', f_bold, '#,##0', fill_key)
ws.cell(10, 1, '베리: '+', '.join(u['name'] for u in D['BERRY_UPS'])+'  /  꿈 친구: 인형 병정 · 푹신 방패 · 양말 궁수 · 아이스팩 마법사 · 다람쥐 바드 · 핫팩 폭탄병 · 야광별 마법사').font = f_note
put(ws, 7, 2, len(D['BERRY_UPS']) + len(UNITS), f_in)

# ============================================================ 베리 강화 효과
ws = sheet('베리 강화 효과', [22] + [12] * 7 + [40]); title(ws, '베리 강화 효과 (Lv1 ~ Lv7)', '무기·스킬 피해는 같은 레벨일 때 값이에요 (스킬 피해는 근접 공격력에 비례).')
head(ws, 4, ['항목'] + [f'Lv{i}' if i < 7 else 'Lv MAX' for i in range(1, 8)] + ['식'])
def lv_row(rr, label, fn, fmt, note):
    put(ws, rr, 1, label, f_bold)
    for lv in range(1, 8): put(ws, rr, 1 + lv, fn(lv, L(1 + lv)), fmt=fmt)
    put(ws, rr, 9, note, f_note)
put(ws, 5, 1, '레벨', f_bold)
for lv in range(1, 8): put(ws, 5, 1 + lv, lv, f_in)
lv_row(6, '최대 체력', lambda lv, c: f"={REF['BERRY_HP']}+{REF['UP_hp']}*({c}$5-1)", '0', '기본 + 레벨당 +값')
lv_row(7, '근접 공격력', lambda lv, c: f"=ROUND({REF['BERRY_MELEE']}*(1+{REF['UP_weapon']}*({c}$5-1)),0)", '0', '기본 × (1 + 비율 × (레벨−1))')
lv_row(8, '원거리 공격력', lambda lv, c: f"=ROUND({REF['BERRY_RANGED']}*(1+{REF['UP_weapon']}*({c}$5-1)),0)", '0', '근접과 같은 비율')
lv_row(9, '원거리 관통(마리)', lambda lv, c: f"={c}$5-1", '0', '레벨 − 1')
lv_row(10, '공격 간격(초)', lambda lv, c: f"={REF['BERRY_INT']}/(1+{REF['UP_aspd']}*({c}$5-1))", '0.00', '기본 ÷ (1 + 비율 × (레벨−1))')
lv_row(11, '꿈 에너지(초당)', lambda lv, c: f"={REF['ENERGY_RATE']}+{REF['UP_energy']}*({c}$5-1)", '0.00', '기본 + 레벨당 +값')
lv_row(12, '스킬 쿨다운(초)', lambda lv, c: f"={REF['SK_cd']}-{REF['SK_cdLv']}*({c}$5-1)", '0.0', '기본 − 레벨당 감소')
lv_row(13, '스킬 한 번 피해', lambda lv, c: f"=MAX(1,ROUND({c}7*{REF['SK_dmg']}*(1+{REF['SK_dmgLv']}*({c}$5-1)),0))", '0', '근접 공격력 × 배율 × (1 + 증가 × (레벨−1))')
lv_row(15, '체력 재생(초당 HP)', lambda lv, c: f"={c}6*({REF['BERRY_REGEN']}+{REF['UP_regen']}*({c}$5-1))", '0.0', '최대 체력 × (기본 + 레벨당 +값 × (레벨−1))')
lv_row(14, '스킬 총 피해', lambda lv, c: f"={c}13*{REF['SK_ticks']}", '0', '한 번 피해 × 타격 횟수 (한 적이 전부 맞을 때)')
put(ws, 16, 1, '업그레이드 가격', f_bold)
for lv in range(1, 7): put(ws, 16, 1 + lv, f"='업그레이드 비용'!{L(1 + lv)}5", fmt='#,##0')
put(ws, 16, 8, '', border=False); put(ws, 16, 9, '이 레벨에서 다음 레벨로 가는 비용', f_note)

# ============================================================ 꿈 친구
ws = sheet('꿈 친구', [18, 16, 7, 7, 7, 8, 8, 9, 9, 9] + [9] * 28); title(ws, '꿈 친구 7종', '레벨당 체력·공격력 +10%, 쿨다운 −5%, 수명 +5% (기준값 시트). 수명 0 = 없음(핫팩 폭탄병은 자폭).')
heads = ['이름', '역할', '해금\n월드', '비용', '체력', '공격력', '쿨다운\n(초)', '수명\n(초)', '사거리', '이동\n속도']
head(ws, 4, heads)
col = len(heads) + 1
groups = [('체력', col), ('공격력', col + 7), ('쿨다운(초)', col + 14), ('수명(초)', col + 21)]
for gname, g0 in groups:
    ws.merge_cells(start_row=3, start_column=g0, end_row=3, end_column=g0 + 6)
    put(ws, 3, g0, gname + ' Lv1~Lv MAX', f_bold, fill=fill_sub, al=Alignment(horizontal='center'))
    for k in range(7): put(ws, 4, g0 + k, f'Lv{k + 1}' if k < 6 else 'Lv MAX', f_head, fill=fill_head, al=Alignment(horizontal='center'))
for i, u in enumerate(UNITS):
    rr = 5 + i
    life = C['LIFESPAN'].get(u['id'], 0)
    put(ws, rr, 1, u['name'], f_bold); put(ws, rr, 2, u['role']); put(ws, rr, 3, u['unlock'], f_in); put(ws, rr, 4, u['cost'], f_in)
    put(ws, rr, 5, u['hp'], f_in); put(ws, rr, 6, u['atk'], f_in); put(ws, rr, 7, u['cd'], f_in, '0.0'); put(ws, rr, 8, life, f_in)
    put(ws, rr, 9, u['range'], f_in); put(ws, rr, 10, u['spd'], f_in)
    for k in range(7):
        lv = k + 1
        put(ws, rr, groups[0][1] + k, f"=ROUND($E{rr}*(1+{REF['UNIT_LV_STAT']}*{lv - 1}),0)", fmt='0')
        put(ws, rr, groups[1][1] + k, f"=ROUND($F{rr}*(1+{REF['UNIT_LV_STAT']}*{lv - 1}),0)", fmt='0')
        put(ws, rr, groups[2][1] + k, f"=$G{rr}*(1-{REF['UNIT_LV_CD']}*{lv - 1})", fmt='0.0')
        put(ws, rr, groups[3][1] + k, f"=$H{rr}*(1+{REF['LIFE_LV']}*{lv - 1})", fmt='0.0')
rr = 5 + len(UNITS) + 1
ws.cell(rr, 1, '특수 능력 (Lv4 해금)').font = f_bold
for i, u in enumerate(UNITS):
    put(ws, rr + 1 + i, 1, u['name'], f_bold); put(ws, rr + 1 + i, 2, u['lv4'], al=Alignment(wrap_text=False))
ws.freeze_panes = 'B5'

# ============================================================ 적 스탯
ws = sheet('적 스탯', [8, 16, 11, 7, 8, 8, 8, 8, 8, 10, 10, 10, 10, 8, 8, 40]); title(ws, '적 스탯 (월드 배율 적용 후)', '월드 특수·미니 보스·보스 = 자기 월드 배율, 범용 적 = 월드 1 기준(런타임에 월드별 추가 보정). 체력·공격력은 5 단위로 반올림(10 미만은 정수).')
head(ws, 4, ['id', '이름', '종류', '월드', '원본\n체력', '원본\n공격력', '원본\n이동', '사거리', '공격\n간격', '체력', '공격력', '이동 속도', '태그', '광역\n반경', '', '설명'])
KIND = {'generic': '범용', 'world': '월드 특수', 'elite': '미니 보스', 'boss': '보스'}
for i, e in enumerate(ENEMIES):
    rr = 5 + i; wr = WROW[1 if e['kind'] == 'generic' else e['world']]
    put(ws, rr, 1, e['id']); put(ws, rr, 2, e['name'], f_bold); put(ws, rr, 3, KIND[e['kind']]); put(ws, rr, 4, e['world'] if e['kind'] != 'generic' else '-')
    put(ws, rr, 5, e['rawHp'], f_in); put(ws, rr, 6, e['rawAtk'], f_in); put(ws, rr, 7, e['rawSpd'], f_in)
    put(ws, rr, 8, e['range'], f_in); put(ws, rr, 9, e['int'], f_in, '0.0')
    hp = f"'월드 배율'!$C${wr}*E{rr}" + (f"*{REF['BOSS_HP_MUL']}" if e['kind'] == 'boss' else f"*{REF['ENEMY_HP_MUL']}"); at = f"'월드 배율'!$D${wr}*F{rr}"
    put(ws, rr, 10, f"=IF({hp}<10,MAX(1,ROUND({hp},0)),ROUND({hp}/5,0)*5)", fmt='#,##0')
    put(ws, rr, 11, f"=IF({at}<10,MAX(1,ROUND({at},0)),ROUND({at}/5,0)*5)", fmt='#,##0')
    put(ws, rr, 12, f"=ROUND(G{rr}*{REF['ENEMY_SPEED']},1)", fmt='0.0')
    put(ws, rr, 13, e['rtype'] or ''); put(ws, rr, 14, e['aoe'] or '', f_in); put(ws, rr, 16, e['desc'], f_note, al=Alignment(wrap_text=False))
ws.freeze_panes = 'C5'

# ============================================================ 보상 · 목표 시간
ws = sheet('보상·목표 시간', [12, 10, 10, 10, 10, 10, 10, 12]); title(ws, '처치 보상 · 시간 보상 · 목표 시간', '처치 보상 = round(상수 × 스테이지 번호 × 종류 배율), 최소 1. 스테이지 번호 = (월드−1)×6 + 라운드 (튜토리얼 1, 악몽 챌린지 36 고정).')
head(ws, 4, ['월드', '시간 보상\n최대', '일반 적\n(1라운드)', '일반 적\n(6라운드)', '미니 보스\n(6라운드)', '보스\n(6라운드)'])
for w, W in enumerate(WORLDS):
    rr = 5 + w; put(ws, rr, 1, w); put(ws, rr, 2, C['CLEAR_MAX'][w], f_in, '#,##0')
    s1 = 1 if w == 0 else min(36, (w - 1) * 6 + 1); s6 = 1 if w == 0 else min(36, (w - 1) * 6 + W['rounds'])
    put(ws, rr, 3, f"=MAX(1,ROUND({REF['RW_base']}*{s1}*{REF['RW_normal']},0))", fmt='0')
    put(ws, rr, 4, f"=MAX(1,ROUND({REF['RW_base']}*{s6}*{REF['RW_normal']},0))", fmt='0')
    put(ws, rr, 5, f"=MAX(1,ROUND({REF['RW_base']}*{s6}*{REF['RW_elite']},0))", fmt='0')
    put(ws, rr, 6, f"=MAX(1,ROUND({REF['RW_base']}*{s6}*{REF['RW_boss']},0))", fmt='0')
r0 = 5 + len(WORLDS) + 2
ws.cell(r0 - 1, 1, '목표 시간(초) — 이 안에 클리어하면 ★3 · 시간 보상 최대. 목표의 3배를 넘기면 시간 보상 0').font = f_bold
head(ws, r0, ['월드'] + [f'{i}라운드' for i in range(1, 7)])
for w, W in enumerate(WORLDS):
    rr = r0 + 1 + w; put(ws, rr, 1, w)
    for k in range(W['rounds']): put(ws, rr, 2 + k, C['PAR'][w][k], f_in)
r1 = r0 + len(WORLDS) + 3
ws.cell(r1 - 1, 1, '보스 목표 시간 기준: 0.045 × 보스 체력 + 20초 (5초 단위 반올림)').font = f_bold
head(ws, r1, ['보스', '체력', '기준식', '설정값'])
bosses = [e for e in ENEMIES if e['kind'] == 'boss']
for i, e in enumerate(bosses):
    rr = r1 + 1 + i; er = 5 + ENEMIES.index(e)
    put(ws, rr, 1, e['name']); put(ws, rr, 2, f"='적 스탯'!J{er}", fmt='#,##0')
    put(ws, rr, 3, f"=ROUND((0.045*B{rr}+20)/5,0)*5", fmt='0')
    wi = e['world']; ri = (int(e['id'][1]) - 1) if e['id'][0] == 's' else (5 if e['id'] == 'b6' else 5)
    if e['id'] == 'b6': wi, ri = 6, 5
    elif e['id'][0] == 's': wi, ri = 6, int(e['id'][1]) - 1
    else: wi, ri = e['world'], 5
    put(ws, rr, 4, C['PAR'][wi][ri], f_in)

# ============================================================ 스폰
ws = sheet('스폰', [10, 12, 12, 12, 12, 12, 12, 12]); title(ws, '적 스폰 간격(초) 와 동시 상한', '간격 = max(최소, (기본 − 라운드당×라운드 − 월드당×월드) × 라운드 배율 × 보스 배율). 진행할수록 ramp(최대 −15%)가 더 붙어요.')
head(ws, 4, ['월드'] + [f'{i}라운드' for i in range(1, 7)])
for w, W in enumerate(WORLDS):
    rr = 5 + w; put(ws, rr, 1, w)
    rates = D['WORLD_RATE'].get(str(w)) or []
    for k in range(W['rounds']):
        rate = rates[k] if k < len(rates) else 1
        boss = (W['id'] >= 1 and (W['id'] == 6 or k == W['rounds'] - 1))
        base = REF['SP_tut'] if w == 0 else f"({REF['SP_base']}-{REF['SP_round']}*{k}-{REF['SP_world']}*{w})"
        put(ws, rr, 2 + k, f"=MAX({REF['SP_min']},{base}*{rate}*{REF['SP_boss'] if boss else 1})", fmt='0.00')
r0 = 5 + len(WORLDS) + 2
ws.cell(r0 - 1, 1, '라운드별 스폰 간격 배율(WORLD_RATE): 위 식에 곱해진 값').font = f_bold
head(ws, r0, ['월드'] + [f'{i}라운드' for i in range(1, 7)])
for w in range(1, 8):
    rr = r0 + w; put(ws, rr, 1, w)
    for k, v in enumerate(D['WORLD_RATE'].get(str(w), [])): put(ws, rr, 2 + k, v, f_in, '0.00')
r1 = r0 + 10
ws.cell(r1 - 1, 1, '일반·월드 특수 원거리 적 / 광역 적 동시 존재 상한').font = f_bold
head(ws, r1, ['월드', '원거리 적', '광역 적'])
for w in range(len(WORLDS)):
    rr = r1 + 1 + w; put(ws, rr, 1, w); put(ws, rr, 2, C['SPAWN_CAP']['ranged'][w], f_in); put(ws, rr, 3, C['SPAWN_CAP']['aoe'][w], f_in)

# ============================================================ 라운드 구성
ws = sheet('라운드 구성', [9, 100]); title(ws, '라운드별 적 구성 (id:가중치, ×N = 한 번에 나오는 수)', '라운드 첫 스폰은 항상 근접 태그의 적. 이후 가중치대로 뽑되, 라운드가 진행될수록 강한 적의 비중이 커져요.')
head(ws, 4, ['라운드', '구성'])
names = {e['id']: e['name'] for e in ENEMIES}
rr = 5
for w in sorted(int(k) for k in D['ROUND_POOLS']):
    for k, pool in enumerate(D['ROUND_POOLS'][str(w)]):
        put(ws, rr, 1, f'{w}-{k + 1}', f_bold)
        put(ws, rr, 2, ' · '.join(f"{names.get(p['id'], p['id'])}:{p['w']}" + (f"×{p['group']}" if p.get('group') else '') for p in pool), al=Alignment(wrap_text=False)); rr += 1
ws.cell(rr + 1, 1, '악몽 챌린지 7-2: 미니 보스 5종이 차례로 · 7-3: 보스 6종이 차례로').font = f_note
ws.cell(rr + 2, 1, '미니 보스 순서: ' + ' → '.join(names.get(i, i) for i in D['CH_ELITES'])).font = f_note
ws.cell(rr + 3, 1, '보스 순서: ' + ' → '.join(names.get(i, i) for i in D['CH_BOSSES'])).font = f_note

# ============================================================ 악몽의 가호
ws = sheet('악몽의 가호', [9, 18, 40, 10, 10, 18]); title(ws, '악몽의 가호', '월드 1~5의 3·5번째 라운드, 월드 6 전체, 악몽 챌린지 전체에서 발동. 월드 6·7은 월드 1~5의 가호를 무작위로 골라 그 월드의 지속 시간·효과를 그대로 써요.')
head(ws, 4, ['월드', '이름', '효과', '주기(초)', '지속(초)', '발동 라운드'])
for i, w in enumerate(sorted(D['WORLD_RULES'], key=lambda x: int(x))):
    v = D['WORLD_RULES'][w]; rr = 5 + i
    put(ws, rr, 1, int(w)); put(ws, rr, 2, v['name'], f_bold); put(ws, rr, 3, v['desc']); put(ws, rr, 4, v['every'], f_in); put(ws, rr, 5, v['dur'] or '-', f_in)
    put(ws, rr, 6, ','.join(str(x + 1) for x in v['rounds']))

# ============================================================ 패치 노트
ws = sheet('패치 노트', [24, 110]); title(ws, '최근 시스템 변경 요약')
notes = [
 ('베리 강화', '근접 무기·원거리 무기를 "무기" 하나로 통합(공격력 +20%/레벨, 관통 = 레벨−1). 스킬 업그레이드 추가. 총 5종.'),
 ('베리 스킬', '우클릭: 클릭한 방향(최대 ±64)으로 달려가 뼈다귀 휠윈드 5타(총 피해 = 근접 공격력 × 0.85 × 5) 후 복귀. 시전 중 무적. 쿨다운 15초(레벨당 −1초).'),
 ('충격파', '일반 라운드는 얼음 체력 25%, 보스 라운드는 보스 체력 25%에서 1회. 베리를 뺀 아군 최대 체력 20% 피해 + 기절 5초, 베리 포함 강한 넉백. 푹신 방패 Lv4는 스턴 면역.'),
 ('꿈 친구 수명', '소환한 친구는 일정 시간 뒤 사라짐(인형 병정 25 · 푹신 방패 50 · 나머지 35초, 핫팩 폭탄병 없음, 레벨당 +5%). 남은 시간 6초부터 점멸, 0.9초에 걸쳐 사라짐.'),
 ('적 구성', '광역 적 6종 추가(폭죽 요정 · 고슴도치 포수 · 모래폭풍 마법사 · 눈덩이 투석기 · 폭죽 광대 · 고철 박격포). 굴러 폭탄 타이어 → 고철 톱날병(연속 공격 가속). 솜귀 권사 → 솜털토끼 격투가. 정예 → 미니 보스.'),
 ('스폰 규칙', '첫 스폰은 근접 적 · 원거리/광역 적 동시 상한 · 스폰 직후 1초 무적 · 적은 전구 탑 앞에서 등장 · 베리는 탑을 지나갈 수 없음.'),
 ('맵', '라운드 길이 480 → 400. 적 이동 속도 ×0.79 (침대까지 걸리는 시간 유지). 기본 시점은 베리를 화면 40% 지점에 둠.'),
 ('보상', '처치 보상 = round(0.2 × 스테이지 번호 × 종류 배율). 미니 보스 ×4, 보스 ×15. 적마다 정한 보상값은 폐기.'),
 ('보스 · 미니 보스', '체력을 월드가 높을수록 커지게 재설정(보스 3400 → 5800, 월드 6 그림자 6300 ~ 7100, 그림자 베리 9000). 목표 시간은 0.045 × 체력 + 20초 기준.'),
 ('악몽 챌린지', '월드 6 클리어 후 등장. 7-1 모든 월드의 적 혼합 · 7-2 미니 보스 5종 순서대로 · 7-3 보스 6종 순서대로. 모든 가호가 14초마다 무작위 발동.'),
 ('연출', '스토리 컷신(프롤로그 · 월드 입장 · 꿈 친구 합류 · 월드 클리어 · 엔딩 · 챌린지) 21장면, 튜토리얼 6단계 안내, 효과음(스킬 · 충격파 · 폭발) · 컷신 대사 블립.'),
]
for i, (a, b) in enumerate(notes, 3):
    put(ws, i, 1, a, f_bold, fill=fill_sub); put(ws, i, 2, b, al=Alignment(wrap_text=True, vertical='center')); ws.row_dimensions[i].height = 30

out = os.path.join(ROOT, 'balance_data.xlsx')
wb.save(out); print('저장:', out, '/ 시트', len(wb.sheetnames))
