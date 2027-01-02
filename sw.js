// Поменяли картинку под тем же именем: увеличьте номер, иначе iPad покажет старую.
const CACHE = 'papa-zhiv-5';

const FONTS = ['SofiaSans', 'SofiaSansExtraCondensed'].flatMap((family) => [
  `fonts/${family}-cyrillic.woff2`, `fonts/${family}-latin.woff2`,
]);
const SHELL = [
  './', 'style.css', 'fonts/fonts.css', ...FONTS, 'manifest.webmanifest', 'icon-180.png',
  'app.js', 'catalog.js', 'data.js', 'map-layers.js', 'map-overlay.js', 'music.js', 'stage.js', 'store.js',
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)));
});
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter((name) => name !== CACHE).map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

async function fetchAndStore(request) {
  const response = await fetch(request);
  if (response.ok) {
    const cache = await caches.open(CACHE);
    await cache.put(request, response.clone());
  }
  return response;
}

async function cacheFirst(request) {
  return (await caches.match(request)) ?? fetchAndStore(request);
}

async function networkFirst(request) {
  try {
    return await fetchAndStore(request);
  } catch (error) {
    const cached = await caches.match(request);
    if (cached) return cached;
    throw error;
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin) return;
  const isHeavy = /\/(img|fonts)\//.test(url.pathname);
  event.respondWith(isHeavy ? cacheFirst(request) : networkFirst(request));
});
