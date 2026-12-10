// 引っ越したので、このサービスワーカーは自分を消す
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.map(k => k.startsWith('sereness-route') ? caches.delete(k) : 0))).then(() => self.registration.unregister())); });
