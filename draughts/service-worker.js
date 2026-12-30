// Офлайн-кэш: тяжёлые файлы движка (8 МБ) НЕ скачиваются при установке — кэшируются при первом использовании
// (первая партия с компьютером или фоновая докачка не на мобильном интернете) и дальше берутся из кэша сразу; остальное — сеть в приоритете,
// чтобы обновления index.html подхватывались без ручной очистки кэша.
const CACHE = 'pep-draughts-v43';
const ASSETS = ['./index.html', './manifest.json',
  './favicon.png', './icon-192.png', './icon-512.png', './icon-maskable-512.png'];
// общие модули страницы (site/shared/) — сохраняем сразу при установке, иначе после первого открытия без интернета их может не оказаться
const SHARED = ['../shared/pg-theme.css', '../shared/pg-art.js', '../shared/pg-card.js', '../shared/fonts/geologica-cyrillic.woff2', '../shared/fonts/geologica-latin.woff2', '../shared/pg-settings.js', '../shared/pg-music.js', '../shared/pg-chat.js', '../shared/pg-turn.js', '../shared/pg-sync.js', '../shared/pg-friends.js', '../shared/pg-ach.js', '../shared/pg-rules.js', '../shared/pg-tutor.js'];
const TASKS = ['./tasks/index.html', './tasks/ru.txt', './tasks/intl.txt', './openings/index.html'];      // задачи
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(TASKS.map((u) => c.add(u).catch(() => {})))));
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS.concat(SHARED))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const ks = (await caches.keys()).filter((k) => k.startsWith('pep-draughts-') && k !== CACHE), cur = await caches.open(CACHE);
    for (const k of ks) { const c = await caches.open(k); for (const f of ['./scan_normal.js', './scan_normal.data']) { const hit = await c.match(f); if (hit && !(await cur.match(f))) await cur.put(f, hit); } await caches.delete(k); }   // уже скачанный движок переносим, а не качаем заново
    await self.clients.claim();
  })());
});
// вкладка просит показать уведомление о ходе — запоминаем, какая именно
self.addEventListener('message', (e) => { const n = e.data && e.data.pgNotify; if (n) e.waitUntil(self.registration.showNotification(n[0], Object.assign({}, n[1], { data: Object.assign({}, n[1].data, { client: e.source && e.source.id }) })).catch(() => {})); });
// нажали на уведомление — возвращаемся на вкладку с этой партией; если её закрыли — на другую вкладку этой же игры, а если таких нет, открываем игру заново
self.addEventListener('notificationclick', (e) => {
  e.notification.close(); const id = (e.notification.data || {}).client, here = (x) => x && x.url.startsWith(self.registration.scope);
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((l) => { const c = l.find((x) => x.id === id && here(x)) || l.find(here); return c ? c.focus() : self.clients.openWindow(self.registration.scope); }));
});
self.addEventListener('fetch', (e) => {
  if (/\/shared\/music\//.test(e.request.url)) return;      // музыку страница хранит сама, отдельно от версии игры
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
  if (req.mode === 'navigate') { const idx = await cache.match(/\/tasks\//.test(new URL(req.url).pathname) ? './tasks/index.html' : /\/openings\//.test(new URL(req.url).pathname) ? './openings/index.html' : './index.html'); if (idx) return idx; }
  return bad || Response.error();
}
