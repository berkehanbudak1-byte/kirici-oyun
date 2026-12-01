// Sihirli Makine: çevrimdışı servis çalışanı.
// Strateji: önbellek öncelikli; arka planda yenileme (stale-while-revalidate). Ağ yoksa oyun yine açılır.
// Sürüm değişince eski önbellek silinir. Hiçbir kullanıcı verisi saklanmaz ya da gönderilmez.
const SURUM = 'sihirli-makine-v1';
const DOSYALAR = [
  './',
  './index.html',
  './manifest.json',
  './icon.svg',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png'
];

self.addEventListener('install', (olay) => {
  olay.waitUntil(
    caches.open(SURUM)
      .then((onbellek) => onbellek.addAll(DOSYALAR))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (olay) => {
  olay.waitUntil(
    caches.keys()
      .then((anahtarlar) => Promise.all(
        anahtarlar.filter((a) => a !== SURUM).map((a) => caches.delete(a))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (olay) => {
  const istek = olay.request;
  if (istek.method !== 'GET') return;
  const adres = new URL(istek.url);
  if (adres.origin !== self.location.origin) return; // yalnızca kendi dosyalarımız

  olay.respondWith(
    caches.match(istek, { ignoreSearch: true }).then((onbellekte) => {
      const agdan = fetch(istek)
        .then((yanit) => {
          if (yanit && yanit.ok && yanit.type === 'basic') {
            const kopya = yanit.clone();
            caches.open(SURUM).then((onbellek) => onbellek.put(istek, kopya));
          }
          return yanit;
        })
        .catch(() => null);

      if (onbellekte) { olay.waitUntil(agdan); return onbellekte; }
      return agdan.then((yanit) => {
        if (yanit) return yanit;
        if (istek.mode === 'navigate') return caches.match('./index.html');
        return Response.error();
      });
    })
  );
});
