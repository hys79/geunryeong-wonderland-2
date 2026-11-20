"""refactor1.py 뒤에 적용하는 작은 수정 (보상 정수 반올림). reset_baseline.sh 가 호출."""
import os
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
p = os.path.join(ROOT, 'js', 'battle.js'); s = open(p, encoding='utf-8').read()
a = "hurt:0,reward:D.reward*rs,"
assert a in s
s = s.replace(a, "hurt:0,reward:Math.max(1,Math.round(D.reward*rs)),")
open(p, 'w', encoding='utf-8').write(s)
p = os.path.join(ROOT, 'js', 'data.js'); s = open(p, encoding='utf-8').read()
a = "e.reward=Math.round(e.rawReward*CFG.WORLD_REWARD[w]);"
assert a in s
s = s.replace(a, "e.reward=e.rawReward>0?Math.max(1,Math.round(e.rawReward*CFG.WORLD_REWARD[w])):0;")
open(p, 'w', encoding='utf-8').write(s)
print('post_refactor ok')
