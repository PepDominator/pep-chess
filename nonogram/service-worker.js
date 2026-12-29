// Офлайн-кэш судоку. Сеть в приоритете (обновления подхватываются сами); чистим только свои кэши (префикс pep-nonogram-).
const CACHE = 'pep-nonogram-v37';
const ASSETS = ['./index.html', './manifest.json', './favicon.png', './icon-192.png', './icon-512.png', './icon-maskable-512.png'];
// общие модули страницы (site/shared/) — сохраняем сразу при установке, иначе после первого открытия без интернета их может не оказаться
const COLOR = ['./color/index.html', './color/data.txt'];      // цветные кроссворды
const SHARED = ['../shared/pg-theme.css', '../shared/pg-art.js', '../shared/pg-card.js', '../shared/fonts/geologica-cyrillic.woff2', '../shared/fonts/geologica-latin.woff2', '../shared/pg-settings.js', '../shared/pg-music.js', '../shared/pg-sync.js', '../shared/pg-daily.js', '../shared/pg-records.js', '../shared/pg-ach.js', '../shared/pg-rules.js', '../shared/pg-tutor.js'];
// готовые задания дня хранятся отдельно от версии игры — см. shared/pg-daily-sw.js
importScripts('../shared/pg-daily-sw.js');
const CROSS = false;
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS.concat(SHARED, COLOR))).then(() => PGDailySW.adopt().catch(() => {})).then(() => PGDailySW.ensure(CROSS, true).catch(() => {})).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => {
  e.waitUntil(PGDailySW.adopt().catch(() => {}).then(() => caches.keys()).then((ks) => Promise.all(ks.filter((k) => k.startsWith('pep-nonogram-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
// страница просит докачать недостающие задания: при открытии, при возвращении на вкладку и когда появилась связь
self.addEventListener('message', (e) => { if (e.data === 'pg-daily') e.waitUntil(PGDailySW.ensure(CROSS, false).catch(() => {})); });
self.addEventListener('fetch', (e) => {
  if (/\/shared\/music\//.test(e.request.url)) return;      // музыку страница хранит сама, отдельно от версии игры
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== self.location.origin) return;
  e.respondWith(PGDailySW.mine(e.request.url) ? PGDailySW.answer(e.request) : networkFirst(e.request));
});
// Сеть в приоритете, но только исправный ответ (2xx) годится: при ошибке сервера (например, 503, когда хостинг «лежит») отдаём сохранённую копию.
async function networkFirst(req) {
  const cache = await caches.open(CACHE); let bad = null;
  try { const r = await fetch(req, { cache: 'no-cache' }); if (r.ok || r.type === 'opaque') { cache.put(req, r.clone()); return r; } bad = r; } catch (err) {}
  const hit = await cache.match(req, { ignoreSearch: true }); if (hit) return hit;
  if (req.mode === 'navigate') { const idx = await cache.match(/\/color\//.test(new URL(req.url).pathname) ? './color/index.html' : './index.html'); if (idx) return idx; }
  return bad || Response.error();
}
