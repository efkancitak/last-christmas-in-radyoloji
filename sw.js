const current = 'radyoloji-v2-development';
const urls = [
  './', './index.html', './style.css?intro=6', './manifest.webmanifest',
  './assets/mark.svg', './assets/christmas-intro.mp3',
  './assets/fonts/figtree-latin-wght-normal.woff2', './assets/fonts/figtree-latin-ext-wght-normal.woff2',
  './assets/fonts/young-serif-latin-400-normal.woff2', './assets/fonts/young-serif-latin-ext-400-normal.woff2',
  './src/app.js?intro=6', './src/model.js', './src/pages.js', './src/practice.js', './src/view.js', './src/visual.js', './src/intro.js?intro=6', './src/xray.js', './src/snow.js',
  './content/sources.json', './content/lessons-a.json', './content/lessons-b.json',
  './content/past.json', './content/exam-style.json', './content/gift.json', './content/card-options.json', './content/predict.json'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(current).then(cache => cache.addAll(urls)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(names => Promise.all(names.filter(name => name.startsWith('radyoloji-') && name !== current).map(name => caches.delete(name)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(fetch(request).then(response => {
    if (response.ok) caches.open(current).then(cache => cache.put(request, response.clone())).catch(() => {});
    return response;
  }).catch(async () => {
    const cache = await caches.open(current);
    return await cache.match(request) || (request.mode === 'navigate' ? await cache.match('./index.html') : null) || Response.error();
  }));
});
