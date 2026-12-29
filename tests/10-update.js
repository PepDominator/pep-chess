// Открытая страница обновляется сама, но только когда это никому не мешает
const fs = require('fs'), path = require('path'), { page, wait, ROOT } = require('./lib');
module.exports = async ({ b, url, report }) => {
  const v = JSON.parse(fs.readFileSync(path.join(ROOT, 'version.json'), 'utf8')).version, set = fs.readFileSync(path.join(ROOT, 'shared/pg-settings.js'), 'utf8'), home = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  report(set.includes(`PGVersion = '${v}'`) && home.includes(`Версия ${v} `), 'номер версии везде одинаковый', v);
  const p = await page(b, report, { reducedMotion: 'reduce' }); let now = v; await p.addInitScript(() => { window.__pgUpdGap = 0; window.__n = Math.random(); }); await p.route('**/version.json', (r) => r.fulfill({ json: { version: now } }));
  const hide = (h) => p.evaluate((h) => { Object.defineProperty(document, 'hidden', { get: () => h, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }, h);
  // открыть, скрыть, выпустить новую версию, вернуться; true — страница перезагрузилась
  const trip = async (g, act, look) => { now = v; await p.goto(url + g); await wait(900); await p.evaluate(() => { document.querySelectorAll('#pgl-ov, #pgi-banner, #pg-ov').forEach((e) => e.remove()); sessionStorage.removeItem('pgUpdate'); }); if (act) { await act(); await wait(500); } const n = await p.evaluate(() => window.__n); now = '99.0.0'; if (look) { await look(); } else { await hide(true); await wait(900); } await wait(700); return (await p.evaluate(() => window.__n)) !== n; };
  const all = ['', 'chess/', 'draughts/', 'klondike/', 'spider/', 'crossword/', 'sudoku/', 'nonogram/', 'words/', 'code/', 'five/', 'sto/', 'chess/puzzles/', 'chess/openings/', 'chess/endgames/', 'draughts/tasks/', 'nonogram/color/', 'sudoku/learn/'], bad = []; for (const g of all) if (!await trip(g)) bad.push(g || 'главная'); report(!bad.length, 'скрытая вкладка с меню обновляется сама (все 18 страниц)', bad);
  report(await trip('sudoku/', null, () => hide(false)), 'при возвращении на вкладку обновляется сразу');
  const play = []; for (const g of ['crossword', 'sudoku', 'nonogram', 'words', 'code', 'klondike', 'spider']) if (await trip(g + '/', () => p.click('#daily-btn'))) play.push(g); if (await trip('draughts/', () => p.click('#start-btn'))) play.push('draughts'); if (await trip('chess/', () => p.evaluate(() => initGame({ userCol: 'w', level: 1, inc: 0, minutes: 10 })))) play.push('chess'); if (await trip('sto/', () => p.evaluate(() => __sto.startGame('full')))) play.push('sto'); report(!play.length, 'идущая игра не прерывается', play);
  report(!await trip('sudoku/', () => p.click('#arch-btn')), 'открытое окно не закрывается'); report(!await trip('sudoku/', () => p.evaluate(() => { const i = document.createElement('input'); document.body.appendChild(i); i.focus(); })), 'набор текста не прерывается');
  report(!await trip('chess/', () => p.evaluate(() => { document.getElementById('setup-view-waiting').style.display = ''; })), 'ожидание соперника не прерывается');
  const f = await trip('five/', () => p.evaluate(() => { for (const c of 'кни') __five.press(c); })); await wait(500); report(f && await p.evaluate(() => __five.G.cur === 'кни'), 'five: после обновления слово и набранные буквы на месте');
  // новые файлы ещё не разошлись: страница не перезагружается по кругу
  await trip('words/'); let n = 0; p.on('framenavigated', () => n++); for (let i = 0; i < 4; i++) { await hide(true); await wait(400); } report(n === 0, 'повторно по кругу не перезагружается', n);
  now = '1.0.0'; await p.evaluate(() => sessionStorage.removeItem('pgUpdate')); await p.goto(url + 'code/'); await wait(700); n = 0; await hide(true); await wait(600); report(n === 0, 'на более старую версию не переходит', n);
};
