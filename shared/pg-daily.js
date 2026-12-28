// ============ Задания дня и недели: готовые, одинаковые для всех ============
// Лежат в data/daily/ГГГГ-ММ.json и ГГГГ-ММ-cross.json и НЕ меняются при обновлении словарей и генераторов: иначе люди с разными версиями
// решали бы разные задания, а таблица рекордов у них общая. Уже опубликованные даты править нельзя — можно только дописывать новые месяцы.
// Здесь же — отдельное сохранение для задания дня: оно не занимает место обычной партии и не пропадает в полночь.
(function () {
  if (window.PGDaily) return;
  const FROM = '2026-12-21', TO = '2028-12-31', BASE = new URL('../data/daily/', document.currentScript ? document.currentScript.src : location.href).href;
  const pad = (n) => String(n).padStart(2, '0'), key = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()), today = () => key(new Date());
  const before = (k) => { const [y, m, d] = k.split('-').map(Number); return key(new Date(y, m - 1, d - 1)); };
  const MON = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
  const human = (k) => { const [, m, d] = k.split('-').map(Number); return d + ' ' + MON[m - 1]; };
  const week = (w) => { const [y, m, d] = monday(w).split('-').map(Number), a = new Date(y, m - 1, d), b = new Date(y, m - 1, d + 6); return a.getMonth() === b.getMonth() ? `${a.getDate()}–${b.getDate()} ${MON[b.getMonth()]}` : `${a.getDate()} ${MON[a.getMonth()]} — ${b.getDate()} ${MON[b.getMonth()]}`; };
  // понедельник недели «2026-W53»: по нему выбирается файл месяца
  const monday = (w) => { const [y, n] = w.split('-W').map(Number), j = new Date(y, 0, 4); return key(new Date(y, 0, 4 - ((j.getDay() + 6) % 7) + (n - 1) * 7)); };
  const files = {};
  const url = (month, cross) => BASE + month + (cross ? '-cross' : '') + '.json';
  const file = (u) => files[u] || (files[u] = fetch(u).then((r) => { if (!r.ok) throw new Error('daily'); return r.json(); }).catch((e) => { delete files[u]; throw e; }));
  const EMPTY = (c) => (c === '.' ? '' : c);
  const UNPACK = {
    cd(o) {
      const grid = o.g.split('/').map((r) => [...r].map(EMPTY)), numAt = {}; let n = 0;
      const words = o.w.map(([v, r, c, len, clue, hard, theme, lvl]) => { const at = r + ',' + c; if (!numAt[at]) numAt[at] = ++n; let answer = ''; for (let i = 0; i < len; i++) answer += grid[r + (v ? i : 0)][c + (v ? 0 : i)]; return { n: numAt[at], dir: v ? 'down' : 'across', r, c, len, answer, clue, hard: !!hard, theme, lvl }; });
      return { rows: grid.length, cols: grid[0].length, grid, words, numAt, size: o.z, theme: null, level: o.l, target: words.length };
    },
    fw([R, C, g, w]) { const grid = [...g]; return { kind: 'fil', level: 2, custom: null, R, C, grid, words: w.map((cells) => ({ w: cells.map((i) => grid[i]).join(''), cells })), theme: 'Всё', seed: 0, mixed: false, outside: 0 }; },
    kw([g, l, keys, w]) { const grid = g.split('/').map((r) => [...r].map(EMPTY)), letters = [...l]; return { level: 2, rows: grid.length, cols: grid[0].length, grid, num: grid.map((r) => r.map((c) => (c ? letters.indexOf(c) + 1 : 0))), letters, keys: keys.slice(), words: w.map(([r, c, v, len]) => ({ r, c, dir: v ? 'down' : 'across', len })), seed: 0, theme: 'Всё', unique: true, addedKeys: 0 }; },
    sd(s) { const at = (c) => 'abcdefghi'.indexOf(c) + 1; return { puzzle: [...s].map((c) => at(c) || 0).join(''), solution: [...s].map((c) => at(c) || c).join('') }; },
    jd([sol, givens, names, cat]) { return { rows: 15, cols: 15, sol: Uint8Array.from(sol, Number), givens, name: names[0], names, cat, level: 3 }; }
  };
  UNPACK.cw = UNPACK.cd;
  const D = {
    today, before, human, week, monday,
    // задание вида kind (cd — кроссворд дня, cw — недели, fw — филворд, kw — ключворд, sd — судоку, jd — картинка).
    // null — готового на эту дату нет (после 2028 года), игра составит его сама; ошибка — не удалось загрузить.
    async get(kind, k) {
      const day = kind === 'cw' ? monday(k) : k; if (day < FROM || day > TO) return null;
      const o = await file(url(day.slice(0, 7), kind === 'cd' || kind === 'cw')), p = o[kind] && o[kind][k]; return p ? UNPACK[kind](p) : null;
    },
    // заранее берём файлы этого и следующего месяца, а также месяца, в котором началась неделя (суперкроссворд лежит там), — чтобы задания открывались без интернета
    prefetch(cross) { const d = new Date(), n = new Date(d.getFullYear(), d.getMonth() + 1, 1), m = new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7)), go = () => { for (const x of cross ? [m, d, n] : [d, n]) { const k = key(x); if (k >= FROM && k <= TO) file(url(k.slice(0, 7), cross)).catch(() => {}); } }; if (window.requestIdleCallback) requestIdleCallback(go, { timeout: 4000 }); else setTimeout(go, 1500);
      // чего не хватает в офлайн-хранилище, докачает служебный файл — сейчас, при возвращении на вкладку и когда появится связь
      const sw = navigator.serviceWorker; if (!sw) return; const ask = () => { if (!document.hidden && navigator.onLine !== false) sw.ready.then((r) => { if (r.active) r.active.postMessage('pg-daily'); }).catch(() => {}); };
      setTimeout(ask, 6000); window.addEventListener('online', () => setTimeout(ask, 1500)); document.addEventListener('visibilitychange', ask); },
    LOST: 'Не удалось загрузить задание. Подключитесь к интернету и попробуйте ещё раз',
    // раньше задание дня лежало в общем сохранении — переносим в своё
    move(save, daily) { try { const s = localStorage.getItem(save), o = s && JSON.parse(s); const dated = (x) => /^\d{4}-\d\d-\d\d$/.test(x.dateKey || ''); if (o && o.daily) { if (dated(o) && !localStorage.getItem(daily)) localStorage.setItem(daily, s); localStorage.removeItem(save); }
      const q = localStorage.getItem(daily), z = q && JSON.parse(q); if (z && !dated(z)) localStorage.removeItem(daily); } catch (e) {} },      // без даты задание никуда не засчитать
    // серия дней: результат за k уже записан в d.results. Вчерашнее задание можно закончить и после сегодняшнего — серия пересчитывается
    streak(d, k, zeroIsLoss) {
      if (!d.last || k > d.last) { d.streak = d.last === before(k) ? (d.streak || 0) + 1 : 1; d.last = k; return; }
      let n = 0, c = d.last; while (d.results[c] != null && !(zeroIsLoss && !d.results[c])) { n++; c = before(c); } d.streak = Math.max(d.streak || 0, n);
    },
    // кнопка задания дня: начатое сегодняшнее продолжается, незаконченное старое не стирается без вопроса. g: 'm' — кроссворд, 'f' — картинка, 'n' — судоку
    start(sv, k, cur, game, what, g, resume, begin) {
      const fresh = begin; begin = () => { if (window.PGSync && window.PGSync.take && window.PGSync.take(game + (k === 'week' ? 'WeekSave' : 'DailySave'), cur)) resume(); else fresh(); };
      if (sv && sv[k] === cur) return resume(); if (!sv || !window.PGDirty(game, sv)) return begin(); const T = { m: ['закончен', 'Новый', 'новый'], f: ['закончена', 'Новая', 'новую'], n: ['закончено', 'Новое', 'новое'] }[g];
      window.PGAsk('Начать новое задание?', `${what} ещё не ${T[0]}. ${T[1]} займёт ${g === 'f' ? 'её' : 'его'} место.`, 'Начать ' + T[2], begin);
    },
    // карточка «закончить старое задание»
    old(id, show, title, info, go) { let c = document.getElementById(id); if (!show) { if (c) c.remove(); return; } if (!c) { c = document.createElement('div'); c.id = id; c.className = 'card'; c.innerHTML = `<div><b></b><small></small></div><button type="button" id="${id}-btn">Продолжить</button>`; const rc = document.getElementById('resume-card'); rc.parentNode.insertBefore(c, rc.nextSibling); } c.querySelector('b').textContent = title; c.querySelector('small').textContent = info; c.querySelector('button').onclick = go; }
  };
  window.PGDaily = D;
})();
