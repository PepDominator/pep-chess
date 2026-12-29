// «Поделиться»: кнопка в каждой игре обязана дать видимый результат, даже если системное меню компьютера молчит
const { page, wait } = require('./lib');
const WIN = {
  five: () => { for (const c of __five.G.answer) __five.press(c); __five.press('Enter'); },
  crossword: () => __cw.solveAll(),
  sudoku: () => { const S = __sdk.S; for (let i = 0; i < 81; i++) if (!S.val[i]) { __sdk.select(i); __sdk.setDigit(S.sol[i]); } },
  code: () => { __kw.S.p.letters.forEach((l, i) => { if (!__kw.S.ans[i + 1]) { __kw.select(i + 1); __kw.setLetter(l); } }); },
  words: () => { for (const w of __ws.S.p.words) __ws.tryPath(w.cells); },
  nonogram: async () => { for (let i = 0; i < 230 && !document.querySelector('.pgs-share'); i++) { __ng.hint(); await new Promise((r) => setTimeout(r, 15)); } },
  klondike: () => __cards.finish(), spider: () => __cards.finish()
};
module.exports = async ({ b, url, report }) => {
  const p = await page(b, report, { reducedMotion: 'reduce', permissions: ['clipboard-read', 'clipboard-write'] });
  await p.addInitScript(() => { navigator.share = () => { window.__native = (window.__native || 0) + 1; return new Promise(() => {}); }; });      // меню Windows: ни окна, ни ошибки
  // открытка: в окне видна картинка, она же лежит в буфере; текст со ссылкой копируется отдельной кнопкой
  const card = async (sel, what, must) => {
    await p.evaluate(() => navigator.clipboard.writeText('пусто')); await p.waitForSelector(sel, { state: 'visible' }); await p.click(sel); await p.waitForSelector('.pgs-sheet .pic').catch(() => {}); await wait(900);
    const r = await p.evaluate(async () => { const s = document.querySelector('.pgs-sheet'), i = s && s.querySelector('.pic'), it = await navigator.clipboard.read(), q = s && s.firstElementChild.getBoundingClientRect(); return { pic: !!i && i.naturalWidth === 1080 && i.naturalHeight === 1350, fit: !!q && q.top >= 0 && q.bottom <= innerHeight, said: s ? s.querySelector('p').textContent : '', types: it.flatMap((x) => x.types).join(), links: s ? [...s.querySelectorAll('a')].filter((a) => a.href.length > 60).length : 0 }; });
    await p.click('.pgs-sheet [data-t]').catch(() => {}); await wait(300); const t = await p.evaluate(() => navigator.clipboard.readText());
    report(r.pic && r.fit && /скопирована/.test(r.said) && /image\/png/.test(r.types) && r.links === 3 && t.includes(must) && t.includes('http'), what + ': картинка показана и скопирована, текст тоже копируется', { ...r, t });
    await p.keyboard.press('Escape'); report(await p.locator('.pgs-sheet').count() === 0 && await p.locator(sel).isVisible(), what + ': окно закрылось, итог партии на месте');
  };
  const press = async (sel, what, must) => {
    await p.evaluate(() => navigator.clipboard.writeText('пусто')); await p.waitForSelector(sel, { state: 'visible' }); await p.click(sel); await wait(400);
    const r = await p.evaluate(async () => { const s = document.querySelector('.pgs-sheet'), q = s && s.firstElementChild.getBoundingClientRect(), top = q && document.elementFromPoint(q.left + q.width / 2, q.top + 20); return { open: !!s, top: !!(top && s.contains(top)), said: s ? s.querySelector('p').textContent : '', links: s ? [...s.querySelectorAll('a')].map((a) => a.href.length > 60) : [], clip: await navigator.clipboard.readText() }; });
    report(r.open && r.top && /скопирован/.test(r.said) && r.links.length === 3 && r.links.every(Boolean) && r.clip.includes(must) && r.clip.includes('http'), what + ': окно открылось, текст скопирован', r);
    await p.keyboard.press('Escape'); report(await p.locator('.pgs-sheet').count() === 0 && await p.locator(sel).isVisible(), what + ': окно закрылось, итог партии на месте');
  };
  const NAME = { five: 'Пять букв', crossword: 'Кроссворд дня', sudoku: 'Судоку дня', code: 'Ключворд дня', words: 'дня', nonogram: 'дня', klondike: 'дня', spider: 'дня' };
  for (const g of Object.keys(WIN)) {
    await p.open(url + g + '/', 900); if (g !== 'five') { await p.click('#daily-btn'); await wait(1300); await p.tidy(); }
    await p.evaluate(WIN[g]); await card(g === 'five' ? '#e-share' : '.pgs-share', g, NAME[g]);
  }
  await p.open(url + 'five/', 900); await p.click('#e-close'); await p.click('#m-free'); await wait(300); await p.evaluate(WIN.five); await press('#e-duel', 'слово другу', '?duel=');
  await p.open(url + 'klondike/', 900); await p.click('#new-btn'); await wait(700); await p.evaluate(() => __cards.finish()); await card('.pgs-share', 'обычная косынка', 'Косынка'); await press('#w-send', 'расклад другу', '?deal=');
  await p.open(url + 'draughts/', 900); await p.click('#start-btn'); await wait(1200); await p.tidy(); await p.locator('#board > *').nth(63).click(); await p.locator('#board > *').nth(54).click(); await wait(3500); await p.click('#resign-btn'); await card('.pgs-share', 'шашки', 'Поражение');
  await p.open(url + 'chess/', 900); await p.evaluate(() => { initGame({ userCol: 'w', level: 1, inc: 0, minutes: 10 }); game.move('e4'); historySAN.push('e4'); endGame('Соперник сдался', 'win'); }); await card('.pgs-share', 'шахматы', 'Победа');
  await p.open(url + 'sto/', 900); await p.evaluate(() => __sto.startGame('big')); await wait(1200); await p.click('#bacts .main'); await wait(500); await p.evaluate(() => __sto.endPass()); await p.click('#b-go2'); await wait(300); await p.evaluate(() => __sto.endPass()); await p.click('#b-end'); await card('.pgs-share', 'сто к одному', 'Сто к одному');
  // телефон: системное меню вызывается; если оно сразу отказало — своё окно
  const q = await page(b, report, { isMobile: true, hasTouch: true, viewport: { width: 390, height: 780 }, userAgent: 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/130 Mobile Safari/537.36' }); await q.open(url + 'five/');
  const m = await q.evaluate(async () => { const o = {}; navigator.share = async (d) => { o.sent = d.text; }; await PGShare.send('Привет http://localhost/'); o.a = !!document.querySelector('.pgs-sheet'); navigator.share = async () => { throw new DOMException('', 'AbortError'); }; await PGShare.send('Привет http://localhost/'); o.b = !!document.querySelector('.pgs-sheet'); const r = document.querySelector('.pgs-sheet > div').getBoundingClientRect(); o.fit = r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; return o; });
  const ph = await q.evaluate(async () => { document.querySelectorAll('.pgs-sheet').forEach((e) => e.remove()); const o = {}; navigator.canShare = () => true; navigator.share = async (d) => { o.text = d.text; o.file = d.files && d.files[0] && d.files[0].type + ' ' + (d.files[0].size > 5000); }; await PGShare.share({ path: 'five/', title: 'Пять букв', text: 'Пять букв', facts: [['4/6', 'попытки']], pic: { kind: 'five', rows: [[0, 1, 2, 0, 0], [2, 2, 2, 2, 2]] } }); return o; });
  report(ph.file === 'image/png true' && /http/.test(ph.text), 'телефон: в меню уходит картинка с подписью и ссылкой', ph);
  report(/Привет/.test(m.sent) && !m.a && m.b && m.fit, 'телефон: системное меню, а при отказе — своё окно', m);
};
