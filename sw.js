// Naikkan nomor versi ini SETIAP kali ada file yang diubah, supaya update ikut terpasang di iPhone.
const V = 'emet-pocket-v6';
const SHELL = [
  './', 'index.html', 'styles.css', 'manifest.json',
  'js/app.js', 'js/util.js', 'js/i18n.js', 'js/store.js', 'js/emet.js',
  'js/ui-core.js', 'js/ui-home.js', 'js/ui-tx.js', 'js/ui-plan.js', 'js/ui-report.js', 'js/ui-settings.js',
  'assets/emet-bitcoin-hero-splash-icon.png', 'assets/emet-cfo-happy.png', 'assets/emet-cfo-warning.png',
  'assets/emet-cfo-over-budget.png', 'assets/emet-insights-shirt.png',
  'assets/icon-180.png', 'assets/icon-192.png', 'assets/icon-512.png'
];

self.addEventListener('install', e => {
  // File yang belum ada dilewati. cache:'reload' = selalu ambil file terbaru dari GitHub, bukan salinan lama.
  e.waitUntil(caches.open(V).then(c => Promise.all(SHELL.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => {})))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET') return;
  const font = /^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if (u.origin !== location.origin && !font) return;   // panggilan ke Apps Script tidak pernah dicegat
  if (r.mode === 'navigate') {
    e.respondWith(fetch(r).then(x => { const c = x.clone(); caches.open(V).then(h => h.put('index.html', c)); return x; })
      .catch(() => caches.match('index.html')));
    return;
  }
  e.respondWith(caches.match(r).then(h => h || fetch(r).then(x => {
    if (x.ok) { const c = x.clone(); caches.open(V).then(k => k.put(r, c)); }
    return x;
  })));
});
