// Архив: задания прошлых дней решаются отдельно и не портят сегодняшнее задание, серию и таблицу
const { page, wait } = require('./lib');
const WIN = {
  crossword: () => __cw.solveAll(),
  sudoku: () => { const S = __sdk.S; for (let i = 0; i < 81; i++) if (!S.val[i]) { __sdk.select(i); __sdk.setDigit(S.sol[i]); } },
  code: () => { __kw.S.p.letters.forEach((l, i) => { if (!__kw.S.ans[i + 1]) { __kw.select(i + 1); __kw.setLetter(l); } }); },
  words: () => { for (const w of __ws.S.p.words) __ws.tryPath(w.cells); },
  nonogram: async () => { for (let i = 0; i < 230 && __ng.S && !__ng.S.done; i++) { __ng.hint(); await new Promise((r) => setTimeout(r, 12)); } },
  klondike: () => { __cards.doMove('d'); __cards.finish(); }, spider: () => { __cards.doMove('d'); __cards.finish(); }
};
const TOUCH = {      // один ход, чтобы задание считалось начатым
  crossword: () => { const S = __cw.S, i = S.puz.grid.flat().findIndex(Boolean); S.val[i] = 'Я'; }, sudoku: () => { const S = __sdk.S, i = S.val.findIndex((v) => !v); __sdk.select(i); __sdk.setDigit(S.sol[i]); },
  code: () => { const i = __kw.S.ans.findIndex((v, k) => k && !v); __kw.select(i); __kw.setLetter(__kw.S.p.letters[i - 1]); }, words: () => __ws.tryPath(__ws.S.p.words[0].cells), nonogram: () => __ng.hint(), klondike: () => __cards.doMove('d'), spider: () => __cards.doMove('d')
};
module.exports = async ({ b, url, report }) => {
  const p = await page(b, report, { reducedMotion: 'reduce' }); await p.clock.install({ time: new Date('2027-01-03T12:00:00') }).catch(() => {});
  const pick = async (d) => { await p.click('#arch-btn'); await wait(150); if (d < '2027') await p.click('.pgd-arch [data-m="-1"]'); await p.click(`.pgd-arch [data-k="${d}"]`); await wait(900); };
  const st = (g) => p.evaluate((g) => { const s = JSON.parse(localStorage.getItem(g + 'Stats')) || {}, has = (k) => localStorage.getItem(g + k) !== null; return { arch: Object.keys((s.arch || {}).best || {}), res: Object.keys((s.daily || {}).results || {}), streak: (s.daily || {}).streak || 0, saveA: has('ArchSave'), saveD: has('DailySave') }; }, g);
  for (const g of Object.keys(WIN)) {
    await p.open(url + g + '/', 900); await p.click('#daily-btn'); await wait(1000); await p.tidy(); await p.evaluate(TOUCH[g]); await p.click('#menu-btn'); await wait(200);
    await p.click('#arch-btn'); const cal = await p.evaluate(() => [...document.querySelectorAll('.pgd-arch [data-k]')].filter((x) => !x.disabled).map((x) => x.dataset.k)); await p.keyboard.press('Escape');
    await pick('2026-12-25'); await p.evaluate(TOUCH[g]); await p.click('#menu-btn'); await wait(200); const mid = await st(g), card = await p.isVisible('#old-arch'); await p.click('#old-arch-btn'); await wait(700); await p.evaluate(WIN[g]); await wait(1800);
    const e = await st(g); report(cal.join() === '2027-01-01,2027-01-02' && card && mid.saveA && mid.saveD && e.arch.join() === '2026-12-25' && !e.res.length && !e.streak && !e.saveA && e.saveD, g + ': прошлый день решён, сегодняшнее задание, серия и рекорды не тронуты', { cal, card, mid, e });
    await p.open(url + g + '/', 900); await p.click('#arch-btn'); await p.click('.pgd-arch [data-m="-1"]'); report(await p.locator('.pgd-arch .done').count() === 1 && /Решено 1 из 13/.test(await p.innerText('.pgd-arch p')), g + ': в календаре день отмечен'); await p.keyboard.press('Escape');
  }
  await p.open(url + 'five/', 900); await p.click('#pg-ov .x, #pg-ov button').catch(() => {}); await p.evaluate(() => document.querySelectorAll('#pg-ov').forEach((e) => e.remove()));
  await p.evaluate(() => { __five.press('к'); }); await pick('2026-12-30'); const a = await p.evaluate(() => ({ mode: __five.mode, ok: __five.G.answer === __five.dailyWord('2026-12-30') })); await p.evaluate(() => { for (const c of __five.G.answer) __five.press(c); __five.press('Enter'); }); await wait(2600);
  const f = await st('five'), txt = await p.innerText('#end-card'); report(a.mode === 'arch' && a.ok && /Из архива · 30 декабря/.test(txt) && f.arch.join() === '2026-12-30' && !f.res.length, 'five: слово прошлого дня', { a, f, txt });
  await p.click('#e-close'); await wait(400); report(await p.evaluate(() => __five.mode === 'daily' && __five.G.date === '2027-01-03' && __five.G.cur === 'к'), 'five: после архива вернулось сегодняшнее слово с набранной буквой');
  // слово из архива видно на главной и открывается оттуда
  await pick('2026-12-28'); await p.evaluate(() => __five.press('м')); await p.open(url, 900); const hb = p.locator('a[href*="continue=fiveArchSave"]'); const seen = await hb.count() === 1; if (seen) { await hb.first().click(); await wait(1500); await p.tidy(); } report(seen && await p.evaluate(() => __five.mode === 'arch' && __five.G.date === '2026-12-28' && __five.G.cur === 'м'), 'five: слово из архива продолжается с главной');
  // «Другой день»: открывается выбранное слово, а начатые остаются каждое на своей дате
  { const now = () => p.evaluate(() => [__five.mode, __five.G.date, __five.G.answer === __five.dailyWord(__five.G.date), __five.G.cur || '', __five.G.guesses.join()].join('|')), go = async (d) => { await p.click('#run-bar button'); await wait(150); const m = d.slice(0, 7); for (let i = 0; i < 3 && !(await p.locator(`.pgd-arch [data-k="${d}"]`).count()); i++) await p.click('.pgd-arch [data-m="-1"]'); await p.click(`.pgd-arch [data-k="${d}"]`); await wait(500); return now(); };
    await p.evaluate(() => { for (const c of 'етер') __five.press(c); }); await p.keyboard.press('Enter'); await wait(1800); const x = [await go('2026-12-23'), await go('2026-12-24')]; await p.evaluate(() => __five.press('к')); x.push(await go('2026-12-23')); await p.evaluate(() => __five.press('л')); x.push(await go('2026-12-24'), await go('2026-12-23')); await p.click('#run-bar button'); await p.click('.pgd-arch [data-m="-1"]'); const n = await p.locator('.pgd-arch .cal .now').count(); await p.keyboard.press('Escape');
    report(x.map((v) => v.split('|')).every((v, i) => v[0] === 'arch' && v[1] === ['2026-12-23', '2026-12-24'][i % 2] && v[2] === 'true') && x[3].includes('|к|') && x[4].includes('|л|') && n === 3, 'five: «Другой день» открывает выбранное слово, начатые не теряются', { x, n }); }
  // в календаре — лучший из двух результатов
  { const c = await p.evaluate(() => { const f = (R, B, lost) => { PGDaily.archive({ title: 't', stats: { daily: { results: { '2027-01-02': R } }, arch: { best: { '2027-01-02': B } } }, lost, pick() {} }); const e = document.querySelector('.pgd-arch [data-k="2027-01-02"]'), r = e.className.trim() + ' ' + e.textContent; document.querySelector('.pgd-arch .x').click(); return r; }, L = (v) => !v || v > 6; return [f(4, 7, L), f(0, 3, L), f(5, 3, L), f(0, 7, L)]; }); report(/^done/.test(c[0]) && /^done/.test(c[1]) && /^done/.test(c[2]) && /^lost/.test(c[3]), 'календарь: угаданное слово не становится проигранным после повтора', c); }
  // прошлые недели
  const q = await page(b, report, { reducedMotion: 'reduce' }); await q.clock.install({ time: new Date('2027-01-13T12:00:00') });
  for (const [g, all, id] of [['crossword', 3, '2026-W53'], ['code', 2, '2026-12-28']]) {
    await q.open(url + g + '/', 900); await q.click('#arch-btn'); const n = await q.locator('.pgd-arch [data-w]').count(); await q.click(`.pgd-arch [data-w="${id}"]`); await wait(1800); await q.evaluate(TOUCH[g]); await q.click('#menu-btn'); await wait(200); const card = await q.isVisible('#old-archw'); await q.click('#old-archw-btn'); await wait(800); const wk = await q.evaluate((g) => (g === 'code' ? __kw : __cw).S.week, g); await q.evaluate(WIN[g]); await wait(1800);
    const s = await q.evaluate((g) => { const s = JSON.parse(localStorage.getItem(g + 'Stats')); return { a: Object.keys((s.arch || {}).best || {}), w: Object.keys((s.weekly || {}).results || {}), left: localStorage.getItem(g + 'ArchWeekSave') }; }, g); report(n === all && card && wk === id && s.a.join() === 'w' + id && !s.w.length && !s.left, g + ': прошлая неделя решена отдельно от текущей', { n, card, wk, s });
  }
};
