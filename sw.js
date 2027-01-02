// Service worker: lưu toàn bộ app vào máy để chạy offline.
// Khi sửa bất kỳ file nào, tăng VERSION và tăng APP_VER trong index.html cho giống.
const VERSION = 'colreg-v28';
const FILES = ['./', './index.html', './rules.js', './figures.js', './quiz.js', './fish.js', './privacy.html', './manifest.webmanifest', './icon.svg', './icon-180.png', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => { // chỉ xóa cache cũ của chính app này
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('colreg-') && k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// Mở từ bộ nhớ máy trước: chạy ngay kể cả khi mất mạng hoặc Wi-Fi tàu có sóng mà không ra Internet.
// Nội dung mới chỉ vào máy khi VERSION tăng: trình duyệt tự tải đủ bộ file mới rồi mới thay, nên không lẫn file cũ và mới.
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return; // bỏ qua Google (đăng nhập)
  if (/\/(sw\.js|status\.json)$/.test(url.pathname)) return; // hai file này phải lấy thẳng từ mạng, không được trả bản cũ
  e.respondWith(caches.open(VERSION).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
