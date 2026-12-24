// Офлайн-кэш кроссвордов. Сеть в приоритете (обновления подхватываются сами); чистим только свои кэши (префикс pep-crossword-).
const CACHE = 'pep-crossword-v13';
const ASSETS = ['./index.html', './dict.json', './manifest.json', './favicon.png', './icon-192.png', './icon-512.png', './icon-maskable-512.png'];
// общие модули страницы (site/shared/) — сохраняем сразу при установке, иначе после первого открытия без интернета их может не оказаться
const SHARED = ['../shared/pg-theme.css', '../shared/pg-art.js', '../shared/fonts/geologica-cyrillic.woff2', '../shared/fonts/geologica-latin.woff2', '../shared/pg-settings.js', '../shared/pg-music.js', '../shared/pg-sync.js', '../shared/pg-daily.js', '../shared/pg-records.js', '../shared/pg-ach.js', '../shared/pg-rules.js', '../shared/pg-tutor.js'];
// готовые задания этого и следующего месяца: чтобы задание дня открывалось без интернета (файла может и не быть — установке это не мешает)
const DAILY = () => { const d = new Date(), y = d.getFullYear(), m = d.getMonth(), days = [new Date(y, m, d.getDate() - ((d.getDay() + 6) % 7)), new Date(y, m, 1), new Date(y, m + 1, 1)];      // суперкроссворд лежит в файле месяца, на который пришёлся понедельник
  return [...new Set(days.map((x) => '../data/daily/' + x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-cross.json'))]; };
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS.concat(SHARED)).then(() => Promise.all(DAILY().map((u) => c.add(u).catch(() => {}))))).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('pep-crossword-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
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
