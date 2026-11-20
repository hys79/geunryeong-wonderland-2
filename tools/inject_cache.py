"""엑셀의 수식 셀에 계산된 값(캐시)을 넣는다. (openpyxl 은 수식만 쓰고 값은 쓰지 않아, 미리보기 프로그램에서는 빈 칸으로 보이기 때문)
python tools/inject_cache.py balance_data.xlsx   — formulas 패키지로 계산한 값을 XML 에 직접 기록 (엑셀로 열면 어차피 자동 재계산됨)"""
import os, re, sys, shutil, tempfile, zipfile
import formulas
from openpyxl import load_workbook

xlsx = sys.argv[1]
tmpdir = tempfile.mkdtemp()
xl = formulas.ExcelModel().loads(xlsx).finish()
xl.calculate()
xl.write(dirpath=tmpdir)
computed = os.path.join(tmpdir, os.listdir(tmpdir)[0])
wv = load_workbook(computed, data_only=True)
names = {s.upper(): s for s in wv.sheetnames}
order = load_workbook(xlsx).sheetnames

out = xlsx + '.tmp'
zin = zipfile.ZipFile(xlsx)
zout = zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED)
n_set = n_skip = 0
for item in zin.infolist():
    data = zin.read(item.filename)
    m = re.match(r'xl/worksheets/sheet(\d+)\.xml$', item.filename)
    if m:
        title = order[int(m.group(1)) - 1]
        ws = wv[names[title.upper()]]
        def rep(mm):
            global n_set, n_skip
            attrs, f = mm.group(1), mm.group(2)
            coord = re.search(r'r="([A-Z]+\d+)"', attrs).group(1)
            v = ws[coord].value
            if v is None:
                n_skip += 1
                return mm.group(0)
            n_set += 1
            if isinstance(v, bool):
                return '<c %s t="b"><f>%s</f><v>%d</v></c>' % (attrs, f, int(v))
            if isinstance(v, (int, float)):
                return '<c %s><f>%s</f><v>%s</v></c>' % (attrs, f, repr(v))
            s = str(v).replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')
            a2 = attrs if ' t="' in attrs else attrs + ' t="str"'
            return '<c %s><f>%s</f><v>%s</v></c>' % (a2, f, s)
        x = data.decode('utf-8')
        x = re.sub(r'<c ([^>]*)><f>([^<]*)</f><v ?/></c>', rep, x)
        data = x.encode('utf-8')
    zout.writestr(item, data)
zout.close(); zin.close()
shutil.move(out, xlsx)
shutil.rmtree(tmpdir, ignore_errors=True)
print('캐시 값 기록: %d셀 (건너뜀 %d)' % (n_set, n_skip))
