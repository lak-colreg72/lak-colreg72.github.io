// Service worker: lưu toàn bộ app vào máy để chạy offline.
// Khi sửa bất kỳ file nào, tăng VERSION và tăng APP_VER trong index.html cho giống.
const VERSION = 'colreg-v5';
const FILES = ['./', './index.html', './rules.js', './figures.js', './manifest.webmanifest', './icon.svg', './icon-180.png', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => { // chỉ xóa cache cũ của chính app này
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('colreg-') && k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// Có mạng → lấy bản mới và cập nhật cache; mất mạng → dùng cache.
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return; // bỏ qua Google (đăng nhập)
  if (/\/(sw\.js|status\.json)$/.test(url.pathname)) return; // hai file này phải lấy thẳng từ mạng, không được trả bản cũ
  const net = fetch(e.request).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); }
    return res;
  });
  const cached = () => caches.match(e.request, { ignoreSearch: true });
  // Mạng tàu (VSAT) chập chờn: chờ mạng tối đa 3 s, quá thì mở bản trong cache
  const slow = new Promise(r => setTimeout(r, 3000)).then(cached).then(c => c || net);
  e.respondWith(Promise.race([net, slow]).catch(() => cached()));
  e.waitUntil(net.catch(() => {}));
});
