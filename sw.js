// 앱 파일은 저장해 둔 것을 바로 보여주고(빠른 실행), 뒤에서 새 버전을 받아 다음 실행 때 반영해요.
// 글꼴처럼 바뀌지 않는 외부 파일은 한 번 받으면 계속 저장본을 써요.
const CACHE = 'ssulmankum-v19';
const ASSETS = ['./', './index.html', './manifest.json', './apple-touch-icon.png', './icon-180.png', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // 외부 파일(글꼴): 저장본 우선
  if (url.origin !== location.origin){
    e.respondWith(
      caches.match(req).then(hit => hit || fetch(req).then(res => {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(req, copy));
        return res;
      }))
    );
    return;
  }

  // 앱 파일: 저장본을 바로 주고, 뒤에서 최신으로 갱신 (오프라인이어도 열려요)
  const network = fetch(req).then(res => {
    if (res.ok){ const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  });
  e.respondWith(
    caches.match(req, { ignoreSearch: true })
      .then(hit => hit || (req.mode === 'navigate' ? caches.match('./index.html') : undefined))
      .then(hit => hit || network)
  );
  e.waitUntil(network.catch(() => {}));
});
