// Service worker: la app funciona sin conexión (excepto el clima y la descarga del modelo de IA).
const V = 'placard-v3';
const CORE = ['./', 'index.html', 'styles.css', 'manifest.webmanifest', 'icons/apple-touch-icon.png', 'icons/icon-192.png',
  'js/data.js', 'js/db.js', 'js/color.js', 'js/ai.js', 'js/engine.js', 'js/weather.js', 'js/ui.js', 'js/candela.js', 'js/app.js', 'js/screens.js', 'js/quiz.js', 'js/help.js', 'js/share.js', 'js/samples.js'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('placard-') && k !== V && k !== V + '-ext').map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (u.hostname.includes('open-meteo.com') || u.hostname.includes('huggingface') || u.hostname.includes('hf.co')) return; // red directa
  if (u.origin === location.origin) {
    // primero la red (para recibir actualizaciones), si falla, la copia guardada
    e.respondWith(fetch(e.request, {cache: 'no-cache'}).then(r => { const c = r.clone(); caches.open(V).then(ca => ca.put(e.request, c)); return r; })
      .catch(() => caches.match(e.request, {ignoreSearch: true}).then(r => r || caches.match('index.html'))));
  } else if (u.hostname.includes('fonts.g') || u.hostname.includes('jsdelivr')) {
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(res => { const c = res.clone(); caches.open(V + '-ext').then(ca => ca.put(e.request, c)); return res; })));
  }
});
