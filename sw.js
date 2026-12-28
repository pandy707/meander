// Keeps a copy of the app's own files, so it opens without internet. It never touches the person's data.
// The two lines below are written by: node tools/stamp.js
const VERSION = '83993cc743f3';
const FILES = ["./","manifest.webmanifest","css/app.css","icons/icon-180.png","icons/icon-192.png","icons/icon-512.png","js/app.js","js/content/academy.js","js/content/help.js","js/content/lessons.js","js/content/partner.js","js/content/phases.js","js/core/backup.js","js/core/crypt.js","js/core/dates.js","js/core/half.js","js/core/model.js","js/core/next.js","js/core/patterns.js","js/core/periods.js","js/core/predict.js","js/core/qr-read.js","js/core/qr.js","js/core/remind.js","js/core/share.js","js/core/signs.js","js/core/summary.js","js/core/widget.js","js/store.js","js/ui/calendar.js","js/ui/coach.js","js/ui/cycles.js","js/ui/dom.js","js/ui/hello.js","js/ui/insights.js","js/ui/learn.js","js/ui/log.js","js/ui/more.js","js/ui/partner.js","js/ui/pictures.js","js/ui/reminders.js","js/ui/river.js","js/ui/share.js","js/ui/today.js","js/ui/widget.js"];
const CACHE = 'meander-' + VERSION;
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('meander-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('message', e => { if (e.data === 'go') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const page = e.request.mode === 'navigate';
  e.respondWith(caches.open(CACHE).then(c => c.match(page ? './' : e.request, { ignoreSearch: true })).then(hit => hit || fetch(e.request)));
});
