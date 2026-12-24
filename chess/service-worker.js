// Офлайн-кэш шахмат. Сеть в приоритете — обновления index.html подхватываются сами.
// Чистим только СВОИ старые кэши (префикс pep-chess-), чтобы не задеть шашки и общее меню.
const CACHE = 'pep-chess-v18';
const ASSETS = ['./index.html', './manifest.json', './favicon.png', './icon-192.png', './icon-512.png', './icon-maskable-512.png'];
// общие модули страницы (site/shared/) — сохраняем сразу при установке, иначе после первого открытия без интернета их может не оказаться
const SHARED = ['../shared/pg-theme.css', '../shared/pg-art.js', '../shared/fonts/geologica-cyrillic.woff2', '../shared/fonts/geologica-latin.woff2', '../shared/pg-settings.js', '../shared/pg-music.js', '../shared/pg-chat.js', '../shared/pg-turn.js', '../shared/pg-sync.js', '../shared/pg-friends.js', '../shared/pg-ach.js', '../shared/pg-rules.js', '../shared/pg-tutor.js'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS.concat(SHARED))).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const ks = (await caches.keys()).filter((k) => k.startsWith('pep-chess-') && k !== CACHE), cur = await caches.open(CACHE);
    for (const k of ks) { const c = await caches.open(k); const hit = await c.match('./stockfish-19.0.2.wasm'); if (hit && !(await cur.match('./stockfish-19.0.2.wasm'))) await cur.put('./stockfish-19.0.2.wasm', hit); await caches.delete(k); }   // уже скачанный движок переносим
    await self.clients.claim();
  })());
});
// нажали на уведомление о ходе — переходим на вкладку именно этой игры, а если она закрыта, открываем игру заново
self.addEventListener('notificationclick', (e) => { e.notification.close(); e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((l) => { const c = l.find((x) => x.url.startsWith(self.registration.scope)) ; return c ? c.focus() : self.clients.openWindow(self.registration.scope); })); });
self.addEventListener('fetch', (e) => {
  // движок Stockfish (stockfish-19.0.2.wasm, ~1,8 МБ; номер версии в имени — чтобы новая сборка не бралась из старого кэша): из кэша сразу, в сеть — только если его ещё нет
  if (e.request.method === 'GET' && /\/stockfish[\d.-]*\.wasm$/.test(new URL(e.request.url).pathname)) {
    e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).then((r) => { if (r.ok) { const cp = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, cp)); } return r; })));
    return;
  }
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== self.location.origin) return;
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
