// Офлайн-кэш: тяжёлые файлы движка (8 МБ) НЕ скачиваются при установке — кэшируются при первом использовании
// (первая партия с компьютером или фоновая докачка не на мобильном интернете) и дальше берутся из кэша сразу; остальное — сеть в приоритете,
// чтобы обновления index.html подхватывались без ручной очистки кэша.
const CACHE = 'pep-draughts-v17';
const ASSETS = ['./index.html', './manifest.json',
  './favicon.png', './icon-192.png', './icon-512.png', './icon-maskable-512.png'];
// общие модули страницы (site/shared/) — сохраняем сразу при установке, иначе после первого открытия без интернета их может не оказаться
const SHARED = ['../shared/pg-theme.css', '../shared/pg-art.js', '../shared/fonts/geologica-cyrillic.woff2', '../shared/fonts/geologica-latin.woff2', '../shared/pg-settings.js', '../shared/pg-music.js', '../shared/pg-chat.js', '../shared/pg-turn.js', '../shared/pg-sync.js', '../shared/pg-friends.js', '../shared/pg-ach.js', '../shared/pg-rules.js', '../shared/pg-tutor.js'];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS.concat(SHARED))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const ks = (await caches.keys()).filter((k) => k.startsWith('pep-draughts-') && k !== CACHE), cur = await caches.open(CACHE);
    for (const k of ks) { const c = await caches.open(k); for (const f of ['./scan_normal.js', './scan_normal.data']) { const hit = await c.match(f); if (hit && !(await cur.match(f))) await cur.put(f, hit); } await caches.delete(k); }   // уже скачанный движок переносим, а не качаем заново
    await self.clients.claim();
  })());
});
// нажали на уведомление о ходе — переходим на вкладку именно этой игры, а если она закрыта, открываем игру заново
self.addEventListener('notificationclick', (e) => { e.notification.close(); e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((l) => { const c = l.find((x) => x.url.startsWith(self.registration.scope)) ; return c ? c.focus() : self.clients.openWindow(self.registration.scope); })); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== self.location.origin) return;
  if (/scan_normal\.(js|data)$/.test(e.request.url)) {
    e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request, { cache: 'no-cache' }).then((r) => { if (r.ok) { const cp = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, cp)); } return r; })));
    return;
  }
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
