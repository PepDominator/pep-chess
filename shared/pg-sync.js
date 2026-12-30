// ============ Синхронизация данных между устройствами (вход через Google, хранилище — Firestore) ============
// Принципы: данные по-прежнему лежат в браузере (всё работает офлайн), а облако — копия.
// Настройки и незавершённые партии: побеждает более поздняя правка. Статистика ВСЕХ игр и история партий сливаются без потерь (m: 'stats' / 'history').
(function () {
  if (window.PGSync) return;
  const SDK = 'https://www.gstatic.com/firebasejs/10.13.0/';
  const CFG = { apiKey: 'AIzaSyDpce_OyUUijQajza3tIKQjcTBzAtGbQrY', authDomain: 'pep-chess-2026.firebaseapp.com', projectId: 'pep-chess-2026', storageBucket: 'pep-chess-2026.firebasestorage.app', messagingSenderId: '170856560854', appId: '1:170856560854:web:d9b6b766cbd56780ecf177' };
  // Что синхронизируем: m — способ слияния, slow — не чаще раза в 15 секунд (часто перезаписываемые сохранения)
  const REG = {
    pgSettings: { m: 'lww' }, draughtsSettings: { m: 'lww' }, draughtsNickname: { m: 'lww' }, chessNickname: { m: 'lww' },
    sudokuPrefs: { m: 'lww' }, sudokuLevel: { m: 'lww' }, crosswordPrefs: { m: 'lww' },
    sudokuSave: { m: 'lww', slow: true }, crosswordSave: { m: 'lww', slow: true }, crosswordWeekSave: { m: 'lww', slow: true },
    sudokuVarSave: { m: 'lww', slow: true }, sudokuStats: { m: 'stats' }, crosswordStats: { m: 'stats' },
    nonogramPrefs: { m: 'lww' }, nonogramSave: { m: 'lww', slow: true }, nonogramStats: { m: 'stats' }, nonogramSeen: { m: 'set' },      // решённые рисунки: списки объединяются
    stoStats: { m: 'stats' }, stoTheme: { m: 'lww' }, stoYear: { m: 'lww' }, stoSave: { m: 'lww', slow: true, own: true },
    codeStats: { m: 'stats' }, codePrefs: { m: 'lww' }, codeSetDone: { m: 'set' }, codeSave: { m: 'lww', slow: true }, codeWeekSave: { m: 'lww', slow: true },
    fivePrefs: { m: 'lww' }, fiveStats: { m: 'stats' }, fiveSave: { m: 'lww', slow: true }, fiveDailySave: { m: 'lww', slow: true },      // «Пять букв»: статистика, игра без ограничений и — отдельно — слово дня
    klondikeStats: { m: 'stats' }, klondikePrefs: { m: 'lww' }, klondikeTasks: { m: 'set' }, klondikeSave: { m: 'lww', slow: true }, spiderStats: { m: 'stats' }, spiderPrefs: { m: 'lww' }, spiderSave: { m: 'lww', slow: true },      // пасьянсы
    wordsStats: { m: 'stats' }, wordsPrefs: { m: 'lww' }, wordsSave: { m: 'lww', slow: true },
    sudokuDailySave: { m: 'lww', slow: true }, crosswordDailySave: { m: 'lww', slow: true }, nonogramDailySave: { m: 'lww', slow: true }, codeDailySave: { m: 'lww', slow: true }, wordsDailySave: { m: 'lww', slow: true }, klondikeDailySave: { m: 'lww', slow: true }, spiderDailySave: { m: 'lww', slow: true },      // начатые задания дня — отдельно от обычных партий
    chessGameHistory: { m: 'history', limit: 100 }, draughtsHistory: { m: 'history', limit: 100 }, chessGameHistoryCleared: { m: 'max' }, draughtsHistoryCleared: { m: 'max' },      // партии объединяются; что было до «Очистить историю», не возвращается
    puzzleRating: { m: 'lww' }, puzzlePrefs: { m: 'lww' }, puzzleSeen: { m: 'set' }, nonogramColor: { m: 'lww' }, nonogramColorSize: { m: 'lww' }, nonogramColorSeen: { m: 'set' }, sudokuLearnSeen: { m: 'set' }, endgameSeen: { m: 'set' }, puzzleStats: { m: 'stats' }, openingSeen: { m: 'set' }, draughtTaskSeen: { m: 'set' }, draughtTaskPrefs: { m: 'lww' }, draughtOpeningSeen: { m: 'set' }, draughtOpeningPrefs: { m: 'lww' }, spiderTasks: { m: 'set' }, wordsSetDone: { m: 'set' }, sudokuExpertDone: { m: 'set' }, draughtTaskRatingRu: { m: 'lww' }, draughtTaskRatingIntl: { m: 'lww' }, draughtTaskDay: { m: 'lww' },      // шахматные задачи: списки решённых объединяются
    sudokuArchAll: { m: 'arch', slow: true }, crosswordArchAll: { m: 'arch', slow: true }, nonogramArchAll: { m: 'arch', slow: true }, codeArchAll: { m: 'arch', slow: true }, wordsArchAll: { m: 'arch', slow: true }, klondikeArchAll: { m: 'arch', slow: true }, spiderArchAll: { m: 'arch', slow: true }, fiveArchAll: { m: 'arch', slow: true }, crosswordWeekArchAll: { m: 'arch', slow: true }, codeWeekArchAll: { m: 'arch', slow: true },      // начатое из архива: каждая дата хранится отдельно
    pgAch: { m: 'ach' },                                                                      // достижения: объединяются, счётчики складываются
    chessCurrent: { m: 'lww', delay: 2500, own: true }, draughtsCurrent: { m: 'lww', delay: 2500, own: true }       // идущая партия с компьютером: продолжить можно на другом устройстве
  };
  const META = 'pgSyncMeta', UIDK = 'pgSyncUid', DEVK = 'pgDevId';
  const ls = window.localStorage, rawSet = Storage.prototype.setItem, rawRem = Storage.prototype.removeItem;
  const getL = (k) => { try { return ls.getItem(k); } catch (e) { return null; } };
  const st = { status: 'off', user: null, last: 0, error: '' };
  let backend = null, uid = null, unsub = null, applying = false, timers = {}, starting = null, live = false;      // live — подписка на облако работает и первую сверку уже прошли
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const withTimeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms || 9000))]);
  const emit = () => window.dispatchEvent(new CustomEvent('pgsync-state', { detail: Object.assign({}, st) }));
  const setSt = (patch) => { Object.assign(st, patch); emit(); };
  const devId = () => { let d = getL(DEVK); if (!d) { d = Math.random().toString(36).slice(2, 10); try { rawSet.call(ls, DEVK, d); } catch (e) {} } return d; };
  const objL = (k) => { try { const v = JSON.parse(getL(k) || '{}'); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch (e) { return {}; } };
  const getMeta = () => objL(META);
  const putMeta = (m) => { try { rawSet.call(ls, META, JSON.stringify(m)); } catch (e) {} };
  // что лежало в облаке при последней сверке (v) и что мы пытались туда записать (p) — для сложения счётчиков
  const BASEK = 'pgSyncBase', getBase = () => objL(BASEK);
  // v — запись облака, которую мы уже учли у себя; a — её время по часам сервера; p — что мы отправляем, l — какими были наши данные в момент отправки
  const summed = (k) => REG[k] && (REG[k].m === 'stats' || REG[k].m === 'ach');
  const putBase = (k, v, a) => {
    if (!summed(k)) return; const b = getBase(), old = b[k] || {}, n = b[k] = a ? { v, a } : { v };
    if (old.n && old.p != null && old.p !== v && !reached(old, v)) Object.assign(n, { n: old.n, p: old.p, l: (REG[k].m === 'ach' ? mergeAch : mergeStats)(old.l, v, old.v == null ? null : old.v, k) });      // судьба прошлой отправки ещё неизвестна — помним о ней
    saveBase(b);
  };
  // В самой записи отмечено, сколько раз каждое устройство её обновляло (_w). По отметке видно, дошла ли наша отправка, даже если ответ потерялся, а поверх уже записал кто-то другой
  const marks = (v) => { const o = parse(v); return (o && isObj(o._w) && o._w) || {}; };
  const reached = (b, cv) => b.n && marks(cv)[devId()] >= b.n;
  function planBase(k, val, l, cv) {
    if (!summed(k)) return val; const all = getBase(), b = Object.assign({}, all[k] || {}), me = devId(), w = marks(cv), o = parse(val) || {}; if (reached(b, cv)) b.v = b.l;
    b.n = Math.max(w[me] || 0, b.n || 0) + 1; o._w = Object.assign({}, o._w, w, { [me]: b.n }); b.p = JSON.stringify(canon(o)); b.l = l == null ? '{}' : l; all[k] = b; saveBase(all); return b.p;
  }
  const isObj = (v) => v && typeof v === 'object';
  const saveBase = (b) => { try { rawSet.call(ls, BASEK, JSON.stringify(b)); } catch (e) {} };
  const atOf = (d) => { const x = d && d.at; return !x ? 0 : typeof x === 'number' ? x : x.seconds ? x.seconds * 1000 + (x.nanoseconds || 0) / 1e6 : 0; };
  const parse = (s) => { try { return s ? JSON.parse(s) : null; } catch (e) { return null; } };

  // ---------- слияние ----------
  const pad2 = (n) => String(n).padStart(2, '0'), keyOf = (d) => d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  const dayBefore = (key) => { const [y, m, d] = key.split('-').map(Number); return keyOf(new Date(y, m - 1, d - 1)); };
  const recId = (r) => r.gameId || r.cid || r.date;      // одна и та же партия с двух устройств — одна запись
  // Задание дня (недели) помнит свою дату, партия с компьютером — свой номер. Удаление тоже помнит, что именно удалили: законченное вчерашнее задание не трогает сегодняшнее
  const DATED = /^(\w+DailySave|crosswordWeekSave|codeWeekSave)$/, GAME = /^(chess|draughts)Current$/, TAGK = 'pgSyncTags', tagged = (k) => DATED.test(k) || GAME.test(k);
  const tagOf = (k, v) => { const o = tagged(k) ? parse(v) : null; return !isObj(o) ? '' : String((DATED.test(k) ? o.dateKey || o.week || o.date : o.id) || ''); }, delTag = (c) => (c && c.del && /^tag:/.test(c.v || '') ? c.v.slice(4) : '');
  const getTags = () => parse(getL(TAGK)) || {}, putTag = (k, t) => { const o = getTags(); if (JSON.stringify(o[k]) === JSON.stringify(t)) return; o[k] = t; try { rawSet.call(ls, TAGK, JSON.stringify(o)); } catch (e) {} };      // own — в сохранении есть сделанное здесь, x — что здесь удалили последним
  const solvedOn = (k, tag) => { const s = parse(getL(k.replace(/(Daily|Week)Save$/, 'Stats'))) || {}, r = ((/Week/.test(k) ? s.weekly : s.daily) || {}).results || {}; return r[tag] != null; };
  const alive = (v) => { const o = parse(v) || {}; return !o.done && !(Array.isArray(o.guesses) && !o.guesses.length) && !(Array.isArray(o.mv) && !o.mv.length); };      // есть что терять
  const parked = {};      // на этом устройстве ещё не закончено старое задание, а в облаке уже новое: ждёт здесь своей очереди
  function mergeHistory(a, b, limit, cut) {
    const map = new Map(); [].concat(parse(b) || [], parse(a) || []).forEach((r) => { if (r && r.date && !(cut && r.date <= cut) && !map.has(recId(r))) map.set(recId(r), r); });
    return JSON.stringify(Array.from(map.values()).sort((x, y) => (y.date > x.date ? 1 : y.date < x.date ? -1 : 0)).slice(0, limit || 100));
  }
  // Статистика: счётчики складываются, рекорды — лучший из двух, задания дня объединяются.
  // base — что было в облаке при прошлой сверке: к облаку прибавляется только сыгранное здесь с тех пор. Поэтому партии, сыгранные на двух
  // устройствах без связи, не теряются и не считаются дважды. Меньше, чем уже есть здесь или в облаке, счётчик не становится никогда.
  const SUM = (x, y, b) => { x = +x || 0; y = +y || 0; return b === undefined ? Math.max(x, y) : Math.max(x, y, y + Math.max(0, x - (+b || 0))); };
  const LOW = (x, y) => (x == null || x === 0 ? y : y == null || y === 0 ? x : Math.min(x, y));
  const keysOf = (...o) => new Set([].concat(...o.map((x) => Object.keys(x || {}))));
  function mergeDaily(a, b, zeroIsLoss) {
    const A = a || {}, B = b || {}, ra = A.results || {}, rb = B.results || {}, ha = A.hints || {}, hb = B.hints || {}, results = {}, hints = {};
    for (const k of keysOf(ra, rb)) { const mine = rb[k] == null || (ra[k] != null && LOW(ra[k], rb[k]) === ra[k]); results[k] = mine ? ra[k] : rb[k]; const h = ra[k] != null && ra[k] === rb[k] && ha[k] != null && hb[k] != null ? Math.min(ha[k], hb[k]) : mine ? ha[k] : hb[k]; if (h != null) hints[k] = h; else if (ha[k] != null || hb[k] != null) hints[k] = ha[k] != null ? ha[k] : hb[k]; }
    const won = (d) => results[d] != null && !(zeroIsLoss && !results[d]), days = Object.keys(results).sort(), last = days.filter(won).pop() || null; let streak = 0;
    if (last && won(days[days.length - 1])) { let d = last; while (won(d)) { streak++; d = dayBefore(d); } }      // «Пять букв»: неугаданное слово прерывает серию
    const out = Object.assign({}, B, A, { last, streak, results, hints }); if (A.best != null || B.best != null) out.best = Math.max(A.best || 0, B.best || 0, streak); return out;
  }
  function mergeNode(x, y, b, key, top) {
    if (key === 'daily') return mergeDaily(x, y, top === 'fiveStats');
    if (key === 'weekly') { const m = mergeDaily(x, y); return { results: m.results, hints: m.hints }; }
    if (Array.isArray(x) || Array.isArray(y)) { x = x || []; y = y || []; return Array.from({ length: Math.max(x.length, y.length) }, (_, i) => mergeNode(x[i], y[i], b === undefined ? undefined : (b || [])[i] || 0, key, top)); }
    if (isObj(x) || isObj(y)) { const o = {}; for (const k of keysOf(x, y)) o[k] = key === 'best' ? LOW((x || {})[k], (y || {})[k]) : mergeNode((x || {})[k], (y || {})[k], b === undefined ? undefined : isObj((x || {})[k]) || isObj((y || {})[k]) ? (b || {})[k] || {} : (b || {})[k] || 0, k, top); return o; }
    if (key === 'bt' || key === 'bm') return LOW(x, y) || 0;                                             // пасьянсы: лучшее время и меньше всего ходов
    if (key === 'best' || key === 'top' || key === 'run') return Math.max(+x || 0, +y || 0);             // лучший счёт «Сто к одному», длинные серии
    if (typeof x === 'number' || typeof y === 'number') return SUM(x, y, b);
    return x == null ? y : x;
  }
  // ключи по алфавиту: одинаковые данные на разных устройствах дают одинаковую запись, и устройства не пересылают её друг другу по кругу
  const canon = (v) => (Array.isArray(v) ? v.map(canon) : isObj(v) ? Object.keys(v).sort().reduce((o, k) => { if (v[k] !== undefined) o[k] = canon(v[k]); return o; }, {}) : v);
  // ---- «Пять букв» ----
  // Игра без ограничений: серия — не рекорд, поражение её обрывает, где бы оно ни случилось. h = «время поражения|прежняя серия|сколько было сыграно|времена побед»;
  // побед с разных устройств складываются в одну серию, но только те, что были после последнего поражения.
  const b36 = (s) => parseInt(s, 36) || 0;
  function freeRun(f) { const q = String((f && f.h) || '').split('|'); return f && f.h ? { loss: b36(q[0]), old: +q[1] || 0, op: +q[2] || 0, wins: (q[3] || '').split(',').filter(Boolean).map(b36) } : { loss: 0, old: (f && +f.run) || 0, op: (f && +f.p) || 0, wins: [] }; }
  function putRun(f, r) { f.run = r.old + r.wins.length; f.top = Math.max(+f.top || 0, f.run); f.h = [r.loss.toString(36), r.old, r.op, r.wins.map((x) => x.toString(36)).join(',')].join('|'); return f; }
  function mergeFree(x, y, b) {
    if (!x || !y) return x || y; const A = freeRun(x), B = freeRun(y), loss = Math.max(A.loss, B.loss), n = (k) => SUM(x[k], y[k], b === undefined ? undefined : (b || {})[k] || 0);
    const keep = [A, B].filter((r) => r.loss === loss), m = Math.max(...keep.map((r) => r.op)), old = Math.max(...keep.filter((r) => r.op === m).map((r) => r.old));
    return putRun({ p: n('p'), w: n('w'), top: Math.max(+x.top || 0, +y.top || 0) }, { loss, old, op: m, wins: [...new Set(A.wins.concat(B.wins))].filter((t) => t > loss).sort((p, q) => p - q) });
  }
  // Слово дня считается по датам: сначала из счётчиков вычитаем то, что относится к словам дня, складываем остальное, потом прибавляем объединённый календарь.
  // Поэтому одно и то же слово, решённое на двух устройствах без связи, — одна игра с лучшим из двух результатов
  function fiveDays(s, sign) { const res = (s.daily || {}).results || {}, o = Object.assign({}, s, { played: +s.played || 0, wins: +s.wins || 0, dist: Array.from({ length: 6 }, (_, i) => +(s.dist || [])[i] || 0) }); for (const k of Object.keys(res)) { const r = +res[k] || 0; o.played += sign; if (r) { o.wins += sign; o.dist[r - 1] += sign; } } o.played = Math.max(0, o.played); o.wins = Math.max(0, o.wins); o.dist = o.dist.map((v) => Math.max(0, v || 0)); return o; }
  function mergeFive(x, y, b) { const o = fiveDays(mergeNode(fiveDays(x, -1), fiveDays(y, -1), b === undefined ? undefined : fiveDays(b, -1), '', 'fiveStats'), 1); if (x.free || y.free) o.free = mergeFree(x.free, y.free, b === undefined ? undefined : b.free || {}); return o; }
  function mergeW(o, x, y) { if (!x._w && !y._w) return o; const w = o._w = {}; for (const k of keysOf(x._w, y._w)) w[k] = Math.max((x._w || {})[k] || 0, (y._w || {})[k] || 0); return o; }
  function mergeStats(a, b, base, key) { const x = parse(a) || {}, y = parse(b) || {}, z = base == null ? undefined : parse(base) || {}; return JSON.stringify(canon(mergeW(key === 'fiveStats' ? mergeFive(x, y, z) : mergeNode(x, y, z, '', key), x, y))); }
  // ---- архив прошлых дней ----
  // Игра работает с одним сохранением (sudokuArchSave — то, что открыто сейчас), а полка (sudokuArchAll) помнит все начатые даты: { дата: { t, s } }.
  // Законченное или убранное оставляет на полке отметку { t } только для своей даты, поэтому не трогает начатое за другие дни ни здесь, ни на другом устройстве
  const SLOT = /^(sudoku|crossword|nonogram|code|words|klondike|spider|five)Arch(Week)?Save$/, SLOTS = {}, shelfOf = (k) => { const m = SLOT.exec(k); return m && m[1] + (m[2] || '') + 'ArchAll'; };
  for (const g of ['sudoku', 'crossword', 'nonogram', 'code', 'words', 'klondike', 'spider', 'five']) SLOTS[g + 'ArchAll'] = g + 'ArchSave'; for (const g of ['crossword', 'code']) SLOTS[g + 'WeekArchAll'] = g + 'ArchWeekSave';
  const archTag = (k, o) => (isObj(o) ? String((/Week/.test(k) ? o.week : o.dateKey || o.date) || '') : ''), str = (o) => JSON.stringify(canon(o));
  const begun = (k, o) => { if (!isObj(o) || o.done) return false; const g = SLOT.exec(k)[1]; if (g === 'five') return !!((o.guesses || []).length || o.cur); try { return window.PGDirty ? !!window.PGDirty(g, o) : true; } catch (e) { return false; } };
  function mergeArch(a, b) {
    const x = parse(a) || {}, y = parse(b) || {}, o = {};
    for (const d of keysOf(x, y)) { const p = x[d], q = y[d]; if (!p || !q || p.t !== q.t) { o[d] = !p ? q : !q ? p : p.t > q.t ? p : q; continue; } const P = str(p), Q = str(q), n = clock(P) - clock(Q); o[d] = !p.s ? p : !q.s ? q : n ? (n > 0 ? p : q) : P > Q ? p : q; }
    return str(o);
  }
  // Сами мы начатое не удаляем никогда. Но запись в облаке не бывает больше мегабайта, поэтому, когда на полке тесно (около сотни кроссвордов), просим сначала что-нибудь закончить
  const ROOM = 450000, full = (k) => { const v = getL(shelfOf(k)) || ''; return v.length > (window.__pgArchRoom || ROOM) / 2 && new Blob([v]).size > (window.__pgArchRoom || ROOM); };
  function shelve(k, o, gone, at) {      // положить на полку (или отметить, что эту дату убрали)
    const all = shelfOf(k), d = archTag(k, o); if (!d) return; const S = parse(getL(all)) || {}, e = S[d]; if (gone ? !e || !e.s : !e && !begun(k, o)) return;
    const tick = !gone && e && e.s && noClock(str(e.s)) === noClock(str(o)), n = { [d]: gone ? { t: 0 } : { t: 0, s: o } }; n[d].t = tick ? e.t : at && !e ? at : Math.max(Date.now(), e ? e.t + 1 : 0); if (tick) delete S[d]; try { ls.setItem(all, mergeArch(JSON.stringify(S), JSON.stringify(n))); } catch (x) {}
  }
  const over = (o) => !!(isObj(o) && o.done && o.counted);      // «Пять букв»: слово отгадано и засчитано, осталось закрыть окно
  function onSlot(k, prev) { const v = parse(getL(k)); if (v) shelve(k, v, over(v)); else { const p = parse(prev); if (p) shelve(k, p, true); } }
  // сохранение, сделанное до появления полки, перекладываем на неё
  const adoptSlot = (k) => { const v = parse(getL(k)), S = parse(getL(shelfOf(k))) || {}; if (v && !over(v) && !S[archTag(k, v)]) shelve(k, v, false, (getMeta()[k] || {}).t); };
  // в версии 2.36 начатое из архива лежало в облаке одной записью (sudokuArchSave): переносим её на полку. Что уже лежит на полке и новее, не трогаем
  function fromOld(k, c) { const o = c && !c.del && parse(c.v), d = archTag(k, o), all = shelfOf(k); if (!d || o.done) return; const l = getL(all), v = mergeArch(l, JSON.stringify({ [d]: { t: c.t || 1, s: o } })); if (v === l) return; try { ls.setItem(all, v); } catch (e) { return; } fromShelf(all); window.dispatchEvent(new CustomEvent('pgsync-applied', { detail: { key: all } })); }
  const setSlot = (k, o) => { try { if (o) rawSet.call(ls, k, JSON.stringify(o)); else rawRem.call(ls, k); } catch (e) {} };
  const onShelf = (k) => { adoptSlot(k); const S = parse(getL(shelfOf(k))) || {}; return Object.keys(S).filter((d) => S[d].s && begun(k, S[d].s)).sort((a, b) => S[b].t - S[a].t).map((d) => ({ d, t: S[d].t, s: S[d].s })); };
  const arch = {
    full, days: (k) => onShelf(k).map((e) => e.d), when: (k) => { const S = parse(getL(shelfOf(k))) || {}; return (S[archTag(k, parse(getL(k)))] || {}).t || 0; },
    open(k, d) { const e = onShelf(k).find((x) => x.d === d); if (e) setSlot(k, e.s); return !!e; },
    // в меню и на главной показываем последнее начатое; игра при этом не открыта
    last(k) { const l = onShelf(k), v = parse(getL(k)); if (l.length && !begun(k, v) && !(v && v.done && !v.counted)) setSlot(k, l[0].s); return parse(getL(k)); }
  };
  // полка изменилась на другом устройстве: обновляем то, что открыто, — только если изменилась эта же дата
  function fromShelf(all) {
    const k = SLOTS[all], v = parse(getL(k)), e = v && (parse(getL(all)) || {})[archTag(k, v)]; if (!e || (!e.s && over(v)) || (e.s && str(e.s) === str(v))) return;
    const was = str(v); setSlot(k, e.s); window.dispatchEvent(new CustomEvent('pgsync-applied', { detail: { key: k, clock: !!e.s && noClock(was) === noClock(str(e.s)) } }));
  }
  const mergeSet = (a, b) => { const l = (s) => { const v = parse(s); return Array.isArray(v) ? v : []; }; return JSON.stringify([...new Set(l(a).concat(l(b)))].sort((x, y) => (String(x) < String(y) ? -1 : 1))); };
  // До 2.23.3 слово дня и игра без ограничений лежали в одной записи fiveSave — делим её, сохраняя время правки, чтобы старая запись не вытеснила более новую
  const splitFive = (s) => { const o = parse(s); if (!isObj(o) || !('daily' in o || 'mode' in o)) return null; const daily = o.daily || null, mode = o.mode; delete o.daily; delete o.mode; return { mode, rest: JSON.stringify(o), daily: daily && JSON.stringify(daily) }; };
  function adoptFive(k, c) {
    if (k !== 'fiveSave' || !c || c.del) return c; const q = splitFive(c.v); if (!q) return c; const m = getMeta().fiveDailySave || {};
    if (q.daily) { const r = reconcile('fiveDailySave', { v: q.daily, t: c.t }); if (r.apply && (getL('fiveDailySave') != null || !m.t || c.t > m.t)) { applyLocal('fiveDailySave', r.val, r.t); pushKey('fiveDailySave', true); } } return Object.assign({}, c, { v: q.rest });
  }
  // Какую из двух игр в одно слово дня оставить: победа важнее поражения, меньше попыток — лучше (так же считает и статистика); из неоконченных — та, где продвинулись дальше
  const fiveRank = (g) => (!g || !Array.isArray(g.guesses) ? -1 : g.done ? (g.win ? 100 - g.guesses.length : 50) : g.guesses.length);
  // «Большая игра» одна и та же на двух устройствах — складываем по каждому вопросу: ответ важнее пропуска, пропуск — прочерка, который поставили часы, а из разных ответов на один вопрос остаются те, что вместе дают больше очков.
  // Остальное (какой идёт круг, время) берём там, где ушли дальше. Результат не зависит от того, какое устройство складывает и сколько раз
  const worth = (r) => (!r || !r.text ? 0 : r.text !== '—' ? 3 : r.skip ? 2 : 1);
  const acts = (l) => (l || []).filter((r) => worth(r) > 1).length;
  function mergeBig(lv, cv) {      // null — это разные игры или ответы одинаковы: решает время
    const x = parse(lv), y = parse(cv), a = (x || {}).big, b = (y || {}).big, okay = (g) => g && Array.isArray(g.qs) && Array.isArray(g.ans) && g.ans.length === 2 && g.ans.every(Array.isArray); if (!okay(a) || !okay(b) || JSON.stringify(a.qs) !== JSON.stringify(b.qs)) return null;
    // по каждому вопросу — лучшая пара «ответ первого круга + ответ второго» из четырёх возможных: повтор своего ответа во втором круге очков не даёт, поэтому выбирать круги порознь нельзя. Очков никогда не меньше, чем было на любом из устройств
    const rows = Math.max(...[a, b].map((g) => Math.max(g.ans[0].length, g.ans[1].length))), two = Math.max(a.ans[1].length, b.ans[1].length), one = Math.max(a.ans[0].length, b.ans[0].length), ans = [[], []];
    for (let n = 0; n < rows; n++) {
      let top = null; for (const p of [a.ans[0][n], b.ans[0][n]]) for (const r of [a.ans[1][n], b.ans[1][n]]) {
        const q = r && p && r.i >= 0 && p.i === r.i && r.pts ? Object.assign({}, r, { pts: 0 }) : r, c = [((p && p.pts) || 0) + ((q && q.pts) || 0), worth(p) + worth(q), worth(p), JSON.stringify(canon([p || 0, q || 0])), p, q];
        const d = top ? [0, 1, 2, 3].find((m) => c[m] !== top[m]) : 0; if (!top || (d !== undefined && c[d] > top[d])) top = c;
      }
      if (n < one) ans[0].push(top[4]); if (n < two) ans[1].push(top[5]);
    }
    const key = (g) => [g.pass === 1 ? 1 : 0, g.passed ? 1 : 0, g.pass === 1 ? acts(g.ans[1]) : 0, +g.k || 0, acts(g.ans[0]), +g.sum || 0], ka = key(a), kb = key(b), n = ka.findIndex((v, m) => v !== kb[m]), same = (g) => JSON.stringify(canon(g.ans)) === JSON.stringify(canon(ans));
    if (n < 0 && same(a) && same(b)) return null; const far = n < 0 ? (lv > cv ? lv : cv) : ka[n] > kb[n] ? lv : cv, o = parse(far), g = o.big; if (same(g)) return far;
    g.ans = ans; g.sum = ans[0].concat(ans[1]).reduce((m, r) => m + ((r && r.pts) || 0), 0); return JSON.stringify(o);
  }
  // Счётчики достижений складываются так же, как статистика. Исключения: рекорды и отметки (берём большее) и счётчики, которые игра сама пересчитывает по статистике и истории партий
  const ACH_MAX = /^(streak|\w+streak|cleanBest|dailysetLast|dark|install|tut_.*|chBot|drBot|sd|cw|jp|sdx|cwbig|cwweek|fv|fvwin|fv2|fvd_.*|pz\w*|sdk_\w|klch|spch|dz\w*|op\w+|cwmar|wsdef|kw0|kwset|ktask|stask|dop|fwset|sdset|cn\w*|sl\w*|eg\w*)$/, ACH_HIST = /^(ch|dr)(P|W|D|On)$/;
  function mergeAch(a, b, base) {
    const A = parse(a) || {}, B = parse(b) || {}, Z = base == null ? undefined : parse(base) || {}, u = {}, c = {};
    // одно и то же слово дня, решённое на двух устройствах без связи, — одна законченная игра (отметки fvd_дата)
    const twice = Z === undefined ? [] : Object.keys(A.c || {}).filter((k) => /^fvd_/.test(k) && (B.c || {})[k] && !(Z.c || {})[k]);
    if (twice.length) { A.c.done = Math.max(0, (+A.c.done || 0) - twice.length); for (const k of twice) { const day = (A.d || {})[k.slice(4)]; if (day && day.n > 0) day.n--; } }
    for (const k of new Set(Object.keys(A.u || {}).concat(Object.keys(B.u || {})))) { const x = (A.u || {})[k], y = (B.u || {})[k]; u[k] = !x ? y : !y ? x : Math.min(x, y); }
    for (const k of new Set(Object.keys(A.c || {}).concat(Object.keys(B.c || {})))) { const x = +(A.c || {})[k] || 0, y = +(B.c || {})[k] || 0; c[k] = Z === undefined || ACH_MAX.test(k) || (ACH_HIST.test(k) && Math.max(x, y) < 100) ? Math.max(x, y) : SUM(x, y, (Z.c || {})[k] || 0); }
    // дни активности: игры, время суток, задания и победы объединяются, число завершённых игр складывается; хранятся последние 420 дней
    const d = {}; for (const k of new Set(Object.keys(A.d || {}).concat(Object.keys(B.d || {})))) { const x = (A.d || {})[k] || {}, y = (B.d || {})[k] || {}; d[k] = { g: (x.g | 0) | (y.g | 0), t: (x.t | 0) | (y.t | 0), q: (x.q | 0) | (y.q | 0), w: (x.w | 0) | (y.w | 0), n: Z === undefined ? Math.max(x.n | 0, y.n | 0) : SUM(x.n | 0, y.n | 0, ((Z.d || {})[k] || {}).n | 0) }; }
    Object.keys(c).filter((k) => /^fvd_/.test(k)).sort().reverse().slice(60).forEach((k) => delete c[k]);
    const dk = Object.keys(d).sort(); if (dk.length > 420) dk.slice(0, dk.length - 420).forEach((k) => delete d[k]);
    // коллекция картинок: объединение без повторов
    const p = []; for (const e of (A.p || []).concat(B.p || [])) if (p.indexOf(e) < 0) p.push(e);
    return JSON.stringify(canon(mergeW({ u, c, d, p: p.slice(-700) }, A, B)));
  }
  const baseOf = (k, c) => { const b = getBase()[k], cv = c.del ? null : c.v; return !b ? null : reached(b, cv) ? b.l : b.p != null && b.p === cv && (!c.dev || c.dev === devId()) ? (b.l != null ? b.l : b.p) : b.v == null ? null : b.v; };      // запись дошла, а ответ — нет: считаем, что она в облаке. Такая же запись другого устройства — не наша: его партии ещё предстоит сложить с нашими
  // Автосохранение раз в несколько секунд меняет только время игры. Это не ход: из-за него открытая и забытая игра не должна считаться свежее той, в которую играют на другом устройстве
  const noClock = (v) => (v == null ? null : v.replace(/"(time|left|at|end)":[\d.]+/g, '').replace(/"timers":\{[^}]*\}/, ''));
  const clock = (v) => { const m = /"time":([\d.]+)/.exec(v); return m ? +m[1] : 0; };
  // Решает, что делать с ключом при сравнении локальных данных с облачными
  function reconcile(k, cloud) {
    const spec = REG[k], local = getL(k), m = getMeta()[k] || {}, lt = m.t || (local != null ? 1 : 0);
    if (!cloud) return local != null ? { push: true, val: local } : {};
    const cv = cloud.del ? null : cloud.v, ct = cloud.t || 0;
    // партию закончили или убрали здесь, но с последней сверки её успели продолжить на другом устройстве — там она и живёт дальше
    if (spec.own && local == null && cv != null && ct > (m.c || 0) && ((parse(cv) || {}).dev || cloud.dev) !== devId()) return { apply: true, val: cv, t: ct };
    if (spec.m === 'max') { const v = [local, cv].filter((x) => x != null).sort().pop(); return v == null ? {} : { apply: v !== local, val: v, push: v !== cv, t: Math.max(ct, lt) }; }
    if (spec.m === 'lww') {
      if (cv === local) return { t: Math.max(ct, lt) };
      if (tagged(k)) {
        delete parked[k];      // отложенное — только из последнего известия облака
        const a = tagOf(k, local), b = cloud.del ? delTag(cloud) : tagOf(k, cv), dated = DATED.test(k), tg = getTags()[k] || (local != null ? { own: 1 } : {});      // отметок ещё нет (сохранение от прежней версии) — бережём, как начатое здесь
        if (local != null && cloud.del && a && b && a !== b) return dated && !tg.own && solvedOn(k, a) ? { apply: true, val: null, t: ct } : { push: true, val: local };      // там удалили другое задание — наше ни при чём
        // удаление от версии до 2.26.3 не говорит, что именно удалили: если наше задание не решено, оно ни при чём
        if (dated && local != null && cloud.del && a && !b) return solvedOn(k, a) || !alive(local) ? { apply: true, val: null, t: ct } : { push: true, val: local };
        if (dated && local == null && cv != null && b && !tg.x && m.d && !solvedOn(k, b)) return { apply: true, val: cv, t: ct };
        if (local == null && cv != null && b && tg.x && tg.x !== b) return dated && solvedOn(k, b) ? { hold: true } : { apply: true, val: cv, t: ct };                       // здесь удалили другое — то, что в облаке, оставляем
        if (dated && local != null && cv != null && a && b && a !== b) {
          if (a > b) return m.d || m.c == null ? { push: true, val: local } : { hold: true };      // старое задание в облако пишет только прежняя версия игры: не спорим с ней при каждом её ходе, наше новое уйдёт со следующим изменением                                                                                                                       // в облаке всегда самое новое задание
          if (tg.own && alive(local) && !solvedOn(k, a)) { parked[k] = { v: cv, t: ct }; return { hold: true }; }                                                               // начатое здесь старое можно спокойно закончить
          return { apply: true, val: cv, t: ct };
        }
      }
      if (k === 'fiveDailySave' && cv && local) { const x = parse(local), y = parse(cv); if (x && y && x.date === y.date && fiveRank(x) !== fiveRank(y)) return fiveRank(y) > fiveRank(x) ? { apply: true, val: cv, t: ct } : { push: true, val: local }; }      // одно и то же слово дня на двух устройствах: начатое не затирает доведённое дальше
      if (k === 'stoSave' && cv && local) { const v = mergeBig(local, cv); if (v) return { apply: v !== local, push: v !== cv, val: v, t: Math.max(ct, lt) }; }
      // позиция одна и та же, отличается только время игры: берём большее, иначе два устройства без конца пересылали бы её друг другу
      if (cv != null && local != null && (ct === lt || noClock(cv) === noClock(local))) { const a = clock(local), b = clock(cv); return (a !== b ? b > a : cv > local) ? { apply: true, val: cv, t: Math.max(ct, lt) } : { push: true, val: local }; }
      if (ct > lt) return { apply: true, val: cv, t: ct };
      return { push: true, val: local };
    }
    const merged = spec.m === 'set' ? mergeSet(local, cv) : spec.m === 'arch' ? mergeArch(local, cv) : spec.m === 'history' ? mergeHistory(local, cv, spec.limit, getL(k + 'Cleared')) : spec.m === 'ach' ? mergeAch(local, cv, baseOf(k, cloud)) : mergeStats(local, cv, baseOf(k, cloud), k);
    // история: если в облаке лишь лишнее (давно очищенное), это не повод пересылать её всем заново
    const extra = spec.m === 'history' && merged !== cv && (() => { const have = new Set((parse(cv) || []).map(recId)); return !(parse(merged) || []).some((x) => !have.has(recId(x))); })();
    return { apply: merged !== local, val: merged, push: merged !== cv && !extra, tidy: extra, t: Math.max(ct, lt) };
  }
  function applyLocal(k, val, t) {
    const prev = getL(k); applying = true; try { if (val == null) rawRem.call(ls, k); else rawSet.call(ls, k, val); } catch (e) {} applying = false;
    if (tagged(k)) { delete parked[k]; putTag(k, val == null ? { x: tagOf(k, prev) } : {}); }
    const m = getMeta(), was = m[k] || {}; m[k] = { t: t || Date.now(), c: Math.max(was.c || 0, t || 0) }; if (was.d) m[k].d = 1; putMeta(m);      // «не отправлено» здесь не снимаем: это решает сверка с облаком
    if (SLOTS[k]) fromShelf(k);
    if (/Cleared$/.test(k)) { const h = k.slice(0, -7), l = getL(h), f = l && mergeHistory(l, null, 100, val); if (l && f !== l) { applyLocal(h, f, (m[h] || {}).t); const q = getMeta(); q[h].d = 1; putMeta(q); schedule(h); } }      // историю очистили на другом устройстве
    window.dispatchEvent(new CustomEvent('pgsync-applied', { detail: { key: k, clock: noClock(prev) === noClock(val) } }));
  }
  // Игра открыта, а в неё уже сыграли на другом устройстве: показываем свежее, а не продолжаем (и не сохраняем) старое. slot — ключ открытой игры или null
  function follow(slot, reload, gone) { window.addEventListener('pgsync-applied', (e) => { const d = e.detail || {}; if (!d.key || d.clock || d.key !== slot()) return; if (getL(d.key) == null) gone(); else reload(d.key); }); }
  const FOLLOW = { more: 'Вы продолжили эту игру на другом устройстве — показываем, что получилось там', gone: 'Эту игру закончили или убрали на другом устройстве' };

  // ---------- облако ----------
  // Запись идёт одной неделимой операцией «прочитать — сравнить — записать»: если другое устройство успело записать своё, сравнение повторяется.
  // Поэтому две партии, законченные одновременно на двух устройствах, не затирают друг друга, а без связи ничего не «застревает» в очереди.
  // Отметка о ключе: t — когда его меняли, c — время записи облака, которую мы видели последней, d — у нас есть то, чего в облаке ещё нет.
  // d снимается только тогда, когда облако подтвердило запись и она совпала с нашей; пока отметка стоит, мы пробуем снова и не говорим, что всё синхронизировано
  function mark(k, t, c, cloudVal, tidy) { const m = getMeta(), l = getL(k); m[k] = { t, c }; if (!tidy && l !== cloudVal) m[k].d = 1; putMeta(m); }
  const unsent = () => { const m = getMeta(); return Object.keys(REG).filter((k) => (m[k] ? m[k].d || (m[k].c == null && getL(k) != null) : getL(k) != null)); };
  function settle() {
    const l = unsent(); if (!l.length) { late = 0; setSt({ status: 'ok', last: Date.now(), error: '' }); return; }
    setSt({ status: st.status === 'error' ? 'error' : 'syncing' }); if (l.some((k) => !timers[k] && !flight[k])) later();
  }
  const recent = {};      // защита от «пинг-понга» со старой версией игры на другом устройстве: не больше восьми записей одного ключа в минуту
  function busyKey(k) { const n = Date.now(), l = recent[k] = (recent[k] || []).filter((t) => n - t < 60000); if (l.length >= 8) return true; l.push(n); return false; }
  const update = async (u, k, fn) => { if (backend.update) return backend.update(u, k, fn); const d = fn(await backend.get(u, k)); if (d) await backend.set(u, k, d); return d; };
  // Записи одного ключа идут строго по очереди, а известия о нём, пришедшие посреди нашей записи, ждут её конца: иначе одну и ту же игру можно было бы посчитать дважды
  const flight = {}, held = {};
  function pushKey(k, forced) {
    const p = (flight[k] || Promise.resolve()).then(() => sendKey(k, forced)).then(() => { if (flight[k] !== p) return; delete flight[k]; const h = held[k]; delete held[k]; if (h) handleChanges([h.ch], false, h.me); else if (uid && st.status !== 'error') settle(); }); return (flight[k] = p);
  }
  async function sendKey(k, forced) {
    if (!backend || !uid) return; const me = uid, spec = REG[k]; if (forced && busyKey(k)) return later(); let nt = 0;
    const pack = (v, t) => { nt = t; return { k, v: v == null ? gone(k) : v, del: v == null, t, dev: devId() }; }, gone = (k) => { const x = tagged(k) && (getTags()[k] || {}).x; return x ? 'tag:' + x : ''; };
    try {
      // внутри операции только считаем: она может повториться. Свои данные меняем, когда запись подтверждена
      let q = null; await withTimeout(update(me, k, (raw) => {
        if (uid !== me) throw new Error('user changed'); const cloud = adoptFive(k, raw), r = reconcile(k, cloud), local = getL(k), go = r.push || (r.tidy && !forced); let val = r.val !== undefined ? r.val : local;
        if (go) val = planBase(k, val, local, cloud && !cloud.del ? cloud.v : null); q = { cloud, r, local, val, go, at: atOf(raw) }; return go ? pack(val, (getMeta()[k] || {}).t || Date.now()) : null;
      }), 12000);
      if (uid !== me) return; const now = q.go ? { v: q.val == null ? gone(k) : q.val, del: q.val == null, t: nt, dev: devId() } : q.cloud, b = getBase()[k] || {}, t0 = (getMeta()[k] || {}).t || 0;
      if (st.status === 'error') setSt({ status: 'syncing', error: '' });
      if (!now) { if (getL(k) == null) { const m = getMeta(); if (m[k]) { delete m[k]; putMeta(m); } } return; }      // ключа нет ни здесь, ни в облаке
      const nv = now.del ? null : now.v;
      if (spec.m === 'lww') { if (q.r.apply && getL(k) === q.local) applyLocal(k, q.r.val, q.r.t); mark(k, getL(k) === nv ? Math.max(now.t || 0, t0 && getL(k) === q.local ? t0 : 0) : (getMeta()[k] || {}).t || t0, now.t || 0, nv, q.r.hold); }
      else {
        // пока писали, могли сыграть ещё — прибавляем и это. Если ответ сервера уже пришёл подпиской, всё учтено
        if (!(summed(k) && (q.go ? b.p !== q.val : b.a && q.at < b.a))) { const r2 = reconcile(k, now); if (r2.apply) applyLocal(k, r2.val, r2.t); putBase(k, now.del ? '{}' : now.v, q.at); mark(k, Math.max(now.t || 0, t0), now.t || 0, nv, !r2.push); }
      }
    } catch (e) { if (uid === me) { setSt({ status: 'error', error: String(e && e.message || e) }); later(); } }
  }
  // не записалось — пробуем снова сами, всё реже (от 15 секунд до 5 минут), пока не получится
  let lateT = null, late = 0; function later() { if (lateT) return; lateT = setTimeout(() => { lateT = null; if (uid) syncNow(true); }, Math.min(300000, 15000 * Math.pow(2, late++))); }
  // Частые сохранения (раз в несколько секунд) отправляем, когда наступит пауза, но не реже раза в полминуты: иначе при непрерывной игре отправка всё время откладывалась бы
  const waiting = {};
  function schedule(k) {
    if (!uid || !backend) return; clearTimeout(timers[k]); const slow = REG[k].slow && getL(k) != null, now = Date.now(), first = waiting[k] = waiting[k] || now;      // удаление (партию закончили) отправляем сразу
    const pause = slow ? (window.__pgSyncSlowMs || 15000) : (REG[k].delay ? (window.__pgSyncGameMs || REG[k].delay) : 1200), max = (window.__pgSyncMaxMs || 30000) - (now - first);
    timers[k] = setTimeout(() => { delete timers[k]; delete waiting[k]; setSt({ status: 'syncing' }); pushKey(k); }, Math.max(0, Math.min(pause, max)));
  }
  function flush() { Object.keys(timers).forEach((k) => { clearTimeout(timers[k]); delete timers[k]; delete waiting[k]; if (uid && backend) pushKey(k); }); }      // страницу скрывают или закрывают: отправляем сразу, но тоже со сверкой. Не успеем — отметка останется, и запись уйдёт при следующем открытии
  const drop = () => { Object.keys(timers).forEach((k) => { clearTimeout(timers[k]); delete timers[k]; delete waiting[k]; }); };
  // Итог, который подвели часы, а не игрок (круг закончился, пока страница была закрыта), — не ход: он лишь чуть новее записи, из которой получился.
  // Поэтому всё, что успели сыграть на другом устройстве после неё, важнее
  let quiet = false; function byClock(fn) { quiet = true; try { return fn(); } finally { quiet = false; } }
  // Начинаем задание дня, а в облаке уже лежит начатое на другом устройстве — берём его, а не начинаем с нуля. Если его тем временем решили, незаконченный вариант не возвращаем
  function take(k, tag) { const h = parked[k]; if (!h || tagOf(k, h.v) !== tag) return false; if (alive(h.v) && solvedOn(k, tag)) { delete parked[k]; return false; } applyLocal(k, h.v, h.t); return getL(k) != null; }
  // Данные из резервной копии: складываем с тем, что есть. Это уже засчитанное прошлое, поэтому при первом входе в аккаунт к облаку они не прибавляются второй раз
  function adopt(k, v) {
    const l = getL(k), m = REG[k].m; if (m === 'set') return mergeSet(l, v); if (m === 'arch') return mergeArch(l, v); if (m === 'history') return mergeHistory(l, v, REG[k].limit, getL(k + 'Cleared'));
    if (!getL(UIDK) && !getBase()[k]) putBase(k, v); return m === 'ach' ? mergeAch(l, v, undefined) : mergeStats(l, v, undefined, k);
  }
  // Перед тем как подводить такой итог, спрашиваем облако (не дольше ms): вдруг игру уже продолжили на другом устройстве
  async function fresh(k, ms) {
    const till = Date.now() + ms; while (!uid && getL(UIDK) && navigator.onLine !== false && Date.now() < till) await new Promise((r) => setTimeout(r, 100));
    if (uid && backend && navigator.onLine !== false) await Promise.race([pushKey(k), new Promise((r) => setTimeout(r, Math.max(0, till - Date.now())))]);
  }
  function onLocalChange(k, prev) { if (tagged(k)) putTag(k, getL(k) == null ? { x: tagOf(k, prev) } : { own: 1 }); const m = getMeta(), o = m[k] || {}, tick = (REG[k].slow || REG[k].own) && o.t && prev != null && getL(k) != null && noClock(prev) === noClock(getL(k)); m[k] = { t: tick ? o.t : quiet && o.t ? Math.max(o.t, o.c || 0) + 1 : Math.max(Date.now(), (o.c || 0) + 1), c: o.c, d: 1 }; putMeta(m); schedule(k); }

  { const q = splitFive(getL('fiveSave')); if (q) { const m = getMeta(), t = (m.fiveSave || {}).t || 1; try { if (q.daily && getL('fiveDailySave') == null) { rawSet.call(ls, 'fiveDailySave', q.daily); m.fiveDailySave = { t }; } rawSet.call(ls, 'fiveSave', q.rest); m.fiveSave = { t }; if (q.mode && getL('fiveMode') == null) rawSet.call(ls, 'fiveMode', JSON.stringify(q.mode)); putMeta(m); } catch (e) {} } }
  // Любая запись в наши ключи localStorage в этой вкладке отправляется в облако
  Storage.prototype.setItem = function (k, v) { const prev = this === ls && (REG[k] || SLOT.test(k)) ? getL(k) : undefined; if (this === ls && SLOT.test(k)) adoptSlot(k); rawSet.apply(this, arguments); if (this === ls && SLOT.test(k) && prev !== String(v)) onSlot(k, prev); if (this === ls && REG[k] && !applying && prev !== String(v)) onLocalChange(k, prev); };
  Storage.prototype.removeItem = function (k) { const prev = this === ls && (REG[k] || SLOT.test(k)) ? getL(k) : null; rawRem.apply(this, arguments); if (this === ls && SLOT.test(k) && prev !== null) onSlot(k, prev); if (this === ls && REG[k] && !applying && prev !== null) onLocalChange(k, prev); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); }); window.addEventListener('pagehide', flush);
  window.addEventListener('online', () => { late = 0; clearTimeout(lateT); lateT = null; if (uid) setTimeout(() => syncNow(true), 1500); else retry(1500); });

  async function handleChanges(changes, isFirst, me) {
    if (uid !== me) return; const seen = new Set();      // ответ для прежнего аккаунта
    if (isFirst) live = true;
    for (const ch of changes) {
      const k = ch.key; if (SLOT.test(k)) { fromOld(k, ch.data); continue; } if (!REG[k]) continue; seen.add(k); if (flight[k] && summed(k)) { held[k] = { ch, me }; continue; } const at = atOf(ch.data), b = getBase()[k] || {}; if (summed(k) && at && b.a && at <= b.a) continue;      // запоздалое известие о записи, которую мы уже учли
      ch.data = adoptFive(k, ch.data); const r = reconcile(k, ch.data); if (ch.data) putBase(k, ch.data.del ? '{}' : ch.data.v, at);
      const t0 = (getMeta()[k] || {}).t || 0; if (r.apply) applyLocal(k, r.val, r.t); if (ch.data) mark(k, r.apply || r.t ? r.t : t0 || Date.now(), ch.data.t || 0, ch.data.del ? null : ch.data.v, !r.push);
      if (r.push) pushKey(k, true);
    }
    if (isFirst) { for (const k of Object.keys(REG)) if (!seen.has(k) && getL(k) != null) pushKey(k, true); }
    settle();
  }
  async function connect(user) {
    if (unsub) { try { unsub(); } catch (e) {} unsub = null; }
    if (user && user.uid === uid) return listen(uid);
    for (const k in parked) delete parked[k];      // отложенное чужое задание следующему пользователю не достанется
    drop(); live = false;      // отложенные записи прежнего аккаунта в новый не попадут
    uid = user ? user.uid : null; setSt({ user: user ? { uid: user.uid, name: user.name } : null, status: user ? 'syncing' : 'off', error: '' });
    if (!user) return;
    Object.values(SLOTS).forEach(adoptSlot); const prev = getL(UIDK);
    if (prev && prev !== user.uid) {                                   // на этом устройстве вошёл другой человек: чужие данные не смешиваем
      applying = true; Object.keys(REG).concat(Object.values(SLOTS)).forEach((k) => { try { rawRem.call(ls, k); } catch (e) {} }); applying = false; putMeta({}); try { rawRem.call(ls, TAGK); rawRem.call(ls, BASEK); } catch (e) {}
      Object.keys(REG).concat(Object.values(SLOTS)).forEach((k) => window.dispatchEvent(new CustomEvent('pgsync-applied', { detail: { key: k } })));
    }
    if (!prev) Object.keys(REG).forEach((k) => { if ((REG[k].m === 'stats' || REG[k].m === 'ach') && !getBase()[k]) putBase(k, '{}'); });      // первый вход на устройстве: сыгранное здесь до входа прибавляется к облаку
    try { rawSet.call(ls, UIDK, user.uid); } catch (e) {}
    listen(user.uid);
  }
  function listen(me) { try { unsub = backend.listen(me, (changes, isFirst) => handleChanges(changes, isFirst, me)); } catch (e) { setSt({ status: 'error', error: String(e) }); } }
  // onlyMine — отправить только то, что изменилось здесь с последней сверки (чужие изменения приносит подписка); иначе сверяем всё
  async function syncNow(onlyMine) {
    if (!uid || !backend) return; setSt({ status: 'syncing' }); const me = uid; let refused = '';
    const mine = onlyMine === true && live ? new Set(unsent()) : null, keys = Object.keys(REG).filter((k) => !mine || mine.has(k));
    for (const k of keys) { if (uid !== me) return; setSt({ status: 'syncing', error: '' }); await pushKey(k); if (st.status === 'error') { if (/permission|denied/i.test(st.error)) { refused = st.error; continue; } return; } }      // одну запись не приняли — остальные всё равно отправляем
    if (refused) setSt({ status: 'error', error: refused }); else settle();
    if (!live) { if (unsub) { try { unsub(); } catch (e) {} } listen(me); }
  }

  // ---------- подключение к Firebase ----------
  async function firebaseBackend() {
    const [A, Au, F] = await Promise.all([import(SDK + 'firebase-app.js'), import(SDK + 'firebase-auth.js'), import(SDK + 'firebase-firestore.js')]);
    let app = null; for (let i = 0; i < 60 && !app; i++) { const apps = A.getApps(); if (apps.length) app = apps[0]; else await sleep(50); }
    if (!app) app = A.initializeApp(CFG);
    if (window.pgInitAppCheck) await window.pgInitAppCheck(app);      // защита от чужих скриптов (включается ключом reCAPTCHA)
    const auth = Au.getAuth(app), db = F.getFirestore(app), col = (u) => F.collection(db, 'userData', u, 'docs');
    return {
      onUser(cb) { Au.onAuthStateChanged(auth, (u) => cb(u && !u.isAnonymous ? { uid: u.uid, name: u.displayName || u.email || 'Игрок' } : null)); },
      async get(u, key) { const s = await F.getDoc(F.doc(db, 'userData', u, 'docs', key)); return s.exists() ? s.data() : null; },
      async set(u, key, data) { await F.setDoc(F.doc(db, 'userData', u, 'docs', key), Object.assign({}, data, { at: F.serverTimestamp() })); },
      // неделимое «прочитать — изменить — записать»; без связи завершается ошибкой, а не ждёт в очереди
      async update(u, key, fn) { let d = null; const ref = F.doc(db, 'userData', u, 'docs', key); await F.runTransaction(db, async (tx) => { const s = await tx.get(ref); d = fn(s.exists() ? s.data() : null); if (d) tx.set(ref, Object.assign({}, d, { at: F.serverTimestamp() })); }); return d; },
      // первым считаем ответ сервера: без связи приходит пустой «ответ из памяти», и принимать его за пустое облако нельзя
      listen(u, cb) { let first = true; return F.onSnapshot(col(u), { includeMetadataChanges: true }, (snap) => { if (first && snap.metadata.fromCache) return; const list = first ? snap.docs : snap.docChanges().filter((c) => c.type !== 'removed').map((c) => c.doc); const ch = list.filter((x) => !x.metadata.hasPendingWrites).map((x) => ({ key: x.id, data: x.data() })); const f = first; first = false; if (f || ch.length) cb(ch, f); }, (e) => setSt({ status: 'error', error: String(e && e.code || e) })); },
      async signIn() { await Au.signInWithPopup(auth, new Au.GoogleAuthProvider()); },
      async signOut() { await Au.signOut(auth); }
    };
  }
  // Игру открыли без интернета — подключаемся сами, когда связь появится: по сигналу браузера, при возвращении на вкладку и по таймеру
  let tries = 0, again = null;
  function retry(ms) { if (backend) return; clearTimeout(again); again = setTimeout(() => { if (navigator.onLine === false) return retry(30000); start(); }, ms); }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !backend) retry(500); });
  function start() {
    if (backend) return Promise.resolve(); if (starting) return starting;
    return (starting = (async () => {
      try { const b = window.__pgBackend || await firebaseBackend(); backend = b; tries = 0; clearTimeout(again); b.onUser((u) => connect(u)); }
      catch (e) { backend = null; setSt({ status: 'off', error: 'Нет связи с облаком' }); retry(Math.min(300000, 10000 * Math.pow(2, tries++))); }
      finally { starting = null; }
    })());
  }
  async function signIn() { if (!backend) await start(); if (!backend) throw new Error('Нет связи с облаком'); return backend.signIn(); }
  async function signOutNow() { if (backend) await backend.signOut(); }

  // ---------- строка «Синхронизация» для панелей настроек ----------
  function mountRow(host, compact) {
    if (!host) return; const wrap = document.createElement('div');
    wrap.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:14px;padding:' + (compact ? '12px 14px;border-radius:12px;border:1px solid var(--k-line);background:var(--k-surf);' : '13px 24px;border-bottom:1px solid var(--k-line);') + 'font-family:Geologica,system-ui,sans-serif;color:var(--k-tx)';
    host.innerHTML = ''; host.appendChild(wrap);
    const btnCss = 'border-radius:10px;background:var(--k-surf);border:1px solid var(--k-line);padding:7px 12px;font:700 12.5px Geologica,system-ui,sans-serif;color:var(--k-tx);cursor:pointer;flex-shrink:0;';
    function paint() {
      const s = st, t = s.last ? new Date(s.last).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }) : '';
      if (!s.user) wrap.innerHTML = '<div><b style="font-size:14px;font-weight:600;display:block">Синхронизация между устройствами</b><span style="font-size:12px;color:var(--k-mu);display:block;margin-top:2px;line-height:1.4">Войдите через Google — настройки, незавершённые партии, судоку, кроссворды и статистика будут на всех ваших устройствах.' + (s.error ? ' <span style="color:var(--k-rt)">' + s.error + '</span>' : '') + '</span></div><button data-a="in" style="' + btnCss + '">Войти</button>';
      else wrap.innerHTML = '<div><b style="font-size:14px;font-weight:600;display:block">☁ ' + (s.status === 'syncing' ? 'Синхронизация…' : s.status === 'error' ? 'Нет связи с облаком' : 'Синхронизировано' + (t ? ' в ' + t : '')) + '</b><span style="font-size:12px;color:var(--k-mu);display:block;margin-top:2px;line-height:1.4">Аккаунт: ' + String(s.user.name).replace(/[<>&]/g, '') + (s.status === 'error' ? '. Данные сохранены на этом устройстве и отправятся позже.' : '') + '</span></div><div style="display:flex;gap:6px;flex-shrink:0"><button data-a="now" style="' + btnCss + '">Обновить</button><button data-a="out" style="' + btnCss + '">Выйти</button></div>';
      wrap.querySelectorAll('button').forEach((b) => { b.onclick = async () => { const a = b.dataset.a; b.disabled = true; try { if (a === 'in') await signIn(); else if (a === 'now') await syncNow(); else await signOutNow(); } catch (e) { setSt({ error: 'Не удалось: ' + (e && e.code || e.message || e) }); } b.disabled = false; }; });
    }
    const h = () => { if (!wrap.isConnected) { window.removeEventListener('pgsync-state', h); return; } paint(); }; window.addEventListener('pgsync-state', h); paint();
  }

  window.PGSync = { get state() { return Object.assign({}, st); }, signIn, signOut: signOutNow, syncNow, mountRow, start, REG, follow, FOLLOW, byClock, fresh, take, adopt, arch, five: { read: freeRun, put: putRun }, _merge: { history: mergeHistory, stats: mergeStats, ach: mergeAch, set: mergeSet, arch: mergeArch }, _reconcile: reconcile };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(start, 0)); else setTimeout(start, 0);
})();
