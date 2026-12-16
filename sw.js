const CACHE_NAME = 'asme-career-packet-v79-personality';
const APP_SHELL = [
  './assets/gearly/coach.js?v=1',
  './assets/gearly/goals.webp',
  './',
  './index.html',
  './config.js',
  './assets/gearly/career-engine.js?v=6',
  './assets/gearly/career-gearly.js?v=12',
  './assets/gearly/career-gearly.css?v=9',
  './assets/gearly/sprites/gearly-centered-idle.webp',
  './assets/gearly/sprites/gearly-centered-wave.webp',
  './assets/gearly/sprites/gearly-celebrating-jump.webp',
  './assets/gearly/sprites/gearly-laughing-head.webp',
  './assets/gearly/sprites/gearly-winking-head.webp',
  './assets/gearly/sprites/gearly-happy-head.webp',
  './assets/gearly/sprites/gearly-surprised-head.webp',
  './assets/gearly/sprites/gearly-neutral-head.webp',
  './assets/gearly/sprites/gearly-thinking-chin.webp',
  './assets/base.css?v=1',
  './assets/field-guide.css?v=70',
  './assets/app.js?v=7',
  './assets/guide-nav.js?v=6',
  './assets/analytics.js?v=1',
  './manifest.webmanifest',
  './assets/asme-career-logo.png',
  './assets/templates/ASME_Resume_Template.docx',
  './assets/templates/ASME_Project_Portfolio_Template.docx',
  './assets/templates/ASME_Application_Tracker.xlsx',
  './assets/guides/ME_Technical_Interview_Field_Guide.pdf',
  './assets/guides/ME_Fundamentals_Workbook.pdf'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(APP_SHELL)));
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then(response => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put('./index.html', copy));
          return response;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then(cached => cached || fetch(request).then(response => {
      if (response.ok) {
        const copy = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
      }
      return response;
    }))
  );
});
