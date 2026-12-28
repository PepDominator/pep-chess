// Новые режимы: особые судоку с объяснениями, команды в «Сто к одному», испытания в «Пяти буквах» и пасьянсах
const { page, wait } = require('./lib');
module.exports = async ({ b, url, report }) => {
  const p = await page(b, report, { reducedMotion: 'reduce' });
  await p.open(url + 'sudoku/');
  for (const [k, name] of [['x', 'диагональное'], ['j', 'фигурное'], ['k', 'суммы'], ['t', 'термометры']]) {
    await p.click(`[data-s="${k}"]`); await p.click('#new-btn'); await wait(200); await p.waitForFunction((k) => __sdk.S && __sdk.S.kind === k && !document.getElementById('loading'), k); const r = await p.evaluate(() => { const S = __sdk.S, E = __sdk.E, one = E.solve(S.puz, 2, null, 50000).count; const g = S.puz.slice(); let n = 0; while (g.some((v) => !v) && n++ < 90) { const e = E.explain(g); if (!e || e.d !== S.sol[e.i]) return { one, bad: e }; g[e.i] = e.d; } return { one, bad: null }; });
    report(r.one === 1 && !r.bad, `судоку (${name}): решение одно, и каждый шаг объясняется`, r); await p.click('#t-hint'); report(await p.isVisible('#why-put'), `судоку (${name}): подсказка объясняет`);
    await p.evaluate(() => { const S = __sdk.S; for (let i = 0; i < 81; i++) if (!S.val[i]) { __sdk.select(i); __sdk.setDigit(S.sol[i]); } }); await wait(300); report(await p.locator('#win-ov').count() === 1, `судоку (${name}): решено`); await p.click('#w-menu');
  }
  await p.open(url + 'sto/'); await p.click('#team-btn'); await p.click('#tset .go'); await wait(500); await p.click('#acts [data-t="0"]'); await p.evaluate(() => { const c = __sto.G.cur, w = (i) => __sto.E.pretty(__sto.E.variants(c.item.board[i][0])[0]); __sto.teamAnswer(w(0)); for (let i = 1; i < c.item.board.length; i++) __sto.teamAnswer(w(i)); }); const t = await p.evaluate(() => ({ done: __sto.G.cur.done, score: __sto.G.team.score })); report(t.done && t.score[0] > 0 && t.score[1] === 0, '«Сто к одному»: командный раунд', t);
  await p.open(url + 'five/'); await p.click('#m-run'); await p.click('[data-r="m5"]'); for (let i = 0; i < 5; i++) { await p.evaluate(() => { for (const c of __five.G.answer) __five.press(c); __five.press('Enter'); }); await wait(2400); } report(/Марафон/.test(await p.innerText('#end-card')), '«Пять букв»: марафон');
  report(await p.evaluate(() => [...__five.VALID].every((w) => __five.dec(__five.enc(w)) === w) && !!__five.hardMiss('книга', { answer: 'весна', guesses: ['ветер'] })), '«Пять букв»: ссылка другу и сложный режим');
  for (const g of ['klondike', 'spider']) { await p.open(url + g + '/'); await p.selectOption('#ch', 'c'); await p.click('#new-btn'); await wait(400); await p.evaluate(() => { __cards.doMove('d'); __cards.undo(); __cards.M.time = 90; }); const n = await p.evaluate(() => __cards.M.mv.length); await p.evaluate(() => __cards.finish()); await wait(1800); report(n === 1 && /Испытание пройдено/.test(await p.innerText('#w-lines')), g + ': испытание без отмен и подсказок'); }
};
