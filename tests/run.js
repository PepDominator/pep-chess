// Запускает все проверки по очереди и пишет итог простыми словами
const fs = require('fs'), path = require('path'), { serve, browser, outside } = require('./lib');
const TITLES = { 1: 'Файлы и версии', 2: 'Игры, сохранения и главная', 3: 'Музыка и звуки', 4: 'Синхронизация между устройствами', 5: 'Кнопки в окнах разного размера', 6: 'Режимы и испытания', 7: 'Задачи, дебюты и цветные кроссворды', 8: 'Кнопка «Поделиться»', 9: 'Архив прошлых дней', 10: 'Обновление открытой страницы', 11: 'Личный кабинет' };
(async () => {
  const only = process.argv[2], list = fs.readdirSync(__dirname).filter((f) => /^\d+-.*\.js$/.test(f) && (!only || f.split('-')[0] === only)).sort((a, b) => parseInt(a, 10) - parseInt(b, 10)), out = []; let bad = 0; const srv = await serve();
  for (const f of list) {
    const t = Date.now(), fails = []; let n = 0; console.log('\n== ' + TITLES[parseInt(f, 10)]);
    const report = (ok, text, more) => { n++; if (!ok) fails.push(text + (more === undefined ? '' : ' — ' + (typeof more === 'string' ? more : JSON.stringify(more)).slice(0, 300))); console.log(ok ? '  ✓ ' + text : '  ✗ ' + fails[fails.length - 1]); return ok; };
    const b = await browser(); let timer; try { await Promise.race([require(path.join(__dirname, f))({ b, url: srv.url, report }), new Promise((_, no) => { timer = setTimeout(() => no(new Error('не уложилась в 10 минут')), 600000); })]); } catch (e) { report(false, 'проверка не дошла до конца', String(e.message || e).split('\n').slice(0, 3).join(' ')); }
    clearTimeout(timer); await b.close(); bad += fails.length; out.push({ title: TITLES[parseInt(f, 10)], n, fails, s: Math.round((Date.now() - t) / 1000) });
  }
  if (outside.length) { bad++; out[out.length - 1].fails.push('проверки не должны выходить в интернет: ' + [...new Set(outside)].join(', ')); }
  srv.close(); const ver = (/(\d+\.\d+\.\d+)/.exec(fs.readFileSync(path.join(__dirname, '..', 'CHANGELOG.md'), 'utf8')) || [])[1] || '?', esc = (x) => x.replace(/[|<>]/g, ' ').replace(/\n/g, ' ');
  const md = [`## ${bad ? '❌ Найдены проблемы: ' + bad : '✅ Всё в порядке'} — версия ${ver}`, '', '| | Что проверено | Проверок | Секунд |', '| --- | --- | --- | --- |', ...out.map((o) => `| ${o.fails.length ? '❌' : '✅'} | ${o.title} | ${o.n} | ${o.s} |`), ''].concat(out.flatMap((o) => (o.fails.length ? [`### ${o.title}`, ...o.fails.map((x) => '- ' + esc(x)), ''] : []))).join('\n');
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, md + '\n'); if (process.env.GITHUB_ACTIONS) for (const o of out) for (const x of o.fails) console.log(`::error title=${o.title}::${x.replace(/\n/g, ' ')}`);
  console.log('\n' + (bad ? 'НАЙДЕНЫ ПРОБЛЕМЫ: ' + bad : 'ВСЁ В ПОРЯДКЕ')); process.exit(bad ? 1 : 0);
})();
