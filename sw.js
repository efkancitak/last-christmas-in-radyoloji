const current = 'radyoloji-v2-development';
const urls = [
  './', './index.html', './style.css?intro=8', './manifest.webmanifest',
  './assets/mark.svg', './assets/christmas-intro-mobile.m4a',
  './assets/fonts/figtree-latin-wght-normal.woff2', './assets/fonts/figtree-latin-ext-wght-normal.woff2',
  './assets/fonts/young-serif-latin-400-normal.woff2', './assets/fonts/young-serif-latin-ext-400-normal.woff2',
  './src/app.js?intro=8', './src/model.js', './src/pages.js', './src/practice.js', './src/view.js', './src/visual.js', './src/intro.js?intro=8', './src/xray.js', './src/snow.js',
  './content/sources.json', './content/lessons-a.json', './content/lessons-b.json',
  './content/past.json', './content/exam-style.json', './content/gift.json', './content/card-options.json', './content/predict.json'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(current).then(cache => cache.addAll(urls)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(names => Promise.all(names.filter(name => name.startsWith('radyoloji-') && name !== current).map(name => caches.delete(name)))).then(() => self.clients.claim()));
});

async function cachedAudioRange(response, range) {
  const body = await response.arrayBuffer();
  const size = body.byteLength;
  const match = /^bytes=(\d*)-(\d*)$/.exec(range);
  if (!match || (!match[1] && !match[2])) {
    return new Response(null, {status:416, headers:{'Content-Range':`bytes */${size}`}});
  }
  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
  if (start > end || start >= size) {
    return new Response(null, {status:416, headers:{'Content-Range':`bytes */${size}`}});
  }
  return new Response(body.slice(start, end + 1), {status:206, headers:{
    'Accept-Ranges':'bytes',
    'Content-Type':response.headers.get('Content-Type') || 'audio/mp4',
    'Content-Length':String(end - start + 1),
    'Content-Range':`bytes ${start}-${end}/${size}`
  }});
}

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  event.respondWith(fetch(request).then(response => {
    if (response.status === 200) caches.open(current).then(cache => cache.put(request, response.clone())).catch(() => {});
    return response;
  }).catch(async () => {
    const cache = await caches.open(current);
    const cached = await cache.match(request);
    const range = request.headers.get('Range');
    if (cached && range && url.pathname.endsWith('/assets/christmas-intro-mobile.m4a')) return cachedAudioRange(cached, range);
    return cached || (request.mode === 'navigate' ? await cache.match('./index.html') : null) || Response.error();
  }));
});
