/** @OnlyCurrentDoc Chỉ xin quyền với đúng Sheet này, không phải mọi Sheet trong tài khoản. */
// Apps Script cho Google Sheet "COLREG 72 – Users"
// Nhận thông tin đăng nhập từ app, hỏi Google xem token có thật không, rồi ghi 1 dòng vào Sheet.
const CLIENT_ID = '496068483901-6vqjrtcr1usct0q08d4fh3fkqdhsgqut.apps.googleusercontent.com';
const OWNER = '11efa95936cd3f2b2821348c68d6236cf953e54af2790244a3f3e431c7590e8d'; // SHA-256 email chủ app, giống index.html

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    // App của chủ gửi khóa → trả số người đã đăng nhập (mỗi email tính 1 lần). Người khác không có khóa nên không xem được.
    if (d.key) return reply(JSON.stringify(d.key === ownerKey() ? { users: countUsers() } : {}));

    // Google kiểm tra chữ ký token → chặn người gửi email giả vào Sheet
    const r = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(d.credential), { muteHttpExceptions: true });
    if (r.getResponseCode() !== 200) return reply('invalid');
    const t = JSON.parse(r.getContentText());
    if (t.aud !== CLIENT_ID || String(t.email_verified) !== 'true') return reply('wrong app');

    const sh = sheet();
    if (sh.getLastRow() === 0) sh.appendRow(['Thời gian', 'Email', 'Tên', 'Ngôn ngữ', 'Thiết bị']);
    sh.appendRow([new Date(), safe(t.email), safe(t.name), safe(d.lang, 10), safe(d.ua, 200)]);
    return reply(sha256(t.email.toLowerCase()) === OWNER ? 'key:' + ownerKey() : 'ok');
  } catch (err) {
    return reply('error');
  }
}

function doGet() { return reply('{}'); } // mở link trực tiếp: không trả gì

function sheet() { return SpreadsheetApp.getActiveSpreadsheet().getSheets()[0]; }

function countUsers() {
  const sh = sheet(), n = sh.getLastRow() - 1;
  const emails = n > 0 ? sh.getRange(2, 2, n, 1).getValues().map(r => String(r[0]).trim().toLowerCase()).filter(Boolean) : [];
  return new Set(emails).size;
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
