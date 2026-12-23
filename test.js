// Kiểm tra dữ liệu. Chạy: node test.js
const assert = require('assert');
const { PARTS, RULES } = require('./rules.js');
const { FIGS } = require('./figures.js');
const fs = require('fs');

// Đủ Rule 1–41 theo thứ tự và 4 Annex, Part nào cũng tồn tại
assert.deepStrictEqual(RULES.map(r => r.id), [...Array.from({ length: 41 }, (_, i) => String(i + 1)), 'A1', 'A2', 'A3', 'A4']);
const parts = new Set(PARTS.map(p => p[0]));
for (const r of RULES) {
  assert(parts.has(r.part), 'Part sai: ' + r.id);
  assert(r.t[0] && r.t[1], 'Thiếu tiêu đề: ' + r.id);
  let letter = '', roman = 0;
  const ROM = ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii'];
  for (const p of r.p) {
    assert(p.length === 4, 'Sai số cột: ' + r.id);
    assert(!!p[2] === !!p[3], `Thiếu bản dịch: ${r.id} ${p[1]}`);
    if (p[0] === 'h') letter = '';
    if (p[0] === 1) { assert.strictEqual(p[1], letter ? String.fromCharCode(letter.charCodeAt(0) + 1) : 'a', `Nhãn (${p[1]}) không liên tục ở ${r.id}`); letter = p[1]; }
    if (p[0] === 0 || p[0] === 1 || p[0] === 'h') roman = 0;
    if (p[0] === 2) assert.strictEqual(p[1], ROM[roman++], `Nhãn (${p[1]}) không liên tục ở ${r.id}`);
    // Các con số trong bản dịch phải trùng bản tiếng Anh
    if (p[0] !== 4 && p[0] !== 'h') {
      const nums = s => (s.replace(/(\d),(\d)/g, '$1.$2').match(/\d+(\.\d+)?/g) || []).sort().join(' ');
      if (nums(p[2]) !== nums(p[3])) console.log(`Số khác nhau ở ${r.id} (${p[1]}):\n  EN ${nums(p[2])}\n  VI ${nums(p[3])}`);
    }
  }
}
// Mọi hình trỏ tới Rule có thật và vẽ được ở hai ngôn ngữ
const ids = new Set(RULES.map(r => r.id));
for (const f of FIGS) {
  assert(f.rules.every(i => ids.has(i)), 'Hình trỏ sai: ' + f.id);
  for (const L of [(a, b) => a, (a, b) => b]) for (const s of f.draw(L)) assert(s.startsWith('<svg') && !/undefined|NaN/.test(s), 'Hình lỗi: ' + f.id);
}
// Phiên bản ở sw.js và index.html phải trùng nhau
const v = (f, re) => fs.readFileSync(__dirname + '/' + f, 'utf8').match(re)[1];
assert.strictEqual(v('sw.js', /VERSION = '([^']+)'/), v('index.html', /APP_VER = '([^']+)'/));
console.log('OK:', RULES.length, 'mục,', RULES.reduce((n, r) => n + r.p.length, 0), 'khoản,', FIGS.length, 'hình');
