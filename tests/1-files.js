// Все ли файлы загружены и подходят ли они друг другу. Чаще всего ломается именно это: часть файлов не долетела до GitHub
const fs = require('fs'), path = require('path'), crypto = require('crypto'), vm = require('vm'), { ROOT, GAMES } = require('./lib');
module.exports = async ({ report }) => {
  const read = (f) => fs.readFileSync(path.join(ROOT, f)), has = (f) => fs.existsSync(path.join(ROOT, f)), text = (f) => read(f).toString('utf8'), dirs = [''].concat(GAMES.map((g) => g + '/')), pages = [...dirs, 'licenses/', 'profile/', 'chess/puzzles/'].filter((d) => has(d + 'index.html')).map((d) => d + 'index.html');
  report(pages.length === GAMES.length + 4, 'все страницы на месте', pages.length); let miss = [], old = new Set(), vers = new Map();
  for (const f of pages) {
    const s = text(f), dir = path.posix.dirname(f); for (const m of s.matchAll(/(?:src|href)="([^"#]+?)(?:\?v=(\w+))?"/g)) {
      if (/^(https?:|data:|mailto:|javascript:|\/\/)|[$'{+]/.test(m[1])) continue; let q = path.posix.join(dir, m[1].split('?')[0]); if (m[1].startsWith('/')) q = m[1].slice(1); if (q === '.' || q.endsWith('/')) q = path.posix.join(q, 'index.html'); if (q.startsWith('..')) continue; if (!has(q)) { miss.push(f + ' → ' + q); continue; }
      if (m[2] && q.startsWith('shared/') && crypto.createHash('md5').update(read(q)).digest('hex').slice(0, 10) !== m[2]) old.add(q); }
    const v = /(\d+\.\d+\.\d+) · \d+ [а-я]+ \d{4}/.exec(s); if (v) vers.set(f, v[1]);
  }
  report(!miss.length, 'файлы, на которые ссылаются страницы, на месте', miss.slice(0, 5)); report(!old.size, 'общие файлы той же версии, что и страницы (если нет — загрузились не все файлы архива)', [...old]);
  const top = (/^## (\d+\.\d+\.\d+)/m.exec(text('CHANGELOG.md')) || [])[1], odd = [...vers].filter(([, v]) => v !== top); report(vers.size >= 12 && !odd.length, 'на всех страницах одна версия — ' + top, odd);
  const lost = []; for (const d of dirs) { const f = d + 'service-worker.js'; if (!has(f)) { lost.push(f); continue; } for (const m of text(f).matchAll(/'(\.{1,2}\/[\w./-]+\.(?:js|css|json|png|html|woff2|mp3|wasm))'/g)) { const q = path.posix.join(d || '.', m[1]); if (!has(q)) lost.push(f + ' → ' + q); } } report(!lost.length, 'список файлов для игры без интернета верный', lost.slice(0, 5));
  const broken = [], walk = (d) => fs.readdirSync(path.join(ROOT, d), { withFileTypes: true }).forEach((e) => { const f = path.posix.join(d, e.name); if (/^(\.git|tests)$|node_modules/.test(e.name)) return; if (e.isDirectory()) return walk(f); try { if (f.endsWith('.json')) JSON.parse(text(f)); else if (f.endsWith('.js')) new vm.Script(text(f), { filename: f }); } catch (x) { if (!/import|export|await/.test(x.message)) broken.push(f + ': ' + x.message); } }); walk('.'); report(!broken.length, 'файлы программ и слов не повреждены', broken.slice(0, 5));
  const pz = [1, 2, 3, 4, 5, 'day'].map((n) => `chess/puzzles/${n}.txt`), rows = pz.filter(has).flatMap((f) => text(f).trim().split('\n')); report(rows.length > 7000 && rows.every((r) => /^\w{5},[^,]+_[wb]_[^,]+,[a-h1-8qrbn.]+,\d+,[a-t-]+$/.test(r)), 'шахматные задачи на месте', rows.length);
  // задания дня: файл на этот и следующий месяц, на каждый день
  const now = new Date(); for (const add of [0, 1]) { const d = new Date(now.getFullYear(), now.getMonth() + add, 1), k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`, ok = has(`data/daily/${k}.json`) && has(`data/daily/${k}-cross.json`); report(ok, 'задания дня готовы: ' + k); if (!ok) continue; const s = text(`data/daily/${k}.json`), last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); const j = JSON.parse(s); report(s.length > 1000 && typeof j === 'object', `задания дня за ${k} читаются`, s.length); }
};
