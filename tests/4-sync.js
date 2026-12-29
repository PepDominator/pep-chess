// Два устройства одного игрока: вместо настоящей базы — замена в памяти
const { page, wait } = require('./lib');
module.exports = async ({ b, url, report }) => {
  let store = {}, devs = [], seq = 0;
  async function device() {
    const p = await page(b, report), c = p.context(), D = { p, on: true }, net = (f) => async (_, ...a) => { if (!D.on) throw new Error('offline'); return f(...a); }, rows = () => Object.entries(store).map(([key, data]) => ({ key, data })); devs.push(D);
    await c.exposeBinding('__get', net((k) => store[k] || null)); await c.exposeBinding('__all', net(rows));
    await c.exposeBinding('__cas', net((k, old, d) => { if (JSON.stringify(store[k] || null) !== old) return false; d.at = ++seq; store[k] = d; for (const o of devs) if (o !== D && o.on) o.p.evaluate(([k, d]) => window.__cb && window.__cb([{ key: k, data: d }], false), [k, d]).catch(() => {}); return true; }));
    await c.addInitScript(() => { window.__pgSyncSlowMs = 200; window.__pgSyncGameMs = 200; window.__pgBackend = { onUser(cb) { window.__login = () => cb({ uid: 'u1', name: 'T' }); if (!localStorage.getItem('testGuest')) setTimeout(window.__login, 50); }, get: (u, k) => __get(k), async update(u, k, fn) { for (let i = 0; i < 9; i++) { const c = await __get(k), d = fn(c && JSON.parse(JSON.stringify(c))); if (!d) return null; if (await __cas(k, JSON.stringify(c), d)) return d; } }, listen(u, cb) { window.__cb = cb; __all().then((a) => cb(a, true)).catch(() => {}); return () => {}; }, signIn() {}, signOut() {} }; });
    D.get = (k) => p.evaluate((k) => JSON.parse(localStorage.getItem(k) || 'null'), k); D.set = (k, v) => p.evaluate(([k, v]) => (v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v))), [k, v]);
    D.back = async () => { D.on = true; await p.evaluate((a) => __cb(a, true), rows()); await p.evaluate(() => PGSync.syncNow()); await wait(900); }; await p.open(url, 900); return D;
  }
  const clean = async () => { for (const d of devs) await d.p.context().close(); devs = []; store = {}; }, cloud = (k) => (store[k] && store[k].v ? JSON.parse(store[k].v) : null), stats = (n) => ({ solved: { '9-1': n }, best: { '9-1': 90000 } });

  { const A = await device(), B = await device(); await A.set('sudokuStats', stats(2)); await wait(1500); report((await B.get('sudokuStats') || {}).solved?.['9-1'] === 2, 'статистика приходит на второе устройство', await B.get('sudokuStats'));
    A.on = B.on = false; await A.set('sudokuStats', stats(5)); await B.set('sudokuStats', stats(4)); await A.back(); await B.back(); await A.back(); const n = [await A.get('sudokuStats'), await B.get('sudokuStats'), cloud('sudokuStats')].map((s) => s && s.solved['9-1']); report(n.join() === '7,7,7', 'победы, набранные без интернета на двух устройствах, складываются: 2 + 3 + 2 = 7', n); await clean(); }

  { const A = await device(); await A.set('sudokuStats', stats(5)); await wait(1500); await A.p.reload(); await wait(1500); await A.p.reload(); await wait(1500); report(cloud('sudokuStats').solved['9-1'] === 5, 'перезагрузка страницы ничего не прибавляет', cloud('sudokuStats')); await clean(); }

  { const A = await device(), g = (id, n) => ({ v: 1, id, dev: 'x', userCol: 'w', level: 2, inc: 5, timers: { w: 500, b: 500 }, san: ['e4', 'e5', 'Nf3', 'Nc6'].slice(0, n), at: Date.now() }); await A.set('chessCurrent', g('p1', 2)); await wait(1500); const B = await device(); report((await B.get('chessCurrent') || {}).id === 'p1', 'начатая шахматная партия видна на втором устройстве'); await A.set('chessCurrent', null); await wait(1500); report(await B.get('chessCurrent') === null, 'законченная партия исчезает и на втором устройстве'); await clean(); }

  { const A = await device(), B = await device(); A.on = B.on = false; await A.set('puzzleSeen', ['aaaaa', 'bbbbb!']); await B.set('puzzleSeen', ['bbbbb', 'ccccc']); await A.back(); await B.back(); await A.back(); const l = [await A.get('puzzleSeen'), await B.get('puzzleSeen')].map((x) => (x || []).join()); report(l[0] === 'aaaaa,bbbbb,bbbbb!,ccccc' && l[0] === l[1], 'решённые шахматные задачи с двух устройств объединяются', l); await clean(); }

  { const A = await device(), B = await device(); await A.set('pgSettings', { ...(await A.get('pgSettings') || {}), home: { order: ['sto'], fav: ['sto'] } }); await wait(1800); const first = await B.p.evaluate(() => document.querySelector('.games .game').dataset.g); report(first === 'sto', 'порядок игр на главной переходит на второе устройство', first); await clean(); }

  for (const [was, copy, want] of [[0, 5, 5], [5, 5, 5], [8, 5, 8]]) { if (was) { const A = await device(); await A.set('sudokuStats', stats(was)); await wait(1500); await clean2(); } const D = await device0(); await D.p.evaluate((d) => PGHome.backup.restore(d), { sudokuStats: JSON.stringify(stats(copy)) }); await D.p.evaluate(() => __login()); await wait(2200); const n = [await D.get('sudokuStats'), cloud('sudokuStats')].map((s) => s && s.solved['9-1']); report(n[0] === want && n[1] === want, `резервная копия (${copy}) и облако (${was}) не удваиваются`, n); await clean(); }
  async function clean2() { for (const d of devs) await d.p.context().close(); devs = []; }
  async function device0() { const before = store; store = {}; const D = await device(); await D.p.evaluate(() => { localStorage.clear(); localStorage.setItem('testGuest', '1'); }); store = before; await D.p.reload(); await wait(800); return D; }

  // случайные истории: несколько устройств, задержки, обрывы связи, потерянные ответы. Итог обязан совпасть с настоящим числом побед
  const { run, CASES } = require('./sync-sim'); for (const [name, o, count] of CASES) { let bad = null, n = 0; for (let s = 1; s <= count; s++) { const r = await run(s * 7919, o); if (!r.ok) { n++; bad = bad || { s, v: r.v, total: r.total }; } } report(!n, `${count} случайных историй (${name}): счёт сходится`, bad); }

  // архив: у каждой даты своё сохранение. На компьютере начато 25-е, на телефоне закончили 26-е — 25-е остаётся
  { const A = await device(), B = await device(), T = { five: (d) => ({ date: d, answer: 'ветер', guesses: ['касса'], done: false }), klondike: (d) => ({ dateKey: d, mv: ['d'] }), spider: (d) => ({ dateKey: d, mv: ['d'] }) }, K = ['sudoku', 'crossword', 'nonogram', 'code', 'words', 'klondike', 'spider', 'five'], mk = (g, d) => (T[g] || ((x) => ({ dateKey: x, time: 99999, val: [1] })))(d), bad = [];
    for (const g of K) { await A.set(g + 'ArchSave', mk(g, '2026-12-25')); await B.set(g + 'ArchSave', mk(g, '2026-12-26')); } await wait(3000);
    const days = (D, g) => D.p.evaluate((k) => PGSync.arch.days(k).sort().join(), g + 'ArchSave');
    for (const g of K) if (await days(A, g) !== '2026-12-25,2026-12-26' || await days(B, g) !== '2026-12-25,2026-12-26') bad.push(g + ' обе даты: ' + await days(A, g) + ' / ' + await days(B, g));
    A.on = false; for (const g of K) { await A.set(g + 'ArchSave', mk(g, '2026-12-25')); await B.set(g + 'ArchSave', null); } await wait(2500); await A.back(); await wait(1500);
    for (const g of K) { const s = await A.get(g + 'ArchSave'); if (await days(A, g) !== '2026-12-25' || await days(B, g) !== '2026-12-25' || !s || (s.dateKey || s.date) !== '2026-12-25') bad.push(g + ': ' + await days(A, g) + ' / ' + await days(B, g)); }
    report(!bad.length, 'архив: законченная на одном устройстве дата не трогает начатую на другом (все восемь игр)', bad);
    for (const g of K) await A.set(g + 'ArchSave', null); await wait(2500); const left = []; for (const g of K) if (await days(B, g)) left.push(g); report(!left.length, 'архив: законченная дата убирается и на втором устройстве', left); await clean(); }

  // запись из версии 2.36 (одна на всю игру) переезжает на полку, а более свежее не затирает
  { store.sudokuArchSave = { k: 'sudokuArchSave', v: JSON.stringify({ dateKey: '2026-12-25', time: 99999, val: [1] }), del: false, t: Date.now() - 5000, dev: 'old', at: ++seq }; store.fiveArchSave = { k: 'fiveArchSave', v: JSON.stringify({ date: '2026-12-24', answer: 'ветер', guesses: ['касса'], done: false }), del: false, t: Date.now() - 5000, dev: 'old', at: ++seq };
    const A = await device(); await wait(1800); const d = await A.p.evaluate(() => [PGSync.arch.days('sudokuArchSave').join(), PGSync.arch.days('fiveArchSave').join(), (PGSync.arch.last('sudokuArchSave') || {}).dateKey]); report(d.join() === '2026-12-25,2026-12-24,2026-12-25' && !!cloud('sudokuArchAll')['2026-12-25'], 'архив: начатое в версии 2.36 находится на новом устройстве', d);
    await A.p.evaluate(() => PGSync.arch.open('sudokuArchSave', '2026-12-25')); await A.set('sudokuArchSave', null); await wait(1500); const B = await device(); await wait(1800); report(await B.p.evaluate(() => PGSync.arch.days('sudokuArchSave').length) === 0, 'архив: законченное не возвращается из старой записи'); await clean(); }
  // начатого может быть сколько угодно: ничего не исчезает
  { const A = await device(), B = await device(); await A.p.evaluate(() => { for (let i = 0; i < 60; i++) localStorage.setItem('sudokuArchSave', JSON.stringify({ dateKey: new Date(Date.UTC(2026, 11, 21 + i)).toISOString().slice(0, 10), time: 99999, val: [1] })); }); await wait(2500);
    const n = [A, B].map((D) => D.p.evaluate(() => PGSync.arch.days('sudokuArchSave').length)); report((await Promise.all(n)).join() === '60,60', 'архив: шестьдесят начатых заданий сохраняются на обоих устройствах', await Promise.all(n)); await clean(); }
};
