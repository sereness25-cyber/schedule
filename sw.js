// オフラインでも開けるようにする。アプリ本体は「ネット優先」で更新を取り込み、フォントは保存したものを使う
const CACHE = 'schedule-book-v36';
const CORE = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('schedule-book-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin){
    e.respondWith(fetch(req.url, { cache:'no-cache' }).then(r => { if (r.ok){ const cp = r.clone(); caches.open(CACHE).then(c => c.put(req, cp)); } return r; })
      .catch(() => caches.match(req, { ignoreSearch:true }).then(r => r || caches.match('./index.html'))));
  } else if (/(fonts\.googleapis|gstatic)\.com$/.test(url.hostname)){
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => { const cp = r.clone(); caches.open(CACHE).then(c => c.put(req, cp)); return r; })));
  }
});
// アプリを閉じていても届く通知（GitHub Actions から送られてくる）
self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch { d = { title:'スケジュール帳', body:e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.title || 'スケジュール帳', { body:d.body || '', tag:d.tag, icon:'icon-192.png', badge:'icon-192.png', data:{ url:d.url || './', al:d.plain ? null : { title:d.title, body:d.body, k:d.k || '', td:d.td || '', tag:d.tag || '' } } }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type:'window', includeUncontrolled:true }).then(cs => {
    const data = e.notification.data || {}, al = data.al && data.al.title ? data.al : null;
    for (const c of cs) if ('focus' in c){ if (al) c.postMessage({ alarm:al }); return c.focus(); }
    return self.clients.openWindow((data.url || './') + (al ? '#al=' + encodeURIComponent(JSON.stringify(al)) : ''));
  }));
});
