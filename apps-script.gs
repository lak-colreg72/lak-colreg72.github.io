/** @OnlyCurrentDoc Chỉ xin quyền với đúng Sheet này, không phải mọi Sheet trong tài khoản. */
// Apps Script cho Google Sheet "COLREG 72 – Users"
// Nhận thông tin đăng nhập từ app, hỏi Google xem token có thật không, rồi ghi 1 dòng vào Sheet.
const CLIENT_ID = '496068483901-6vqjrtcr1usct0q08d4fh3fkqdhsgqut.apps.googleusercontent.com';
const OWNER = '11efa95936cd3f2b2821348c68d6236cf953e54af2790244a3f3e431c7590e8d'; // SHA-256 email chủ app, giống index.html
// Lượt có trước khi app biết đếm (v12, 17:50 ngày 24/12/2026): 20 lượt đăng nhập trong Sheet, trừ 2 lượt gửi thử.
// Đăng nhập sau mốc này đã nằm trong số đếm 'opens' nên không cộng thêm từ Sheet, tránh tính 2 lần.
const OLD_OPENS = 20 - 2;
// Mỗi ngày (giờ UTC) cộng tối đa chừng này lượt, để người ngoài gửi số giả không làm tổng tăng vọt. Phải từ 500 trở lên
const DAY_MAX = 1000;

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    // App báo số lượt mở → cộng vào tổng (chỉ là con số, không kèm email)
    if (d.opens) return reply(addOpens(d.opens, d.id));

    // App của chủ gửi khóa → trả số lượt truy cập và số người đã đăng nhập (mỗi email tính 1 lần). Người khác không có khóa nên không xem được.
    if (d.key) return reply(JSON.stringify(d.key === ownerKey() ? { users: countUsers(), opens: OLD_OPENS + Number(PropertiesService.getScriptProperties().getProperty('opens')) } : {}));

    // Trang privacy.html: người dùng tự xóa dữ liệu. Chỉ xóa được email của chính mình vì phải có token Google
    if (d.del) { const u = verify(d.del); return reply(u ? removeUser(u.email) : 'invalid'); }

    const t = verify(d.credential);
    if (!t) return reply('invalid');

    const sh = sheet();
    if (sh.getLastRow() === 0) sh.appendRow(['Thời gian', 'Email', 'Tên', 'Ngôn ngữ', 'Thiết bị']);
    sh.appendRow([new Date(), safe(t.email), safe(t.name), safe(d.lang, 10), safe(d.ua, 200)]);
    return reply(sha256(t.email.toLowerCase()) === OWNER ? 'key:' + ownerKey() : 'ok');
  } catch (err) {
    return reply('error');
  }
}

function doGet() { return reply('{}'); } // mở link trực tiếp: không trả gì

// Google kiểm tra chữ ký token → chặn người gửi email giả. Token sai hoặc của app khác → null
function verify(token) {
  const r = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(token), { muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) return null;
  const t = JSON.parse(r.getContentText());
  return t.aud === CLIENT_ID && t.email && String(t.email_verified) === 'true' ? t : null;
}

// Xóa mọi dòng có email này, từ dưới lên để số dòng không bị lệch. Khóa lại để 2 người xóa cùng lúc không xóa nhầm dòng
function removeUser(email) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sh = sheet(), n = sh.getLastRow() - 1, v = n > 0 ? sh.getRange(2, 2, n, 1).getValues() : [];
    for (let i = n - 1; i >= 0; i--) if (String(v[i][0]).trim().toLowerCase() === email.toLowerCase()) sh.deleteRow(i + 2);
    SpreadsheetApp.flush(); // ghi xong rồi mới mở khóa
  } finally { lock.releaseLock(); }
  return 'deleted';
}

function sheet() { return SpreadsheetApp.getActiveSpreadsheet().getSheets()[0]; }

function countUsers() {
  const sh = sheet(), n = sh.getLastRow() - 1;
  const emails = n > 0 ? sh.getRange(2, 2, n, 1).getValues().map(r => String(r[0]).trim().toLowerCase()).filter(Boolean) : [];
  return new Set(emails).size;
}

// Tổng lượt truy cập nằm trong Script Properties. Khóa lại để 2 máy gửi cùng lúc không mất lượt; mỗi lần gửi tối đa 500.
// Nhớ mã các lần gửi: app gửi lại do rớt mạng thì không cộng 2 lần, kể cả khi tàu mất mạng nhiều tuần (bản v12 chưa có mã, vẫn cộng bình thường).
// Chia 36 ngăn theo ký tự đầu của mã, mỗi ngăn 900 mã (tổng khoảng 32.000), vì mỗi property chỉ chứa được 9 KB
function addOpens(n, id) {
  if (!Number.isInteger(n) || n < 1) return 'invalid';
  const lock = LockService.getScriptLock(), p = PropertiesService.getScriptProperties();
  lock.waitLock(10000);
  try {
    const save = {};
    if (/^[a-z0-9]{1,8}$/.test(id)) {
      const k = 'ids_' + String(id)[0], ids = (p.getProperty(k) || '').split(',');
      if (ids.concat((p.getProperty('ids') || '').split(',')).includes(id)) return 'ok'; // 'ids': mã đã nhớ trước khi chia ngăn
      save[k] = ids.concat(id).slice(-900).join(',');
    }
    const add = Math.min(n, 500), today = new Date().toISOString().slice(0, 10), [day, sum] = (p.getProperty('day') || '').split(' '), used = day === today ? Number(sum) : 0;
    if (used + add > DAY_MAX) return 'later'; // không phải "ok" nên app giữ lại, lần sau gửi tiếp
    save.day = today + ' ' + (used + add);
    save.opens = String(Number(p.getProperty('opens')) + add);
    p.setProperties(save);
  } finally { lock.releaseLock(); }
  return 'ok';
}

// Khóa ngẫu nhiên, tạo 1 lần, nằm trong Script Properties, không có trong mã công khai
function ownerKey() {
  const p = PropertiesService.getScriptProperties();
  if (!p.getProperty('key')) p.setProperty('key', Utilities.getUuid());
  return p.getProperty('key');
}

// Chữ bắt đầu bằng = + - @ bị Sheet hiểu là công thức → thêm dấu ' để chỉ là chữ
function safe(v, max) {
  const s = String(v || '').slice(0, max || 100);
  return /^[\s=+\-@']/.test(s) ? "'" + s : s;
}

function sha256(s) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s).map(b => ((b + 256) % 256).toString(16).padStart(2, '0')).join('');
}

function reply(s) { return ContentService.createTextOutput(s); }
