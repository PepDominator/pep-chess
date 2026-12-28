// Общее для проверок: свой сервер, браузер без доступа в интернет, учёт результатов
const http = require('http'), fs = require('fs'), path = require('path');
const outside = [];      // сюда попадёт любой ответ из интернета: список должен остаться пустым
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..'), GAMES = ['chess', 'draughts', 'klondike', 'spider', 'crossword', 'sudoku', 'nonogram', 'words', 'code', 'five', 'sto'];
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.wasm': 'application/wasm' };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function serve() {
  const s = http.createServer((q, r) => {
    let f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT)) { r.writeHead(403); return r.end(); } if (f.endsWith(path.sep)) f += 'index.html';
    fs.readFile(f, (e, b) => {
      if (e) { r.writeHead(404); return r.end(); } const h = { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-cache' }, m = /bytes=(\d+)-(\d*)/.exec(q.headers.range || '');
      if (m) { const a = +m[1], z = m[2] ? Math.min(+m[2], b.length - 1) : b.length - 1; r.writeHead(206, { ...h, 'Content-Range': `bytes ${a}-${z}/${b.length}`, 'Content-Length': z - a + 1 }); return r.end(b.subarray(a, z + 1)); }
      r.writeHead(200, { ...h, 'Content-Length': b.length }); r.end(b);
    });
  });
  return new Promise((ok) => s.listen(0, '127.0.0.1', () => ok({ url: `http://localhost:${s.address().port}/`, close: () => { s.closeAllConnections(); s.close(); } })));
}

// все адреса, кроме своего сервера, ведут в никуда — настоящая база данных недоступна
const browser = () => chromium.launch({ args: ['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1', '--no-proxy-server', '--autoplay-policy=no-user-gesture-required'] });

async function page(b, report, opt = {}) {
  const c = await b.newContext({ serviceWorkers: 'block', viewport: { width: 1280, height: 850 }, locale: 'ru-RU', timezoneId: 'Europe/Kyiv', ...opt }), p = await c.newPage(); p.setDefaultTimeout(15000);
  await c.route((u) => u.hostname !== 'localhost', (r) => r.abort());
  p.on('pageerror', (e) => report(false, 'ошибка на странице ' + new URL(p.url()).pathname, e.message)); p.on('dialog', (d) => d.accept().catch(() => {}));
  p.on('response', (r) => { const u = new URL(r.url()); if (/^http/.test(u.protocol) && u.hostname !== 'localhost') outside.push(u.hostname); });
  p.tidy = () => p.evaluate(() => document.querySelectorAll('#pgl-ov, #pgi-banner').forEach((e) => e.remove())); p.open = async (u, ms = 700) => { await p.goto(u); await wait(ms); await p.tidy(); }; return p;
}
module.exports = { ROOT, GAMES, serve, browser, page, wait, outside };
