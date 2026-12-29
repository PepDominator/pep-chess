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
  const press = async (sel, what, must) => {
    await p.evaluate(() => navigator.clipboard.writeText('пусто')); await p.waitForSelector(sel, { state: 'visible' }); await p.click(sel); await wait(400);
    const r = await p.evaluate(async () => { const s = document.querySelector('.pgs-sheet'), q = s && s.firstElementChild.getBoundingClientRect(), top = q && document.elementFromPoint(q.left + q.width / 2, q.top + 20); return { open: !!s, top: !!(top && s.contains(top)), said: s ? s.querySelector('p').textContent : '', links: s ? [...s.querySelectorAll('a')].map((a) => a.href.length > 60) : [], clip: await navigator.clipboard.readText() }; });
    report(r.open && r.top && /скопирован/.test(r.said) && r.links.length === 3 && r.links.every(Boolean) && r.clip.includes(must) && r.clip.includes('http'), what + ': окно открылось, текст скопирован', r);
    await p.keyboard.press('Escape'); report(await p.locator('.pgs-sheet').count() === 0 && await p.locator(sel).isVisible(), what + ': окно закрылось, итог партии на месте');
  };
  const NAME = { five: 'Пять букв', crossword: 'Кроссворд дня', sudoku: 'Судоку дня', code: 'Ключворд дня', words: 'дня', nonogram: 'дня', klondike: 'дня', spider: 'дня' };
  for (const g of Object.keys(WIN)) {
    await p.open(url + g + '/', 900); if (g !== 'five') { await p.click('#daily-btn'); await wait(1300); await p.tidy(); }
    await p.evaluate(WIN[g]); await press(g === 'five' ? '#e-share' : '.pgs-share', g, NAME[g]);
  }
  await p.open(url + 'five/', 900); await p.click('#e-close'); await p.click('#m-free'); await wait(300); await p.evaluate(WIN.five); await press('#e-duel', 'слово другу', '?duel=');
  await p.open(url + 'klondike/', 900); await p.click('#new-btn'); await wait(700); await p.evaluate(() => __cards.finish()); await press('#w-send', 'расклад другу', '?deal=');
  // телефон: системное меню вызывается; если оно сразу отказало — своё окно
  const q = await page(b, report, { isMobile: true, hasTouch: true, viewport: { width: 390, height: 780 }, userAgent: 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/130 Mobile Safari/537.36' }); await q.open(url + 'five/');
  const m = await q.evaluate(async () => { const o = {}; navigator.share = async (d) => { o.sent = d.text; }; await PGShare.send('Привет http://localhost/'); o.a = !!document.querySelector('.pgs-sheet'); navigator.share = async () => { throw new DOMException('', 'AbortError'); }; await PGShare.send('Привет http://localhost/'); o.b = !!document.querySelector('.pgs-sheet'); const r = document.querySelector('.pgs-sheet > div').getBoundingClientRect(); o.fit = r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; return o; });
  report(/Привет/.test(m.sent) && !m.a && m.b && m.fit, 'телефон: системное меню, а при отказе — своё окно', m);
};
