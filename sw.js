// Kırıcı: önbellek öncelikli (cache-first) çevrimdışı servis çalışanı.
const SURUM = 'kirici-v1';
const DOSYALAR = [
  './',
  './index.html',
  './manifest.json',
  './icon.svg'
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

  olay.respondWith(
    caches.match(istek).then((onbellekte) => {
      if (onbellekte) return onbellekte;

      return fetch(istek)
        .then((yanit) => {
          if (yanit && yanit.ok && yanit.type === 'basic') {
            const kopya = yanit.clone();
            caches.open(SURUM).then((onbellek) => onbellek.put(istek, kopya));
          }
          return yanit;
        })
        .catch(() => {
          if (istek.mode === 'navigate') {
            return caches.match('./index.html');
          }
          return Response.error();
        });
    })
  );
});
