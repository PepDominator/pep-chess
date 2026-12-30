// ============ Пасьянсы: правила, стол и управление. Общий модуль «Косынки» и «Паука» ============
// Партия хранится как номер расклада и список ходов: состояние всегда можно восстановить, отмена — просто на ход короче.
(function () {
  'use strict';
  const RANK = ['Т', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'В', 'Д', 'К'];
  const SUIT = ['M50 4C58 24 94 44 94 66c0 15-12 23-22 23-8 0-14-4-18-10 0 8 3 13 8 17H38c5-4 8-9 8-17-4 6-10 10-18 10C18 89 6 81 6 66 6 44 42 24 50 4z', 'M50 94C40 76 6 60 6 33 6 18 17 8 29 8c10 0 17 6 21 15 4-9 11-15 21-15 12 0 23 10 23 25 0 27-34 43-44 61z', 'M50 5a21 21 0 0 1 19 30 21 21 0 1 1-15 37c0 10 3 18 9 24H37c6-6 9-14 9-24a21 21 0 1 1-15-37A21 21 0 0 1 50 5z', 'M50 4L88 50 50 96 12 50z'];
  const svg = (s, c) => `<svg viewBox="0 0 100 100" class="${c || ''}" aria-hidden="true"><path d="${SUIT[s]}"/></svg>`;
  const rk = (c) => c % 13, st = (c) => ((c % 52) / 13) | 0, red = (c) => (st(c) & 1) === 1;
  const mulberry = (a) => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const shuffle = (d, seed) => { const r = mulberry(seed >>> 0); for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; } return d; };
  const range = (n) => Array.from({ length: n }, (_, i) => i);

  // ---------- правила ----------
  // Стопка: { c: [номера карт], d: сколько нижних закрыто }. Ход: 'd' — колода, 'откуда,куда,сколько' — перенос.
  const K = {      // «Косынка»: 0 колода, 1 открытые, 2–5 дома, 6–12 столбцы
    id: 'klondike', cols: 7, first: 6,
    deal(no, v) { const d = shuffle(range(52), 1000003 + no * 7919), P = [{ c: d.slice(28), d: 24 }, { c: [], d: 0 }]; for (let i = 0; i < 4; i++) P.push({ c: [], d: 0 }); let p = 0; for (let i = 0; i < 7; i++) { P.push({ c: d.slice(p, p + i + 1), d: i }); p += i + 1; } return { P, v }; },
    canTake(S, i, k) { const p = S.P[i]; if (i === 0 || k < p.d || k >= p.c.length) return false; return i < 6 ? k === p.c.length - 1 : true; },
    canPut(S, from, k, to) { if (to === from || to < 2) return false; const a = S.P[from].c[k], n = S.P[from].c.length - k, T = S.P[to].c, t = T[T.length - 1]; if (to < 6) return n === 1 && st(a) === to - 2 && rk(a) === T.length; return T.length ? rk(t) === rk(a) + 1 && red(t) !== red(a) : rk(a) === 12; },
    apply(S, m) {
      const P = S.P; if (m === 'd') { const a = P[0], b = P[1]; if (a.c.length) { for (let i = 0; i < S.v && a.c.length; i++) b.c.push(a.c.pop()); } else { a.c = b.c.reverse(); b.c = []; } a.d = a.c.length; return; }
      const [f, t, n] = m.split(',').map(Number), A = P[f], x = A.c.splice(A.c.length - n, n); P[t].c.push(...x); if (f >= 6 && A.d >= A.c.length) A.d = Math.max(0, A.c.length - 1);
    },
    canDraw: (S) => S.P[0].c.length + S.P[1].c.length > 0, won: (S) => S.P[2].c.length + S.P[3].c.length + S.P[4].c.length + S.P[5].c.length === 52,
    canAuto(S) { return !K.won(S) && S.P.slice(6).every((p) => !p.d) && (S.v === 1 || !(S.P[0].c.length + S.P[1].c.length)); },
    autoStep(S) { let best = null, br = 99; for (let i = 1; i < 13; i++) { if (i > 1 && i < 6) continue; const p = S.P[i]; if (!p.c.length) continue; const c = p.c[p.c.length - 1]; if (K.canPut(S, i, p.c.length - 1, 2 + st(c)) && rk(c) < br) { br = rk(c); best = `${i},${2 + st(c)},1`; } } return best || (K.canDraw(S) ? 'd' : null); },
    moves(S) {        // полезные ходы: [ценность, ход]
      const out = [], P = S.P, need = P.slice(6).some((p) => p.c.length && rk(p.c[p.d]) === 12 && p.d) || (P[1].c.length && rk(P[1].c[P[1].c.length - 1]) === 12);
      const safe = (c) => { const r = rk(c); if (r < 2) return true; const o = red(c) ? [2, 4] : [3, 5]; return P[o[0]].c.length >= r && P[o[1]].c.length >= r; };
      for (let i = 1; i < 13; i++) { if (i > 1 && i < 6) continue; const p = P[i]; if (!p.c.length) continue; const top = p.c.length - 1, c = p.c[top];
        if (K.canPut(S, i, top, 2 + st(c))) out.push([safe(c) ? 100 : i > 5 && p.d === top && p.d ? 88 : 60, `${i},${2 + st(c)},1`]);
        for (let k = i === 1 ? top : p.d; k <= top; k++) for (let t = 6; t < 13; t++) if (K.canPut(S, i, k, t)) {
          if (!P[t].c.length && (i > 5 && k === 0)) continue;
          if (i === 1) out.push([P[t].c.length ? 58 : 64, `1,${t},1`]);
          else if (k === p.d) { if (p.d) out.push([80 + p.d, `${i},${t},${top - k + 1}`]); else if (need && k === 0) out.push([56, `${i},${t},${top + 1}`]); }
          else if (K.canPut({ P: P.map((q, z) => (z === i ? { c: q.c.slice(0, k), d: q.d } : q)) }, i, k - 1, 2 + st(p.c[k - 1]))) out.push([54, `${i},${t},${top - k + 1}`]); } }
      return out.sort((a, b) => b[0] - a[0]);
    }
  };
  const SM = { 1: [0, 0, 0, 0], 2: [0, 1, 0, 1], 4: [0, 1, 2, 3] };
  const Q = {      // «Паук»: 0 колода, 1 собранные, 2–11 столбцы. Карта = экземпляр*52 + масть*13 + ранг
    id: 'spider', cols: 10, first: 2,
    deal(no, v) { const d = shuffle(range(104), 2000003 + v * 100003 + no * 7919).map((i) => SM[v][((i / 13) | 0) % 4] * 13 + (i % 13)), used = {}, ids = d.map((f) => { const n = used[f] = (used[f] || 0) + 1; return (n - 1) * 52 + f; }); const P = [{ c: ids.slice(54), d: 50 }, { c: [], d: 0 }]; let p = 0; for (let i = 0; i < 10; i++) { const n = i < 4 ? 6 : 5; P.push({ c: ids.slice(p, p + n), d: n - 1 }); p += n; } return { P, v }; },
    canTake(S, i, k) { const p = S.P[i]; if (i < 2 || k < p.d || k >= p.c.length) return false; for (let j = k + 1; j < p.c.length; j++) if (st(p.c[j]) !== st(p.c[j - 1]) || rk(p.c[j]) !== rk(p.c[j - 1]) - 1) return false; return true; },
    canPut(S, from, k, to) { if (to === from || to < 2) return false; const T = S.P[to].c; return !T.length || rk(T[T.length - 1]) === rk(S.P[from].c[k]) + 1; },
    clean(S, i) { const p = S.P[i]; for (;;) { const b = p.c.length - 13; if (b < p.d || b < 0 || rk(p.c[b]) !== 12 || !Q.canTake(S, i, b)) break; S.P[1].c.push(...p.c.splice(b, 13)); S.fresh = true; if (p.d >= p.c.length) p.d = Math.max(0, p.c.length - 1); } if (p.d >= p.c.length) p.d = Math.max(0, p.c.length - 1); },
    apply(S, m) { const P = S.P; S.fresh = false; if (m === 'd') { for (let i = 2; i < 12; i++) P[i].c.push(P[0].c.pop()); P[0].d = P[0].c.length; for (let i = 2; i < 12; i++) Q.clean(S, i); return; } const [f, t, n] = m.split(',').map(Number), A = P[f], x = A.c.splice(A.c.length - n, n); P[t].c.push(...x); Q.clean(S, f); Q.clean(S, t); },
    canDraw: (S) => S.P[0].c.length > 0 && (S.P.slice(2).every((p) => p.c.length) || S.P.slice(2).reduce((a, p) => a + p.c.length, 0) < 10), won: (S) => S.P[1].c.length === 104, canAuto: () => false,
    value(S) { let v = S.P[1].c.length / 13 * W[0]; for (const p of S.P.slice(2)) { if (!p.c.length) { v += S.P[0].c.length ? W[1] : W[2]; continue; } v -= p.d * W[3] + (p.d ? W[4] : 0); let run = 1; for (let k = p.d + 1; k < p.c.length; k++) { const a = p.c[k - 1], b = p.c[k]; if (st(a) === st(b) && rk(b) === rk(a) - 1) { run++; v += W[5] + run * W[6]; } else { run = 1; if (rk(b) === rk(a) - 1) v += W[7]; else v -= W[8] + (k - p.d) * W[9]; } } if (!p.d && rk(p.c[0]) === 12) v += W[10]; } return v; },
    moves(S) {
      const out = [], v0 = Q.value(S);
      for (let i = 2; i < 12; i++) { const p = S.P[i]; let em = false; for (let k = p.c.length - 1; k >= p.d && p.c.length && Q.canTake(S, i, k); k--) { em = false; for (let t = 2; t < 12; t++) if (Q.canPut(S, i, k, t)) { if (!S.P[t].c.length) { if (em || k === 0) continue; em = true; }
        const N = { P: S.P.map((q) => ({ c: q.c.slice(), d: q.d })), v: S.v }, m = `${i},${t},${p.c.length - k}`; Q.apply(N, m); const g = Q.value(N) - v0; if (g > 0.01) out.push([g, m]); } } }
      return out.sort((a, b) => b[0] - a[0]);
    }
  };
  const W = [1764, 12.3, 13.1, 16.6, 25, 5.52, 14.4, 0.23, 1.69, 0.88, 0.48];      // оценка позиции для подсказок (подобрана автоматически по сыгранным раскладам)

  // ---------- решаемые расклады: биты по номерам ----------
  const bits = (s) => { const b = atob(s), out = []; for (let i = 0; i < b.length * 8; i++) if (b.charCodeAt(i >> 3) & (128 >> (i & 7))) out.push(i); return out; };

  const RNAME = ['Туз', 'Двойка', 'Тройка', 'Четвёрка', 'Пятёрка', 'Шестёрка', 'Семёрка', 'Восьмёрка', 'Девятка', 'Десятка', 'Валет', 'Дама', 'Король'], SNAME = ['пик', 'червей', 'треф', 'бубен'];
  function start(cfg) {
    const G = cfg.game === 'spider' ? Q : K, id = G.id, $ = (x) => document.getElementById(x), spider = G === Q;
    const LS = { stats: id + 'Stats', save: id + 'Save', daily: id + 'DailySave', arch: id + 'ArchSave', prefs: id + 'Prefs' }, load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } }, store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
    const sfx = (n) => { try { if (window.PGSfx) PGSfx.play(n); } catch (e) {} };
    const toast = (m, ms) => { const t = $('toast'); t.textContent = m; t.classList.add('show'); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('show'), ms || 2200); };
    const fmt = (s) => { const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), p = (n) => String(n).padStart(2, '0'); return (h ? h + ':' + p(m) : m) + ':' + p(s % 60); };
    const pad = (n) => String(n).padStart(2, '0'), key = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, todayKey = () => key(new Date()), dayBefore = (k) => { const d = new Date(k + 'T12:00:00'); d.setDate(d.getDate() - 1); return key(d); };
    const plural = (n, a, b, c) => (n % 10 === 1 && n % 100 !== 11 ? a : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? b : c);
    const VARS = cfg.variants, NAME = cfg.names, dflt = VARS[0].v, freshStats = () => ({ v: {}, daily: { results: {}, hints: {}, streak: 0, last: null } });
    const readStats = () => { const s = Object.assign(freshStats(), load(LS.stats, {})); s.daily = Object.assign(freshStats().daily, s.daily); if (!s.v || typeof s.v !== 'object') s.v = {}; for (const f of ['results', 'hints']) if (!s.daily[f] || typeof s.daily[f] !== 'object') s.daily[f] = {}; return s; };
    const slot = (m) => (m.arch ? LS.arch : m.daily ? LS.daily : LS.save);      // расклад дня хранится отдельно от обычного
    PGDaily.move(LS.save, LS.daily);
    // повторяем все ходы сохранения по правилам. Если на каком-то месте запись повреждена, оставляем партию до этого места, а не теряем её целиком
    const checked = {};
    function sound(m) {
      const key = m.v + '|' + m.no + '|' + m.mv.join(';'); let n = checked[m.v + '|' + m.no] && checked[m.v + '|' + m.no].key === key ? checked[m.v + '|' + m.no].n : -1;
      if (n < 0) { n = 0; try { if (!Number.isInteger(+m.no) || +m.no < 0 || +m.no >= cfg.total[m.v]) return null; const T = G.deal(+m.no, m.v); for (const x of m.mv) { if (x === 'd') { if (!G.canDraw(T)) break; } else { const q = /^(\d+),(\d+),(\d+)$/.exec(x); if (!q) break; const f = +q[1], t = +q[2], c = +q[3], p = T.P[f], k = p ? p.c.length - c : -1; if (!T.P[t] || c < 1 || k < 0 || !G.canTake(T, f, k) || !G.canPut(T, f, k, t)) break; } G.apply(T, x); n++; } } catch (e) {} checked[m.v + '|' + m.no] = { key, n }; }
      for (const f of ['time', 'hints', 'undo']) if (!(m[f] >= 0)) m[f] = 0; if (n < m.mv.length) { m.mv = m.mv.slice(0, n); m.cut = true; } return m;
    }
    const readSave = (k) => { const m = load(k || LS.save, null); return m && Array.isArray(m.mv) && m.mv.every((x) => typeof x === 'string') && m.no != null && VARS.some((x) => x.v === m.v) ? sound(m) : null; };      // повреждённое сохранение не показываем
    const lists = {}, solvable = (v) => lists[v] || (lists[v] = bits(cfg.solvable[v]));
    let prefs = Object.assign({ v: dflt, sure: true, deck: 2, back: '' }, load(LS.prefs, {})), stats = readStats(), S = null, M = null, el = [], slots = [], busy = false, clock = null;
    if (!VARS.some((x) => x.v === prefs.v)) prefs.v = dflt;
    const vs = (v) => stats.v[v] || (stats.v[v] = { p: 0, w: 0, bt: 0, bm: 0, run: 0, top: 0 });
    const FACES = { grid: 'Сетка', rhomb: 'Ромбы', scales: 'Чешуя', tiles: 'Изразцы', stars: 'Звёзды', snow: 'Снежинки', paws: 'Лапки', web: 'Паутина', rays: 'Веер', rose: 'Розетка' }, COLORS = { blue: ['Синяя', '#1D4E89'], red: ['Красная', '#A63A3A'], green: ['Зелёная', '#24634A'], gold: ['Золотая', '#9A6A14'], plum: ['Сливовая', '#5C3A7D'], ink: ['Графитовая', '#2C3138'] };      // рубашки: рисунок и цвет выбираются отдельно
    const paintDeck = () => { const r = document.documentElement; r.dataset.deck = prefs.deck; if (COLORS[prefs.back]) r.dataset.back = prefs.back; else delete r.dataset.back; if (FACES[prefs.face]) r.dataset.face = prefs.face; else delete r.dataset.face; };

    // ---------- испытания, рекорды раскладов, серия, расклад недели ----------
    // u — без отмен, h — без подсказок, c — без того и другого, m — ограниченное число ходов. Нарушить случайно нельзя: кнопка просто не действует; исчерпанные ходы испытание снимают, но партию можно доиграть
    const LIM = spider ? { 1: 110, 2: 130, 4: 160 } : { 1: 140, 3: 150 }, CH = { u: 'Без отмен', h: 'Без подсказок', c: 'Без отмен и подсказок', m: 'Ограниченные ходы' }, chName = (c, v) => (c === 'm' ? `Не больше ${LIM[v]} ходов` : CH[c]);
    const fixed = (v) => (cfg.base ? solvable(v).filter((n) => n < cfg.base[v]) : solvable(v));      // расклады дня и недели берутся из первой части банка: пополнение их не меняет
    const HARD = VARS[VARS.length - 1].v, weekKey = () => { const d = new Date(), t = new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7)); return key(t); }, weekNo = () => { let h = 11; for (const c of id + 'w' + weekKey()) h = (h * 33 + c.charCodeAt(0)) >>> 0; h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0; const l = fixed(HARD); return l[h % l.length]; };
    const dealRec = (v, no) => (stats.deals || {})[v + '-' + no], RUN = id + 'Run', runs = () => load(RUN, {}) || {}, setRun = (v, n) => { const r = runs(); r[v] = n; store(RUN, r); };
    function lost(m) { if (m && m.counted && !m.done && !m.daily && !m.tutorial && m.mv.length) setRun(m.v, 0); }      // начатый расклад бросили — серия побед прервалась
    function sendDeal(m, res) { const u = `${location.origin + location.pathname}?deal=${m.v}-${m.no}`, t = `${NAME.one}: попробуй этот расклад (${VARS.find((x) => x.v === m.v).short}).${res ? ` У меня ${fmt(m.time)} и ${m.mv.length} ${plural(m.mv.length, 'ход', 'хода', 'ходов')}.` : ''}\n${u}`; PGShare.send(t, 'Отправить расклад другу'); }
    // ---------- партия ----------
    const rebuild = () => { S = G.deal(M.no, M.v); for (const m of M.mv) G.apply(S, m); S.fresh = false; };
    function open(m) { if (m.cut) { delete m.cut; setTimeout(() => toast('Конец записи был повреждён — партия восстановлена до последнего верного хода.', 4200), 300); } M = m; busy = false; rebuild(); $('menu').classList.add('hidden'); $('win').classList.add('hidden'); $('game').classList.remove('hidden'); if ($('ask')) $('ask').remove(); $('pause').classList.add('hidden'); build(); layout(true); head(); tick(); }
    function newGame(v, no, o) { o = o || {}; if (!o.daily && !o.tutorial) lost(readSave()); if (no == null) { const L = prefs.sure !== false ? solvable(v) : null; do { no = L ? L[Math.floor(Math.random() * L.length)] : Math.floor(Math.random() * cfg.total[v]); } while (M && M.no === no && M.v === v); } open({ v, no, mv: [], time: 0, hints: 0, undo: 0, daily: !!o.daily, arch: o.arch ? true : undefined, dateKey: o.daily ? o.dateKey || todayKey() : null, tutorial: !!o.tutorial, counted: false, done: false, ch: o.daily || o.tutorial ? '' : o.ch != null ? o.ch : prefs.ch || '', lim: o.lim, task: o.task }); save(); }
    function dailyNo(k) { let h = 7; for (const ch of id + k) h = (h * 31 + ch.charCodeAt(0)) >>> 0; h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0; const L = fixed(cfg.daily); return L[h % L.length]; }
    const startDaily = () => { const sv = readSave(LS.daily), ok = sv && sv.mv.length && !sv.done; PGDaily.start(ok ? sv : null, 'dateKey', todayKey(), id, ok ? `${NAME.daily} за ${PGDaily.human(sv.dateKey)}` : '', 'm', () => open(readSave(LS.daily)), () => { const k = todayKey(); newGame(cfg.daily, dailyNo(k), { daily: true, dateKey: k }); }); };
    // начатую партию не теряем молча
    function leave(go) { window.PGFresh(id, go); }
    function ask(t, p, yes, go) { if ($('ask')) $('ask').remove(); const d = document.createElement('div'); d.id = 'ask'; d.innerHTML = `<div role="dialog" aria-modal="true"><b>${t}</b><p>${p}</p><div class="bt"><button type="button" class="no">Отмена</button><button type="button" class="go">${yes}</button></div></div>`; d.querySelector('.no').onclick = () => d.remove(); d.querySelector('.go').onclick = () => { d.remove(); go(); }; d.onclick = (e) => { if (e.target === d) d.remove(); }; document.body.appendChild(d); d.querySelector('.go').focus(); }
    function save() { if (!M || M.done || M.tutorial) return; store(slot(M), M); }
    const paused = () => !$('pause').classList.contains('hidden');
    function tick() { clearInterval(clock); clock = setInterval(() => { if (!M || M.done || !M.mv.length || document.hidden || paused() || $('game').classList.contains('hidden')) return; M.time++; $('timer').textContent = fmt(M.time); if (M.time % 10 === 0) save(); }, 1000); }
    function head() {
      const vn = VARS.find((x) => x.v === M.v); $('lv').innerHTML = `${M.daily ? NAME.daily + (M.arch ? ' · ' + PGDaily.human(M.dateKey) : '') : M.tutorial ? 'Обучение' : NAME.one + ' · ' + vn.short}<small>ходов: ${M.mv.length}${M.ch === 'm' ? ` из ${(M.lim || LIM[M.v])}` : ''}${M.ch && M.ch !== 'm' ? ' · ' + CH[M.ch].toLowerCase() : ''}${M.daily ? '' : ` · №\u00a0${M.no + 1}`}</small>`; $('timer').textContent = fmt(M.time);
      $('undo-btn').disabled = !M.mv.length || M.done || /[uc]/.test(M.ch || ''); $('hint-btn').disabled = /[hc]/.test(M.ch || ''); const au = G.canAuto(S) && !M.done; $('auto-btn').classList.toggle('hidden', !au); $('hint-btn').classList.toggle('hidden', au);
    }
    function doMove(m, quiet) {
      if (M.done) return; const free = spider ? S.P[1].c.length : 0; G.apply(S, m); M.mv.push(m); if (!M.counted && !M.tutorial) { M.counted = true; stats = readStats(); vs(M.v).p++; store(LS.stats, stats); }
      layout(); head(); if (!quiet) sfx(spider && S.P[1].c.length > free ? 'ok' : m === 'd' ? 'flip' : 'tap'); save(); if (G.won(S)) return finish(); if (M.ch === 'm' && M.mv.length >= (M.lim || LIM[M.v])) { M.ch = ''; head(); save(); toast('Ходы испытания закончились. Расклад можно доиграть как обычный.', 4000); }
      if (!quiet) noMoves();
    }
    function undo() { if (!M || busy || M.done || !M.mv.length || paused()) return; if (/[uc]/.test(M.ch || '')) { toast('В этом испытании отменять ходы нельзя'); return; } M.mv.pop(); M.undo++; rebuild(); layout(); head(); save(); }
    // ходов нет совсем: колода пройдена, полезных переносов не видно
    function noMoves() {
      if (G.moves(S).length || (spider && S.P[0].c.length)) return; if (!spider) { const all = S.P[0].c.concat(S.P[1].c); if (S.v === 1 ? all.some((c) => fits(c)) : reach().some((c) => fits(c))) return; if (!all.length && G.canAuto(S)) return; if (S.P.slice(6).some((p) => p.c.length && K.canPut(S, S.P.indexOf(p), p.c.length - 1, 2 + st(p.c[p.c.length - 1])))) return; }
      toast('Полезных ходов не видно. Отмените несколько ходов или начните расклад заново.', 4200);
    }
    const fits = (c) => { for (let t = 2; t < 13; t++) { const T = S.P[t].c, e = T[T.length - 1]; if (t < 6 ? st(c) === t - 2 && rk(c) === T.length : T.length ? rk(e) === rk(c) + 1 && red(e) !== red(c) : rk(c) === 12) return true; } return false; };
    const reach = () => { const a = S.P[0].c.slice().reverse(), w = S.P[1].c, all = w.concat(a), out = []; for (let p = w.length + S.v; p < all.length + S.v; p += S.v) out.push(all[Math.min(p, all.length) - 1]); for (let p = S.v; p < all.length + S.v; p += S.v) out.push(all[Math.min(p, all.length) - 1]); if (w.length) out.push(w[w.length - 1]); return out.filter((x) => x != null); };

    // ---------- стол ----------
    let L = null;
    function build() {
      const T = $('table'); T.querySelectorAll('.cd,.slot,.cnt').forEach((e) => e.remove()); el = []; slots = []; const add = (cls, h) => { const d = document.createElement('div'); d.className = cls; d.innerHTML = h || ''; T.appendChild(d); return d; };
      for (let i = 0; i < G.first + G.cols; i++) { if (!spider && i === 1) { slots.push(null); continue; } const s = add('slot' + (i === 0 ? ' stock' : ''), i === 0 ? (spider ? '' : '<span>↻</span>') : !spider && i < 6 ? svg(i - 2) : ''); s.dataset.p = i; slots.push(s); }
      slots[0].setAttribute('role', 'button'); slots[0].setAttribute('aria-label', 'Колода');
      for (const p of S.P) for (const c of p.c) { const f = c % 52, r = rk(f), s = st(f), d = add(`cd s${s}${red(f) ? ' red' : ''}${r > 9 ? ' court' : ''}`, `<div class="in" aria-hidden="true"><div class="f"><span class="r">${RANK[r]}</span>${svg(s, 's')}${r > 9 ? `<span class="k">${RANK[r]}</span>` : ''}${svg(s, 'm')}</div><div class="b"></div></div>`); d.dataset.c = c; d.setAttribute('role', 'img'); d._nm = `${RNAME[r]} ${SNAME[s]}`; el[c] = d; }
      L = { cnt: add('cnt'), done: add('cnt') };
    }
    function sizes() {
      const T = $('table'), W0 = T.clientWidth, H0 = T.clientHeight, n = G.cols, land = W0 > H0 * 1.15; let pad0 = W0 < 520 ? 6 : 16, gap = W0 < 520 ? (spider ? 3 : 5) : 12;
      let w = Math.floor((W0 - pad0 * 2 - gap * (n - 1)) / n); w = Math.min(w, spider ? 104 : 122, Math.floor(H0 * (land ? 0.17 : 0.2) / 1.42 * (land ? 1.25 : 1))); w = Math.max(w, 24);
      const h = Math.round(w * 1.42); gap = Math.min(Math.max(gap, (W0 - pad0 * 2 - w * n) / (n - 1)), w * 0.34); const x0 = Math.round((W0 - (w * n + gap * (n - 1))) / 2), y0 = W0 < 520 ? 8 : 16;
      return { W: W0, H: H0, w, h, gap, x: (i) => Math.round(x0 + i * (w + gap)), y0, y1: y0 + h + (W0 < 520 ? 14 : 22) };
    }
    const put = (e, x, y, z) => { e.style.transform = `translate3d(${x}px,${y}px,0)`; e.style.zIndex = z; e._x = x; e._y = y; };
    function layout(now) {
      if (!S) return; const z = sizes(), T = $('table'); Object.assign(L, z); T.style.setProperty('--cw', z.w + 'px'); T.style.setProperty('--ch', z.h + 'px'); if (now) { el.forEach((e) => e.classList.add('now')); }
      const px = spider ? [9, 0] : [0, 1, 3, 4, 5, 6]; L.px = px;
      const up = (c, on) => { el[c].classList.toggle('up', on); if (on !== el[c]._on) { el[c]._on = on; if (on) { el[c].removeAttribute('aria-hidden'); el[c].setAttribute('aria-label', el[c]._nm); } else { el[c].setAttribute('aria-hidden', 'true'); el[c].removeAttribute('aria-label'); } } el[c].classList.remove('hint', 'dim', 'cov'); if (!on) el[c].style.removeProperty('--rf'); };
      slots.forEach((s, i) => { if (!s) return; s.classList.remove('hint'); if (i < G.first) put(s, z.x(px[i]), z.y0, 0); else put(s, z.x(i - G.first), z.y1, 0); });
      if (spider) {
        S.P[0].c.forEach((c, k) => { up(c, false); const pile = Math.floor(k / 10); put(el[c], z.x(9) - (pile) * Math.min(9, z.w * 0.2), z.y0, k + 1); });
        S.P[1].c.forEach((c, k) => { up(c, true); put(el[c], z.x(0) + Math.floor(k / 13) * Math.min(z.w * 0.5, 40), z.y0, k + 1); });
        L.cnt.textContent = ''; slots[1].style.opacity = S.P[1].c.length ? 0 : 1;
      } else {
        S.P[0].c.forEach((c, k) => { up(c, false); put(el[c], z.x(0) + Math.min(3, Math.floor(k / 8)), z.y0 - Math.min(3, Math.floor(k / 8)), k + 1); });
        const w = S.P[1].c, show = Math.min(S.v === 3 ? 3 : 1, w.length), fan = S.v === 3 ? Math.min(z.w * 0.52, (z.w + z.gap) * 0.47) : 0; w.forEach((c, k) => { up(c, true); const j = k - (w.length - show); put(el[c], z.x(1) + (j > 0 ? j : 0) * fan, z.y0, k + 1); });
        for (let i = 2; i < 6; i++) S.P[i].c.forEach((c, k) => { up(c, true); put(el[c], z.x(px[i]), z.y0, k + 1); });
        L.cnt.textContent = S.P[0].c.length || ''; put(L.cnt, z.x(0), z.y0 + z.h - 19, 900); slots[0].style.opacity = S.P[0].c.length + S.P[1].c.length ? 1 : 0.35;
      }
      const room = z.H - z.y1 - 10; for (let i = 0; i < G.cols; i++) { const p = S.P[G.first + i], n = p.c.length; if (!n) continue; const ups = n - p.d; let fd = Math.max(z.h * (spider ? 0.1 : 0.13), z.H > 420 ? 8 : 0), fu = Math.max(Math.min(z.h * 0.36, z.w * 0.54), z.H > 420 ? 27 : 0); const need = z.h + fd * p.d + fu * (ups - 1); if (need > room) { fd = Math.max(3, Math.min(fd, (room - z.h - fu * (ups - 1)) / Math.max(1, p.d))); fu = Math.min(fu, (room - z.h - fd * p.d) / Math.max(1, ups - 1)); }      // не помещается: сначала сжимаем закрытые, потом открытые
        const rf = Math.min(z.w * 0.42, fu * 0.82) + 'px';
        let y = z.y1; p.c.forEach((c, k) => { up(c, k >= p.d); if (spider && k >= p.d && !G.canTake(S, G.first + i, k)) el[c].classList.add('dim'); if (k < n - 1) { el[c].classList.add('cov'); el[c].style.setProperty('--rf', rf); } else el[c].style.removeProperty('--rf'); put(el[c], z.x(i), Math.round(y), k + 1); y += k < p.d ? fd : fu; }); }
      if (now) requestAnimationFrame(() => requestAnimationFrame(() => el.forEach((e) => e.classList.remove('now'))));
    }
    const where = (c) => { for (let i = 0; i < S.P.length; i++) { const k = S.P[i].c.indexOf(c); if (k >= 0) return [i, k]; } return [-1, -1]; };

    // ---------- управление: касание — сам найдёт место, перетаскивание — куда угодно ----------
    let drag = null;
    function down(e) {
      if (!S || busy || M.done || drag || paused() || (e.button != null && e.button > 0)) return; unhint(); const c = e.target.closest('.cd'), s = e.target.closest('.slot');
      if (s && +s.dataset.p === 0) { draw(); return; } if (!c) return; const [i, k] = where(+c.dataset.c); if (i === 0) { draw(); return; }
      if (!G.canTake(S, i, k)) { if (i > 1 && !(spider && i === 1)) nope(c); return; }
      drag = { i, k, x: e.clientX, y: e.clientY, on: false, ids: S.P[i].c.slice(k), pid: e.pointerId }; try { $('table').setPointerCapture(e.pointerId); } catch (x) {}
    }
    function move(e) {
      if (!drag || e.pointerId !== drag.pid) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (!drag.on && Math.hypot(dx, dy) < 7) return;
      if (!drag.on) { drag.on = true; const under = S.P[drag.i].c[drag.k - 1]; if (under != null) el[under].classList.remove('cov'); drag.at = drag.ids.map((c) => [el[c]._x, el[c]._y]); drag.ids.forEach((c, j) => { el[c].classList.add('drag'); el[c].style.zIndex = 1000 + j; }); } drag.dx = dx; drag.dy = dy;
      drag.ids.forEach((c, j) => { el[c].style.transform = `translate3d(${drag.at[j][0] + dx}px,${drag.at[j][1] + dy}px,0)`; });
    }
    function up(e) {
      if (!drag || e.pointerId !== drag.pid) return; const d = drag; drag = null; d.ids.forEach((c) => el[c].classList.remove('drag'));
      if (!d.on) { tap(d.i, d.k); return; } if (e.type === 'pointercancel') { layout(); return; }
      const bx = d.at[0][0] + d.dx, by = d.at[0][1] + d.dy; let best = -1, bs = 0;
      for (let t = G.first === 2 ? 2 : 2; t < S.P.length; t++) { if (!G.canPut(S, d.i, d.k, t)) continue; const T = S.P[t].c, e0 = T.length ? el[T[T.length - 1]] : slots[t], w = Math.min(bx, e0._x) + L.w - Math.max(bx, e0._x), h = Math.min(by, e0._y) + L.h * 1.3 - Math.max(by, e0._y); const a = Math.max(0, w) * Math.max(0, h); if (a > bs) { bs = a; best = t; } }
      if (best < 0 || bs < L.w * L.h * 0.06) { layout(); return; } doMove(`${d.i},${best},${S.P[d.i].c.length - d.k}`);
    }
    const nope = (c) => { c.classList.remove('nope'); void c.offsetWidth; c.classList.add('nope'); };
    function tap(i, k) {
      const n = S.P[i].c.length - k, a = S.P[i].c[k], ok = []; for (let t = 2; t < S.P.length; t++) if (G.canPut(S, i, k, t)) { const T = S.P[t].c; let v = T.length ? 20 : 5; if (!spider && t < 6) v = i > 1 && i < 6 ? -1 : 50; if (!spider && t >= 6 && i > 1 && i < 6) v = 10; if (spider && T.length && st(T[T.length - 1]) === st(a)) v = 40; if (spider && T.length) { let r = 1, z = T.length - 1; while (z > S.P[t].d && st(T[z]) === st(T[z - 1]) && rk(T[z - 1]) === rk(T[z]) + 1) { z--; r++; } v += r / 20; } if (!T.length && k === 0 && t >= G.first) v = -1; if (v >= 0) ok.push([v, t]); }
      if (!ok.length) { nope(el[a]); return; } ok.sort((x, y) => y[0] - x[0]); doMove(`${i},${ok[0][1]},${n}`);
    }
    function draw() {
      if (!S || busy || M.done || paused()) return; if (!G.canDraw(S)) { if (spider && S.P[0].c.length) toast('Сначала займите пустые столбцы: раздавать можно, только когда во всех есть карты.', 3000); return; } doMove('d');
    }
    const unhint = () => document.querySelectorAll('#table .hint').forEach((x) => x.classList.remove('hint'));
    function hint() {
      if (!S || busy || M.done || paused()) return; if (/[hc]/.test(M.ch || '')) { toast('В этом испытании подсказок нет'); return; } unhint(); const m = (G.moves(S)[0] || [0, null])[1]; if (!m) { if (G.canDraw(S)) { M.hints++; const top = S.P[0].c.length ? el[S.P[0].c[S.P[0].c.length - 1]] : slots[0]; top.classList.add('hint'); toast(spider ? 'Раздайте карты из колоды' : S.P[0].c.length ? 'Откройте карту из колоды' : 'Переверните колоду'); save(); } else toast(spider && S.P[0].c.length ? 'Займите пустые столбцы и раздайте карты' : 'Полезных ходов не видно — попробуйте отменить несколько ходов', 3000); return; }
      M.hints++; const [f, t, n] = m.split(',').map(Number); S.P[f].c.slice(-n).forEach((c) => el[c].classList.add('hint')); const T = S.P[t].c; (T.length ? el[T[T.length - 1]] : slots[t]).classList.add('hint'); setTimeout(unhint, 2600); save();
    }
    function auto() { if (!S || busy || M.done || !G.canAuto(S)) return; busy = true; const me = M; const step = () => { if (M !== me || M.done) { busy = false; return; } const m = G.autoStep(S); if (!m) { busy = false; head(); return; } doMove(m, true); if (!M.done) setTimeout(step, m === 'd' ? 40 : 75); else busy = false; }; step(); }

    // ---------- испытания с подтверждённым числом ходов: каждое программа уже собрала быстрее, чем разрешено ----------
    const taskDone = () => { const a = load(id + 'Tasks', []); return Array.isArray(a) ? a : []; };
    function tasks(v) {
      v = cfg.tasks[v] ? v : prefs.v; const old = $('ktasks'); if (old) old.remove(); const d = new Set(taskDone()), ov = document.createElement('div'); ov.id = 'ktasks'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'Испытания'); ov.style.cssText = 'position:fixed;inset:0;z-index:400;background:rgba(20,26,22,.5);display:flex;align-items:center;justify-content:center;padding:16px';
      const sg = (on) => `flex:1;border:1px solid var(--k-line);border-radius:12px;padding:11px 4px;font-weight:600;cursor:pointer;${on ? 'background:var(--k-acc);color:#fff' : 'background:var(--k-surf);color:var(--k-tx)'}`;
      ov.innerHTML = `<div style="background:var(--k-panel);color:var(--k-tx);width:100%;max-width:560px;max-height:calc(100dvh - 32px);overflow-y:auto;border-radius:22px;padding:22px"><h3 style="margin:0 0 8px;font-size:23px">Уложиться в ходы</h3><p style="margin:0 0 14px;color:var(--k-mu);font-size:14px;line-height:1.5">Под номером — сколько ходов разрешено. Каждый расклад программа уже собрала за меньшее число, так что решение точно есть. ${spider ? 'Раздача из колоды — тоже ход. Чем дальше номер, тем меньше запас.' : 'Открытие карты из колоды — тоже ход.'}</p><div style="display:flex;gap:8px;margin-bottom:12px">${VARS.map((x) => `<button type="button" data-v="${x.v}" style="${sg(x.v === v)}">${x.name} · ${cfg.tasks[x.v].filter((q, i) => d.has(x.v + '-' + (i + 1))).length} из ${cfg.tasks[x.v].length}</button>`).join('')}</div><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(58px,1fr));gap:8px">${cfg.tasks[v].map(([, l], i) => { const ok = d.has(v + '-' + (i + 1)); return `<button type="button" data-n="${i}" aria-label="Испытание ${i + 1}, не больше ${l} ходов${ok ? ', пройдено' : ''}" style="border:1px solid var(--k-line);border-radius:12px;padding:8px 0 6px;font-size:15px;font-weight:650;cursor:pointer;${ok ? 'background:var(--k-acc);color:#fff' : 'background:var(--k-surf);color:var(--k-tx)'}">${i + 1}<small style="display:block;font-size:11px;font-weight:400;opacity:.8">${l}</small></button>`; }).join('')}</div><button class="big" type="button" data-x style="margin-top:14px">Закрыть</button></div>`;
      const off = () => { ov.remove(); document.removeEventListener('keydown', esc); }, esc = (e) => { if (e.key === 'Escape') off(); }; document.addEventListener('keydown', esc); ov.onclick = (e) => { const a = e.target.closest('[data-v]'), n = e.target.closest('[data-n]'); if (a) { off(); tasks(+a.dataset.v); } else if (n) { off(); const [no, lim] = cfg.tasks[v][+n.dataset.n]; leave(() => newGame(v, no, { ch: 'm', lim, task: v + '-' + (+n.dataset.n + 1) })); } else if (e.target === ov || e.target.closest('[data-x]')) off(); }; document.body.appendChild(ov);
    }
    // ---------- конец ----------
    function finish() {
      M.done = true; clearInterval(clock); if (M.tutorial) { head(); return; } try { localStorage.removeItem(slot(M)); } catch (e) {}
      stats = readStats(); const v = vs(M.v), nt = !v.bt || M.time < v.bt, nm = !v.bm || M.mv.length < v.bm; v.w++; v.run++; v.top = Math.max(v.top, v.run); if (nt) v.bt = M.time; if (nm) v.bm = M.mv.length;
      const dk = M.v + '-' + M.no, dl = stats.deals = stats.deals || {}, was = dl[dk] ? Object.assign({}, dl[dk]) : null; dl[dk] = { bt: was && was.bt ? Math.min(was.bt, M.time) : M.time, bm: was && was.bm ? Math.min(was.bm, M.mv.length) : M.mv.length };
      let ser = 0; if (!M.daily) { ser = (runs()[M.v] || 0) + 1; setRun(M.v, ser); const s = stats.ser = stats.ser || {}, q = s[M.v] = s[M.v] || { top: 0 }; q.top = Math.max(q.top || 0, ser); } if (M.ch) { const c = stats.ch = stats.ch || {}, q = c[M.v] = c[M.v] || {}; q[M.ch] = (q[M.ch] || 0) + 1; }
      let first = false; if (M.arch) PGDaily.archDone(stats, M.dateKey, M.time); else if (M.daily) { const d = stats.daily, k = M.dateKey; if (d.results[k] == null) { first = true; d.results[k] = M.time; d.hints[k] = M.hints; PGDaily.streak(d, k); } } store(LS.stats, stats); head(); sfx('win');
      if (M.task && M.ch === 'm') { const a = taskDone(); if (!a.includes(M.task)) { a.push(M.task); store(id + 'Tasks', a); } }
      if (window.PGA) PGA.event(id, { result: 'win', tasks: M.task && M.ch === 'm' ? taskDone().length : 0, v: M.v, time: M.time * 1000, moves: M.mv.length, hints: M.hints, undo: M.undo, ch: M.ch || '', daily: M.daily && !M.arch, streak: M.daily && !M.arch ? stats.daily.streak : 0 });
      // карты разбегаются волной
      const me = M; if (!matchMedia('(prefers-reduced-motion: reduce)').matches) el.forEach((e, i) => { setTimeout(() => { if (M !== me) return; e.classList.add('up'); const a = i * 2.4, r = Math.min(L.W, L.H) * (0.1 + 0.36 * ((i * 7) % 10) / 10); e.style.transform = `translate3d(${L.W / 2 - L.w / 2 + Math.cos(a) * r * 1.2}px,${L.H / 2 - L.h / 2 + Math.sin(a) * r}px,0) rotate(${(i * 37) % 60 - 30}deg)`; }, 250 + i * 7); });
      setTimeout(() => { if (M !== me) return; const vn = VARS.find((x) => x.v === me.v); $('w-brand').textContent = 'Пасьянс сошёлся!'; $('w-time').textContent = fmt(me.time);
        $('w-lines').innerHTML = `${me.daily ? NAME.daily : NAME.one + ' · ' + vn.short} · расклад № ${me.no + 1}<br>Ходов: <b>${me.mv.length}</b>${me.hints ? ` · подсказок: <b>${me.hints}</b>` : ' · без подсказок'}${me.undo ? ` · отмен: <b>${me.undo}</b>` : ''}${nt && v.w > 1 ? '<br><b>Новый рекорд времени!</b>' : nm && v.w > 1 ? '<br><b>Меньше всего ходов!</b>' : ''}${me.arch ? `<br>Из архива: ${PGDaily.human(me.dateKey)}` : me.daily ? `<br>Серия дней подряд: <b>${stats.daily.streak}</b>` : ''}${me.ch ? `<br><b>Испытание пройдено:</b> ${(me.lim ? `не больше ${me.lim} ходов` : chName(me.ch, me.v).toLowerCase())}` : ''}${was ? `<br>Этот расклад раньше: ${fmt(was.bt)} и ${was.bm} ${plural(was.bm, 'ход', 'хода', 'ходов')}${me.time < was.bt || me.mv.length < was.bm ? ' — <b>стало лучше!</b>' : ''}` : ''}${ser > 1 ? `<br>Побед подряд: <b>${ser}</b>` : ''}`; $('w-same').onclick = () => { const m = me; leave(() => newGame(m.v, m.no, { ch: m.ch })); }; $('w-send').onclick = () => sendDeal(me, true);
        $('pgr-win').innerHTML = ''; const sh = document.querySelector('#win .pgs-share'); if (sh) sh.remove(); if (first && window.PGRec) PGRec.winLine($('pgr-win'), cfg.board + me.dateKey, { time: me.time * 1000, hints: me.hints }); if (window.PGShare) { const mv = me.mv.length, word = plural(mv, 'ход', 'хода', 'ходов'), st = me.daily && !me.arch ? stats.daily.streak : 0; PGShare.attach($('pgr-win'), Object.assign({ icon: cfg.icon, time: me.time * 1000, hints: me.hints, extra: `${mv} ${word}`, streak: st, path: id + '/', facts: [[fmt(me.time), 'время'], [mv, word], st > 1 ? [st, plural(st, 'день подряд', 'дня подряд', 'дней подряд')] : [me.hints || '0', plural(me.hints || 0, 'подсказка', 'подсказки', 'подсказок')]], pic: { kind: 'cards', suits: id === 'spider' ? '♠♠♠♠♠' : '♠♥♣♦♠' } }, me.daily ? { title: NAME.daily, date: me.dateKey } : { title: id === 'spider' ? 'Паук' : 'Косынка', sub: `${vn.short}, расклад № ${me.no + 1}` })); }
        $('win').classList.remove('hidden'); $('w-again').focus(); }, 1500);
    }

    // ---------- меню ----------
    function showMenu() { save(); if (window.PGTutor && PGTutor.active()) PGTutor.stop(); clearInterval(clock); M = null; S = null; busy = false; drag = null; $('game').classList.add('hidden'); $('win').classList.add('hidden'); $('menu').classList.remove('hidden'); menu(); }
    function menu() {
  PGDaily.move(LS.save, LS.daily);
      if (cfg.tasks) $('task-info').textContent = 'Собрать расклад за ограниченное число ходов' + (taskDone().length ? `. Пройдено ${taskDone().length}` : '');
      { const wn = weekNo(), r = (stats = readStats(), dealRec(HARD, wn)); $('week-info').textContent = r ? `Собран ✓ Ваш рекорд: ${fmt(r.bt)}, ${r.bm} ${plural(r.bm, 'ход', 'хода', 'ходов')}` : `${VARS[VARS.length - 1].name}, один для всех до воскресенья. Точно сходится`; $('wk-btn').textContent = r ? 'Ещё раз' : 'Играть'; $('ch').innerHTML = '<option value="">Обычная игра</option>' + Object.keys(CH).map((c) => { const n = ((stats.ch || {})[prefs.v] || {})[c]; return `<option value="${c}">${chName(c, prefs.v)}${n ? ` — пройдено: ${n}` : ''}</option>`; }).join(''); $('ch').value = CH[prefs.ch] ? prefs.ch : ''; }
      stats = readStats(); const sv = readSave(), ok = sv && sv.mv && sv.mv.length && !sv.done; $('resume-card').classList.toggle('hidden', !ok); if (ok) $('resume-info').textContent = `${sv.daily ? NAME.daily : VARS.find((x) => x.v === sv.v).short} · ${sv.mv.length} ${plural(sv.mv.length, 'ход', 'хода', 'ходов')} · ${fmt(sv.time)}`;
      const d0 = readSave(LS.daily), dsv = d0 && d0.mv.length && !d0.done ? d0 : null, dcur = dsv && dsv.dateKey === todayKey(), prog = (s) => `${s.mv.length} ${plural(s.mv.length, 'ход', 'хода', 'ходов')} · ${fmt(s.time)}`;
      PGDaily.old('old-daily', dsv && !dcur, dsv ? `${NAME.daily} за ${PGDaily.human(dsv.dateKey)}` : '', dsv ? 'Не закончен: ' + prog(dsv) : '', () => open(dsv));
      { const a0 = readSave(LS.arch); PGDaily.archMenu({ game: id, title: 'Расклады прошлых дней', what: NAME.daily, g: 'm', stats: () => stats, daily: dsv, saved: a0 && a0.mv.length && !a0.done ? a0 : null, prog, resume: (own) => open(readSave(own ? LS.daily : LS.arch)), begin: (k) => newGame(cfg.daily, dailyNo(k), { daily: true, arch: true, dateKey: k }) }); }
      const dr = stats.daily.results[todayKey()]; $('daily-btn').textContent = dcur ? 'Продолжить' : dr != null ? 'Ещё раз' : 'Играть'; $('daily-info').textContent = dcur ? 'Начат: ' + prog(dsv) : dr != null ? `Собран сегодня за ${fmt(dr)} ✓ · серия ${stats.daily.streak} дн.` : cfg.dailyText;
      $('vars').innerHTML = VARS.map((x) => `<button type="button" data-v="${x.v}" class="${x.v === prefs.v ? 'on' : ''}">${x.name}<small>${x.sub}</small></button>`).join(''); $('vars').querySelectorAll('button').forEach((b) => { b.onclick = () => { prefs.v = +b.dataset.v; store(LS.prefs, prefs); menu(); }; });
      $('sure').checked = prefs.sure !== false; $('deck4').checked = +prefs.deck === 4; [['backs', 'b', COLORS[prefs.back] ? prefs.back : cfg.back], ['faces', 'f', FACES[prefs.face] ? prefs.face : 'grid']].forEach(([id, d, v]) => $(id).querySelectorAll('button').forEach((b) => { const on = b.dataset[d] === v; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }));
      $('stats').innerHTML = '<tr><th></th><th>Собрано</th><th>Лучшее время</th><th>Минимум ходов</th></tr>' + VARS.map((x) => { const v = Object.assign({ p: 0, w: 0, bt: 0, bm: 0 }, stats.v[x.v], window.PGCardWins ? PGCardWins(id, stats)[x.v] : null); return `<tr><td>${x.name}</td><td>${v.w} из ${v.p}</td><td>${v.bt ? fmt(v.bt) : '—'}</td><td>${v.bm || '—'}</td></tr>`; }).join('') + VARS.filter((x) => ((stats.ser || {})[x.v] || {}).top).map((x) => `<tr><td>${x.name}: побед подряд</td><td>${runs()[x.v] || 0}</td><td colspan="2">рекорд ${stats.ser[x.v].top}</td></tr>`).join('') + `<tr><td>${NAME.daily}: серия</td><td>${window.PGStreak ? PGStreak(stats.daily) : stats.daily.streak || 0}</td><td></td><td></td></tr>`;
      const total = VARS.reduce((a, x) => a + ((stats.v[x.v] || {}).p || 0), 0); let later = false; try { later = !!localStorage.getItem(id + 'TutorLater'); } catch (e) {} $('tut-offer').classList.toggle('hidden', !!(total || ok || later || (window.PGTutor && PGTutor.isDone(id)))); $('ver').textContent = cfg.version;
    }
    // ---------- обучение ----------
    function tutorial() {
      newGame(dflt, solvable(dflt)[cfg.tutorDeal || 3], { tutorial: true }); const bx = (a, b) => { const t = $('table').getBoundingClientRect(), z = L; return { x: t.left + z.x(a), y: t.top + b, w: 0, h: 0 }; };
      const cols = () => { const t = $('table').getBoundingClientRect(); return { x: t.left + 2, y: t.top + L.y1 - 6, w: t.width - 4, h: L.h * 2.1 }; }, top = (a, n) => { const p = bx(a, L.y0 - 4); return { x: p.x - 3, y: p.y, w: L.w * n + L.gap * (n - 1) + 6, h: L.h + 8 }; }, cen = (e) => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height * 0.3 }; };
      const n0 = () => M && M.mv.filter((m) => m !== 'd').length > 0, dr = () => M && M.mv.includes('d'), demoMove = async (h) => { const m = (G.moves(S)[0] || [])[1]; if (!m) return; const [f, t, n] = m.split(',').map(Number), a = el[S.P[f].c[S.P[f].c.length - n]], T = S.P[t].c, b = T.length ? el[T[T.length - 1]] : slots[t]; await h.path([cen(a), cen(b)], (i) => { if (i === 1) doMove(m); }); }, demoDraw = async (h) => { const c = S.P[0].c; await h.path([cen(el[c[c.length - 1]])], () => doMove('d')); };
      const table = () => { const r = $('table').getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height * 0.55 }; }, bar = () => { const r = document.querySelector('.cbar').getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; };
      const steps = spider ? [
        { text: 'Это <b>«Паук»</b>. Цель — собрать восемь рядов <b>от короля до туза</b> одной масти. Готовый ряд сам уходит со стола.', target: cols, avoid: table, button: 'Понятно' },
        { text: 'Карту кладут на карту <b>на единицу старше</b>: девятку — на десятку, валета — на даму. Коснитесь карты, и она сама найдёт место, или перетащите её. Сделайте ход!', target: cols, avoid: table, done: n0, demo: demoMove },
        { text: 'Когда ходы кончились, раздайте <b>по карте на каждый столбец</b> — коснитесь колоды справа вверху. Пустых столбцов при этом быть не должно.', target: () => { const r = top(9, 1), k = Math.max(0, Math.ceil(S.P[0].c.length / 10) - 1) * Math.min(9, L.w * 0.2); r.x -= k; r.w += k; return r; }, avoid: table, done: dr, demo: demoDraw },
        { text: 'Внизу — <b>отмена</b> без ограничений и <b>подсказка</b>. Пустой столбец — самое ценное: на него можно положить любую карту. Удачи!', target: bar, avoid: table, button: 'Сыграть' }
      ] : [
        { text: 'Это <b>«Косынка»</b>. Цель — собрать четыре масти <b>от туза до короля</b> в «домах» вверху справа.', target: () => top(3, 4), avoid: table, button: 'Понятно' },
        { text: 'В столбцах карты кладут <b>по убыванию</b>, чередуя цвета: красную девятку — на чёрную десятку. Коснитесь карты, и она сама найдёт место, или перетащите её. Сделайте ход!', target: cols, avoid: table, done: n0, demo: demoMove },
        { text: 'Когда ходов не видно, откройте карту из <b>колоды</b>. Когда колода кончится, коснитесь ↻ — и по кругу, сколько угодно раз.', target: () => top(0, 2), avoid: table, done: dr, demo: demoDraw },
        { text: 'На пустой столбец можно положить только <b>короля</b>. Внизу — отмена без ограничений и подсказка. Удачи!', target: bar, avoid: table, button: 'Сыграть' }
      ];
      if (window.PGTutor) PGTutor.run({ id, title: 'Обучение', steps, onFinish: () => PGUnfinished(id) ? showMenu() : newGame(dflt), onExit: () => showMenu() });
    }

    // ---------- кнопки ----------
    { const dc = $('daily-btn').parentElement, w = document.createElement('div'); w.className = 'card'; w.innerHTML = '<div><b>Расклад недели</b><small id="week-info"></small></div><button id="wk-btn" type="button">Играть</button>'; dc.after(w); if (cfg.tasks) { const t = document.createElement('div'); t.className = 'card'; t.innerHTML = '<div><b>' + VARS.reduce((n, x) => n + cfg.tasks[x.v].length, 0) + ' испытаний</b><small id="task-info"></small></div><button id="task-btn" type="button">Выбрать</button>'; w.after(t); $('task-btn').onclick = () => tasks(prefs.v); } $('wk-btn').onclick = () => leave(() => newGame(HARD, weekNo(), { ch: '' }));
      const c = document.createElement('div'); c.innerHTML = '<div class="title"><label for="ch">Испытание</label></div><select id="ch" style="width:100%"></select>'; $('new-btn').before(c); $('ch').onchange = (e) => { prefs.ch = e.target.value; store(LS.prefs, prefs); };
      const b = document.createElement('div'); b.className = 'w-more'; b.style.cssText = 'display:flex;gap:8px;margin-top:8px'; b.innerHTML = '<button type="button" id="w-same" class="big light" style="margin:0;flex:1;font-size:15px;padding:13px 6px;color:var(--k-tx);border:1px solid var(--bd,var(--k-line))">Этот же расклад</button><button type="button" id="w-send" class="big light" style="margin:0;flex:1;font-size:15px;padding:13px 6px;color:var(--k-tx);border:1px solid var(--bd,var(--k-line))">Отправить другу</button>'; $('w-again').parentElement.after(b); }
    const T = $('table'); T.addEventListener('pointerdown', down); T.addEventListener('pointermove', move); T.addEventListener('pointerup', up); T.addEventListener('pointercancel', up); T.addEventListener('contextmenu', (e) => e.preventDefault());
    $('new-btn').onclick = () => leave(() => newGame(prefs.v)); $('daily-btn').onclick = startDaily; $('resume-btn').onclick = () => { const sv = readSave(); if (sv) open(sv); }; $('menu-btn').onclick = showMenu;
    $('undo-btn').onclick = undo; $('hint-btn').onclick = hint; $('auto-btn').onclick = auto; $('again-btn').onclick = () => { if (!M || busy) return; const go = () => { const m = M; if (!m) return; open(Object.assign({}, m, m.task ? { ch: 'm' } : {}, { mv: [], time: 0, hints: 0, undo: 0, done: false, counted: false })); save(); }; if (!M.mv.length) go(); else ask('Начать этот расклад заново?', 'Карты вернутся на свои места, время пойдёт сначала.', 'Заново', go); }; $('deal-btn').onclick = () => { if (!M || busy) return; const v = M.v; leave(() => newGame(v)); };
    $('pause-btn').onclick = () => $('pause').classList.toggle('hidden'); $('pause-go').onclick = () => $('pause').classList.add('hidden');
    $('w-again').onclick = () => leave(() => { const v = M ? M.v : prefs.v; newGame(v); }); $('w-menu').onclick = showMenu; $('sure').onchange = (e) => { prefs.sure = e.target.checked; store(LS.prefs, prefs); }; $('deck4').onchange = (e) => { prefs.deck = e.target.checked ? 4 : 2; store(LS.prefs, prefs); paintDeck(); }; 
    $('faces').innerHTML = Object.entries(FACES).map(([k, n]) => `<button type="button" data-f="${k}"><i></i>${n}</button>`).join(''); $('backs').innerHTML = Object.entries(COLORS).map(([k, c]) => `<button type="button" data-b="${k}" title="${c[0]}" aria-label="${c[0]}" style="background:${c[1]}"></button>`).join('');
    $('faces').querySelectorAll('button').forEach((b) => { b.onclick = () => { prefs.face = b.dataset.f; store(LS.prefs, prefs); paintDeck(); menu(); }; });
    $('backs').querySelectorAll('button').forEach((b) => { b.onclick = () => { prefs.back = b.dataset.b; store(LS.prefs, prefs); paintDeck(); menu(); }; });
    $('tut-btn').onclick = () => tutorial(); $('tut-start').onclick = () => tutorial(); $('tut-later').onclick = () => { try { localStorage.setItem(id + 'TutorLater', '1'); } catch (e) {} $('tut-offer').classList.add('hidden'); };
    document.addEventListener('keydown', (e) => { if ($('game').classList.contains('hidden') || !$('win').classList.contains('hidden') || $('ask')) { if (e.key === 'Escape' && $('ask')) $('ask').remove(); return; } if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return; const k = e.key.toLowerCase(); if ((e.ctrlKey || e.metaKey) && (k === 'z' || k === 'я')) { e.preventDefault(); undo(); } else if (e.ctrlKey || e.metaKey || e.altKey) return; else if (e.code === 'Space' && e.target.tagName !== 'BUTTON') { e.preventDefault(); draw(); } else if (e.code === 'KeyH') hint(); else if (e.code === 'KeyZ' || k === 'backspace') undo(); });
    let rs = null; addEventListener('resize', () => { if (!S) return; clearTimeout(rs); rs = setTimeout(() => { if (S && !drag && !M.done) layout(true); }, 60); }); document.addEventListener('visibilitychange', () => { if (document.hidden) save(); }); addEventListener('pagehide', save);
    window.addEventListener('pgsync-applied', (e) => { const k = e.detail && e.detail.key; if (k === LS.prefs) { prefs = Object.assign(prefs, load(LS.prefs, {})); paintDeck(); } if (k === LS.stats) stats = readStats(); if ($('game').classList.contains('hidden')) menu(); });
    if (window.PGRec) PGRec.config({ boards: () => { const t = todayKey(), y = dayBefore(t); return [{ id: cfg.board + t, title: 'Сегодня', sub: NAME.daily + ' · ' + PGDaily.human(t) }, { id: cfg.board + y, title: 'Вчера', sub: NAME.daily + ' · ' + PGDaily.human(y) }]; },
      pending: () => { const d = stats.daily, lim = dayBefore(dayBefore(todayKey())); return Object.keys(d.results).filter((k) => k >= lim && d.hints[k] != null).map((k) => ({ id: cfg.board + k, time: d.results[k] * 1000, hints: d.hints[k] })); }, local: (b) => { const k = b.slice(cfg.board.length), d = stats.daily; return d.results[k] != null && d.hints[k] != null ? { time: d.results[k] * 1000, hints: d.hints[k] } : null; } });
    if (window.PGSync) { PGSync.mountRow($('sync-row'), true); PGSync.follow(() => (M && !M.done && !M.tutorial ? slot(M) : null), (k) => { const sv = readSave(k); if (sv) { open(sv); toast(PGSync.FOLLOW.more, 4000); } }, () => { M = null; showMenu(); toast(PGSync.FOLLOW.gone, 4000); }); }
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('service-worker.js').catch(() => {});
    paintDeck(); menu(); { const q = /[?&]deal=(\d)-(\d+)/.exec(location.search), v = q && +q[1], no = q && +q[2]; if (q) history.replaceState(null, '', location.pathname); if (q && VARS.some((x) => x.v === v) && no < cfg.total[v]) window.PGAsk('Расклад от друга', `${VARS.find((x) => x.v === v).name}, № ${no + 1}. Сыграть?`, 'Сыграть', () => leave(() => newGame(v, no, { ch: '' }))); }
    if (!document.fonts || !document.fonts.ready) return; document.fonts.ready.then(() => { if (S) layout(true); });
    window.__cards = { tasks, cfg, weekNo, HARD, LIM, finish, get S() { return S; }, get M() { return M; }, G, newGame, doMove, undo, hint, auto, draw, dailyNo, todayKey, solvable, showMenu, layout, el: (c) => el[c] };
  }
  window.PGCards = { start, K, Q };
})();
