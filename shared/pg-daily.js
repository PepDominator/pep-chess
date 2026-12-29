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
    start(sv, k, cur, game, what, g, resume, begin, arch) {
      const fresh = begin; begin = () => { if (!arch && window.PGSync && window.PGSync.take && window.PGSync.take(game + (k === 'week' ? 'WeekSave' : 'DailySave'), cur)) resume(); else fresh(); };
      if (sv && sv[k] === cur) return resume(); if (!sv || !window.PGDirty(game, sv)) return begin(); const T = { m: ['закончен', 'Новый', 'новый'], f: ['закончена', 'Новая', 'новую'], n: ['закончено', 'Новое', 'новое'] }[g];
      window.PGAsk('Начать новое задание?', `${what} ещё не ${T[0]}. ${T[1]} займёт ${g === 'f' ? 'её' : 'его'} место.`, 'Начать ' + T[2], begin);
    },
    // карточка «закончить старое задание»
    old(id, show, title, info, go) { let c = document.getElementById(id); if (!show) { if (c) c.remove(); return; } if (!c) { c = document.createElement('div'); c.id = id; c.className = 'card'; c.innerHTML = `<div><b></b><small></small></div><button type="button" id="${id}-btn">Продолжить</button>`; const rc = document.getElementById('resume-card'); rc.parentNode.insertBefore(c, rc.nextSibling); } c.querySelector('b').textContent = title; c.querySelector('small').textContent = info; c.querySelector('button').onclick = go; }
  };
  // ---- архив: задания прошлых дней. Результат — в stats.arch.best, отдельно от серии дней и таблицы рекордов ----
  D.archDone = (st, k, v) => { const a = st.arch = st.arch && typeof st.arch === 'object' ? st.arch : {}, b = a.best = a.best || {}; if (!b[k] || v < b[k]) b[k] = v; };
  // понедельники прошлых недель, от последней к первой
  D.mondays = (from) => { const n = new Date(), out = []; let d = new Date(n.getFullYear(), n.getMonth(), n.getDate() - ((n.getDay() + 6) % 7) - 7); while (key(d) >= from) { out.push(key(d)); d = new Date(d.getFullYear(), d.getMonth(), d.getDate() - 7); } return out; };
  const span = (k) => { const [y, m, d] = k.split('-').map(Number), b = new Date(y, m - 1, d + 6); return human(k) + ' — ' + b.getDate() + ' ' + MON[b.getMonth()]; };
  // календарь. weeks — прошлые недели [{ id, monday, val, now }], pickWeek(id). o: title, stats, pick(дата), lost(значение) — «сыграно, но не решено», now — дата начатого задания из архива
  D.archive = (o) => {
    const T = today(), last = before(T), R = (o.stats.daily || {}).results || {}, B = (o.stats.arch || {}).best || {}, lost = o.lost || (() => false), best = (a, b) => (a == null ? b : b == null ? a : lost(a) !== lost(b) ? (lost(a) ? b : a) : Math.min(a, b)), val = (k) => best(B[k], R[k]), going = [].concat(o.now || []), NAMES = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
    let m = (last < FROM ? FROM : last).slice(0, 7), all = 0, done = 0; for (let k = last; k >= FROM; k = before(k)) { all++; if (val(k) != null && !lost(val(k))) done++; }
    const ov = document.createElement('div'), was = document.activeElement; ov.className = 'pgd-arch'; ov.innerHTML = '<div role="dialog" aria-modal="true" aria-labelledby="pgd-t"><h3 id="pgd-t"></h3><p></p><div class="nav"><button type="button" data-m="-1" aria-label="Предыдущий месяц">‹</button><b aria-live="polite"></b><button type="button" data-m="1" aria-label="Следующий месяц">›</button></div><div class="cal"></div><div class="wk"></div><button type="button" class="x">Закрыть</button></div>';
    ov.querySelector('h3').textContent = o.title; ov.querySelector('p').textContent = `Решено ${done} из ${all}. На серию дней и таблицу рекордов архив не влияет.`;
    if (o.weeks && o.weeks.length) ov.querySelector('.wk').innerHTML = `<h4>${o.weekTitle}</h4><div>` + o.weeks.map((w) => `<button type="button" data-w="${w.id}" class="${w.val != null ? 'done' : ''}${w.now ? ' now' : ''}">${span(w.monday)}<span>${w.val != null ? '✓' : w.now ? 'начато' : ''}</span></button>`).join('') + '</div>';
    const shift = (n) => { const [y, q] = m.split('-').map(Number); return key(new Date(y, q - 1 + n, 1)).slice(0, 7); };
    const paint = () => {
      const [y, q] = m.split('-').map(Number), n = new Date(y, q, 0).getDate(), lead = (new Date(y, q - 1, 1).getDay() + 6) % 7; ov.querySelector('.nav b').textContent = NAMES[q - 1] + ' ' + y;
      ov.querySelector('[data-m="-1"]').disabled = m <= FROM.slice(0, 7); ov.querySelector('[data-m="1"]').disabled = m >= last.slice(0, 7);
      let h = ['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'].map((d) => `<i>${d}</i>`).join('') + '<span></span>'.repeat(lead);
      for (let d = 1; d <= n; d++) { const k = m + '-' + pad(d), v = val(k), c = v == null ? '' : lost(v) ? 'lost' : 'done', off = k < FROM || k > last; h += `<button type="button" data-k="${k}" class="${c}${k === T ? ' today' : ''}${going.includes(k) ? ' now' : ''}"${off ? ' disabled' : ''} aria-label="${human(k)}${k === T ? ', сегодня' : c === 'done' ? ', решено' : c ? ', не решено' : going.includes(k) ? ', начато' : ''}">${d}<small>${c === 'done' ? '✓' : c ? '✕' : going.includes(k) ? '…' : ''}</small></button>`; }
      ov.querySelector('.cal').innerHTML = h;
    };
    const close = () => { ov.remove(); document.removeEventListener('keydown', esc, true); if (was && was.isConnected) was.focus({ preventScroll: true }); };
    const esc = (e) => { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); return close(); } if (e.key === 'Tab') { const f = [...ov.querySelectorAll('button:not(:disabled)')], i = f.indexOf(document.activeElement); e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus(); } e.stopPropagation(); };
    ov.onclick = (e) => { const b = e.target.closest('button'); if (e.target === ov || (b && b.className === 'x')) return close(); if (!b || b.disabled) return; if (b.dataset.m) { m = shift(+b.dataset.m); paint(); if (b.disabled) ov.querySelector('.x').focus(); } else if (b.dataset.w) { close(); o.pickWeek(b.dataset.w); } else { close(); o.pick(b.dataset.k); } };
    paint(); document.addEventListener('keydown', esc, true); document.body.appendChild(ov); ov.querySelector('.x').focus({ preventScroll: true });
  };
  // меню игры: кнопка архива под карточкой дня и карточка начатого. o: game, title, what, g, stats, daily, saved, prog(s), resume(старое место?), begin(дата)
  // новое из архива: если начато уже слишком много, просим сначала закончить что-нибудь
  D.archRoom = (slot, go) => { const A = window.PGSync && window.PGSync.arch; if (!A || !A.full(slot)) return go(); const n = A.days(slot).length; window.PGAsk('Слишком много начатого', `В архиве начато и не закончено: ${n}. Для нового нет места. Закончите хотя бы одно задание — начатые обведены в календаре.`, 'Понятно', () => {}); };
  D.archMenu = (o) => {
    const A = window.PGSync && window.PGSync.arch, SL = o.game + 'ArchSave', SW = o.game + 'ArchWeekSave'; if (A) { const l = A.last(SL); if (l && window.PGDirty(o.game, l) && !l.done) o.saved = l; const w = o.week && A.last(SW); if (w && window.PGDirty(o.game, w) && !w.done) o.week.saved = w; }      // последнее начатое из архива
    let b = document.getElementById('arch-btn'); const has = o.saved && window.PGDirty(o.game, o.saved);
    if (!b) { b = document.createElement('button'); b.type = 'button'; b.id = 'arch-btn'; b.className = 'rec-btn'; b.textContent = '📅 Архив: задания прошлых дней'; const c = document.getElementById('daily-btn').parentElement; c.parentElement.insertBefore(b, c.nextSibling); }
    D.old('old-arch', has, has ? `${o.what} за ${human(o.saved.dateKey)}` : '', has ? 'Из архива: ' + o.prog(o.saved) : '', () => o.resume(false));
    const W = o.week, hasW = W && W.saved && window.PGDirty(o.game, W.saved); if (W) D.old('old-archw', hasW, hasW ? `${W.what}, ${span(W.monday(W.saved.week))}` : '', hasW ? 'Из архива: ' + o.prog(W.saved) : '', () => W.resume(false));
    b.onclick = () => D.archive({ weekTitle: W && W.title, weeks: W && D.mondays(W.from).map((m) => { const id = W.id(m), a = ((o.stats().arch || {}).best || {})['w' + id]; return { id, monday: m, val: a != null ? a : W.val(id), now: A ? A.days(SW).includes(id) : !!(hasW && W.saved.week === id) }; }), pickWeek: (id) => { if (W.own && W.own.week === id) return W.resume(true); if (A) return A.open(SW, id) ? W.resume(false) : D.archRoom(SW, () => W.begin(id)); D.start(W.saved, 'week', id, o.game, W.saved ? `${W.what} из архива` : '', 'm', () => W.resume(false), () => W.begin(id), true); }, title: o.title, stats: o.stats(), now: A ? A.days(SL) : has ? o.saved.dateKey : '', pick: (k) => { if (o.daily && o.daily.dateKey === k) return o.resume(true); if (A) return A.open(SL, k) ? o.resume(false) : D.archRoom(SL, () => o.begin(k)); D.start(o.saved, 'dateKey', k, o.game, o.saved ? `${o.what} за ${human(o.saved.dateKey)}` : '', o.g, () => o.resume(false), () => o.begin(k), true); } });
  };
  { const st = document.createElement('style'); st.textContent = '.pgd-arch { position:fixed; inset:0; z-index:9000; display:flex; align-items:center; justify-content:center; padding:16px; background:rgba(0,0,0,.5); } .pgd-arch > div { box-sizing:border-box; width:100%; max-width:400px; max-height:100%; overflow-y:auto; padding:20px; border:1px solid var(--k-line); border-radius:14px; background:var(--k-panel); color:var(--k-tx); } .pgd-arch h3 { margin:0 0 6px; font-size:20px; } .pgd-arch p { margin:0 0 14px; color:var(--k-mu); font-size:14px; line-height:1.45; } .pgd-arch .nav { display:flex; align-items:center; justify-content:space-between; margin-bottom:8px; } .pgd-arch button { font:inherit; color:inherit; cursor:pointer; border:1px solid var(--k-line); border-radius:10px; background:var(--k-surf); } .pgd-arch button:disabled { opacity:.35; cursor:default; } .pgd-arch .nav button { width:44px; height:40px; font-size:20px; } .pgd-arch .cal { display:grid; grid-template-columns:repeat(7,minmax(0,1fr)); gap:5px; } .pgd-arch .cal i { font-style:normal; font-size:12px; text-align:center; color:var(--k-mu); } .pgd-arch .cal button { position:relative; aspect-ratio:1; padding:0; font-size:15px; font-weight:600; } .pgd-arch .cal small { position:absolute; right:4px; bottom:1px; font-size:11px; line-height:1.2; } .pgd-arch .cal .done { background:color-mix(in srgb, #3F8F5B 28%, var(--k-surf)); border-color:#3F8F5B; } .pgd-arch .cal .lost { background:color-mix(in srgb, #B5524A 22%, var(--k-surf)); } .pgd-arch .cal .now { outline:2px solid var(--k-tx); } .pgd-arch .cal .today { opacity:1; border-style:dashed; } .pgd-arch .cal button:not(:disabled):hover { filter:brightness(1.08); } .pgd-arch h4 { margin:16px 0 8px; font-size:15px; } .pgd-arch .wk > div { display:grid; gap:6px; max-height:180px; overflow-y:auto; } .pgd-arch .wk button { display:flex; justify-content:space-between; min-height:42px; align-items:center; padding:8px 12px; font-size:14px; } .pgd-arch .wk .done { background:color-mix(in srgb, #3F8F5B 28%, var(--k-surf)); border-color:#3F8F5B; } .pgd-arch .wk .now { outline:2px solid var(--k-tx); outline-offset:-2px; } .pgd-arch .x { display:block; width:100%; min-height:44px; margin-top:14px; font-weight:600; }'; document.head.appendChild(st); }
  window.PGDaily = D;
})();
