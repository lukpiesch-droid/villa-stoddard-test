// Villa Stoddard Test: Seite sofort aus dem Zwischenspeicher zeigen (sonst blieb sie am iPhone weiss,
// wenn das Netz beim Oeffnen noch nicht bereit war) und im Hintergrund erneuern.
// firmware/ und app/ werden NIE zwischengespeichert.
const VORSILBE = 'villa-stoddard-test|', CACHE = VORSILBE + 'W1.1.26';
const DATEIEN = ['./', 'manifest.webmanifest', 'mqtt.min.js', 'qrcode.min.js'];
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(CACHE);
  await c.addAll(DATEIEN.map(d => new Request(d, {cache: 'reload'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const n of await caches.keys()) if (n.startsWith(VORSILBE) && n !== CACHE) await caches.delete(n);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), basis = new URL(self.registration.scope);
  if (e.request.method !== 'GET' || u.origin !== basis.origin || !u.pathname.startsWith(basis.pathname)) return;
  let datei = u.pathname.slice(basis.pathname.length);
  if (datei === 'index.html') datei = '';
  const schluessel = datei || './';
  if (!DATEIEN.includes(schluessel)) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE), alt = await c.match(schluessel);
    const altKopie = alt && alt.clone();
    const neu = fetch(new Request(schluessel, {cache: 'no-cache'})).then(async a => {
      if (a.ok && !a.redirected) {
        const anders = alt && schluessel === './' && (await altKopie.text()) !== (await a.clone().text());
        await c.put(schluessel, a.clone());
        if (anders) for (const w of await self.clients.matchAll({type: 'window'})) w.postMessage('neue-seite');
      }
      return a;
    });
    if (!alt) return neu;
    e.waitUntil(neu.catch(() => {}));
    return alt;
  })());
});
