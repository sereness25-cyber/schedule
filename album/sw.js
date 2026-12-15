// オフラインでも開けるようにする（ネット優先で最新を取り込み、つながらない時は保存済みを使う）
const CACHE='watashi-album-v10'
const CORE=['./','./index.html','./design.css','./media.js','./flip.js','./albumkit.js','./pocket.js','./sticker.js','./diary.js','./share.js','./together.js','./app.webmanifest','./mark.svg','./icon.png','./small.png','./pic0.webp','./pic1.webp','./pic2.webp','./pic3.webp','./pic4.webp','./pic5.webp']
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE)));self.skipWaiting()})
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('watashi-album-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))})
self.addEventListener('fetch',e=>{const req=e.request;if(req.method!=='GET'||new URL(req.url).origin!==location.origin)return
 e.respondWith(fetch(req,{cache:'no-cache'}).then(r=>{if(r.ok){const cp=r.clone();caches.open(CACHE).then(c=>c.put(req,cp))}return r}).catch(()=>caches.match(req,{ignoreSearch:true}).then(r=>r||caches.match('./index.html'))))})
