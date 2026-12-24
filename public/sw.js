const V = 'fit-__VERSION__', F = [/*__FILES__*/];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => Promise.all(F.map(async f => {
  const r = await fetch(f, { cache: 'reload' }); if (!r.ok) throw Error(f);
  await c.put(f, new Response(await r.blob(), { headers: { 'Content-Type': r.headers.get('Content-Type') || '' } }));
}))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('fit-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(V).then(c => c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
