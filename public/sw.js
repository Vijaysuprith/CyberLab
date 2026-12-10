// SkillDeck service worker: makes the app installable and lets lessons open offline.
// Pages: network first, falling back to the cached copy. Built assets (hashed names): cache first.
// Python (this site's copy of Pyodide, in a versioned folder): cache first, kept in its own cache so a
// second visit runs code without downloading it again, even offline. Supabase and fonts are never cached.
const CACHE = 'skilldeck-v1'
const PY_CACHE = 'skilldeck-pyodide'
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(['./', './manifest.webmanifest', './icon-192.png'])).then(() => self.skipWaiting()))
})
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE && k !== PY_CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()))
})
self.addEventListener('fetch', (e) => {
  const req = e.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.origin !== location.origin) return
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put('./', copy)); return res }).catch(() => caches.match('./')))
    return
  }
  if (/\/pyodide\/v[\d.]+\/(?!complete\.json)/.test(url.pathname)) {
    e.respondWith(caches.open(PY_CACHE).then((c) => c.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok) c.put(req, res.clone())
      return res
    }))))
    return
  }
  if (url.pathname.includes('/assets/')) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)) }
      return res
    })))
  }
})
