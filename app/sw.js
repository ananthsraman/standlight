// Standlight service worker: app shell cached for full offline use; updates in background.
// The app's own files are served from this version's cache, so a launch never waits on the network (a connection that
// hangs, such as Wi-Fi with no internet, would otherwise hold up every file in turn). A new version arrives as a new
// sw.js: the browser checks it when online, installs that version's files together, and the next launch uses them.
const VERSION = 'sl-v198';
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'css/app.css', 'icons/icon.svg', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
  'vendor/pdf.min.mjs', 'vendor/pdf.worker.min.mjs', 'vendor/pdf-lib.min.js', 'vendor/fflate.min.js', 'vendor/osmd.min.js', 'demo-kit/minuet-in-g-concert.musicxml', 'demo-kit/clementi-sonatina-op36-1.pdf', 'demo-kit/arban-first-studies-fischer-1893.pdf', 'demo-kit/arban-first-studies.pdf',
  ...['app', 'db', 'util', 'pdf', 'model', 'library', 'viewer', 'annotate', 'annotate-draw', 'tools', 'importer', 'forscore', 'export', 'pages', 'links', 'backup', 'hubs', 'drive', 'discover', 'dashboard', 'settings', 'midi', 'takes', 'journal', 'demo', 'spots', 'dupes', 'sync', 'musicxml', 'tour', 'notes', 'find', 'format', 'boot-guard', 'cloudhubs', 'facegesture', 'faceturn', 'pencillog'].map(m => `js/${m}.js`)];
const SHELL_URLS = new Set(SHELL.map(f => new URL(f, self.registration.scope).href));
// cache: 'reload' skips the browser's HTTP cache, so one version's files all come fresh from the server together
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())); });
// The face model (about 3 MB) is fetched only when face gestures are turned on, and kept across app updates
const FACE = 'sl-face-1';
const isFace = u => /\/(vendor\/tfjs|models\/face)\//.test(u.pathname);
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION && k !== FACE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // network for Drive, IMSLP, etc.
  if (isFace(u)) {
    e.respondWith(caches.open(FACE).then(async c => (await c.match(e.request, { ignoreSearch: true })) || fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; })));
    return;
  }
  // Stored without the query: a sign-in return (?code=…) must not end up in the cache
  const key = u.search ? u.origin + u.pathname : e.request;
  if (SHELL_URLS.has(u.origin + u.pathname)) {
    e.respondWith(caches.open(VERSION).then(async c => (await c.match(e.request, { ignoreSearch: true })) || fetch(e.request).then(r => { if (r.ok) c.put(key, r.clone()); return r; })));
    return;
  }
  // Anything else of ours: network-first, cache fallback when offline or slow (>4s)
  e.respondWith(caches.open(VERSION).then(async c => {
    const net = fetch(e.request).then(r => { if (r.ok) c.put(key, r.clone()); return r; });
    const slow = new Promise(res => setTimeout(res, 4000));
    try {
      const r = await Promise.race([net, slow.then(() => c.match(e.request, { ignoreSearch: true }).then(h => h || net))]);
      return r;
    } catch { return (await c.match(e.request, { ignoreSearch: true })) || (await c.match('index.html')) || Response.error(); }
  }));
});
