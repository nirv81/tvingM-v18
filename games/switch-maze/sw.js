// 오프라인에서도 열리도록 게임 파일을 저장해 두는 서비스 워커 (홈 화면 설치용)
const CACHE = 'mecha-labyrinth-v12';
const CORE = ['./', './index.html', './levels.js', './roomgen.js', './audio.js', './sprites.js', './enemies.js', './biomefx.js', './storage.js', './game.js', './ui.js', './touch.js', './manifest.webmanifest'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
// 먼저 네트워크에서 새 파일을 받고, 안 되면 저장해 둔 파일로 (그림·음악도 한 번 받으면 저장)
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok && r.status === 200) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return r; })
    .catch(() => caches.match(e.request)));
});
