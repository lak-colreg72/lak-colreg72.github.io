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
      assert.strictEqual(nums(p[3]), nums(p[2]), `Số khác nhau ở ${r.id} (${p[1]})`);
    }
  }
}
// Mọi hình trỏ tới Rule có thật và vẽ được ở hai ngôn ngữ
const ids = new Set(RULES.map(r => r.id));
for (const f of FIGS) {
  assert(f.rules.every(i => ids.has(i)), 'Hình trỏ sai: ' + f.id);
  for (const L of [(a, b) => a, (a, b) => b]) for (const s of f.draw(L)) assert(s.startsWith('<svg') && !/undefined|NaN/.test(s), 'Hình lỗi: ' + f.id);
}
// Luyện tình huống: trỏ tới khoản có thật, đáp án hợp lệ, đáp án sai nào cũng có diễn biến, cách điều động đúng không để hai tàu quá gần
global.FIGS = FIGS;
const { QUIZ } = require('./quiz.js');
for (const q of QUIZ) {
  assert(ids.has(q.k.split('/')[0]), 'Câu hỏi trỏ sai: ' + q.id);
  assert(q.a.length === 3 && q.a[q.ok] && [q.q, q.why, ...q.a].every(x => x.length === 2 && x[0] && x[1]), 'Câu hỏi lỗi: ' + q.id);
  assert(QUIZ.run(q, q.ok).min > 40, 'Cách đúng mà hai tàu quá gần: ' + q.id);
  q.a.forEach((_, i) => {
    assert(i === q.ok ? !q.alt[i] : q.alt[i].out[0] && q.alt[i].out[1], `Thiếu diễn biến đáp án ${i}: ${q.id}`);
    for (const L of [(a, b) => a, (a, b) => b]) assert(!/undefined|NaN/.test(QUIZ.draw(q, L, i)), 'Hình câu hỏi lỗi: ' + q.id);
  });
}
// Câu TSS, đáp án "giữ vết đi vuông góc": vết đi trên mặt đất phải đúng là vuông góc với tuyến
const tss = QUIZ.find(q => q.id === 'tss'), track = QUIZ.run(tss, 1).tr[0];
assert(Math.abs(track[track.length - 1][0] - track[Math.round((tss.ask + 1) / .05)][0]) < 1, 'Vết đi câu TSS không vuông góc');
// Tàu cá Trung Quốc: đủ hai ngôn ngữ, đáp án hợp lệ, có nguồn, số trong hai bản trùng nhau, khoản luật dẫn chiếu có thật
const { FISH } = require('./fish.js');
for (const q of FISH) {
  const t = q.q[0];
  assert(q.a.length > 1 && q.a.length < 4 && q.a[q.ok] && q.s && [q.q, q.why, ...q.a].every(x => x.length === 2 && x[0] && x[1]), 'Câu tàu cá lỗi: ' + t);
  const nums = s => (s.replace(/\bMay\b/g, '5').replace(/\bJune\b/g, '6').replace(/\bAugust\b/g, '8').replace(/\bSeptember\b/g, '9').match(/\d+(\.\d+)?/g) || []).sort().join(' ');
  for (const x of [q.q, q.why, ...q.a]) assert.strictEqual(nums(x[1]), nums(x[0]), 'Số khác nhau ở câu tàu cá: ' + x[0]);
  for (const m of q.why[0].matchAll(/Rule (\d+)(?:\(([a-z])\))?/g)) { const r = RULES.find(r => r.id === m[1]); assert(r && (!m[2] || r.p.some(p => p[0] === 1 && p[1] === m[2])), 'Dẫn sai khoản: ' + m[0]); }
}
assert.strictEqual(new Set(FISH.map(q => q.q[0])).size, FISH.length, 'Trùng câu tàu cá');
// Phiên bản ở sw.js và index.html phải trùng nhau
const v = (f, re) => fs.readFileSync(__dirname + '/' + f, 'utf8').match(re)[1];
assert.strictEqual(v('sw.js', /VERSION = '([^']+)'/), v('index.html', /APP_VER = '([^']+)'/));
// Trang xóa dữ liệu phải dùng đúng máy chủ và mã đăng nhập của app
for (const k of [/GOOGLE_CLIENT_ID = '([^']+)'/, /LOG_URL = '([^']+)'/]) assert.strictEqual(v('privacy.html', k), v('index.html', k));
console.log('OK:', RULES.length, 'mục,', RULES.reduce((n, r) => n + r.p.length, 0), 'khoản,', FIGS.length, 'hình,', QUIZ.length, 'tình huống,', FISH.length, 'câu tàu cá');
