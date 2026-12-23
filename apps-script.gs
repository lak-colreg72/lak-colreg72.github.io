/** @OnlyCurrentDoc Chỉ xin quyền với đúng Sheet này, không phải mọi Sheet trong tài khoản. */
// Apps Script cho Google Sheet "COLREG 72 – Users"
// Nhận thông tin đăng nhập từ app, hỏi Google xem token có thật không, rồi ghi 1 dòng vào Sheet.
const CLIENT_ID = '496068483901-6vqjrtcr1usct0q08d4fh3fkqdhsgqut.apps.googleusercontent.com';

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    // Google kiểm tra chữ ký token → chặn người gửi email giả vào Sheet
    const r = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(d.credential), { muteHttpExceptions: true });
    if (r.getResponseCode() !== 200) return reply('invalid');
    const t = JSON.parse(r.getContentText());
    if (t.aud !== CLIENT_ID) return reply('wrong app');

    const sh = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
    if (sh.getLastRow() === 0) sh.appendRow(['Thời gian', 'Email', 'Tên', 'Ngôn ngữ', 'Thiết bị']);
    sh.appendRow([new Date(), t.email, t.name || '', String(d.lang || '').slice(0, 10), String(d.ua || '').slice(0, 200)]);
    return reply('ok');
  } catch (err) {
    return reply('error');
  }
}

// App gọi GET → trả về số người đã đăng nhập (mỗi email tính 1 lần). Chỉ trả con số, không trả email.
function doGet() {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
  const n = sh.getLastRow() - 1;
  const emails = n > 0 ? sh.getRange(2, 2, n, 1).getValues().map(r => String(r[0]).trim().toLowerCase()).filter(Boolean) : [];
  return ContentService.createTextOutput(JSON.stringify({ users: new Set(emails).size }))
    .setMimeType(ContentService.MimeType.JSON);
}

function reply(s) { return ContentService.createTextOutput(s); }
