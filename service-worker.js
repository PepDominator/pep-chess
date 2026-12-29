// Общее меню. Обрабатывает только собственные файлы; страницы игр живут в своих подпапках
// со своими service worker'ами и сюда не попадают. Чистит только свои кэши (префикс pep-hub-).
const CACHE = 'pep-hub-v41';
const OWN = ['index.html', 'profile/', 'profile/index.html', 'og.png', 'manifest.json', 'favicon.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png'];
const base = self.registration.scope;
const isOwn = (url) => { const u = new URL(url); if (!url.startsWith(base)) return false; const rest = u.pathname.slice(new URL(base).pathname.length); return rest === '' || OWN.includes(rest) || rest.startsWith('shared/'); };      // общие модули (с версии 2.9) — тоже свои: без них главная офлайн не работает
// общие модули страницы (site/shared/) — сохраняем сразу при установке, иначе после первого открытия без интернета их может не оказаться
const SHARED = ['./shared/pg-theme.css', './shared/pg-art.js', './shared/pg-card.js', './shared/pg-home.js', './shared/pg-settings.js', './shared/pg-music.js', './shared/pg-sync.js', './shared/pg-friends.js', './shared/pg-ach.js', './shared/pg-rules.js', './shared/pg-tutor.js', './shared/fonts/geologica-cyrillic.woff2', './shared/fonts/geologica-latin.woff2'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(['./index.html', './manifest.json', './favicon.png', './apple-touch-icon.png', './icon-192.png', './icon-512.png'].concat(SHARED))).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('pep-hub-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (/\/shared\/music\//.test(e.request.url)) return;      // музыку страница хранит сама, отдельно от версии игры
  if (e.request.method !== 'GET' || !isOwn(e.request.url)) return;
  e.respondWith(networkFirst(e.request));
});
// Сеть в приоритете, но только исправный ответ (2xx) годится: при ошибке сервера (например, 503, когда хостинг «лежит») отдаём сохранённую копию.
async function networkFirst(req) {
  const cache = await caches.open(CACHE); let bad = null;
  try { const r = await fetch(req, { cache: 'no-cache' }); if (r.ok || r.type === 'opaque') { cache.put(req, r.clone()); return r; } bad = r; } catch (err) {}
  const hit = await cache.match(req, { ignoreSearch: true }); if (hit) return hit;
  if (req.mode === 'navigate') { const idx = await cache.match('./index.html'); if (idx) return idx; }
  return bad || Response.error();
}
