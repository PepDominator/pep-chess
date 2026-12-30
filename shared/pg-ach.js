// ============ Достижения и серии (общие для шахмат, шашек, судоку и кроссвордов) ============
// Данные в localStorage['pgAch'] = { u: { id: время получения }, c: { счётчик: число } } — синхронизируются между устройствами.
(function () {
  if (window.PGA) return;
  const KEY = 'pgAch';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // u — полученные достижения; c — счётчики; d — «дни активности»: { 'ГГГГ-ММ-ДД': { g: игры (битовая маска), t: время суток, n: сколько завершено, q: задания дня, w: победы } }; p — коллекция увиденных картинок и их категорий
  const read = () => { try { const o = JSON.parse(localStorage.getItem(KEY) || 'null'); return o && typeof o === 'object' ? Object.assign(o, { u: o.u || {}, c: o.c || {}, d: o.d || {}, p: Array.isArray(o.p) ? o.p : [] }) : { u: {}, c: {}, d: {}, p: [] }; } catch (e) { return { u: {}, c: {}, d: {}, p: [] }; } };
  const write = (s) => { try { const keys = Object.keys(s.d || {}).sort(); if (keys.length > 420) keys.slice(0, keys.length - 420).forEach((k) => delete s.d[k]); if ((s.p || []).length > 700) s.p = s.p.slice(-700); localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} try { window.dispatchEvent(new Event('pga-changed')); } catch (e) {} };
  const C = (c, k) => c[k] || 0;
  const keyOf = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  // биты заданий дня в d[день].q (8 — «сыграли хоть во что-то»)
  const DAY_BIT = { sudoku: 1, crossword: 2, nonogram: 4, words: 16, code: 32, five: 64, klondike: 128, spider: 256 }, DAY_ANY = 503;
  // самая длинная череда дней, в каждый из которых решено хоть одно задание дня — неважно, в какой игре
  function dayRun(s) { let best = 0, run = 0, prev = null; for (const k of Object.keys(s.d || {}).sort()) { if (!((s.d[k].q | 0) & DAY_ANY)) continue; const n = dnum(k); run = prev === n - 1 ? run + 1 : 1; prev = n; best = Math.max(best, run); } return best; }
  const dnum = (k) => { const a = k.split('-').map(Number); return Math.round(Date.UTC(a[0], a[1] - 1, a[2]) / 86400000); };
  const pop = (x) => { let n = 0; x = x | 0; while (x) { n += x & 1; x >>= 1; } return n; };
  // Что можно вывести из дней активности: серии, число дней, игры и время суток за день, выполненные задания дня и т. п.
  function stats(s) {
    const keys = Object.keys(s.d || {}).sort(), nums = keys.map(dnum), today = dnum(keyOf(new Date())), X = { days: keys.length, best: 0, cur: 0, bestQ: 0, qTotal: 0, bestM: 0, maxG: 0, maxN: 0, mde: 0, nights: 0, dw: false, weekdays: 0, monthMax: 0, weekend: false, pics: 0, cats: 0 };
    let run = 0, runQ = 0, runM = 0; const wd = new Set(), mon = {};
    keys.forEach((k, i) => {
      const d = s.d[k], consec = i > 0 && nums[i] === nums[i - 1] + 1, prev = consec ? s.d[keys[i - 1]] : null;
      run = consec ? run + 1 : 1; X.best = Math.max(X.best, run);
      const mk = maskFor(k), full = ((d.q | 0) & mk) === mk; runQ = full ? (prev && ((prev.q | 0) & maskFor(keys[i - 1])) === maskFor(keys[i - 1]) ? runQ + 1 : 1) : 0; X.bestQ = Math.max(X.bestQ, runQ); if (full) X.qTotal++;
      const mor = !!((d.t | 0) & 1); runM = mor ? (prev && ((prev.t | 0) & 1) ? runM + 1 : 1) : 0; X.bestM = Math.max(X.bestM, runM);
      X.maxG = Math.max(X.maxG, pop(d.g)); X.maxN = Math.max(X.maxN, d.n | 0); X.mde = Math.max(X.mde, pop((d.t | 0) & 7)); if ((d.t | 0) & 8) X.nights++; if (((d.w | 0) & 3) === 3) X.dw = true;
      const a = k.split('-').map(Number), wday = new Date(a[0], a[1] - 1, a[2]).getDay(); wd.add(wday); mon[k.slice(0, 7)] = (mon[k.slice(0, 7)] || 0) + 1; if (wday === 6 && i + 1 < keys.length && nums[i + 1] === nums[i] + 1) X.weekend = true;
    });
    if (nums.length && nums[nums.length - 1] >= today - 1) X.cur = run; X.weekdays = wd.size; X.monthMax = Math.max(0, ...Object.values(mon));
    (s.p || []).forEach((e) => { if (String(e).indexOf('cat:') === 0) X.cats++; else X.pics++; });
    return X;
  }
  // id, игра, значок, название, описание, цель, прогресс по счётчикам
  const DEFS = [
    ['first', 'Общие', '🌱', 'Первые шаги', 'Завершите любую партию или головоломку', 1, (c) => Math.min(1, C(c, 'done'))],
    ['allfour', 'Общие', '🎲', 'Четыре в одном', 'Сыграйте в шахматы и шашки, решите судоку и кроссворд', 4, (c) => (C(c, 'chP') > 0) + (C(c, 'drP') > 0) + (C(c, 'sd') > 0) + (C(c, 'cw') > 0)],
    ['friend', 'Общие', '🤝', 'Свои люди', 'Добавьте друга', 1, (c) => Math.min(1, C(c, 'friend'))],
    ['streak7', 'Общие', '🔥', 'Неделя подряд', 'Решайте задание дня 7 дней подряд', 7, (c) => C(c, 'streak')],
    ['streak30', 'Общие', '🌋', 'Месяц подряд', 'Решайте задание дня 30 дней подряд', 30, (c) => C(c, 'streak')],
    ['inboard', 'Общие', '🏆', 'В таблице', 'Попадите в таблицу рекордов', 1, (c) => Math.min(1, C(c, 'inboard'))],
    ['podium', 'Общие', '🥇', 'На пьедестале', 'Войдите в тройку таблицы рекордов', 1, (c) => Math.min(1, C(c, 'podium'))],
    ['night', 'Общие', '🌙', 'Ночная смена', 'Завершите партию или головоломку между полуночью и пятью утра', 1, (c) => Math.min(1, C(c, 'night'))],
    ['early', 'Общие', '🌅', 'Ранняя пташка', 'Завершите партию или головоломку между пятью и восемью утра', 1, (c) => Math.min(1, C(c, 'early'))],
    ['streak3', 'Общие', '✨', 'Три дня подряд', 'Решайте задание дня 3 дня подряд', 3, (c) => C(c, 'streak')],
    ['streak14', 'Общие', '⚡', 'Две недели подряд', 'Решайте задание дня 14 дней подряд', 14, (c) => C(c, 'streak')],
    ['dailyset', 'Общие', '📆', 'Ежедневный набор', 'Выполните задания дня в трёх разных играх за один день', 1, (c) => Math.min(1, C(c, 'dailyset'))],
    ['allfive', 'Общие', '🎰', 'Пять в одном', 'Сыграйте в шахматы и шашки, решите судоку, кроссворд и японский кроссворд', 5, (c) => (C(c, 'chP') > 0) + (C(c, 'drP') > 0) + (C(c, 'sd') > 0) + (C(c, 'cw') > 0) + (C(c, 'jp') > 0)],
    ['friend3', 'Общие', '👯', 'Компания', 'Добавьте трёх друзей', 3, (c) => C(c, 'friend')],
    ['challenge', 'Общие', '⚔️', 'Вызов брошен', 'Вызовите друга на партию', 1, (c) => Math.min(1, C(c, 'chal'))],
    ['top10', 'Общие', '🔟', 'В десятке', 'Войдите в десятку таблицы рекордов', 1, (c) => Math.min(1, C(c, 'top10'))],
    ['champion', 'Общие', '👑', 'Чемпион дня', 'Займите первое место в таблице рекордов', 1, (c) => Math.min(1, C(c, 'first1'))],
    ['dark', 'Общие', '🕶️', 'Тёмная сторона', 'Включите тёмную тему', 1, (c) => Math.min(1, C(c, 'dark'))],
    ['install', 'Общие', '📲', 'Как приложение', 'Установите Pep Games на устройство', 1, (c) => Math.min(1, C(c, 'install'))],
    ['offline', 'Общие', '✈️', 'Без связи', 'Завершите игру, когда нет интернета', 1, (c) => Math.min(1, C(c, 'offline'))],
    ['coll10', 'Общие', '🏅', 'Коллекционер', 'Получите 10 достижений', 10, (c, u) => Object.keys(u).filter((k) => k !== 'coll10' && k !== 'coll25').length],
    ['coll25', 'Общие', '🎖️', 'Большая коллекция', 'Получите 25 достижений', 25, (c, u) => Object.keys(u).filter((k) => k !== 'coll10' && k !== 'coll25').length],
    ['ch1', 'Шахматы', '♞', 'Первая победа', 'Выиграйте партию в шахматы', 1, (c) => Math.min(1, C(c, 'chW'))],
    ['ch5', 'Шахматы', '♝', 'Сильный соперник', 'Победите компьютер уровня 5 или выше', 5, (c) => C(c, 'chBot')],
    ['ch8', 'Шахматы', '♛', 'Покоритель Stockfish', 'Победите компьютер самого сильного уровня (8)', 8, (c) => C(c, 'chBot')],
    ['ch10', 'Шахматы', '♜', 'Десять побед', 'Выиграйте 10 шахматных партий', 10, (c) => C(c, 'chW')],
    ['chon', 'Шахматы', '🌐', 'Живой соперник', 'Выиграйте шахматную партию у человека по сети', 1, (c) => Math.min(1, C(c, 'chOn'))],
    ['chdraw', 'Шахматы', '🤝', 'Мирный исход', 'Сыграйте вничью в шахматы', 1, (c) => Math.min(1, C(c, 'chD'))],
    ['chblack', 'Шахматы', '⚫', 'Чёрными тоже', 'Выиграйте в шахматы, играя чёрными', 1, (c) => Math.min(1, C(c, 'chBlk'))],
    ['chmini', 'Шахматы', '⚡', 'Миниатюра', 'Выиграйте у компьютера уровня 3 или выше меньше чем за 15 ходов', 1, (c) => Math.min(1, C(c, 'chMini'))],
    ['chlong', 'Шахматы', '🏔️', 'Затяжная партия', 'Доиграйте шахматную партию до 60-го хода', 1, (c) => Math.min(1, C(c, 'chLong'))],
    ['ch50', 'Шахматы', '🎲', 'Полсотни партий', 'Сыграйте 50 партий в шахматы', 50, (c) => C(c, 'chP')],
    ['pz1', 'Шахматы', '🧩', 'Первая задача', 'Решите шахматную задачу', 1, (c) => Math.min(1, C(c, 'pz'))],
    ['pz100', 'Шахматы', '🎯', 'Тактик', 'Решите 100 шахматных задач', 100, (c) => C(c, 'pz')],
    ['pz1000', 'Шахматы', '🏛️', 'Тысяча комбинаций', 'Решите 1000 шахматных задач', 1000, (c) => C(c, 'pz')],
    ['pzrun', 'Шахматы', '🔥', 'Десять подряд', 'Решите 10 шахматных задач подряд с первой попытки', 10, (c) => C(c, 'pzrun')],
    ['pzx', 'Шахматы', '🧠', 'Глубокий расчёт', 'Решите с первой попытки шахматную задачу уровня «Эксперт»', 1, (c) => Math.min(1, C(c, 'pzx'))],
    ['pzday7', 'Шахматы', '📅', 'Неделя задач', 'Решайте шахматную задачу дня 7 дней подряд', 7, (c) => Math.min(7, C(c, 'pzstreak'))],
    ['pzr15', 'Шахматы', '📈', 'Полторы тысячи', 'Наберите рейтинг 1500 в шахматных задачах', 1500, (c) => C(c, 'pzr')],
    ['pzr18', 'Шахматы', '🚀', 'Кандидат', 'Наберите рейтинг 1800 в шахматных задачах', 1800, (c) => C(c, 'pzr')],
    ['pzr21', 'Шахматы', '🌟', 'Мастер тактики', 'Наберите рейтинг 2100 в шахматных задачах', 2100, (c) => C(c, 'pzr')],
    ['op1', 'Шахматы', '📖', 'По теории', 'Сыграйте дебютную линию по памяти без ошибок', 1, (c) => Math.min(1, C(c, 'opclean'))],
    ['op10', 'Шахматы', '🎓', 'Знаток дебютов', 'Выучите 10 дебютных линий', 10, (c) => C(c, 'opclean')],
    ['dr1', 'Шашки', '⛀', 'Первая победа', 'Выиграйте партию в шашки', 1, (c) => Math.min(1, C(c, 'drW'))],
    ['dr5', 'Шашки', '⛁', 'Сильный соперник', 'Победите компьютер уровня 5 или выше', 5, (c) => C(c, 'drBot')],
    ['dr8', 'Шашки', '👑', 'Покоритель Scan', 'Победите компьютер самого сильного уровня (8)', 8, (c) => C(c, 'drBot')],
    ['dr10', 'Шашки', '🎯', 'Десять побед', 'Выиграйте 10 партий в шашки', 10, (c) => C(c, 'drW')],
    ['dron', 'Шашки', '🌐', 'Живой соперник', 'Выиграйте партию в шашки у человека по сети', 1, (c) => Math.min(1, C(c, 'drOn'))],
    ['drdraw', 'Шашки', '🤝', 'Мирный исход', 'Сыграйте вничью в шашки', 1, (c) => Math.min(1, C(c, 'drD'))],
    ['drblack', 'Шашки', '⚫', 'Чёрными тоже', 'Выиграйте в шашки, играя чёрными', 1, (c) => Math.min(1, C(c, 'drBlk'))],
    ['drmini', 'Шашки', '⚡', 'Быстрый разгром', 'Выиграйте у компьютера уровня 3 или выше меньше чем за 20 ходов', 1, (c) => Math.min(1, C(c, 'drMini'))],
    ['drlong', 'Шашки', '🏔️', 'Долгая борьба', 'Доиграйте партию в шашки до 50-го хода', 1, (c) => Math.min(1, C(c, 'drLong'))],
    ['dr50', 'Шашки', '🎲', 'Полсотни партий', 'Сыграйте 50 партий в шашки', 50, (c) => C(c, 'drP')],
    ['dz1', 'Шашки', '🧩', 'Первый удар', 'Решите задачу по шашкам', 1, (c) => Math.min(1, C(c, 'dz'))],
    ['dz100', 'Шашки', '🎯', 'Комбинатор', 'Решите 100 задач по шашкам', 100, (c) => C(c, 'dz')],
    ['dzx', 'Шашки', '🧠', 'Дальний расчёт', 'Решите с первой попытки сложную задачу по шашкам', 1, (c) => Math.min(1, C(c, 'dzx'))],
    ['sd1', 'Судоку', '🔢', 'Первая головоломка', 'Решите судоку', 1, (c) => Math.min(1, C(c, 'sd'))],
    ['sd10', 'Судоку', '🧩', 'Десять головоломок', 'Решите 10 судоку', 10, (c) => C(c, 'sd')],
    ['sd100', 'Судоку', '💯', 'Сотня', 'Решите 100 судоку', 100, (c) => C(c, 'sd')],
    ['sdx', 'Судоку', '🧠', 'Эксперт', 'Решите судоку на уровне «Эксперт»', 1, (c) => Math.min(1, C(c, 'sdx'))],
    ['sdclean', 'Судоку', '✨', 'Чистая работа', 'Решите судоку уровня «Сложно» или «Эксперт» без подсказок и ошибок', 1, (c) => Math.min(1, C(c, 'sdclean'))],
    ['sdfast', 'Судоку', '⚡', 'Молния', 'Решите судоку уровня «Легко» быстрее чем за 3 минуты', 1, (c) => Math.min(1, C(c, 'sdfast'))],
    ['sd50', 'Судоку', '🧮', 'Полсотни', 'Решите 50 судоку', 50, (c) => C(c, 'sd')],
    ['sdfx', 'Судоку', '⏱️', 'Скоростной эксперт', 'Решите судоку уровня «Эксперт» быстрее чем за 15 минут', 1, (c) => Math.min(1, C(c, 'sdfx'))],
    ['sdnm', 'Судоку', '✔️', 'Без единой ошибки', 'Решите судоку уровня «Средне» и выше без ошибок', 1, (c) => Math.min(1, C(c, 'sdnm'))],
    ['sdkinds', 'Судоку', '🌈', 'Четыре стихии', 'Решите диагональное и фигурное судоку, «Суммы» и «Термометры»', 4, (c) => C(c, 'sdk_x') + C(c, 'sdk_j') + C(c, 'sdk_k') + C(c, 'sdk_t')],
    ['cw1', 'Кроссворды', '🔤', 'Первый кроссворд', 'Разгадайте кроссворд', 1, (c) => Math.min(1, C(c, 'cw'))],
    ['cw10', 'Кроссворды', '📰', 'Десять кроссвордов', 'Разгадайте 10 кроссвордов', 10, (c) => C(c, 'cw')],
    ['cwbig', 'Кроссворды', '🗺️', 'Крупная форма', 'Разгадайте кроссворд из 49 слов и больше', 1, (c) => Math.min(1, C(c, 'cwbig'))],
    ['cwweek', 'Кроссворды', '📅', 'Суперкроссворд недели', 'Разгадайте суперкроссворд недели', 1, (c) => Math.min(1, C(c, 'cwweek'))],
    ['cwexp', 'Кроссворды', '🎓', 'Эрудит', 'Разгадайте кроссворд на уровне «Эксперт»', 1, (c) => Math.min(1, C(c, 'cwexp'))],
    ['cwclean', 'Кроссворды', '🪶', 'Без подсказок', 'Разгадайте кроссворд из 22 слов и больше без подсказок', 1, (c) => Math.min(1, C(c, 'cwclean'))],
    ['cw50', 'Кроссворды', '📚', 'Полсотни кроссвордов', 'Разгадайте 50 кроссвордов', 50, (c) => C(c, 'cw')],
    ['cwquick', 'Кроссворды', '⏱️', 'Быстрая разгадка', 'Разгадайте кроссворд от 15 слов быстрее чем за 4 минуты', 1, (c) => Math.min(1, C(c, 'cwquick'))],
    ['cwmega', 'Кроссворды', '🌐', 'Суперкроссворд', 'Разгадайте кроссворд из 100 слов и больше', 1, (c) => Math.min(1, C(c, 'cwmega'))],
    ['cn1', 'Японские кроссворды', '🎨', 'Первые краски', 'Решите цветной японский кроссворд', 1, (c) => Math.min(1, C(c, 'cn'))],
    ['cn25', 'Японские кроссворды', '🖌️', 'Акварелист', 'Решите 25 цветных картинок', 25, (c) => C(c, 'cn')],
    ['cn100', 'Японские кроссворды', '🖼️', 'Своя выставка', 'Решите 100 цветных картинок', 100, (c) => C(c, 'cn')],
    ['cnx', 'Японские кроссворды', '🌈', 'Чистые цвета', 'Решите большую цветную картинку без подсказок', 1, (c) => Math.min(1, C(c, 'cnx'))],
    ['sl1', 'Судоку', '🧠', 'Первый приём', 'Решите упражнение по приёмам судоку', 1, (c) => Math.min(1, C(c, 'sl'))],
    ['sl100', 'Судоку', '🎓', 'Мастер приёмов', 'Решите 100 упражнений по приёмам судоку', 100, (c) => C(c, 'sl')],
    ['slall', 'Судоку', '🗝️', 'Полный набор', 'Решите хотя бы одно упражнение на каждый приём', 1, (c) => Math.min(1, C(c, 'slall'))],
    ['ktask1', 'Косынка', '🧮', 'Точный расчёт', 'Пройдите испытание «Уложиться в ходы»', 1, (c) => Math.min(1, C(c, 'ktask'))],
    ['ktask25', 'Косынка', '📐', 'Стратег', 'Пройдите 25 испытаний «Уложиться в ходы»', 25, (c) => C(c, 'ktask')],
    ['fwset10', 'Филворд', '🧭', 'Путешествие по темам', 'Решите 10 тематических филвордов из коллекции', 10, (c) => C(c, 'fwset')],
    ['fwset100', 'Филворд', '🗺️', 'Знаток тем', 'Решите 100 тематических филвордов из коллекции', 100, (c) => C(c, 'fwset')],
    ['sdset1', 'Судоку', '💎', 'Огранка', 'Решите отборное судоку', 1, (c) => Math.min(1, C(c, 'sdset'))],
    ['sdset50', 'Судоку', '👑', 'Ювелир', 'Решите 50 отборных судоку', 50, (c) => C(c, 'sdset')],
    ['stask1', 'Паук', '🕸️', 'Точная сеть', 'Пройдите испытание «Уложиться в ходы» в «Пауке»', 1, (c) => Math.min(1, C(c, 'stask'))],
    ['stask25', 'Паук', '🧭', 'Расчётливый паук', 'Пройдите 25 испытаний «Уложиться в ходы» в «Пауке»', 25, (c) => C(c, 'stask')],
    ['dop1', 'Шашки', '📖', 'Первая страница', 'Выучите дебют в школе дебютов шашек: сыграйте линию по памяти без ошибок', 1, (c) => Math.min(1, C(c, 'dop'))],
    ['dop25', 'Шашки', '🎓', 'Знаток начал', 'Выучите 25 шашечных дебютов', 25, (c) => C(c, 'dop')],
    ['eg1', 'Шахматы', '🏁', 'Доведённое до конца', 'Решите упражнение по эндшпилю', 1, (c) => Math.min(1, C(c, 'eg'))],
    ['eg50', 'Шахматы', '🎯', 'Мастер эндшпиля', 'Решите 50 упражнений по эндшпилю', 50, (c) => C(c, 'eg')],
    ['egmate', 'Шахматы', '👑', 'Чистый мат', 'Поставьте мат ферзём или ладьёй одинокому королю без подсказок', 1, (c) => Math.min(1, C(c, 'egmate'))],
    ['cwmar', 'Кроссворды', '🏃', 'Марафонец', 'Пройдите тематический марафон из пяти кроссвордов', 1, (c) => Math.min(1, C(c, 'cwmar'))],
    ['jp1', 'Японские кроссворды', '🧩', 'Первая картинка', 'Решите японский кроссворд', 1, (c) => Math.min(1, C(c, 'jp'))],
    ['jp10', 'Японские кроссворды', '🖼️', 'Галерея', 'Решите 10 японских кроссвордов', 10, (c) => C(c, 'jp')],
    ['jpbig', 'Японские кроссворды', '🗺️', 'Большое полотно', 'Решите японский кроссворд от 50 × 50', 1, (c) => Math.min(1, C(c, 'jpbig'))],
    ['jphuge', 'Японские кроссворды', '🏔️', 'Марафонец', 'Решите японский кроссворд 100 × 100', 1, (c) => Math.min(1, C(c, 'jphuge'))],
    ['jp50', 'Японские кроссворды', '🎨', 'Мастерская', 'Решите 50 японских кроссвордов', 50, (c) => C(c, 'jp')],
    ['jpfast', 'Японские кроссворды', '⚡', 'Быстрая картинка', 'Решите японский кроссворд до 10 × 10 быстрее чем за полторы минуты', 1, (c) => Math.min(1, C(c, 'jpfast'))],
    ['jpmid', 'Японские кроссворды', '🖌️', 'Крупный план', 'Решите японский кроссворд от 30 × 30', 1, (c) => Math.min(1, C(c, 'jpmid'))],
    ['jprect', 'Японские кроссворды', '▭', 'Не квадрат', 'Решите прямоугольный японский кроссворд', 1, (c) => Math.min(1, C(c, 'jprect'))],
    ['jpexp', 'Японские кроссворды', '🧠', 'Эксперт нонограмм', 'Решите японский кроссворд уровня «Эксперт» от 15 × 15', 1, (c) => Math.min(1, C(c, 'jpx'))],
    ['jpall', 'Японские кроссворды', '🪜', 'Все ступени', 'Решите по японскому кроссворду на каждом из пяти уровней сложности', 5, (c) => (C(c, 'jpl1') > 0) + (C(c, 'jpl2') > 0) + (C(c, 'jpl3') > 0) + (C(c, 'jpl4') > 0) + (C(c, 'jpl5') > 0)],
    ['jpclean', 'Японские кроссворды', '🪄', 'Чистое решение', 'Решите японский кроссворд от 20 × 20 без подсказок', 1, (c) => Math.min(1, C(c, 'jpclean'))],
    ['sto1', 'Сто к одному', '🎤', 'Первый эфир', 'Сыграйте полную игру «Сто к одному»', 1, (c) => Math.min(1, C(c, 'sto'))],
    ['sto10', 'Сто к одному', '📺', 'Завсегдатай студии', 'Сыграйте 10 полных игр «Сто к одному»', 10, (c) => Math.min(10, C(c, 'sto'))],
    ['stofull', 'Сто к одному', '🧾', 'Всё табло', 'Откройте все шесть ответов табло в одном раунде', 1, (c) => Math.min(1, C(c, 'stofull'))],
    ['stobig', 'Сто к одному', '🏆', 'Большая игра', 'Наберите 200 очков в большой игре', 1, (c) => Math.min(1, C(c, 'stobig'))],
    ['ws1', 'Филворд', '🔍', 'Зоркий глаз', 'Решите первый филворд или «Поиск слов»', 1, (c) => Math.min(1, C(c, 'ws'))],
    ['wsexp', 'Филворд', '🦅', 'Орлиный взгляд', 'Решите филворд или «Поиск слов» уровня «Эксперт»', 1, (c) => Math.min(1, C(c, 'wsexp'))],
    ['wsnolist', 'Филворд', '🙈', 'Вслепую', 'Решите филворд от среднего уровня без списка слов', 1, (c) => Math.min(1, C(c, 'wsnolist'))],
    ['wssecret', 'Филворд', '🔐', 'Тайнопись', 'Разгадайте 10 тайных слов в «Поиске слов»', 10, (c) => Math.min(10, C(c, 'wssecret'))],
    ['wsdaily7', 'Филворд', '🗓', 'Неделя слов', 'Решайте филворд дня 7 дней подряд', 7, (c) => Math.min(7, C(c, 'wsstreak'))],
    ['wsdef', 'Филворд', '📖', 'По определению', 'Решите филворд, где вместо списка слов даны определения', 1, (c) => Math.min(1, C(c, 'wsdef'))],
    ['kw0', 'Ключворд', '🗿', 'Без единой буквы', 'Разгадайте ключворд без ключа и подсказок', 1, (c) => Math.min(1, C(c, 'kw0'))],
    ['kwset10', 'Ключворд', '🏛️', 'Дешифровщик', 'Решите 10 ключвордов из коллекции без ключа', 10, (c) => C(c, 'kwset')],
    ['kw1', 'Ключворд', '🔑', 'Первый ключ', 'Разгадайте первый ключворд', 1, (c) => Math.min(1, C(c, 'kw'))],
    ['kwhard', 'Ключворд', '🗝', 'Взломщик', 'Разгадайте ключворд сложного уровня', 1, (c) => Math.min(1, C(c, 'kwhard'))],
    ['kwclean', 'Ключворд', '🕵', 'Без подсказок', 'Разгадайте ключворд от среднего уровня без подсказок и проверок', 1, (c) => Math.min(1, C(c, 'kwclean'))],
    ['kwdaily7', 'Ключворд', '📅', 'Неделя ключей', 'Решайте ключворд дня 7 дней подряд', 7, (c) => Math.min(7, C(c, 'kwstreak'))],
    ['fv1', 'Пять букв', '🟩', 'Первое слово', 'Угадайте первое слово в «Пяти буквах»', 1, (c) => Math.min(1, C(c, 'fvwin'))],
    ['fv2', 'Пять букв', '🎯', 'Со второй попытки', 'Угадайте слово всего за две попытки', 1, (c) => Math.min(1, C(c, 'fv2'))],
    ['fv25', 'Пять букв', '📚', 'Знаток слов', 'Угадайте 25 слов', 25, (c) => Math.min(25, C(c, 'fvwin'))],
    ['fvdaily7', 'Пять букв', '📅', 'Неделя слов', 'Угадывайте слово дня 7 дней подряд', 7, (c) => Math.min(7, C(c, 'fvstreak'))],
    ['kl1', 'Косынка', '🃏', 'Сошлось!', 'Соберите первую «Косынку»', 1, (c) => Math.min(1, C(c, 'kl'))],
    ['kl25', 'Косынка', '🗃️', 'Крупье', 'Соберите 25 «Косынок»', 25, (c) => Math.min(25, C(c, 'kl'))],
    ['kl3', 'Косынка', '🎩', 'По три карты', 'Соберите «Косынку», открывая из колоды по три карты', 1, (c) => Math.min(1, C(c, 'kl3'))],
    ['klfast', 'Косынка', '⏱️', 'Ловкие руки', 'Соберите «Косынку» быстрее чем за три минуты', 1, (c) => Math.min(1, C(c, 'klfast'))],
    ['klclean', 'Косынка', '🧊', 'Без права на ошибку', 'Соберите «Косынку» без отмен и подсказок', 1, (c) => Math.min(1, C(c, 'klclean'))],
    ['kldaily7', 'Косынка', '📅', 'Неделя пасьянсов', 'Собирайте расклад дня 7 дней подряд', 7, (c) => Math.min(7, C(c, 'klstreak'))],
    ['cardch', 'Косынка', '🎖️', 'Испытатель', 'Пройдите по одному испытанию в «Косынке» и «Пауке»', 2, (c) => C(c, 'klch') + C(c, 'spch')],
    ['sp1', 'Паук', '🕸️', 'Первая паутина', 'Соберите первого «Паука»', 1, (c) => Math.min(1, C(c, 'sp'))],
    ['sp2', 'Паук', '🕷️', 'Две масти', 'Соберите «Паука» в две масти', 1, (c) => Math.min(1, C(c, 'sp2'))],
    ['sp4', 'Паук', '👑', 'Повелитель пауков', 'Соберите «Паука» в четыре масти', 1, (c) => Math.min(1, C(c, 'sp4'))],
    ['spshort', 'Паук', '✂️', 'Короткая нить', 'Соберите «Паука» не больше чем за 100 ходов', 1, (c) => Math.min(1, C(c, 'spshort'))],
    ['spdaily7', 'Паук', '📅', 'Неделя «Паука»', 'Собирайте «Паука дня» 7 дней подряд', 7, (c) => Math.min(7, C(c, 'spstreak'))],
    // ---- каждый день ----
    ['tutor1', 'Общие', '🎓', 'Прилежный ученик', 'Пройдите интерактивное обучение по любой игре', 1, (c) => Math.min(1, C(c, 'tutor'))],
    ['tutorall', 'Общие', '🏫', 'Отличник', 'Пройдите обучение в шахматах, шашках, судоку, кроссвордах, японских кроссвордах, «Сто к одному», филворде и ключворде', 8, (c) => ['chess', 'draughts', 'sudoku', 'crossword', 'nonogram', 'sto', 'words', 'code'].filter((id) => C(c, 'tut_' + id) > 0).length],
    ['act3', 'Каждый день', '🔥', 'Входит в привычку', 'Завершайте хотя бы одну игру 3 дня подряд', 3, (c, u, X) => X.best],
    ['act7', 'Каждый день', '🗓️', 'Неделя без перерыва', 'Играйте 7 дней подряд', 7, (c, u, X) => X.best],
    ['act14', 'Каждый день', '🏃', 'Две недели в строю', 'Играйте 14 дней подряд', 14, (c, u, X) => X.best],
    ['act30', 'Каждый день', '🌙', 'Месяц в игре', 'Играйте 30 дней подряд', 30, (c, u, X) => X.best],
    ['act100', 'Каждый день', '🏛️', 'Столетний игрок', 'Играйте 100 дней подряд', 100, (c, u, X) => X.best],
    ['days10', 'Каждый день', '🔟', 'Десять игровых дней', 'Проведите в игре 10 разных дней', 10, (c, u, X) => X.days],
    ['days50', 'Каждый день', '🪴', 'Полсотни дней', 'Проведите в игре 50 разных дней', 50, (c, u, X) => X.days],
    ['days100', 'Каждый день', '🌳', 'Сотня игровых дней', 'Проведите в игре 100 разных дней', 100, (c, u, X) => X.days],
    ['days365', 'Каждый день', '🎂', 'Год с нами', 'Проведите в игре 365 разных дней', 365, (c, u, X) => X.days],
    ['quest1', 'Каждый день', '✅', 'Всё на сегодня', 'Выполните все четыре задания дня за один день', 1, (c, u, X) => Math.min(1, X.qTotal)],
    ['quest3', 'Каждый день', '🎯', 'Три полных дня', 'Выполните все задания дня в 3 разных дня', 3, (c, u, X) => X.qTotal],
    ['quest7', 'Каждый день', '🥇', 'Неделя заданий', 'Выполняйте все задания дня 7 дней подряд', 7, (c, u, X) => X.bestQ],
    ['week7', 'Каждый день', '📅', 'Все дни недели', 'Сыграйте в каждый из семи дней недели (понедельник, вторник и так далее)', 7, (c, u, X) => X.weekdays],
    ['weekend', 'Каждый день', '🏖️', 'Выходные в игре', 'Играйте и в субботу, и в воскресенье одних выходных', 1, (c, u, X) => (X.weekend ? 1 : 0)],
    ['morning3', 'Каждый день', '🌅', 'Жаворонок', 'Играйте по утрам (с 5 до 12) 3 дня подряд', 3, (c, u, X) => X.bestM],
    ['owl3', 'Каждый день', '🦉', 'Ночная сова', 'Играйте ночью (с 0 до 5) в 3 разных дня', 3, (c, u, X) => X.nights],
    ['threetimes', 'Каждый день', '🍽️', 'Три приёма', 'Сыграйте утром, днём и вечером одного дня', 3, (c, u, X) => X.mde],
    ['games3day', 'Каждый день', '🎭', 'Три игры за день', 'Сыграйте в три разные игры за один день', 3, (c, u, X) => X.maxG],
    ['games5day', 'Каждый день', '🎪', 'Пять игр за день', 'Сыграйте в пять разных игр за один день', 5, (c, u, X) => X.maxG],
    ['games8day', 'Каждый день', '🎡', 'Восемь игр за день', 'Сыграйте в восемь разных игр за один день', 8, (c, u, X) => X.maxG],
    ['n5day', 'Каждый день', '🏁', 'Марафон дня', 'Завершите 5 игр за один день', 5, (c, u, X) => X.maxN],
    ['n10day', 'Каждый день', '🚀', 'Десять за день', 'Завершите 10 игр за один день', 10, (c, u, X) => X.maxN],
    ['comeback', 'Каждый день', '👋', 'Я вернулся', 'Вернитесь в игру после перерыва в две недели и больше', 1, (c) => Math.min(1, C(c, 'comeback'))],
    ['month10', 'Каждый день', '📆', 'Десять дней в месяце', 'Играйте 10 разных дней в одном месяце', 10, (c, u, X) => X.monthMax],
    ['month20', 'Каждый день', '🗒️', 'Двадцать дней в месяце', 'Играйте 20 разных дней в одном месяце', 20, (c, u, X) => X.monthMax],
    ['doublewin', 'Каждый день', '⚔️', 'Дубль', 'Выиграйте и в шахматах, и в шашках в один день', 1, (c, u, X) => (X.dw ? 1 : 0)],
    // ---- особые дни и часы ----
    ['fri13', 'Особые дни', '🖤', 'Пятница, 13-е', 'Завершите игру в пятницу, 13-го числа', 1, (c) => Math.min(1, C(c, 'fri13'))],
    ['ny', 'Особые дни', '🎄', 'С Новым годом!', 'Завершите игру 31 декабря или 1 января', 1, (c) => Math.min(1, C(c, 'ny'))],
    ['leap', 'Особые дни', '🐸', 'Високосный день', 'Завершите игру 29 февраля', 1, (c) => Math.min(1, C(c, 'leap'))],
    ['apr1', 'Особые дни', '🤡', 'Первое апреля', 'Завершите игру 1 апреля', 1, (c) => Math.min(1, C(c, 'apr1'))],
    ['round', 'Особые дни', '🔢', 'Круглая дата', 'Завершите игру в день, когда число равно месяцу (например, 9.09 или 11.11)', 1, (c) => Math.min(1, C(c, 'round'))],
    ['mirror', 'Особые дни', '🪞', 'Зеркальное время', 'Завершите игру, когда на часах время читается одинаково в обе стороны (12:21, 20:02)', 1, (c) => Math.min(1, C(c, 'mirror'))],
    ['seq', 'Особые дни', '🔗', 'По порядку', 'Завершите игру ровно в 12:34, 01:23 или 23:45', 1, (c) => Math.min(1, C(c, 'seq'))],
    ['pi', 'Особые дни', '🥧', 'Число Пи', 'Завершите игру в 3:14 — ночью или днём', 1, (c) => Math.min(1, C(c, 'pi'))],
    ['midnight', 'Особые дни', '🕛', 'Ровно в полночь', 'Завершите игру в первые пять минут после полуночи', 1, (c) => Math.min(1, C(c, 'midnight'))],
    // ---- коллекции и мастерство ----
    ['pic10', 'Коллекции', '🖼️', 'Десять сюжетов', 'Решите японские кроссворды с 10 разными картинками', 10, (c, u, X) => X.pics],
    ['pic50', 'Коллекции', '🏛️', 'Пятьдесят сюжетов', 'Решите японские кроссворды с 50 разными картинками', 50, (c, u, X) => X.pics],
    ['pic100', 'Коллекции', '🎨', 'Музей', 'Решите японские кроссворды со 100 разными картинками', 100, (c, u, X) => X.pics],
    ['piccat', 'Коллекции', '🗂️', 'Знаток тем', 'Решите японские кроссворды из 10 разных категорий картинок', 10, (c, u, X) => X.cats],
    ['clean3', 'Мастерство', '🧼', 'Три чистых подряд', 'Решите три головоломки подряд без подсказок и ошибок', 3, (c) => C(c, 'cleanBest')],
    ['clean10', 'Мастерство', '💎', 'Десять чистых подряд', 'Решите десять головоломок подряд без подсказок и ошибок', 10, (c) => C(c, 'cleanBest')],
    // ---- секретные ----
    ['slogo', 'Секретные', '🕵️', 'Любопытный', 'Нажмите на заголовок главной страницы 7 раз подряд', 1, (c) => Math.min(1, C(c, 'slogo')), 1],
    ['stheme', 'Секретные', '🦎', 'Хамелеон', 'Переключите тему оформления 5 раз', 5, (c) => C(c, 'themeSw'), 1],
    ['sresign', 'Секретные', '🏳️', 'Сдаюсь!', 'Проиграйте шахматную партию, не сделав и трёх ходов', 1, (c) => Math.min(1, C(c, 'sresign')), 1],
    ['snightwin', 'Секретные', '🌃', 'Полуночный стратег', 'Выиграйте шахматную партию ночью (с 0 до 5)', 1, (c) => Math.min(1, C(c, 'snightwin')), 1]
  ].map(([id, group, icon, title, desc, goal, prog, secret]) => ({ id, group, icon, title, desc, goal, prog, secret: !!secret }));
  const RANKS = [[0, 'Новичок'], [5, 'Любитель'], [15, 'Игрок'], [30, 'Знаток'], [50, 'Мастер'], [75, 'Эксперт'], [100, 'Гроссмейстер'], [115, 'Легенда']];
  const rankOf = (n) => { let r = RANKS[0], nx = null; for (let i = 0; i < RANKS.length; i++) if (n >= RANKS[i][0]) { r = RANKS[i]; nx = RANKS[i + 1] || null; } return { name: r[1], next: nx ? nx[0] - n : 0, nextName: nx ? nx[1] : '' }; };

  const css = `
.pga-badge { position:absolute; top:-4px; right:-4px; min-width:17px; height:17px; padding:0 4px; border-radius:9px; background:#C0392B; color:#fff; font:700 11px/17px Geologica,system-ui,sans-serif; text-align:center; font-style:normal; pointer-events:none; } #pga-btn { position:relative; top:auto; right:auto; left:auto; bottom:auto; }
.pga-ov { position:fixed; inset:0; z-index:420; background:rgba(20,24,20,.5); display:flex; align-items:center; justify-content:center; padding:14px; font-family:Geologica,system-ui,sans-serif; }
.pga-panel { position:relative; background:var(--k-panel); border:1px solid var(--k-line); width:100%; max-width:740px; height:min(640px, calc(100dvh - 28px)); display:flex; flex-direction:column; overflow:hidden; color:var(--k-tx); } .pga-panel button { font-family:inherit; color:inherit; cursor:pointer; }
.pga-top { display:flex; align-items:center; gap:6px; padding:16px 14px 0 22px; flex:none; } .pga-top h3 { margin:0; flex:1; min-width:0; } .pga-x { background:none; border:none; font-size:20px; width:40px; height:40px; border-radius:10px; color:var(--k-mu); } .pga-x:hover { background:var(--k-hover); }
.pga-tabs { display:flex; gap:22px; padding:8px 22px 0; border-bottom:1px solid var(--k-line); flex:none; } .pga-tabs button { background:none; border:none; border-bottom:3px solid transparent; padding:8px 0 9px; font-size:15px; font-weight:550; color:var(--k-mu); } .pga-tabs button.on { color:var(--k-tx); border-color:#C49A36; }
.pga-body { flex:1; min-height:0; overflow-y:auto; padding:18px 22px 20px; } .pga-h { font-size:15px; font-weight:650; margin:22px 0 10px; display:flex; justify-content:space-between; align-items:baseline; gap:10px; } .pga-h span { font-weight:400; font-size:13px; color:var(--k-mu); }
.pga-ring { --p:0; position:relative; flex:none; width:52px; height:52px; border-radius:50%; display:flex; align-items:center; justify-content:center; background:conic-gradient(#C49A36 calc(var(--p) * 1%), var(--k-line) 0); } .pga-ring::before { content:''; position:absolute; inset:3px; border-radius:50%; background:var(--k-surf); } .pga-ring > span { position:relative; font-size:23px; line-height:1; filter:grayscale(1); opacity:.5; } .pga-ring.on::before { background:var(--k-warm); } .pga-ring.on > span { filter:none; opacity:1; }
.pga-rank { display:flex; align-items:center; gap:18px; } .pga-rank .pga-ring { width:92px; height:92px; } .pga-rank .pga-ring::before { inset:6px; } .pga-rank .pga-ring > span { filter:none; opacity:1; font-size:30px; font-weight:700; letter-spacing:-.03em; } .pga-rk { flex:1; min-width:0; } .pga-rk b { display:block; font-size:24px; letter-spacing:-.025em; line-height:1.15; } .pga-rk span { display:block; font-size:14px; color:var(--k-mu); margin-top:5px; line-height:1.4; } .pga-fire { text-align:right; font-size:13px; color:var(--k-mu); line-height:1.3; } .pga-fire b { display:block; font-size:24px; color:var(--k-tx); }
.pga-qs { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:8px; } .pga-q { display:flex; align-items:center; gap:9px; border-radius:12px; padding:10px 11px; background:var(--k-surf); color:var(--k-tx); font-size:13.5px; line-height:1.25; text-decoration:none; min-height:54px; box-sizing:border-box; } a.pga-q:hover { background:var(--k-hover); } .pga-q i { font-style:normal; font-size:19px; flex:none; } .pga-q.ok { color:var(--k-mu); } .pga-q.ok i { color:var(--k-gt); font-weight:700; }
.pga-near { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:8px 18px; } .pga-n { display:flex; align-items:center; gap:11px; min-width:0; background:none; border:none; padding:4px 0; text-align:left; } .pga-n b { display:block; font-size:14px; font-weight:600; line-height:1.25; } .pga-n small { display:block; font-size:12.5px; color:var(--k-mu); margin-top:2px; }
.pga-cats { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:8px; } .pga-cat { display:flex; flex-direction:column; gap:3px; align-items:flex-start; text-align:left; background:var(--k-surf); border:none; border-radius:12px; padding:12px 13px; min-height:104px; } .pga-cat:hover { background:var(--k-hover); } .pga-cat i { font-style:normal; font-size:24px; line-height:1; margin-bottom:4px; } .pga-cat b { font-size:14px; font-weight:600; line-height:1.2; } .pga-cat small { font-size:12.5px; color:var(--k-mu); margin-top:auto; } .pga-cat .pga-bar { width:100%; }
.pga-bar { height:4px; border-radius:2px; background:var(--k-line); overflow:hidden; } .pga-bar u { display:block; height:100%; background:#C49A36; }
.pga-back { background:none; border:none; padding:4px 0; font-size:14px; font-weight:600; color:var(--k-gt); } .pga-ch { display:flex; align-items:baseline; gap:12px; margin-bottom:14px; } .pga-ch b { font-size:18px; letter-spacing:-.02em; flex:1; } .pga-ch span { font-size:13px; color:var(--k-mu); }
.pga-grid { display:grid; grid-template-columns:repeat(6,minmax(0,1fr)); gap:12px 6px; } .pga-item { display:flex; flex-direction:column; align-items:center; gap:7px; background:none; border:none; padding:7px 3px; text-align:center; font-size:12.5px; line-height:1.2; border-radius:12px; } .pga-item:not(.on) { color:var(--k-mu); } .pga-item.sel { background:var(--k-surf); box-shadow:inset 0 0 0 1.5px var(--k-line2); }
.pga-info { flex:none; display:flex; align-items:center; gap:13px; border-top:1px solid var(--k-line); padding:13px 22px; background:var(--k-surf); min-height:52px; } .pga-info div:last-child { min-width:0; } .pga-info b { font-size:15px; } .pga-info p { margin:2px 0 0; font-size:13.5px; line-height:1.4; } .pga-info small { display:block; font-size:12.5px; color:var(--k-mu); margin-top:2px; }
@media (max-width:640px) { .pga-ov { padding:0; align-items:flex-end; } html[data-game] .pga-panel { height:min(720px, calc(100dvh - 24px)); border-radius:20px 20px 0 0; border-width:1px 0 0; } .pga-top { padding:12px 8px 0 16px; } .pga-tabs { padding:4px 16px 0; } .pga-body { padding:16px 16px 18px; } .pga-qs { grid-template-columns:1fr 1fr; } .pga-near { grid-template-columns:1fr; } .pga-cats { grid-template-columns:repeat(3,minmax(0,1fr)); } .pga-cat { padding:9px 10px; min-height:87px; } .pga-cat i { font-size:21px; margin-bottom:2px; } .pga-near .pga-ring { width:44px; height:44px; } .pga-near .pga-ring > span { font-size:19px; } .pga-cat b { font-size:13px; } .pga-grid { grid-template-columns:repeat(4,minmax(0,1fr)); } .pga-rank { gap:14px; } .pga-rank .pga-ring { width:76px; height:76px; } .pga-rank .pga-ring > span { font-size:25px; } .pga-rk b { font-size:21px; } .pga-info { padding:12px 16px calc(12px + env(safe-area-inset-bottom)); } }
@media (max-width:350px) { .pga-cats { grid-template-columns:1fr 1fr; } }
@media (max-height:520px) { .pga-h { margin-top:14px; } .pga-body { padding-top:12px; } }
#pga-toasts { position:fixed; left:50%; transform:translateX(-50%); bottom:14px; z-index:440; display:flex; flex-direction:column; gap:8px; width:min(380px, calc(100vw - 24px)); font-family:Geologica,system-ui,sans-serif; pointer-events:none; }
.pga-toast { pointer-events:auto; cursor:pointer; display:flex; gap:11px; align-items:center; background:#2A2E24; color:#fff; border-left:4px solid #C49A36; padding:11px 14px; box-shadow:0 14px 36px rgba(0,0,0,.4); animation:pgaIn .35s ease; } .pga-toast .i { font-size:26px; } .pga-toast small { display:block; font-size:11px; opacity:.7; letter-spacing:.06em; text-transform:uppercase; } .pga-toast b { font-size:14px; display:block; margin-top:1px; } .pga-toast span { font-size:12px; opacity:.8; display:block; margin-top:1px; }
@keyframes pgaIn { from { transform:translateY(20px); opacity:0; } to { transform:none; opacity:1; } }`;
  const st = document.createElement('style'); st.textContent = css; (document.head || document.documentElement).appendChild(st);

  const rootUrl = () => { let p = location.pathname.replace(/index\.html$/, '').replace(/\/(chess|draughts|sudoku|crossword|nonogram|sto|words|code|five|klondike|spider)\/$/, '/'); if (!p.endsWith('/')) p += '/'; return location.origin + p; };
  function toasts(list) {
    if (!document.body) return; let box = document.getElementById('pga-toasts'); if (!box) { box = document.createElement('div'); box.id = 'pga-toasts'; document.body.appendChild(box); }
    if (list.length > 3) { const rest = list.length - 2; list = list.slice(0, 2).concat([{ id: 'more', icon: '🏅', title: 'Ещё достижений: ' + rest, desc: 'Нажмите, чтобы посмотреть все' }]); }          // не заваливаем экран, если достижений сразу много
    list.forEach((d, i) => setTimeout(() => {
      const t = document.createElement('div'); t.className = 'pga-toast'; t.dataset.id = d.id; t.innerHTML = `<span class="i">${d.icon}</span><div><small>Достижение получено</small><b>${esc(d.title)}</b><span>${esc(d.desc)}</span></div>`;
      t.onclick = () => { t.remove(); if (document.getElementById('pga-btn')) open(); else location.href = rootUrl() + '?achievements=1'; }; box.appendChild(t); setTimeout(() => t.remove(), 7000);
    }, i * 600));
  }
  function check() {
    const s = read(), fresh = [];
    for (let pass = 0; pass < 4; pass++) {                   // повторяем: одно достижение может открыть другое («Коллекционер»)
      let any = false;
      const X = stats(s); DEFS.forEach((d) => { if (!s.u[d.id] && d.prog(s.c, s.u, X) >= d.goal) { s.u[d.id] = Date.now(); fresh.push(d); any = true; } });
      if (!any) break;
    }
    if (fresh.length) { write(s); toasts(fresh); window.dispatchEvent(new CustomEvent('pga-unlocked', { detail: { ids: fresh.map((x) => x.id) } })); }
    return fresh.map((x) => x.id);
  }
  // Добавляет к счётчикам то, что игрок уже сделал раньше (по локальной статистике)
  function seed() {
    const s = read(), c = s.c; const max = (k, v) => { if (v > (c[k] || 0)) c[k] = v; };
    const J = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
    const sd = J('sudokuStats'), cw = J('crosswordStats'), ch = J('chessGameHistory'), dr = J('draughtsHistory'), jp = J('nonogramStats'), fv = J('fiveStats');
    if (fv) { max('fv', fv.played); max('fvwin', fv.wins); if (Array.isArray(fv.dist)) max('fv2', (fv.dist[0] || 0) + (fv.dist[1] || 0)); }
    if (jp && jp.solved) { max('jp', Object.values(jp.solved).reduce((a, b) => a + (b || 0), 0)); if (jp.daily) max('streak', jp.daily.streak || 0); }
    if (sd && sd.solved) { max('sd', Object.values(sd.solved).reduce((a, b) => a + (b || 0), 0)); max('sdx', sd.solved.expert || 0); if (sd.daily) max('streak', sd.daily.streak || 0); }
    if (cw && cw.solved) { max('cw', Object.values(cw.solved).reduce((a, b) => a + (b || 0), 0)); max('cwbig', (cw.solved.super || 0) + (cw.solved.mega || 0)); if (cw.weekly && cw.weekly.results) max('cwweek', Object.keys(cw.weekly.results).length); if (cw.daily) max('streak', cw.daily.streak || 0); }
    [['ch', ch], ['dr', dr]].forEach(([p, list]) => { if (!Array.isArray(list)) return; max(p + 'P', list.length); list.forEach((r) => { if (r.result === 'win') { max(p + 'W', list.filter((x) => x.result === 'win').length); if (r.opponent) max(p + 'On', list.filter((x) => x.result === 'win' && x.opponent).length); else if (r.level) max(p + 'Bot', r.level); } }); });
    [['ch', ch], ['dr', dr]].forEach(([p, list]) => { if (Array.isArray(list)) max(p + 'D', list.filter((r) => r.result === 'draw').length); });
    try { if (window.PGS && PGS.get().theme === 'dark') max('dark', 1); } catch (e) {} try { if (window.PGS && PGS.install && PGS.install.installed()) max('install', 1); } catch (e) {}
    max('done', (c.sd || 0) + (c.cw || 0) + (c.chP || 0) + (c.drP || 0) + (c.jp || 0) ? 1 : 0);
    // прошлые решённые задания дня уже были днями в игре: серия «дней подряд» не начинается с нуля
    [[sd, 4, 1], [cw, 8, 2], [jp, 16, 4], [J('wordsStats'), 64, 16], [J('codeStats'), 128, 32], [fv, 256, 64], [J('klondikeStats'), 512, 128], [J('spiderStats'), 1024, 256]].forEach(([st, gbit, qbit]) => { const res = st && st.daily && st.daily.results; if (res) Object.keys(res).forEach((k) => { if (/^\d{4}-\d{2}-\d{2}$/.test(k) && (st !== fv || res[k] > 0)) { const day = s.d[k] = s.d[k] || { g: 0, t: 0, n: 0, q: 0, w: 0 }; day.g |= gbit; day.q |= qbit | 8; } }); });
    if (Object.values(s.d).some((x) => { let n = 0; for (let b = (x.q | 0) & DAY_ANY; b; b &= b - 1) n++; return n >= 3; })) max('dailyset', 1);      // такой день уже был — награда не потеряется
    max('streak', dayRun(s)); write(s); return check();
  }
  // статистика или история пришла с другого устройства — пересчитываем то, что по ней считается
  let seedT = null; window.addEventListener('pgsync-applied', (e) => { if (/(Stats|History)$/.test((e.detail && e.detail.key) || '')) { clearTimeout(seedT); seedT = setTimeout(seed, 1500); } });
  const dayNum = () => { const t = new Date(); return t.getFullYear() * 10000 + (t.getMonth() + 1) * 100 + t.getDate(); };
  function dailySet(c) {          // задания дня решены в любых трёх играх из восьми за один день; неугаданное «Слово дня» не считается
    const J = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }, d = new Date(), tk = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    const has = (k) => { const o = J(k); return !!(o && o.daily && o.daily.results && (k === 'fiveStats' ? o.daily.results[tk] > 0 : o.daily.results[tk] != null)); };
    if (['sudokuStats', 'crosswordStats', 'nonogramStats', 'wordsStats', 'codeStats', 'fiveStats', 'klondikeStats', 'spiderStats'].filter(has).length >= 3 && dayNum() > (c.dailysetLast || 0)) { c.dailyset = (c.dailyset || 0) + 1; c.dailysetLast = dayNum(); }
  }
  // Записывает завершённую игру в «день активности»: какая игра, в какое время суток, выполнены ли задания дня
  function touchDay(s, game, d) {
    const gbit = { chess: 1, draughts: 2, sudoku: 4, crossword: 8, nonogram: 16, sto: 32, words: 64, code: 128, five: 256, klondike: 512, spider: 1024 }[game]; if (!gbit) return;
    const now = new Date(), k = keyOf(now), h = now.getHours(), tb = h < 5 ? 8 : h < 12 ? 1 : h < 18 ? 2 : 4;
    if (!s.d[k]) { const prev = Object.keys(s.d).sort().pop(); if (prev && dnum(k) - dnum(prev) >= 14) s.c.comeback = (s.c.comeback || 0) + 1; s.d[k] = { g: 0, t: 0, n: 0, q: 0, w: 0 }; }
    const day = s.d[k]; day.g |= gbit; day.t |= tb; day.n = (day.n | 0) + 1; day.q |= 8; if (d.daily && d.result !== 'loss') day.q |= DAY_BIT[game] || 0; if (d.result === 'win') day.w |= gbit;
  }
  function event(game, d) {
    d = d || {}; if (window.PGFx && (game === 'sto' ? d.bigWin : game === 'sudoku' || game === 'crossword' || game === 'nonogram' || d.result === 'win')) setTimeout(window.PGFx, 150); const s = read(), c = s.c; const inc = (k, n) => { c[k] = (c[k] || 0) + (n || 1); }, max = (k, v) => { c[k] = Math.max(c[k] || 0, v || 0); };
    if (game === 'sudoku' && d.kind) max('sdk_' + d.kind, 1);
    if (game === 'sudoku') { inc('sd'); if (d.diff === 'expert') inc('sdx'); if (!d.hints && !d.mistakes && (d.diff === 'hard' || d.diff === 'expert')) inc('sdclean'); if (d.diff === 'easy' && d.time < 180000) inc('sdfast'); if (d.diff === 'expert' && d.time < 900000) inc('sdfx'); if (!d.mistakes && d.diff !== 'easy') inc('sdnm'); }
    if (game === 'crossword' && d.mar) max('cwmar', 1); if (game === 'words' && d.def && !d.hints) max('wsdef', 1); if (game === 'code' && (d.level === 5 || d.level === 9) && !d.hints && !d.checks) max('kw0', 1);
    if (game === 'crossword') { inc('cw'); if (d.words >= 49) inc('cwbig'); if (d.words >= 100) inc('cwmega'); if (d.week) inc('cwweek'); if (d.level >= 5) inc('cwexp'); if (d.words >= 22 && !d.hints) inc('cwclean'); if (d.words >= 15 && d.time < 240000) inc('cwquick'); }
    if (game === 'nonogram') { inc('jp'); if (d.rows >= 50 && d.cols >= 50) inc('jpbig'); if (d.rows >= 100 && d.cols >= 100) inc('jphuge'); if (d.rows >= 20 && d.cols >= 20 && !d.hints) inc('jpclean'); if (d.rows <= 10 && d.cols <= 10 && d.time < 90000) inc('jpfast'); if (d.rows >= 30 && d.cols >= 30) inc('jpmid'); if (d.rows !== d.cols) inc('jprect'); if (d.level >= 1 && d.level <= 5) { inc('jpl' + d.level); if (d.level === 5 && d.rows >= 15 && d.cols >= 15) inc('jpx'); } }
    if (d.daily) dailySet(c);      // задание дня в любой игре
    if (game === 'chess' || game === 'draughts') {
      const p = game === 'chess' ? 'ch' : 'dr'; inc(p + 'P'); if (d.result === 'draw') inc(p + 'D');
      if (d.result === 'win') { inc(p + 'W'); if (d.online) inc(p + 'On'); else if (d.level) max(p + 'Bot', d.level); if (d.color === 'b') inc(p + 'Blk'); if (!d.online && d.level >= 3 && d.moves && d.moves <= (game === 'chess' ? 30 : 40)) inc(p + 'Mini'); }
      if (d.moves >= (game === 'chess' ? 120 : 100)) inc(p + 'Long');
    }
    if (game === 'sudoku' || game === 'crossword' || game === 'nonogram' || game === 'chess' || game === 'draughts' || game === 'sto' || game === 'words' || game === 'code' || game === 'five' || game === 'klondike' || game === 'spider') { const h = new Date().getHours(); if (h < 5) inc('night'); else if (h < 8) inc('early'); if (navigator.onLine === false) inc('offline'); }
    const completion = game === 'sudoku' || game === 'crossword' || game === 'nonogram' || game === 'chess' || game === 'draughts' || game === 'sto' || game === 'words' || game === 'code' || game === 'five' || game === 'klondike' || game === 'spider';
    if (completion) {
      inc('done');      // общий счётчик законченных игр — одинаково для всех одиннадцати игр
      touchDay(s, game, d); if (d.daily) { max('streak', d.streak); max('streak', dayRun(s)); } const now = new Date(), H = now.getHours(), M = now.getMinutes(), dd = now.getDate(), mm = now.getMonth() + 1, hhmm = String(H).padStart(2, '0') + String(M).padStart(2, '0');
      if (dd === 13 && now.getDay() === 5) inc('fri13'); if ((mm === 12 && dd === 31) || (mm === 1 && dd === 1)) inc('ny'); if (mm === 2 && dd === 29) inc('leap'); if (mm === 4 && dd === 1) inc('apr1'); if (dd === mm) inc('round');
      if (hhmm === hhmm.split('').reverse().join('')) inc('mirror'); if (hhmm === '1234' || hhmm === '0123' || hhmm === '2345') inc('seq'); if (hhmm === '0314' || hhmm === '1514') inc('pi'); if (H === 0 && M < 5) inc('midnight');
      if (game === 'chess') { if (d.result === 'win' && H < 5) inc('snightwin'); if (d.result && d.result !== 'win' && d.result !== 'draw' && d.moves && d.moves <= 4) inc('sresign'); }
      const clean = game === 'sudoku' ? !d.hints && !d.mistakes : (game === 'crossword' || game === 'nonogram') ? !d.hints : null;
      if (clean !== null) { let run = 0; try { run = +localStorage.getItem('pgCleanRun') || 0; } catch (e) {} run = clean ? run + 1 : 0; try { localStorage.setItem('pgCleanRun', String(run)); } catch (e) {} max('cleanBest', run); }
      if (game === 'nonogram') { const nm = String(d.name || '').split(' · ')[0]; if (nm && nm !== 'Картина' && s.p.indexOf(nm) < 0) s.p.push(nm); if (d.cat && s.p.indexOf('cat:' + d.cat) < 0) s.p.push('cat:' + d.cat); }
    }
    if (game === 'secret' && d.id === 'logo') inc('slogo');
    if (game === 'five') { if (d.daily && d.date) { c['fvd_' + d.date] = 1; const l = Object.keys(c).filter((k) => /^fvd_/.test(k)).sort(); l.slice(0, Math.max(0, l.length - 60)).forEach((k) => delete c[k]); } inc('fv'); if (d.result === 'win') { inc('fvwin'); if (d.tries <= 2) inc('fv2'); if (d.daily) max('fvstreak', d.streak || 1); } }      // «Пять букв»
    if ((game === 'klondike' || game === 'spider') && d.ch) max(game === 'spider' ? 'spch' : 'klch', 1);
    if (game === 'klondike') { inc('kl'); if (d.v === 3) inc('kl3'); if (d.time < 180000) inc('klfast'); if (!d.hints && !d.undo) inc('klclean'); if (d.daily) max('klstreak', d.streak || 1); }
    if (game === 'spider') { inc('sp'); if (d.v === 2) inc('sp2'); if (d.v === 4) inc('sp4'); if (d.moves <= 100) inc('spshort'); if (d.daily) max('spstreak', d.streak || 1); }
    if (game === 'code' && d.set) max('kwset', d.set);
    if (game === 'code') { inc('kw'); if (d.level >= 3) inc('kwhard'); if (d.level >= 2 && !d.hints && !d.checks) inc('kwclean'); if (d.daily) max('kwstreak', d.streak || 1); }
    if (game === 'words') { inc('ws'); if (d.level >= 4) inc('wsexp'); if (d.secret) inc('wssecret'); if (d.daily) max('wsstreak', d.streak || 1); if (d.mode === 'fil' && d.noList && d.level >= 2 && !d.hints) inc('wsnolist'); }
    if (game === 'sto') { inc('sto'); if (d.full) inc('stofull'); if (d.bigWin) inc('stobig'); }
    if (game === 'klondike' && d.tasks) max('ktask', d.tasks); if (game === 'endgame') { max('eg', d.total || 1); if (d.mate && d.clean) max('egmate', 1); }
    if (game === 'sudokuLearn') { max('sl', d.total || 1); if (d.all) max('slall', 1); }
    if (game === 'nonoColor') { max('cn', Math.max(1, d.total || 0)); if (d.clean && d.n > 18) max('cnx', 1); }
    if (game === 'opening' && d.clean) max('opclean', d.total || 1);
    if (game === 'puzzleRating') max('pzr', d.r);
    if (game === 'words' && d.set) max('fwset', d.set); if (game === 'sudoku' && d.set) max('sdset', d.set);
    if (game === 'draughtOpening' && d.clean) max('dop', d.total || 1); if (game === 'spider' && d.tasks) max('stask', d.tasks);
    if (game === 'draughtTask') { max('dz', Math.max(1, d.total || 0)); if (d.clean && d.level === 3) max('dzx', 1); }
    if (game === 'puzzle') { max('pz', Math.max(d.total || 0, 1)); max('pzrun', d.run); if (d.clean && d.level === 5) max('pzx', 1); if (d.daily) max('pzstreak', d.streak || 1); }      // шахматные задачи
    if (game === 'tutor') { inc('tutor'); if (d.id) max('tut_' + d.id, 1); }
    if (game === 'friend') inc('friend');
    if (game === 'challenge') inc('chal');
    if (game === 'rank') { inc('inboard'); if (d.pos && d.pos <= 10) inc('top10'); if (d.pos && d.pos <= 3) inc('podium'); if (d.pos === 1) inc('first1'); }
    write(s); return check();
  }
  // ---------- задания на сегодня: каждый день — три ежедневные головоломки из пяти (одни и те же у всех) и «любая игра» ----------
  const DAILIES = [[1, '🔢', 'Судоку дня', 'sudoku/', 'sudokuStats'], [2, '🔤', 'Кроссворд дня', 'crossword/', 'crosswordStats'], [4, '🧩', 'Картинка дня', 'nonogram/', 'nonogramStats'], [16, '🔍', 'Филворд дня', 'words/', 'wordsStats'], [32, '🔑', 'Ключворд дня', 'code/', 'codeStats']];
  const ROTATE_SINCE = '2026-10-30';        // до этого дня заданиями были судоку, кроссворд и картинка
  // все 10 сочетаний «три из пяти» идут по кругу, по одному на день: за любые 10 дней каждая головоломка — ровно 6 раз
  const COMBOS = [[0, 1, 3], [2, 3, 4], [0, 2, 4], [1, 2, 3], [0, 1, 4], [0, 2, 3], [1, 3, 4], [0, 3, 4], [1, 2, 4], [0, 1, 2]];
  function dailiesFor(k) {
    if (k < ROTATE_SINCE) return DAILIES.slice(0, 3);
    const day = Math.round(Date.UTC(+k.slice(0, 4), +k.slice(5, 7) - 1, +k.slice(8, 10)) / 86400000);
    return COMBOS[((day % 10) + 10) % 10].map((i) => DAILIES[i]);
  }
  const maskFor = (k) => dailiesFor(k).reduce((m, x) => m | x[0], 8);
  const questsFor = (k) => dailiesFor(k).map(([bit, ic, t, href]) => [bit, ic, t, href]).concat([[8, '🎯', 'Завершить любую игру', '']]);
  const QUESTS = questsFor(keyOf(new Date()));
  function questBits() {
    const s = read(), k = keyOf(new Date()), d = s.d[k] || { q: 0, n: 0 }; let q = d.q | 0;
    DAILIES.forEach(([bit, , , , key]) => { try { const o = JSON.parse(localStorage.getItem(key) || 'null'); if (o && o.daily && o.daily.results && o.daily.results[k] != null) q |= bit; } catch (e) {} });
    if ((d.n | 0) > 0 || (q & 55)) q |= 8; return q & maskFor(k);
  }
  const curStreak = (k) => { try { const o = JSON.parse(localStorage.getItem(k) || 'null'), d = o && o.daily; if (!d || !d.last) return 0; const today = keyOf(new Date()), y = keyOf(new Date(Date.now() - 86400000)); return d.last === today || d.last === y ? d.streak || 0 : 0; } catch (e) { return 0; } };
  function list() { const s = read(), X = stats(s); return DEFS.map((d) => ({ id: d.id, group: d.group, icon: d.icon, title: d.title, desc: d.desc, goal: d.goal, secret: d.secret, value: Math.min(d.goal, d.prog(s.c, s.u, X)), got: s.u[d.id] || 0 })); }
  // Разделы наград: значок, название, какие группы внутри
  const CATS = [['🏅', 'Общие', ['Общие']], ['🔥', 'Каждый день', ['Каждый день']], ['♞', 'Шахматы', ['Шахматы']], ['⛂', 'Шашки', ['Шашки']], ['🔢', 'Судоку', ['Судоку']], ['🔤', 'Кроссворды', ['Кроссворды']], ['🧩', 'Японские', ['Японские кроссворды']], ['💯', 'Сто к одному', ['Сто к одному']],
    ['🔍', 'Филворд', ['Филворд']], ['🔑', 'Ключворд', ['Ключворд']], ['🟩', 'Пять букв', ['Пять букв']], ['🃏', 'Косынка', ['Косынка']], ['🕷️', 'Паук', ['Паук']], ['💎', 'Мастерство', ['Мастерство', 'Коллекции']], ['📅', 'Особые дни', ['Особые дни']], ['❓', 'Секретные', ['Секретные']]];
  const pct = (x) => (x.got ? 100 : Math.min(99, Math.round(100 * x.value / x.goal)));
  function open() {
    if (document.getElementById('pga-ov')) return; const ov = document.createElement('div'); ov.className = 'pga-ov'; ov.id = 'pga-ov'; let tab = 'now', cat = -1, sel = null;
    const close = () => { ov.remove(); document.removeEventListener('keydown', onKey); window.removeEventListener('pgsync-applied', paint); };
    const onKey = (e) => { if (e.key !== 'Escape') return; if (cat >= 0) { cat = -1; paint(); } else close(); };
    const ring = (x) => { const hid = x.secret && !x.got; return `<div class="pga-ring${x.got ? ' on' : ''}" style="--p:${hid ? 0 : pct(x)}"><span>${hid ? '❓' : x.icon}</span></div>`; };
    const name = (x) => (x.secret && !x.got ? 'Секрет' : esc(x.title)), left = (x) => (x.got ? 'Получено ' + new Date(x.got).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }) : x.secret ? '' : x.goal > 1 ? x.value + ' из ' + x.goal : 'Ещё не получено');
    function now(items, got) {
      const X = stats(read()), rk = rankOf(got), q = questBits(), root = rootUrl(), qs = questsFor(keyOf(new Date())), done = pop(q), from = RANKS.filter((r) => got >= r[0]).pop()[0], toNext = rk.next ? Math.round(100 * (got - from) / (got + rk.next - from)) : 100;
      let near = items.filter((x) => !x.got && !x.secret && x.goal > 1 && x.value > 0).sort((a, b) => b.value / b.goal - a.value / a.goal).slice(0, 3); if (near.length < 3) near = near.concat(items.filter((x) => !x.got && !x.secret && x.group === 'Общие' && !near.includes(x)).slice(0, 3 - near.length));
      const last = items.filter((x) => x.got).sort((a, b) => b.got - a.got).slice(0, 3), row = (l) => `<div class="pga-near">${l.map((x) => `<button type="button" class="pga-n" data-go="${x.id}">${ring(x)}<span><b>${esc(x.title)}</b><small>${x.got ? new Date(x.got).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' }) : x.goal > 1 ? x.value + ' из ' + x.goal : esc(x.desc)}</small></span></button>`).join('')}</div>`;
      return `<div class="pga-rank"><div class="pga-ring on" style="--p:${toNext}"><span>${got}</span></div><div class="pga-rk"><b>${esc(rk.name)}</b><span>${rk.next ? `До звания «${esc(rk.nextName)}» ещё ${rk.next} ${PGPl(rk.next, 'награда', 'награды', 'наград')}` : 'Высшее звание!'}</span></div><div class="pga-fire"><b>${X.cur ? '🔥 ' : ''}${X.cur}</b>${PGPl(X.cur, 'день', 'дня', 'дней')} подряд</div></div>
        <div class="pga-h">Задания на сегодня<span>${done === qs.length ? 'Всё выполнено 🎉' : done + ' из ' + qs.length}</span></div>
        <div class="pga-qs">${qs.map(([bit, ic, t, href]) => { const ok = q & bit, tag = !ok && href ? 'a' : 'div'; return `<${tag} class="pga-q${ok ? ' ok' : ''}"${tag === 'a' ? ` href="${root}${href}"` : ''}><i>${ok ? '✓' : ic}</i>${esc(t)}</${tag}>`; }).join('')}</div>
        ${near.length ? '<div class="pga-h">Ближайшие награды</div>' + row(near) : ''}${last.length ? '<div class="pga-h">Последние полученные</div>' + row(last) : ''}`;
    }
    const inCat = (items, i) => items.filter((x) => CATS[i][2].includes(x.group));
    const cats = (items) => `<div class="pga-cats">${CATS.map(([ic, t], i) => { const l = inCat(items, i), g = l.filter((x) => x.got).length; return `<button type="button" class="pga-cat" data-c="${i}"><i>${ic}</i><b>${t}</b><small>${g} из ${l.length}</small><div class="pga-bar"><u style="width:${Math.round(100 * g / l.length)}%"></u></div></button>`; }).join('')}</div>`;
    function paint() {
      const items = list(), got = items.filter((x) => x.got).length, old = ov.querySelector('.pga-body'), keep = old && old.dataset.v === tab + cat ? old.scrollTop : 0; let body, info = '';
      if (tab === 'now') body = now(items, got); else if (cat < 0) body = cats(items);
      else {
        const l = inCat(items, cat), g = l.filter((x) => x.got).length, x = l.find((y) => y.id === sel) || l[0], hid = x.secret && !x.got; sel = x.id;
        body = `<div class="pga-ch"><button type="button" class="pga-back">← Все разделы</button><b>${CATS[cat][1]}</b><span>${g} из ${l.length}</span></div><div class="pga-grid">${l.map((y) => `<button type="button" class="pga-item${y.got ? ' on' : ''}${y.id === sel ? ' sel' : ''}" data-id="${y.id}">${ring(y)}${name(y)}</button>`).join('')}</div>`;
        info = `<div class="pga-info" aria-live="polite">${ring(x)}<div><b>${hid ? 'Секретная награда' : esc(x.title)}</b><p>${hid ? 'Как её получить — секрет. Исследуйте игру, и она найдёт вас' : esc(x.desc)}</p>${left(x) ? `<small>${left(x)}</small>` : ''}</div></div>`;
      }
      ov.innerHTML = `<div class="pga-panel" role="dialog" aria-modal="true" aria-label="Достижения"><div class="pga-top"><h3>Достижения</h3><button type="button" class="pga-x" aria-label="Закрыть">✕</button></div><div class="pga-tabs"><button type="button" data-t="now" class="${tab === 'now' ? 'on' : ''}">Обзор</button><button type="button" data-t="all" class="${tab === 'all' ? 'on' : ''}">Все награды, ${got} из ${items.length}</button></div><div class="pga-body" data-v="${tab + cat}">${body}</div>${info}</div>`;
      ov.querySelector('.pga-body').scrollTop = keep;
    }
    ov.addEventListener('click', (e) => {
      if (e.target === ov) return close(); const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
      if (b.classList.contains('pga-x')) return close(); if (b.classList.contains('pga-back')) { cat = -1; sel = null; } else if (d.t) { tab = d.t; cat = -1; sel = null; } else if (d.c) { cat = +d.c; sel = null; } else if (d.id) sel = d.id; else if (d.go) { const g = DEFS.find((x) => x.id === d.go).group; tab = 'all'; cat = CATS.findIndex((c) => c[2].includes(g)); sel = d.go; } else return;
      paint(); const s1 = ov.querySelector('.pga-item.sel'); if (d.go && s1) s1.scrollIntoView({ block: 'nearest' }); if (d.id && s1) s1.focus({ preventScroll: true });
    });
    document.addEventListener('keydown', onKey); window.addEventListener('pgsync-applied', paint); document.body.appendChild(ov); seed(); paint();
  }
  // значок «сколько заданий на сегодня осталось» на кнопке «Достижения» главной страницы
  function badge() { const b = document.getElementById('pga-btn'); if (!b) return; let i = b.querySelector('.pga-badge'); if (!i) { i = document.createElement('i'); i.className = 'pga-badge'; b.appendChild(i); } const left = questsFor(keyOf(new Date())).length - pop(questBits()); i.textContent = left > 0 ? String(left) : ''; i.style.display = left > 0 ? '' : 'none'; b.title = left > 0 ? 'Заданий на сегодня осталось: ' + left : 'Все задания на сегодня выполнены'; }
  window.PGA = { event, seed, check, list, open, defs: DEFS, curStreak, stats: () => stats(read()), questBits, rankOf, badge };
  let lastTheme = null;
  window.addEventListener('pgs-change', () => { try { if (!window.PGS) return; const th = PGS.get().theme, s = read(); let ch = false; if (lastTheme !== null && th !== lastTheme) { s.c.themeSw = (s.c.themeSw || 0) + 1; ch = true; } lastTheme = th; if (th === 'dark' && !(s.c.dark > 0)) { s.c.dark = 1; ch = true; } if (ch) { write(s); check(); } } catch (e) {} });
  const boot = () => { const b = document.getElementById('pga-btn'); if (b) b.onclick = open; try { if (window.PGS) lastTheme = PGS.get().theme; } catch (e) {} setTimeout(seed, 600);
    if (b) { badge(); window.addEventListener('pga-changed', badge); window.addEventListener('storage', badge); document.addEventListener('visibilitychange', () => { if (!document.hidden) badge(); }); const h1 = document.querySelector('header h1'); if (h1) { let n = 0, t = 0; h1.addEventListener('click', () => { const now = Date.now(); n = now - t < 1500 ? n + 1 : 1; t = now; if (n >= 7) { n = 0; event('secret', { id: 'logo' }); } }); } } if (b && /[?&]achievements=1/.test(location.search)) { try { history.replaceState(null, '', location.pathname); } catch (e) {} open(); } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
