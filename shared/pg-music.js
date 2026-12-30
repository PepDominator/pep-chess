// ============ Музыка Pep Games: своя композиция в каждом разделе (shared/music) ============
// Обычный проигрыватель браузера: запись начинает играть сразу, не дожидаясь полной загрузки, и сохраняется, чтобы потом играть без интернета.
(function () {
  if (window.PGMusic || !window.PGS) return;
  // Три коллекции. В каждой — по одной композиции на раздел сайта
  const SETS = {
    orig: ['Original Sessions', 'Мелодичный джаз-фьюжн', { hub: ['hub-main-street-groove.mp3', 'Main Street Groove'], chess: ['chess-knight-shift.mp3', 'Knight Shift'], draughts: ['draughts-double-jump.mp3', 'Double Jump'], sudoku: ['sudoku-nine-in-a-row.mp3', 'Nine in a Row'], crossword: ['crossword-across-down.mp3', 'Across & Down'], nonogram: ['nonogram-pixel-motion.mp3', 'Pixel Motion'], words: ['words-word-sprint.mp3', 'Word Sprint'], code: ['code-cipher-funk.mp3', 'Cipher Funk'], five: ['five-fifth-avenue.mp3', 'Fifth Avenue'], sto: ['sto-studio-rush.mp3', 'Studio Rush'], klondike: ['klondike-ace-high.mp3', 'Ace High'], spider: ['spider-eight-legs.mp3', 'Eight Legs'] }],
    night: ['Night Sessions', 'Спокойный вечерний джаз', { hub: ['night-hub-midnight-boulevard.mp3', 'Midnight Boulevard'], chess: ['night-chess-velvet-gambit.mp3', 'Velvet Gambit'], draughts: ['night-draughts-diagonal-dreams.mp3', 'Diagonal Dreams'], sudoku: ['night-sudoku-nine-at-midnight.mp3', 'Nine at Midnight'], crossword: ['night-crossword-between-the-lines.mp3', 'Between the Lines'], nonogram: ['night-nonogram-moonlight-pixels.mp3', 'Moonlight Pixels'], words: ['night-words-hidden-words.mp3', 'Hidden Words'], code: ['night-code-secret-code.mp3', 'Secret Code'], five: ['night-five-five-blue-notes.mp3', 'Five Blue Notes'], sto: ['night-sto-late-night-show.mp3', 'Late Night Show'], klondike: ['night-klondike-ace-after-dark.mp3', 'Ace After Dark'], spider: ['night-spider-midnight-web.mp3', 'Midnight Web'] }],
    funk: ['Funk Sessions', 'Энергичный джаз-фанк', { hub: ['funk-hub-downtown-express.mp3', 'Downtown Express'], chess: ['funk-chess-checkmate-shuffle.mp3', 'Checkmate Shuffle'], draughts: ['funk-draughts-double-jump-funk.mp3', 'Double Jump Funk'], sudoku: ['funk-sudoku-number-groove.mp3', 'Number Groove'], crossword: ['funk-crossword-crossword-jam.mp3', 'Crossword Jam'], nonogram: ['funk-nonogram-pixel-party.mp3', 'Pixel Party'], words: ['funk-words-letter-chase.mp3', 'Letter Chase'], code: ['funk-code-cipher-express.mp3', 'Cipher Express'], five: ['funk-five-five-steps-funk.mp3', 'Five Steps Funk'], sto: ['funk-sto-studio-fever.mp3', 'Studio Fever'], klondike: ['funk-klondike-lucky-shuffle.mp3', 'Lucky Shuffle'], spider: ['funk-spider-eight-legs-boogie.mp3', 'Eight Legs Boogie'] }]
  };
  const page = (location.pathname.match(/\/(chess|draughts|sudoku|crossword|nonogram|sto|words|code|five|klondike|spider)\//) || [, 'hub'])[1];
  const DIR = new URL('music/', document.currentScript ? document.currentScript.src : location.href).href, STORE = 'pep-music', CAP = 14, FADE = 3;      // FADE — секунды: конец трека плавно переходит в следующий; CAP — сколько композиций храним для игры без интернета
  const ALL = Object.keys(SETS).flatMap((k) => Object.keys(SETS[k][2]).map((g) => ({ f: SETS[k][2][g][0], t: SETS[k][2][g][1], set: k, g }))), GAMES = Object.keys(SETS.orig[2]);
  const pref = () => { const s = window.PGS.get(); return { set: SETS[s.musicSet] ? s.musicSet : 'all', mix: !!s.musicMix, fade: s.musicFade !== false }; };
  // Очередь. Все коллекции: три мелодии этого раздела по кругу, каждый день начинаем со следующей. Одна коллекция: сначала мелодия раздела, потом остальные. Случайный порядок — вперемешку, и он продолжается при переходе между играми
  let queue = [], qkey = '', cur = null; const POS = () => 'pgMus:' + (pref().mix ? 'mix' : page), ses = (k, v) => { try { if (v === undefined) return JSON.parse(sessionStorage.getItem(k) || 'null'); sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) {} return null; };
  function plan() {
    const o = pref(), k = o.set + o.mix; if (k === qkey) return false; qkey = k; const l = ALL.filter((x) => o.set === 'all' || x.set === o.set);
    if (o.mix) { const m = ses('pgMusMix'); if (m && m.k === k && Array.isArray(m.l) && m.l.length === l.length) queue = m.l.map((f) => l.find((x) => x.f === f)).filter(Boolean); else { queue = l.slice(); for (let i = queue.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [queue[i], queue[j]] = [queue[j], queue[i]]; } ses('pgMusMix', { k, l: queue.map((x) => x.f) }); } }
    else if (o.set === 'all') { const own = l.filter((x) => x.g === page), n = Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 864e5) % own.length; queue = own.slice(n).concat(own.slice(0, n)); }
    else { const n = GAMES.indexOf(page); queue = GAMES.slice(n).concat(GAMES.slice(0, n)).map((g) => l.find((x) => x.g === g)); }
    return true;
  }
  const web = (t) => DIR + (t || cur).f;
  plan(); { const s = ses(POS()); cur = (s && queue.find((x) => x.f === s.f)) || queue[0]; }
  // на iPhone громкостью управляют только кнопки телефона: ползунок прячем, трек повторяется без перехода
  const SOFT = (() => { try { const a = new Audio(); a.volume = 0.5; return Math.abs(a.volume - 0.5) < 0.01; } catch (e) { return false; } })();
  const isOn = () => !!window.PGS.get().music, want = () => isOn() && !document.hidden;
  let have = new Set();      // что сохранено для игры без интернета
  const volSet = () => { const v = Number(window.PGS.get().musicVol); return v >= 0 && v <= 1 ? v : 0.5; }, vol = () => Math.min(1, 1.15 * Math.pow(volSet(), 0.85));

  // phase: off — не играем, load — ждём звук, play — играет, wait — браузер ждёт нажатия, pause — остановили снаружи, fail — не вышло ни одним способом
  let phase = 'off', a = null, next = null, active = false, touched = false, refused = 0, way = 0, run = 0, seen = -1, got = 0, since = 0, begun = 0, fails = 0, retryT = null, saved = false, kept = null, ramp = null, code = '', soon = null;
  const go = (p) => { phase = p; paint(); };

  // Трек запускается точно так же, как если открыть файл в отдельной вкладке: прямая ссылка, громкость сразу обычная (с нулевой Chrome может не начать играть вовсе).
  // Нет звука 4 секунды и данные не идут — пробуем по-другому: way 0 — прямая ссылка, 1 — та же ссылка в обход памяти браузера, 2 — файл целиком
  function make(url) { const e = document.createElement('audio'); e.dataset.pgMusic = '1'; e.preload = 'auto'; e.style.display = 'none'; e.src = url; if (SOFT) e.volume = Math.max(0.02, vol()); (document.body || document.documentElement).appendChild(e); e.addEventListener('error', () => { if (e === a) other('E' + ((e.error || {}).code || 0)); }); return e; }
  function kill(e) { if (!e) return; e.dataset.dead = 1; e.pause(); e.remove(); }
  async function whole(reload) {      // файл целиком: сохранённая копия или загрузка
    if (!reload) try { const hit = await Promise.race([caches.open(STORE).then((c) => c.match(web())), new Promise((r) => setTimeout(r, 1500))]); if (hit) { const b = await hit.blob(); if (b.size > 100000) return b; } } catch (e) {}
    const r = await fetch(web() + '?x=' + Date.now(), { cache: 'no-store' }); if (!r.ok) throw new Error('нет файла'); return r.blob();
  }
  const heard = () => { const b = a.buffered; return b.length ? b.end(b.length - 1) : 0; };
  // без интернета берём другую сохранённую композицию: сначала из очереди, а если слушают все коллекции — любую
  let tried = new Set(); function stored() { const ok = (t) => t !== cur && have.has(web(t)) && !tried.has(t.f), n = queue.indexOf(cur); return queue.slice(n + 1).concat(queue.slice(0, n + 1)).find(ok) || (pref().set === 'all' ? ALL.find(ok) : null) || null; }
  async function play() {
    if (!active) return; if (!a && !kept && navigator.onLine === false) { const my = ++run; since = Date.now(); if (phase !== 'play') go('load'); await count(); if (my !== run || !active) return; if (!have.has(web())) { const t = stored(); if (t) become(t); } }
    const my = ++run; since = Date.now(); if (phase !== 'play') go('load');
    if (!a) {
      if (way === 2 || (navigator.onLine === false && !kept)) { const again = way === 2 && kept; whole(again).then((b) => { if (my !== run) return; kept = URL.createObjectURL(b); a = make(kept); begin(my); }, () => { if (my === run) other('нет файла'); }); return; }
      a = make(way === 1 ? web() + '?again=' + Date.now() : navigator.onLine === false && kept ? kept : web());
    }
    begin(my);
  }
  function begin(my) {
    const e = a; begun = Date.now(); since = Date.now(); seen = e.currentTime; got = -1; if (SOFT && !ramp) e.volume = Math.max(0.02, vol());
    e.play().then(() => { if (my !== run) return; if (!active) { e.pause(); return; } refused = 0; }, (x) => {
      if (my !== run || !active || e !== a) return; const n = x && x.name; if (n === 'NotAllowedError') { active = false; if (touched) refused++; go('wait'); } else if (n !== 'AbortError') other(n);
    });
  }
  function other(why) {      // этот способ не сработал — следующий
    if (!active) { if (a && a.error) { kill(a); a = null; } return; } code = way + ':' + why + (a ? ',r' + a.readyState + 'n' + a.networkState : ''); savePos(); kill(a); a = null; run++; clearNext();
    if (way < 2 && navigator.onLine !== false) { way++; if (phase === 'play') phase = 'load'; play(); return; }
    tried.add(cur.f); const t = stored(); if (t) { become(t); way = 2; if (phase === 'play') phase = 'load'; play(); return; }      // сеть не отвечает, но есть что сыграть с устройства
    tried.clear(); active = false; way = 0; go('fail'); clearTimeout(retryT); retryT = setTimeout(() => { if (want() && phase === 'fail') start(); }, [15000, 60000, 180000][Math.min(fails++, 2)]);
  }
  function start() { if (active) return; active = true; clearTimeout(retryT); play(); }
  function clearNext() { clearInterval(ramp); ramp = null; kill(next); next = null; kill(soon); soon = null; }
  function stop() { savePos(); clearTimeout(retryT); active = false; run++; clearNext(); if (a) a.pause(); go('off'); }
  function savePos() { if (a && a.currentTime > 1) ses(POS(), { f: cur.f, at: Math.floor(a.currentTime) }); }
  function back(e) { const s = ses(POS()), at = s && s.f === cur.f ? +s.at || 0 : 0; if (at > 1 && e.currentTime < 2 && e.duration > at + 10) e.currentTime = at; }      // вернулись в раздел — продолжаем с того же места; только когда трек уже зазвучал

  // копия для игры без интернета: сохраняем, когда музыка уже звучит, и только целый файл
  async function keep() {
    if (saved || (navigator.connection && navigator.connection.saveData)) return; saved = true;
    const url = web(); try {
      const c = await caches.open(STORE), hit = await c.match(url); if (hit) { const h = await hit.blob(); if (await fine(h)) { count(); return; } await c.delete(url); }
      const r = await fetch(url), len = r.headers.get('content-encoding') ? 0 : +r.headers.get('content-length') || 0; if (!r.ok) throw new Error('нет файла');
      const b = await r.blob(); if (!await fine(b) || (len && len !== b.size)) throw new Error('файл не целый');
      const own = new Set(ALL.map((t) => web(t))), l = []; for (const q of await c.keys()) if (own.has(q.url)) l.push(q); else await c.delete(q); while (l.length >= CAP) await c.delete(l.shift());      // храним последние: все 36 заняли бы полтораста мегабайт
      await c.put(url, new Response(b, { headers: { 'content-type': 'audio/mpeg' } })); count();
    } catch (e) { if (url === web()) saved = false; }
  }
  async function count() { try { have = new Set((await (await caches.open(STORE)).keys()).map((q) => q.url)); paint(); } catch (e) {} }
  async function wipe() { try { await caches.delete(STORE); } catch (e) {} saved = true; await count(); }
  async function fine(b) { const h = new Uint8Array(await b.slice(0, 3).arrayBuffer()); return b.size > 100000 && ((h[0] === 0x49 && h[1] === 0x44 && h[2] === 0x33) || (h[0] === 0xFF && (h[1] & 0xE0) === 0xE0)); }

  // следующая композиция; без интернета — только из сохранённых
  function after(n) { let t = cur; for (let i = 0; i < queue.length; i++) { t = queue[((queue.indexOf(t) + (n || 1)) % queue.length + queue.length) % queue.length]; if (navigator.onLine !== false || have.has(web(t))) return t; } return cur; }
  function become(t) { if (t === cur) return; cur = t; saved = false; way = 0; if (kept) { const k = kept; setTimeout(() => URL.revokeObjectURL(k), 5000); } kept = null; ses(POS(), { f: cur.f, at: 0 }); label(); }
  // выбрали другую композицию или коллекцию
  function jump(t) { touched = true; const on = active; run++; clearNext(); kill(a); a = null; const same = t === cur; become(t); if (same) ses(POS(), { f: cur.f, at: 0 }); if (phase === 'fail' || phase === 'pause') phase = 'off'; if (on) { phase = 'load'; play(); } else sync(); paint(); }
  // закончилась: играем следующую. На iPhone — тем же проигрывателем: новый браузер без нажатия не включит
  function advance() { const t = after(1); clearNext(); if (!SOFT && t !== cur && navigator.onLine !== false && a) { become(t); a.src = web(); seen = -1; run++; begin(run); paint(); return; } if (t === cur) { a.currentTime = 0; a.volume = SOFT ? vol() : 1; play(); return; } kill(a); a = null; run++; become(t); play(); paint(); }
  // конец композиции плавно переходит в начало следующей: второй проигрыватель начинает тихо, но не с нуля
  function turn() {
    const t = after(1); if (t !== cur && navigator.onLine === false) return;      // сохранённую композицию включим, когда закончится эта
    const e = a, n = next = soon && soon.dataset.f === t.f ? soon : make(t === cur ? e.currentSrc || e.src : web(t)), t0 = performance.now(), len = Math.max(0.3, e.duration - e.currentTime - 0.05) * 1000; if (soon && soon !== n) kill(soon); soon = null; n.volume = 0.05;
    n.play().then(() => {
      if (next !== n || !active) return; ramp = setInterval(() => { const x = Math.min(1, (performance.now() - t0) / len), v = vol(); n.volume = Math.max(0.05, Math.min(1, v * Math.sin(x * Math.PI / 2))); e.volume = Math.max(0, Math.min(1, v * Math.cos(x * Math.PI / 2))); if (x >= 1) { clearInterval(ramp); ramp = null; a = n; next = null; seen = -1; begun = since = Date.now(); kill(e); become(t); paint(); } }, 25);
    }, () => { kill(n); if (next === n) next = null; });
  }

  // четыре раза в секунду смотрим, что звучит на самом деле
  setInterval(() => {
    if (!active) return; if (!a) { if (Date.now() - since > 20000) other('долго'); return; }
    if (a.ended && !ramp) { advance(); return; }
    if (a.paused && phase === 'play' && !ramp) { active = false; go('pause'); return; }      // остановили снаружи: звонок, отключили наушники
    if (!a.paused && a.currentTime !== seen && a.currentTime > 0) { if (seen >= 0) { if (phase !== 'play') { go('play'); if (Date.now() - begun < 30000) back(a); } since = Date.now(); fails = 0; tried.clear(); if (Date.now() - begun > 6000) keep(); } seen = a.currentTime; }
    else {
      const h = heard(), slow = h > got && a.readyState < 3; if (slow) { got = h; since = Date.now(); }      // данные идут, просто медленно, — ждём
      if (phase === 'play' && Date.now() - since > 1000) go('load'); if (Date.now() - since > 4000) { other('тишина'); return; }
    }
    const left = a.duration - a.currentTime; if (SOFT && !next && !soon && left < 25 && navigator.onLine !== false) { const t = after(1); if (t !== cur) { soon = make(web(t)); soon.dataset.f = t.f; } }      // следующую начинаем загружать заранее
    if (SOFT && !next && pref().fade && left < FADE) turn();
  }, 250);

  // ---------- когда играть ----------
  function sync() { if (plan() && !queue.includes(cur)) { jump((() => { const s = ses(POS()); return (s && queue.find((x) => x.f === s.f)) || queue[0]; })()); return; } if (want()) { if (active) { if (a && SOFT && !ramp) a.volume = Math.max(0.02, vol()); } else if (phase !== 'fail' && phase !== 'pause') start(); } else if (phase !== 'off') stop(); paint(); }
  const tap = () => { touched = true; if (want() && !active && phase !== 'fail') start(); };
  ['mousedown', 'keydown', 'touchend', 'click'].forEach((ev) => window.addEventListener(ev, tap, { passive: true, capture: true }));
  document.addEventListener('visibilitychange', () => { if (!document.hidden && phase === 'pause') phase = 'off'; sync(); }); window.addEventListener('pagehide', savePos);
  window.addEventListener('pageshow', (e) => { if (e.persisted) { active = false; phase = 'off'; sync(); } });
  window.addEventListener('pgs-change', sync); window.addEventListener('storage', (e) => { if (e.key === 'pgSettings') sync(); });
  window.addEventListener('online', () => { fails = 0; if (active && a && kept && a.src === kept) return; if (phase === 'fail' && want()) start(); });
  function toggle() { touched = true; if (phase === 'fail' || phase === 'pause') phase = 'off'; window.PGS.set({ music: !isOn() }); }
  function label() { if (navigator.mediaSession) try { if (window.MediaMetadata) navigator.mediaSession.metadata = new MediaMetadata({ title: cur.t, artist: 'Pep Games', album: SETS[cur.set][0] }); } catch (e) {} }
  if (navigator.mediaSession) for (const [k, f] of [['pause', () => window.PGS.set({ music: false })], ['play', () => window.PGS.set({ music: true })], ['nexttrack', () => jump(after(1))], ['previoustrack', () => jump(after(-1))]]) try { navigator.mediaSession.setActionHandler(k, f); } catch (e) {} label(); count();
  // Пробуем сразу: если вы уже пользовались сайтом, браузер разрешит музыку без нажатия, а если нет — она начнётся с первого
  if (document.body) sync(); else document.addEventListener('DOMContentLoaded', sync);

  // ---------- надписи ----------
  const status = () => (!isOn() ? 'Три коллекции, в каждой игре свои мелодии' : phase === 'play' ? 'Играет «' + cur.t + '»' : phase === 'load' ? 'Загружаем «' + cur.t + '»…' : phase === 'pause' ? 'На паузе. Щёлкните в любом месте страницы, чтобы продолжить'
    : phase === 'fail' ? (navigator.onLine === false ? (pref().set === 'all' ? 'Нет интернета, а сохранённых мелодий пока нет' : 'Нет интернета, а в этой коллекции ничего не сохранено') : 'Сама не включилась. Нажмите ▶ (код ' + code + ')')
    : phase === 'wait' ? (refused > 1 ? 'Браузер запрещает звук на этом сайте. Разрешите его: значок слева от адреса → «Звук»' : 'Заиграет, как только вы щёлкнете в любом месте страницы') : 'Включаем…');
  const rowHtml = (on) => `<div class="pgm-row"><div class="pgm-tx"><b>🎵 Музыка</b><span></span></div>${on && SOFT ? `<input class="pgm-vol" type="range" min="5" max="100" value="${Math.round(volSet() * 100)}" aria-label="Громкость музыки">` : ''}<button type="button" class="pgm-btn${on ? ' on' : ''}" aria-pressed="${on}">${on ? 'Выключить' : 'Включить'}</button>${on ? '<button type="button" class="pgm-btn pgm-next" title="Следующая композиция" aria-label="Следующая композиция">⏭</button>' : ''}</div>`;
  let said = null;
  function paint() {
    const on = isOn(), now = status(); if (now !== said) { said = now; window.dispatchEvent(new Event('pgm-change')); }
    document.querySelectorAll('.pgm-host').forEach((h) => {
      if (h.dataset.on !== String(on)) { h.dataset.on = on; h.innerHTML = rowHtml(on); h.querySelector('.pgm-btn').onclick = toggle; const nx = h.querySelector('.pgm-next'); if (nx) nx.onclick = () => jump(after(1)); const r = h.querySelector('.pgm-vol'); if (r) r.oninput = () => window.PGS.set({ musicVol: r.value / 100 }); }
      const t = h.querySelector('.pgm-tx span'), v = h.querySelector('.pgm-vol'), n = String(Math.round(volSet() * 100)); if (t.textContent !== now) t.textContent = now; native(h.querySelector('.pgm-tx')); if (v && v.value !== n) v.value = n;
    });
    document.querySelectorAll('.pgm-panel').forEach(fillPanel);
  }
  // ---------- раздел «Музыка» в настройках ----------
  const mb = (n) => Math.round(n * 4.1);
  function panel(host) {
    if (!host) return; const o = pref(), sw = (k, on) => `<button type="button" role="switch" class="pg-sw${on ? ' on' : ''}" aria-checked="${on}" data-t="${k}" aria-label="${k === 'mix' ? 'Случайный порядок' : 'Плавный переход'}"></button>`; host.classList.add('pgm-panel'); host.dataset.k = '';
    host.innerHTML = `<div class="now"><button type="button" data-n="-1" aria-label="Предыдущая композиция">⏮</button><div><b></b><small></small></div><button type="button" data-n="1" aria-label="Следующая композиция">⏭</button></div><div class="sets" role="group" aria-label="Музыкальная коллекция">${[['all', 'Все коллекции', 'Разная музыка каждый день']].concat(Object.keys(SETS).map((k) => [k, SETS[k][0], SETS[k][1]])).map(([k, t, d]) => `<button type="button" data-s="${k}">${t}<small>${d}</small></button>`).join('')}</div><div class="pg-row"><div><b>Случайный порядок</b><span class="d">Композиции выбранной коллекции вперемешку</span></div>${sw('mix', o.mix)}</div>${SOFT ? `<div class="pg-row"><div><b>Плавный переход</b><span class="d">Одна мелодия мягко сменяет другую</span></div>${sw('fade', o.fade)}</div>` : ''}<div class="pg-row"><div><b>Без интернета</b><span class="d kept"></span></div><button type="button" class="wipe">Очистить</button></div>`;
    host.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.n) jump(after(+b.dataset.n)); else if (b.dataset.s) window.PGS.set({ musicSet: b.dataset.s }); else if (b.dataset.t === 'mix') window.PGS.set({ musicMix: !pref().mix }); else if (b.dataset.t === 'fade') window.PGS.set({ musicFade: !pref().fade }); else if (b.classList.contains('wipe')) wipe(); }; fillPanel(host);
  }
  function fillPanel(h) {
    const o = pref(), k = [cur.f, phase, o.set, o.mix, o.fade, have.size].join(); if (h.dataset.k === k) return; h.dataset.k = k; h.querySelector('.now b').textContent = cur.t; h.querySelector('.now small').textContent = SETS[cur.set][0]; h.querySelectorAll('[data-s]').forEach((b) => { const on = b.dataset.s === o.set; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    for (const t of ['mix', 'fade']) { const b = h.querySelector(`[data-t="${t}"]`); if (b) { b.classList.toggle('on', o[t]); b.setAttribute('aria-checked', o[t]); } } const n = have.size; h.querySelector('.kept').textContent = n ? `Сохранено: ${n} ${window.PGPl ? PGPl(n, 'композиция', 'композиции', 'композиций') : 'композиций'}, около ${mb(n)} МБ. Хранятся последние ${CAP}` : 'Послушанное сохраняется, чтобы играть без сети'; h.querySelector('.wipe').disabled = !n;
  }
  // последнее средство: обычный плеер самого браузера — такой же, как при открытии файла
  function native(box) { if (!box) return; let n = box.querySelector('audio'); if (phase !== 'fail' || navigator.onLine === false) { if (n && n.paused) n.remove(); return; } if (!n) { n = document.createElement('audio'); n.dataset.pgMusic = '1'; n.controls = true; n.loop = true; n.preload = 'none'; n.src = web(); n.style.cssText = 'display:block;width:100%;max-width:300px;height:40px;margin-top:8px'; n.addEventListener('play', () => { clearTimeout(retryT); }); box.appendChild(n); } }
  function mount(host) { if (!host) return; host.classList.add('pgm-host'); paint(); }
  const st = document.createElement('style'); st.textContent = '.pgm-row { display:flex; align-items:center; gap:10px; border:1px solid var(--k-line); background:var(--k-surf); padding:10px 12px; margin:12px 0 0; font-size:13.5px; } .pgm-tx { flex:1 1 auto; min-width:0; } .pgm-row b { display:block; } .pgm-row span { color:var(--k-mu); font-size:12.5px; } .pgm-vol { flex:0 1 96px; min-width:54px; height:24px; accent-color:var(--k-acc); cursor:pointer; } .pgm-btn { border:1px solid var(--k-line); background:var(--k-panel); padding:7px 12px; font:700 13px inherit; font-family:inherit; cursor:pointer; color:var(--k-tx); white-space:nowrap; } .pgm-btn.on { background:var(--k-acc); color:#fff; border-color:var(--k-acc); } .pgm-next { padding:7px 10px; } .pgm-panel .now { display:flex; align-items:center; gap:10px; padding:12px 24px; border-bottom:1px solid var(--k-line); } .pgm-panel .now > div { flex:1; min-width:0; text-align:center; } .pgm-panel .now b, .pgm-panel small { display:block; } .pgm-panel small { font-size:12.5px; font-weight:400; color:var(--k-mu); margin-top:2px; line-height:1.35; } .pgm-panel .now button, .pgm-panel .wipe { min-width:46px; min-height:42px; border:1px solid var(--k-line); border-radius:10px; background:var(--k-surf); color:var(--k-tx); font:600 14px inherit; font-family:inherit; cursor:pointer; flex-shrink:0; } .pgm-panel .wipe { padding:0 14px; } .pgm-panel .wipe:disabled { opacity:.45; cursor:default; } .pgm-panel .sets { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:8px; padding:14px 24px; border-bottom:1px solid var(--k-line); } .pgm-panel .sets button { border:1px solid var(--k-line); border-radius:12px; background:var(--k-surf); color:var(--k-tx); padding:10px 12px; font:600 14px inherit; font-family:inherit; text-align:left; cursor:pointer; } .pgm-panel .sets button.on { background:var(--k-acc); border-color:var(--k-acc); color:#fff; } .pgm-panel .sets button.on small { color:#fff; opacity:.9; }'; (document.head || document.documentElement).appendChild(st);
  const auto = () => { const s = document.getElementById('sync-row'); if (s && !document.getElementById('pgm-auto')) { const h = document.createElement('div'); h.id = 'pgm-auto'; s.parentNode.insertBefore(h, s); mount(h); } document.querySelectorAll('[data-pgm]').forEach(mount); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', auto); else auto();
  window.PGMusic = { supported: true, start, stop, toggle, mount, soft: SOFT, style: page, get track() { return cur.t; }, get file() { return cur.f; }, panel, jump, SETS, ALL, next: () => jump(after(1)), prev: () => jump(after(-1)), native, get playing() { return phase === 'play'; }, get state() { return phase; }, get status() { return status(); }, _: { get queue() { return queue; }, get have() { return have; }, wipe, get soon() { return soon; }, get a() { return a; }, get next() { return next; }, get way() { return way; }, get code() { return code; } } };
})();
