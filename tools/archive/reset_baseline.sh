#!/bin/sh
# 게임 파일을 "밸런스 패치 전 + 리팩터링(수치 CFG화)" 기준선으로 되돌린다. (calib/finalize 는 이 기준선 위에 패치를 얹어 계산하므로, apply.py 를 다시 돌리기 전에 필요)
# 주의: HEAD 는 밸런스 패치 이전 커밋이어야 한다. 패치를 커밋한 뒤에는 쓰지 말 것.
cd "$(dirname "$0")/.."
git checkout HEAD -- js/battle.js js/config.js js/data.js js/screens.js js/state.js
python tools/refactor1.py && python tools/post_refactor.py
