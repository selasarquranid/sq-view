// Pustaka SQ: simpan KODE aplikasi di perangkat agar cepat terbuka. PDF & coretan TIDAK disimpan di sini.
const C='sqview-v1';
self.addEventListener('install',e=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin)return;               // Drive/Google tidak disentuh
  const shell=u.pathname.endsWith('/')||u.pathname.endsWith('/index.html')||u.pathname.endsWith('manifest.json');
  const lib=u.pathname.includes('/lib/');
  if(!shell&&!lib)return;                                                          // /api/... (PDF, coretan) selalu dari jaringan
  if(shell){ // utamakan versi terbaru; bila tidak ada sinyal pakai simpanan
    e.respondWith(fetch(e.request).then(r=>{const c=r.clone();caches.open(C).then(x=>x.put(e.request,c));return r}).catch(()=>caches.match(e.request)));return}
  // pustaka kode: pakai simpanan lalu perbarui diam-diam
  e.respondWith(caches.open(C).then(x=>x.match(e.request).then(hit=>{const net=fetch(e.request).then(r=>{if(r.ok)x.put(e.request,r.clone());return r});return hit||net})));
});
