// ============ Главная: «Продолжить игру», порядок карточек, резервная копия ============
(function () {
  if (window.PGHome || !window.PGS) return;
  const IDS = ['chess', 'draughts', 'klondike', 'spider', 'crossword', 'sudoku', 'nonogram', 'words', 'code', 'five', 'sto'], $ = (id) => document.getElementById(id), J = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  const NAME = { chess: 'Шахматы', draughts: 'Шашки', klondike: 'Косынка', spider: 'Паук', crossword: 'Кроссворды', sudoku: 'Судоку', nonogram: 'Японские кроссворды', words: 'Филворд', code: 'Ключворд', five: 'Пять букв', sto: 'Сто к одному' };
  const pad = (n) => String(n).padStart(2, '0'), today = () => { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  const MON = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'], human = (k) => { const m = /^\d{4}-(\d\d)-(\d\d)$/.exec(k || ''); return m ? +m[2] + ' ' + MON[m[1] - 1] : ''; };
  const pl = window.PGPl, esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ---------- порядок карточек: любимые первыми, остальные — как расставил игрок ----------
  // хранится в общих настройках, поэтому одинаков на всех устройствах; игры, которых в списке нет (появились позже), встают в конец
  function layout() { const h = window.PGS.get().home || {}, ok = (l) => (Array.isArray(l) ? l.filter((g, i) => IDS.includes(g) && l.indexOf(g) === i) : []), all = ok(h.order).concat(IDS.filter((g) => !ok(h.order).includes(g))), fav = ok(h.fav); return { all: all.filter((g) => fav.includes(g)).concat(all.filter((g) => !fav.includes(g))), fav }; }
  function arrange() {
    const m = document.querySelector('main.games'); if (!m) return; const { all, fav } = layout(), now = [...m.querySelectorAll('a.game')].map((a) => a.dataset.g);
    if (now.join() !== all.join()) { const last = $('card-random'); all.forEach((g) => { const c = $('card-' + g); if (c) m.insertBefore(c, last); }); }
    m.querySelectorAll('a.game').forEach((a) => { const on = fav.includes(a.dataset.g); let s = a.querySelector('.fav'); if (on && !s) { s = document.createElement('span'); s.className = 'fav'; s.textContent = '★'; s.title = 'Любимая игра'; a.querySelector('h2').appendChild(s); } else if (!on && s) s.remove(); });
  }

  // ---------- «Продолжить игру» ----------
  const DAY = { sudoku: 'Судоку дня', crossword: 'Кроссворд дня', nonogram: 'Картинка дня', words: 'Филворд дня', code: 'Ключворд дня', klondike: 'Расклад дня', spider: 'Паук дня' };
  const LV = ['Простая игра', 'Двойная игра', 'Тройная игра', 'Игра наоборот', 'Большая игра'], clock = (sec) => { sec = Math.floor(sec); const h = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60; return (h ? h + ':' + pad(m) : m) + ':' + pad(sec % 60); };
  const part = (n, all, s) => (n ? `Заполнено ${Math.max(1, Math.round(100 * n / all))}%` : 'Время ' + clock(s.time / 1000));
  function how(g, s) {      // насколько продвинулись — одной короткой фразой
    try {
      if (g === 'sudoku') { const all = s.puz.filter((v) => !v).length, n = s.val.filter((v, i) => v && !s.puz[i]).length; return part(n, all, s); }
      if (g === 'crossword') return part(s.val.filter(Boolean).length, s.puz.grid.flat().filter(Boolean).length, s);
      if (g === 'nonogram') return 'Время ' + clock(s.time / 1000);
      if (g === 'words') return `Найдено ${s.found.length} из ${s.p.words.length}`;
      if (g === 'code') return `Разгадано ${s.ans.filter(Boolean).length} из ${s.p.letters.length}`;
      if (g === 'klondike' || g === 'spider') return `${s.mv.length} ${pl(s.mv.length, 'ход', 'хода', 'ходов')}, ${clock(s.time)}`;
      if (g === 'sto') { const n = s.total + (s.cur && !s.cur.done ? s.cur.pts : 0) + (s.big ? s.big.sum : 0); return `${LV[s.round - 1]}, ${n} ${pl(n, 'очко', 'очка', 'очков')}`; }
      if (g === 'five') return s.guesses.length ? `Попыток: ${s.guesses.length} из 6` : 'Начато';
    } catch (e) {} return 'Не закончено';
  }
  function unfinished() {
    const out = [], meta = J('pgSyncMeta') || {}, AR = window.PGSync && window.PGSync.arch, when = (k, t) => (AR && /Arch/.test(k) ? AR.when(k) : (meta[k] || {}).t) || t || 0, dirty = (g, s) => { try { return !!s && !s.done && window.PGDirty(g, s); } catch (e) { return false; } }, add = (g, k, title, sub, t) => out.push({ g, k, title, sub, t: when(k, t) });
    if (AR) for (const k of ['sudoku', 'crossword', 'nonogram', 'words', 'code', 'klondike', 'spider', 'five'].map((g) => g + 'ArchSave').concat('crosswordArchWeekSave', 'codeArchWeekSave')) AR.last(k);
    for (const [g, k, moves] of [['chess', 'chessCurrent', 'san'], ['draughts', 'draughtsCurrent', 'hub']]) {
      const on = J(g === 'chess' ? 'pgActiveChess' : 'pgActiveDraughts'); if (on && on.id && Date.now() - on.t < 432e5) out.push({ g, k: '', title: NAME[g] + ' по сети', sub: 'Партия ещё идёт', t: on.t });
      const s = J(k); if (s && Array.isArray(s[moves]) && s[moves].length && s.timers) add(g, k, NAME[g], `Ход ${Math.ceil(s[moves].length / 2)}, уровень ${s.level}`, s.at);
    }
    for (const g of ['sudoku', 'crossword', 'nonogram', 'words', 'code', 'klondike', 'spider']) {
      const s = J(g + 'Save'), d = J(g + 'DailySave'); if (dirty(g, s)) add(g, g + 'Save', g === 'words' && s.mode === 'line' ? 'Поиск слов' : g === 'nonogram' ? 'Японский кроссворд' : g === 'crossword' ? (s.ser ? `Марафон: ${s.ser.i + 1} из 5` : 'Кроссворд') : NAME[g], how(g, s));
      if (dirty(g, d) && d.dateKey) add(g, g + 'DailySave', DAY[g] + (d.dateKey === today() ? '' : ' за ' + human(d.dateKey)), how(g, d));
      const a = J(g + 'ArchSave'); if (dirty(g, a) && a.dateKey) add(g, g + 'ArchSave', DAY[g] + ' за ' + human(a.dateKey), how(g, a));
    }
    const x = J('sudokuVarSave'), KN = { x: 'Диагональное судоку', j: 'Фигурное судоку', k: 'Судоку «Суммы»', t: 'Судоку «Термометры»' }; if (x && KN[x.kind] && dirty('sudoku', x)) add('sudoku', 'sudokuVarSave', KN[x.kind], how('sudoku', x));
    const w = J('crosswordWeekSave'); if (dirty('crossword', w)) add('crossword', 'crosswordWeekSave', 'Суперкроссворд недели', how('crossword', w)); const kw = J('codeWeekSave'); if (dirty('code', kw)) add('code', 'codeWeekSave', 'Ключворд недели', how('code', kw)); const wa = J('crosswordArchWeekSave'), ka = J('codeArchWeekSave'), fa = J('fiveArchSave'); if (dirty('crossword', wa)) add('crossword', 'crosswordArchWeekSave', 'Суперкроссворд из архива', how('crossword', wa)); if (dirty('code', ka)) add('code', 'codeArchWeekSave', 'Ключворд недели из архива', how('code', ka)); if (fa && fa.date && !fa.done && Array.isArray(fa.guesses) && (fa.guesses.length || fa.cur)) add('five', 'fiveArchSave', 'Слово за ' + human(fa.date), how('five', fa)); const t = J('stoSave'); if (dirty('sto', t)) add('sto', 'stoSave', NAME.sto, how('sto', t));
    const began = (s) => s && !s.done && Array.isArray(s.guesses) && (s.guesses.length || s.cur), f = J('fiveDailySave'), r = (J('fiveSave') || {}).free; if (began(f)) add('five', 'fiveDailySave', 'Слово дня' + (f.date === today() ? '' : ' за ' + human(f.date)), how('five', f)); if (began(r)) add('five', 'fiveSave', 'Пять букв без ограничений', how('five', r));
    return out.sort((a, b) => b.t - a.t);
  }
  let open = false;
  function cont() {
    const box = $('cont'); if (!box) return; const l = unfinished(), few = window.matchMedia('(max-width:620px)').matches ? 2 : 4, show = open ? l : l.slice(0, few); box.classList.toggle('hidden', !l.length); if (!l.length) { box.innerHTML = ''; return; }
    box.innerHTML = `<div class="hb"><h2>Продолжить</h2>${l.length > few ? `<button type="button" id="cont-more">${open ? 'Свернуть' : 'Все, ' + l.length}</button>` : ''}</div><div class="conts">${show.map((x) => `<a class="cont" href="${x.g}/${x.k ? '?continue=' + x.k : ''}"><span class="ci" style="--g:${getComputedStyle($('card-' + x.g)).getPropertyValue('--g')};--gi:${getComputedStyle($('card-' + x.g)).getPropertyValue('--gi')}">${window.PGArt ? PGArt.get(x.g) : ''}</span><span class="ct"><b>${esc(x.title)}</b><small>${esc(x.sub)}</small></span></a>`).join('')}</div>`;
    const b = $('cont-more'); if (b) b.onclick = () => { open = !open; cont(); };
  }

  // ---------- окно «Порядок игр» ----------
  function edit() {
    if ($('ord')) return; let { all, fav } = layout(); const o = document.createElement('div'); o.className = 'pg-ov'; o.id = 'ord'; const back = document.activeElement;
    o.innerHTML = '<div class="pg-panel ord" role="dialog" aria-modal="true" aria-label="Порядок игр"><h3>Порядок игр</h3><p>Отметьте любимые звёздочкой — они встанут первыми. Остальные расставьте, как удобно.</p><ol></ol><div class="ord-b"><button type="button" class="reset">Как было</button><button type="button" class="ok">Готово</button></div></div>'; document.body.appendChild(o); const ol = o.querySelector('ol');
    const save = () => { window.PGS.set({ home: all.join() === IDS.join() && !fav.length ? null : { order: all, fav } }); }, sort = () => { all = all.filter((g) => fav.includes(g)).concat(all.filter((g) => !fav.includes(g))); };
    const group = (g) => all.filter((x) => fav.includes(x) === fav.includes(g));
    function draw(focus) {
      ol.innerHTML = all.map((g) => { const l = group(g), i = l.indexOf(g), f = fav.includes(g); return `<li data-g="${g}"><button type="button" class="st${f ? ' on' : ''}" aria-pressed="${f}" aria-label="${NAME[g]}: любимая игра">${f ? '★' : '☆'}</button><span class="nm">${NAME[g]}</span><button type="button" class="up" aria-label="${NAME[g]}: выше"${i ? '' : ' disabled'}>↑</button><button type="button" class="dn" aria-label="${NAME[g]}: ниже"${i < l.length - 1 ? '' : ' disabled'}>↓</button></li>`; }).join('');
      if (focus) { const li = ol.querySelector(`[data-g="${focus[0]}"]`), b = li.querySelector(focus[1]); (b && !b.disabled ? b : li.querySelector('.st')).focus(); li.scrollIntoView({ block: 'nearest' }); }
    }
    ol.onclick = (e) => { const b = e.target.closest('button'), g = b && b.closest('li').dataset.g; if (!g) return; let q = '.st'; if (b.classList.contains('st')) { fav = fav.includes(g) ? fav.filter((x) => x !== g) : fav.concat(g); if (fav.includes(g)) { all = all.filter((x) => x !== g); all.splice(fav.length - 1, 0, g); } sort(); } else { const l = group(g), i = l.indexOf(g), other = l[b.classList.contains('up') ? i - 1 : i + 1], x = all.indexOf(g), y = all.indexOf(other); all[x] = other; all[y] = g; q = b.classList.contains('up') ? '.up' : '.dn'; } save(); draw([g, q]); };
    const close = () => { o.remove(); document.removeEventListener('keydown', key); if (back && back.focus) back.focus(); }, key = (e) => { if (e.key === 'Escape') close(); }; document.addEventListener('keydown', key); o.onclick = (e) => { if (e.target === o) close(); };
    o.querySelector('.ok').onclick = close; o.querySelector('.reset').onclick = () => { all = IDS.slice(); fav = []; save(); draw(); }; draw(); o.querySelector('.ok').focus();
  }

  // ---------- резервная копия ----------
  // Всё, что игра хранит в браузере: статистика, достижения, история, настройки, начатые партии. Служебное (вход, отметки синхронизации, код устройства, кэш) не берём
  const MINE = /^(pg|puzzle|draughtTask|draughtOpening|opening|chess|draughts|sudoku|crossword|nonogram|words|code|five|klondike|spider|sto|ch|dr|sd|cw|ng|kl|sp)[A-Z]/, SKIP = /^(pgSync|pgDevId|pgActive|pgMyProf|pgProfState|pgInstall|pgFb|draughtsAnaKeys|pgMus|pgrFriends)|(Cache|Pending|Sent|Keys)$/;
  const wanted = (k) => MINE.test(k) && !SKIP.test(k), LIMIT = 8e6;
  function pack() { const data = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (wanted(k)) data[k] = localStorage.getItem(k); } const v = /(\d+\.\d+\.\d+) · /.exec(document.querySelector('footer') ? document.querySelector('footer').textContent : ''); return { app: 'Pep Games', format: 1, version: v ? v[1] : '', saved: new Date().toISOString(), data }; }
  function download() {
    const p = pack(), url = URL.createObjectURL(new Blob([JSON.stringify(p)], { type: 'application/json' })), a = document.createElement('a'); a.href = url; a.download = 'pep-games-' + today() + '.json'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000); return Object.keys(p.data).length;
  }
  const num = (x) => +x || 0, sumOf = (o) => Object.values(o || {}).reduce((n, v) => n + num(v), 0);
  function brief(d) {      // что лежит в копии — чтобы человек узнал свою
    const q = (k) => { try { return JSON.parse(d[k] || 'null'); } catch (e) { return null; } }, out = []; const put = (n, a, b, c, t) => { if (n) out.push(`${t}: ${n}${a ? ' ' + pl(n, a, b, c) : ''}`); }, len = (x) => (Array.isArray(x) ? x.length : 0);
    put(len(q('chessGameHistory')), 'партия', 'партии', 'партий', 'Шахматы'); put(new Set((q('puzzleSeen') || []).filter((x) => x[5] !== '?').map((x) => x.slice(0, 5))).size, '', '', '', 'Шахматных задач решено'); put(len(q('draughtsHistory')), 'партия', 'партии', 'партий', 'Шашки'); for (const g of ['sudoku', 'crossword', 'nonogram', 'words', 'code']) put(sumOf((q(g + 'Stats') || {}).solved), '', '', '', NAME[g] + ', решено'); put(num((q('fiveStats') || {}).played), 'игра', 'игры', 'игр', NAME.five); put(num((q('stoStats') || {}).games), 'игра', 'игры', 'игр', NAME.sto); put(Object.keys((q('pgAch') || {}).u || {}).length, '', '', '', 'Достижений'); return out;
  }
  function read(text) {
    let p = null; try { p = JSON.parse(text); } catch (e) {} if (!p || p.app !== 'Pep Games' || !p.data || typeof p.data !== 'object') throw new Error('Это не резервная копия Pep Games'); if (p.format > 1) throw new Error('Копия сделана более новой версией игры. Сначала обновите страницу'); const d = {};
    for (const [k, v] of Object.entries(p.data)) { if (!wanted(k) || typeof v !== 'string') continue; if (/^[[{]/.test(v)) try { JSON.parse(v); } catch (e) { continue; } d[k] = v; }
    if (!Object.keys(d).length) throw new Error('В этой копии пусто'); return { saved: p.saved, data: d };
  }
  // Возвращаем, ничего не теряя: статистика, история и достижения объединяются с нынешними, остальное берём из копии, только если здесь этого нет
  function restore(d) {
    const S = window.PGSync, solved = (k) => { const s = J(k.replace(/(Daily|Week)Save$/, 'Stats')) || {}, o = JSON.parse(d[k]) || {}, r = ((/Week/.test(k) ? s.weekly : s.daily) || {}).results || {}; return r[o.dateKey || o.week || o.date] != null; }, keys = Object.keys(d).sort((a, b) => /Save$|Current$/.test(a) - /Save$|Current$/.test(b)); let n = 0;
    for (const k of keys) try {
      if (/Arch(Week)?Save$/.test(k) && d[k.replace(/Arch(Week)?Save$/, '$1ArchAll')]) continue; const now = localStorage.getItem(k); let v = d[k]; const how = S && S.REG[k] ? S.REG[k].m : '';
      if (how === 'stats' || how === 'ach' || how === 'history' || how === 'set' || how === 'arch') v = S.adopt(k, v); else if (k === 'pgSettings') v = JSON.stringify(Object.assign(JSON.parse(v) || {}, JSON.parse(now || '{}') || {})); else if (now !== null) continue;
      if (/(Daily|Week)Save$/.test(k) && solved(k)) continue; if (/Current$/.test(k)) { const id = (JSON.parse(v) || {}).id, h = J(k === 'chessCurrent' ? 'chessGameHistory' : 'draughtsHistory'); if (id && Array.isArray(h) && h.some((r) => r && r.cid === id)) continue; }
      if (v !== now) { localStorage.setItem(k, v); n++; }
    } catch (e) { console.warn('копия:', k, e); }
    return n;
  }
  function pick() {
    const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json'; i.onchange = async () => { const f = i.files && i.files[0]; if (!f) return; try { if (f.size > LIMIT) throw new Error('Файл слишком большой'); ask(read(await f.text())); } catch (e) { note('Не получилось', e.message || String(e)); } }; i.click();
  }
  const note = (t, x) => window.PGAsk(t, x, 'Понятно', () => {});
  function ask(p) {
    const w = new Date(p.saved), l = brief(p.data); window.PGAsk('Восстановить прогресс?', `Копия от ${isNaN(w) ? 'неизвестной даты' : w.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }).replace(/\s*г\.$/, ' года')}. ${l.length ? l.join('; ') + '. ' : ''}Нынешний прогресс не пропадёт: статистика и история объединятся.`, 'Восстановить', () => { restore(p.data); setTimeout(() => location.reload(), 300); });
  }
  function row(host) {
    if (!host || host.firstChild) return; host.innerHTML = '<div class="pg-row pg-bak"><div><b>Резервная копия</b><span class="d">Статистика, достижения, история партий, настройки и начатые игры — в одном файле на этом устройстве</span><div class="bk"><button type="button" class="pg-small sv">Сохранить в файл</button><button type="button" class="pg-small rs">Восстановить</button></div></div></div>';
    host.querySelector('.sv').onclick = (e) => { download(); const b = e.currentTarget; b.textContent = 'Файл сохранён'; setTimeout(() => { b.textContent = 'Сохранить в файл'; }, 3000); }; host.querySelector('.rs').onclick = pick;
  }

  const css = '.hb { display:flex; align-items:baseline; justify-content:space-between; gap:14px; margin:0 0 12px; } .hb h2 { margin:0; font-size:22px; font-weight:700; letter-spacing:-.03em; } .hb button { background:none; border:none; padding:8px 0; font:500 14.5px Geologica,system-ui,sans-serif; color:var(--k-gt); cursor:pointer; } .hb button:hover { text-decoration:underline; }'
    + '#cont { margin-bottom:clamp(22px,3vw,32px); } .conts { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:12px 18px; } .cont { display:flex; align-items:center; gap:12px; min-width:0; padding:10px; border-radius:16px; background:var(--k-panel); color:var(--k-tx); text-decoration:none; transition:background .15s; } .cont:hover { background:var(--k-hover); } .cont:focus-visible { outline:3px solid var(--k-tx); outline-offset:2px; } .ci { flex:none; width:52px; height:52px; border-radius:11px; background:var(--g); color:var(--gi); padding:6px; box-sizing:border-box; overflow:hidden; display:flex; align-items:center; justify-content:center; } .ci svg { width:100%; height:100%; display:block; } .ct { min-width:0; } .ct b { display:block; font-size:15px; font-weight:600; line-height:1.2; } .ct small { display:block; font-size:13px; color:var(--k-mu); margin-top:3px; line-height:1.3; }'
    + '.game .fav { margin-left:.35em; font-size:.68em; vertical-align:.1em; opacity:.8; }'
    + '.pg-panel.ord { max-width:440px; padding:22px 22px 18px; box-sizing:border-box; display:flex; flex-direction:column; } .ord h3 { padding:0 !important; margin:0; } .ord p { margin:6px 0 12px; font-size:14px; line-height:1.45; color:var(--k-mu); } .ord ol { list-style:none; margin:0; padding:0; overflow-y:auto; } .ord li { display:flex; align-items:center; gap:4px; border-top:1px solid var(--k-line); min-height:46px; } .ord li:first-child { border-top:none; } .ord .nm { flex:1; min-width:0; font-size:15px; } .ord li button { width:42px; height:42px; background:none; border:none; border-radius:10px; font:500 19px Geologica,system-ui,sans-serif; color:var(--k-tx); cursor:pointer; } .ord li button:hover:not(:disabled) { background:var(--k-hover); } .ord li button:disabled { opacity:.22; cursor:default; } .ord .st { color:var(--k-mu); font-size:21px !important; } .ord .st.on { color:#B9821B; } html[data-theme="dark"] .ord .st.on { color:#F2CE62; } .ord-b { display:flex; gap:8px; margin-top:14px; } .ord-b button { flex:1; padding:12px; border-radius:12px; border:1px solid var(--k-line); background:var(--k-surf); color:var(--k-tx); font:600 15px Geologica,system-ui,sans-serif; cursor:pointer; } .ord-b .ok { background:var(--k-acc); border-color:var(--k-acc); color:#fff; }'
    + '.pg-bak .bk { display:flex; flex-wrap:wrap; gap:8px; margin-top:10px; }'
    + '@media (max-width:1040px) { .conts { gap:10px 14px; } } @media (max-width:860px) { .conts { grid-template-columns:repeat(2,minmax(0,1fr)); } } @media (max-width:620px) { .conts { grid-template-columns:1fr; gap:8px; } .hb h2 { font-size:19px; } }';
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const all = () => { arrange(); cont(); };
  window.addEventListener('pgs-change', arrange); window.addEventListener('pgsync-applied', () => { clearTimeout(all.t); all.t = setTimeout(all, 200); }); document.addEventListener('visibilitychange', () => { if (!document.hidden) cont(); }); window.addEventListener('pageshow', (e) => { if (e.persisted) all(); });
  window.addEventListener('storage', (e) => { if (/(Save|Current)$|^pgActive/.test(e.key || '')) { clearTimeout(all.t); all.t = setTimeout(cont, 400); } });
  window.PGHome = { arrange, cont, edit, row, unfinished, layout, backup: { pack, read, restore, brief, download } };
  arrange(); if (window.PGArt) cont(); else document.addEventListener('DOMContentLoaded', cont);
})();
