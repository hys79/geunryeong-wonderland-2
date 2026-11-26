"""배포 전에 실행: index.html 의 스크립트 주소에 파일 내용 해시(?v=...)를 붙인다.  python tools/stamp.py
휴대폰 브라우저가 예전 js 를 캐시에 둔 채 새 index.html 만 받아 두 버전이 섞이는 것을 막는다."""
import hashlib, os, re

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
INDEX = os.path.join(ROOT, 'index.html')


def stamp(m):
    with open(os.path.join(ROOT, m.group(1)), 'rb') as f:
        data = f.read().replace(b'\r\n', b'\n')   # 줄바꿈 방식이 달라도 같은 해시
    return 'src="%s?v=%s"' % (m.group(1), hashlib.sha1(data).hexdigest()[:8])


with open(INDEX, encoding='utf-8', newline='') as f:
    old = f.read()
new, n = re.subn(r'src="(js/[\w.-]+\.js)(?:\?v=\w+)?"', stamp, old)
if new != old:
    with open(INDEX, 'w', encoding='utf-8', newline='') as f:
        f.write(new)
print('스크립트 %d개, index.html %s' % (n, '갱신' if new != old else '변경 없음'))
