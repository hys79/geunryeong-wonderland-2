# tools — 밸런스 시뮬레이션 도구

게임 코드(`js/config.js · data.js · state.js · battle.js`)를 화면 없이 그대로 불러와 "봇"으로 라운드를 수천 번 돌려 보는 Node 도구입니다. (배포 시 이 폴더는 지워도 됩니다.)

## 구성
| 파일 | 역할 |
|-|-|
| `simcore.js` · `bot.js` | 게임 코드 로더 + 봇(소환·베리 이동·강화 구매) + 캠페인/승률 측정 |
| `pool.js` | worker_threads 병렬 실행 |
| `ref.js` | 기준 강화 상태: 라운드 진행에 따라 "그때쯤 갖고 있을 법한" 업그레이드 (65단계 중 N단계, 정책 순서) |
| `calib.js` | 난이도 자동 보정 (단계 I 얼음 / A 월드 배율 / B 라운드 스폰 / C·H·E 보스) → `calib_state.json` |
| `evalref.js` | 기준 상태에서 라운드별 승률·시간·별 분포 (`FINAL=1` 이면 패치 없이 게임 파일 그대로) |
| `value.js` · `price.js` | 강화 항목별 한계 가치 → 가격 배율 (`price_mul.json`) |
| `econ.js` | 꿈조각 경제: 킬 보상 배율·시간 보상 최대·첫 클리어·목표 시간(par)을 기준 강화 비용에 맞춰 풀이 |
| `finalize.js` → `apply.py` | 보정 결과를 `config.js`/`data.js` 에 기록 |
| `stamp.py` | **js 를 고친 뒤 푸시 전에 실행**: `index.html` 스크립트 주소에 해시를 붙여 브라우저 캐시 섞임 방지 |
| `campaign.js` | 처음부터 끝까지 진행(재도전·강화 구매 포함) 시뮬레이션 |
| `export.js` → `mk2.py` → `inject_cache.py` | 엑셀(`../balance_data.xlsx`) 생성 + 수식 계산값(캐시) 기록 |
| `archive/` | 이번 패치에 쓴 일회성 스크립트와 최종 보정값 기록 |

## 다시 보정하려면
1. 현재 게임 파일이 기준선입니다. `calib_state.json` 은 "변경 없음"(g=1, ice=1, 빈 rate/boss)이고 `unit_patch.js`·`econ_patch.js` 는 비어 있어야 합니다.
2. 바꾸고 싶은 수치를 `unit_patch.js` 에 코드로 적습니다(예: `CFG.UP.energy=0.18; UNITS[0].hp=60;`).
3. `NOECON=1 node calib.js B 6 64` 처럼 단계를 돌리고 `NOECON=1 node evalref.js 100` 으로 확인 (NOECON=1 은 보상·가격·목표 시간 보정 없이 측정).
4. `node econ.js` → `node finalize.js` → `python apply.py` 로 게임 파일에 반영.
5. **반영 직후 `calib_state.json` 을 변경 없음으로 되돌리고 `unit_patch.js`·`econ_patch.js` 를 비우세요.** (보정은 게임 파일 값에 배율을 곱하는 방식이라, 반영된 값 위에 다시 곱하면 이중 적용됩니다.)
6. `FINAL=1 node evalref.js 120` 과 `node campaign.js 16` 으로 검증, `node export.js && python mk2.py && python inject_cache.py ../balance_data.xlsx` 로 엑셀 갱신.

## 악몽 챌린지 (월드 7) 주의
월드 7(악몽 챌린지 7-1~7-3)은 시뮬레이션 보정 대상이 아니라 `CFG.CHALLENGE`(config.js)로 직접 조정한다. `apply.py` 는 CFG 밸런스 블록을 통째로 다시 쓰므로, 다시 돌리면 `CHALLENGE` 줄과 각 배열의 월드 7 칸(WORLD_HP/ATK/REWARD, CLEAR_MAX, PAR[7])이 사라진다 — 실행 후 복원할 것.

## 처치 보상 방식 변경
적마다 정해 둔 보상(`reward`)과 `CFG.WORLD_REWARD` 는 폐기했다. 이제 보상 = round(`CFG.REWARD.base` × 스테이지 번호 × 종류 배율(`normal`/`elite`/`boss`)) 이다 (`data.js` 의 `enemyReward`). `econ.js`·`apply.py`·`finalize.js` 의 WORLD_REWARD 처리는 더 이상 쓰이지 않으니 다시 돌리지 말 것 (캠페인 시뮬레이션 `campaign.js` 로 경제만 확인).

## 충격파 패치 이후 주의
얼음·보스 체력 25% 충격파(`CFG.SHOCK`), 베리 얼음탑 통과 불가, 무기 업그레이드 통합(`G.up.weapon`), 스폰 상향/보상 하향이 반영되었다. 시뮬레이션 봇은 충격파에 대응하지 못해 보스 라운드에서 정체하므로 수치는 사람이 직접 플레이한 결과로 조정할 것 (`ref.js` 의 기준 강화 단계는 항목 수 감소에 맞춰 Nmax=58).


## 엑셀 갱신 (최신)
`balance_data.xlsx` 는 `export.js`/`mk2.py` 대신 아래 순서로 만든다 (시뮬레이션 결과 없이 게임 코드의 값을 그대로 옮기고 수식으로 레벨별·월드별 결과를 계산).
```
node tools/dump.js                          # js/config.js · js/data.js → tools/dump.json
python tools/mkbook.py                      # dump.json → balance_data.xlsx (수식)
python tools/inject_cache.py balance_data.xlsx   # 수식 계산값 기록 (미리보기용)
```
옛 도구 중 `econ.js` · `apply.py` · `finalize.js` · `price.js` · `value.js` · `calib*.js` 는 현재 게임 구조(보상 공식, 무기 통합, 충격파 등)와 맞지 않아 쓰지 않는다.
