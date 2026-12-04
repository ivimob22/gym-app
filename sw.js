/* FitPlan — сервис-воркер: офлайн-режим (сначала сеть, при ошибке — кэш) */
const CACHE = 'fitplan-v1';
const ASSETS = [
  './', 'index.html', 'css/style.css', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png',
  'js/util.js', 'js/db.js', 'js/exercises.js', 'js/figures.js', 'js/programs.js', 'js/stats.js', 'js/charts.js',
  'js/nutrition.js', 'js/timer.js', 'js/components.js', 'js/app.js',
  'js/views/auth.js', 'js/views/home.js', 'js/views/workouts.js', 'js/views/session.js',
  'js/views/exercises.js', 'js/views/progress.js', 'js/views/nutrition.js', 'js/views/profile.js'
];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request)
      .then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); return res; })
      .catch(() => caches.match(e.request).then((r) => r || caches.match('index.html')))
  );
});
