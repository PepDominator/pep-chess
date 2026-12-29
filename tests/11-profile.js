// Личный кабинет: подписи графиков видны целиком на телефоне и компьютере
const { page, wait } = require('./lib');
module.exports = async ({ b, url, report }) => {
  for (const [name, width, height] of [['компьютер', 1280, 850], ['телефон', 390, 780], ['маленький телефон', 320, 640]]) {
    const p = await page(b, report, { viewport: { width, height }, reducedMotion: 'reduce' }); await p.clock.install({ time: new Date('2026-12-29T12:00:00') }); await p.open(url, 900);
    await p.evaluate(() => { const d = {}, r = {}; for (let i = 0; i < 30; i++) { const t = new Date(2026, 11, 29 - i, 12), k = t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0'); d[k] = { g: 1, t: 1, q: 0, w: 0, n: (i * 7) % 13 }; r[k] = 300000 + i * 9000; } localStorage.setItem('pgAch', JSON.stringify({ u: {}, c: {}, d, p: [] })); localStorage.setItem('sudokuStats', JSON.stringify({ solved: {}, best: {}, daily: { results: r } })); });
    await p.open(url, 900); await p.evaluate(() => openMyProfile()); await wait(700); const t = p.getByText('Статистика', { exact: true }); if (await t.count()) await t.first().click(); await wait(500);
    const r = await p.evaluate(() => [...document.querySelectorAll('svg.pf-chart')].map((s) => { const v = s.viewBox.baseVal; return { n: s.querySelectorAll('text').length, cut: [...s.querySelectorAll('text')].filter((x) => { const q = x.getBBox(); return q.x < v.x || q.x + q.width > v.x + v.width || q.y + q.height > v.y + v.height + 1; }).map((x) => x.textContent), over: [...s.querySelectorAll('text')].map((x) => x.getBBox()).filter((q, i, l) => l.some((o, j) => j > i && q.x < o.x + o.width && o.x < q.x + q.width && q.y < o.y + o.height && o.y < q.y + q.height)).length }; }));
    report(r.length === 2 && r.every((x) => x.n > 4 && !x.cut.length && !x.over), name + ': подписи графиков не обрезаны', r); if (process.env.SHOT) for (const q of ['perday', 'dchart']) await p.locator('#pf-' + q).screenshot({ path: `/tmp/pf-${width}-${q}.png` }); await p.context().close();
  }
};
