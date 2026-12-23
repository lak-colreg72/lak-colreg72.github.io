# Kiểm tra IMO có sửa đổi COLREG mới không, ghi kết quả vào status.json.
# GitHub Actions chạy mỗi tuần. Chạy tay: python check_imo.py   (thử với PDF có sẵn: python check_imo.py file.pdf)
# Lỗi tải hoặc không đọc được mục COLREG → thoát với lỗi và KHÔNG ghi status.json, để app biết lần kiểm tra đã cũ.
import datetime, json, os, re, sys, urllib.request, zlib

URL = 'https://wwwcdn.imo.org/localresources/en/About/Conventions/StatusOfConventions/List%20of%20the%20Conventions%20and%20their%20amendments.pdf'
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'status.json')

# ---------- Đọc chữ trong PDF, không cần thư viện ngoài ----------
def stream(body):
    m = re.search(rb'stream\r?\n', body)
    if not m: return b''
    raw = body[m.end():body.rfind(b'endstream')]
    if b'/FlateDecode' in body[:m.start()]:
        try: return zlib.decompressobj().decompress(raw)
        except zlib.error: return b''
    return raw

def load(data):
    objs = {}
    for m in re.finditer(rb'(\d+)\s+\d+\s+obj\b', data):
        e = data.find(b'endobj', m.end())
        if e > 0: objs[int(m[1])] = data[m.end():e]
    for body in list(objs.values()):  # các object nén chung trong ObjStm
        if b'/ObjStm' not in body: continue
        st = stream(body); first = re.search(rb'/First\s+(\d+)', body)
        if not st or not first: continue
        first = int(first[1]); h = list(map(int, st[:first].split()))
        for i in range(0, len(h) - 1, 2):
            end = first + h[i + 3] if i + 3 < len(h) else len(st)
            objs.setdefault(h[i], st[first + h[i + 1]:end])
    return objs

def entry(objs, body, key):
    m = re.search(rb'/' + key + rb'\s*(\d+\s+0\s+R|<<.*?>>|\[.*?\])', body, re.S)
    if not m: return b''
    r = re.match(rb'(\d+)\s+0\s+R', m[1])
    return objs.get(int(r[1]), b'') if r else m[1]

def cmap(st):
    u = lambda h: bytes.fromhex(h.decode()).decode('utf-16-be', 'ignore')
    mp = {}
    for blk in re.findall(rb'beginbfchar(.*?)endbfchar', st, re.S):
        for a, b in re.findall(rb'<(\w+)>\s*<(\w+)>', blk): mp[int(a, 16)] = u(b)
    for blk in re.findall(rb'beginbfrange(.*?)endbfrange', st, re.S):
        for a, b, c in re.findall(rb'<(\w+)>\s*<(\w+)>\s*(<\w+>|\[[^\]]*\])', blk):
            lo, hi = int(a, 16), int(b, 16)
            if c[:1] == b'[':
                for i, h in enumerate(re.findall(rb'<(\w+)>', c)): mp[lo + i] = u(h)
            else:
                base = u(c[1:-1])
                for i in range(hi - lo + 1): mp[lo + i] = base[:-1] + chr(ord(base[-1]) + i) if base else ''
    return mp

ESC = {b'n': b'\n', b'r': b'\r', b't': b'\t', b'b': b'\b', b'f': b'\f'}
def unesc(s):
    return re.sub(rb'\\([0-7]{1,3}|.)', lambda m: bytes([int(m[1], 8) & 255]) if m[1][:1].isdigit() else ESC.get(m[1], m[1]), s, flags=re.S)

def page_text(objs, page, inherited):
    res = entry(objs, page, rb'Resources') or inherited
    fonts = {}
    for n, i in re.findall(rb'/([\w.+-]+)\s+(\d+)\s+0\s+R', entry(objs, res, rb'Font')):
        fb = objs.get(int(i), b'')
        fonts[n] = (cmap(stream(entry(objs, fb, rb'ToUnicode'))), 2 if b'/Type0' in fb else 1)
    m = re.search(rb'/Contents\s*(\[.*?\]|\d+\s+0\s+R)', page, re.S)
    data = b'\n'.join(stream(objs.get(int(i), b'')) for i in re.findall(rb'(\d+)\s+0\s+R', m[1] if m else b''))
    out, cur = [], ({}, 1)
    for t in re.finditer(rb'/([\w.+-]+)\s+[\d.]+\s+Tf|(\((?:\\.|[^\\)])*\)|<[0-9A-Fa-f\s]+>)|(T[dDm*]|ET)\b', data, re.S):
        if t[1]: cur = fonts.get(t[1], ({}, 1))
        elif t[2]:
            s = unesc(t[2][1:-1]) if t[2][:1] == b'(' else bytes.fromhex(re.sub(rb'\s', b'', t[2][1:-1]).decode().ljust(2, '0'))
            mp, w = cur
            codes = [int.from_bytes(s[i:i + w], 'big') for i in range(0, len(s), w)]
            out.append(''.join(mp.get(c, chr(c) if w == 1 else '') for c in codes))
        else: out.append(' ')
    return ''.join(out)

def pdf_text(data):
    objs = load(data)
    root = next(b for b in objs.values() if re.search(rb'/Type\s*/Catalog', b))
    out = []
    def walk(b, inh):
        if re.search(rb'/Type\s*/Pages', b):
            for k in re.findall(rb'(\d+)\s+0\s+R', entry(objs, b, rb'Kids')): walk(objs.get(int(k), b''), entry(objs, b, rb'Resources') or inh)
        else: out.append(page_text(objs, b, inh))
    walk(entry(objs, root, rb'Pages'), b'')
    return re.sub(r'\s+', ' ', ' '.join(out))

# ---------- Lấy mục COLREG ----------
def parse(text):
    a = text.find('(COLREG 1972)')
    b = text.find('(MARPOL)', a)
    if a < 0 or b < 0: raise ValueError('Không thấy mục COLREG trong danh mục IMO')
    rows = re.findall(r'(\d{4}) amendments.{0,40}?\(((?:A|MSC)\.\s*\d+\s*\(\s*\w+\s*\))\)\s*(\d{1,2} \w+ \d{4}|[^()]{0,60}?(?=\d{4} amendments|\())', text[a:b])
    am = [{'year': y, 'res': re.sub(r'\s', '', r), 'inForce': d.strip()} for y, r, d in rows]
    if len(am) != text[a:b].count(' amendments'): raise ValueError('Có dòng sửa đổi không đọc được: ' + text[a:b])
    if len(am) < 7: raise ValueError('Đọc được ít hơn 7 sửa đổi đã biết: ' + text[a:b])
    m = re.search(r'as at (\d{1,2}) (\w+) (\d{4})', text)
    day = datetime.datetime.strptime(' '.join(m.groups()), '%d %B %Y').date().isoformat() if m else ''
    return {'checkedAt': datetime.date.today().isoformat(), 'listDate': day, 'source': URL, 'amendments': am}

if __name__ == '__main__':
    if len(sys.argv) > 1: data = open(sys.argv[1], 'rb').read()
    else:
        req = urllib.request.Request(URL, headers={'User-Agent': 'Mozilla/5.0 (compatible; colreg-check)'})
        data = urllib.request.urlopen(req, timeout=60).read()
    st = parse(pdf_text(data))
    with open(OUT, 'w', encoding='utf-8', newline='\n') as f: json.dump(st, f, ensure_ascii=False, indent=2)
    print(json.dumps(st, ensure_ascii=False, indent=2))
