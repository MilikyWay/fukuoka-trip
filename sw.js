// 앱 파일을 폰에 저장해서 인터넷 없이도 열리게 해요. 파일을 고치면 V 숫자를 올리세요.
const V = 'fuk-9';
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'store.js', 'data.js', 'gym.js', 'config.js', 'vendor/firebase.js', 'manifest.webmanifest', 'fonts/Regular.woff2', 'fonts/SemiBold.woff2', 'fonts/Bold.woff2', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('fuk-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(V).then(async c => (await c.match(e.request.mode === 'navigate' ? 'index.html' : e.request, { ignoreSearch: true })) || fetch(e.request)));
});
