// Музыка и звуки — два отдельных выключателя: проверяем все сочетания
const { GAMES, page, wait } = require('./lib');
module.exports = async ({ b, url, report }) => {
  for (const g of [''].concat(GAMES.map((x) => x + '/'))) for (const [so, mu] of g ? [[false, true], [true, false]] : [[true, true], [false, true], [true, false], [false, false]]) {
    const p = await page(b, report); await p.open(url + g, 500); await p.evaluate(([s, m]) => PGS.set({ sound: s, music: m }), [so, mu]); await p.mouse.click(4, 4);
    if (mu) await p.waitForFunction(() => PGMusic._.a && !PGMusic._.a.paused && PGMusic._.a.currentTime > 0.3, null, { timeout: 12000 }).catch(() => {}); else await wait(900);
    const r = await p.evaluate(async () => { const a = PGMusic._.a, s = new Audio('data:audio/wav;base64,UklGRiQFAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAFAAAA' + 'A'.repeat(1700)); await s.play().catch(() => {}); return { music: !!(a && !a.paused && a.currentTime > 0.3), sound: !s.paused || s.ended, state: PGMusic.status }; });
    report(r.music === mu && r.sound === so, `${g || 'главная'}: звуки ${so ? 'вкл' : 'выкл'}, музыка ${mu ? 'вкл' : 'выкл'}`, r); await p.context().close();
  }
};
