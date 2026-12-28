// ============ Музыка Pep Games: своя композиция в каждом разделе (shared/music) ============
// Обычный проигрыватель браузера: запись начинает играть сразу, не дожидаясь полной загрузки, и сохраняется, чтобы потом играть без интернета.
(function () {
  if (window.PGMusic || !window.PGS) return;
  const FILES = {
    hub: ['hub-main-street-groove.mp3', 'Main Street Groove'],
    chess: ['chess-knight-shift.mp3', 'Knight Shift'],
    draughts: ['draughts-double-jump.mp3', 'Double Jump'],
    sudoku: ['sudoku-nine-in-a-row.mp3', 'Nine in a Row'],
    crossword: ['crossword-across-down.mp3', 'Across & Down'],
    nonogram: ['nonogram-pixel-motion.mp3', 'Pixel Motion'],
    words: ['words-word-sprint.mp3', 'Word Sprint'],
    code: ['code-cipher-funk.mp3', 'Cipher Funk'],
    five: ['five-fifth-avenue.mp3', 'Fifth Avenue'],
    sto: ['sto-studio-rush.mp3', 'Studio Rush'],
    klondike: ['klondike-ace-high.mp3', 'Ace High'],
    spider: ['spider-eight-legs.mp3', 'Eight Legs']
  };
  const page = (location.pathname.match(/\/(chess|draughts|sudoku|crossword|nonogram|sto|words|code|five|klondike|spider)\//) || [, 'hub'])[1], NAME = FILES[page][1];
  const DIR = new URL('music/', document.currentScript ? document.currentScript.src : location.href).href, WEB = DIR + FILES[page][0], STORE = 'pep-music', POS = 'pgMus:' + page, FADE = 3;      // FADE — секунды: конец трека плавно переходит в начало
  // на iPhone громкостью управляют только кнопки телефона: ползунок прячем, трек повторяется без перехода
  const SOFT = (() => { try { const a = new Audio(); a.volume = 0.5; return Math.abs(a.volume - 0.5) < 0.01; } catch (e) { return false; } })();
  const isOn = () => !!window.PGS.get().music, want = () => isOn() && !document.hidden;
  const volSet = () => { const v = Number(window.PGS.get().musicVol); return v >= 0 && v <= 1 ? v : 0.5; }, vol = () => Math.min(1, 1.15 * Math.pow(volSet(), 0.85));

  // phase: off — не играем, load — ждём звук, play — играет, wait — браузер ждёт нажатия, pause — остановили снаружи, fail — не вышло ни одним способом
  let phase = 'off', a = null, next = null, active = false, touched = false, refused = 0, way = 0, run = 0, seen = -1, got = 0, since = 0, begun = 0, fails = 0, retryT = null, saved = false, kept = null, ramp = null, code = '';
  const go = (p) => { phase = p; paint(); };

  // Трек запускается точно так же, как если открыть файл в отдельной вкладке: прямая ссылка, громкость сразу обычная (с нулевой Chrome может не начать играть вовсе).
  // Нет звука 4 секунды и данные не идут — пробуем по-другому: way 0 — прямая ссылка, 1 — та же ссылка в обход памяти браузера, 2 — файл целиком
  function make(url) { const e = document.createElement('audio'); e.dataset.pgMusic = '1'; e.preload = 'auto'; e.loop = !SOFT; e.style.display = 'none'; e.src = url; if (SOFT) e.volume = Math.max(0.02, vol()); (document.body || document.documentElement).appendChild(e); e.addEventListener('error', () => { if (e === a) other('E' + ((e.error || {}).code || 0)); }); return e; }
  function kill(e) { if (!e) return; e.dataset.dead = 1; e.pause(); e.remove(); }
  async function whole(reload) {      // файл целиком: сохранённая копия или загрузка
    if (!reload) try { const hit = await Promise.race([caches.open(STORE).then((c) => c.match(WEB)), new Promise((r) => setTimeout(r, 1500))]); if (hit) { const b = await hit.blob(); if (b.size > 100000) return b; } } catch (e) {}
    const r = await fetch(WEB + '?x=' + Date.now(), { cache: 'no-store' }); if (!r.ok) throw new Error('нет файла'); return r.blob();
  }
  const heard = () => { const b = a.buffered; return b.length ? b.end(b.length - 1) : 0; };
  function play() {
    if (!active) return; const my = ++run; since = Date.now(); if (phase !== 'play') go('load');
    if (!a) {
      if (way === 2 || (navigator.onLine === false && !kept)) { const again = way === 2 && kept; whole(again).then((b) => { if (my !== run) return; kept = URL.createObjectURL(b); a = make(kept); begin(my); }, () => { if (my === run) other('нет файла'); }); return; }
      a = make(way === 1 ? WEB + '?again=' + Date.now() : navigator.onLine === false && kept ? kept : WEB);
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
    active = false; way = 0; go('fail'); clearTimeout(retryT); retryT = setTimeout(() => { if (want() && phase === 'fail') start(); }, [15000, 60000, 180000][Math.min(fails++, 2)]);
  }
  function start() { if (active) return; active = true; clearTimeout(retryT); play(); }
  function clearNext() { clearInterval(ramp); ramp = null; kill(next); next = null; }
  function stop() { savePos(); clearTimeout(retryT); active = false; run++; clearNext(); if (a) a.pause(); go('off'); }
  function savePos() { if (a && a.currentTime > 1) try { sessionStorage.setItem(POS, String(Math.floor(a.currentTime))); } catch (e) {} }
  function back(e) { let at = 0; try { at = +sessionStorage.getItem(POS) || 0; } catch (x) {} if (at > 1 && e.currentTime < 2 && e.duration > at + 10) e.currentTime = at; }      // вернулись в раздел — продолжаем с того же места; только когда трек уже зазвучал

  // копия для игры без интернета: сохраняем, когда музыка уже звучит, и только целый файл
  async function keep() {
    if (saved || (navigator.connection && navigator.connection.saveData)) return; saved = true;
    try {
      const c = await caches.open(STORE), hit = await c.match(WEB); if (hit) { const h = await hit.blob(); if (await fine(h)) return; await c.delete(WEB); }
      const r = await fetch(WEB), len = r.headers.get('content-encoding') ? 0 : +r.headers.get('content-length') || 0; if (!r.ok) throw new Error('нет файла');
      const b = await r.blob(); if (!await fine(b) || (len && len !== b.size)) throw new Error('файл не целый');
      const own = new Set(Object.values(FILES).map((f) => DIR + f[0])); for (const q of await c.keys()) if (!own.has(q.url)) await c.delete(q);
      await c.put(WEB, new Response(b, { headers: { 'content-type': 'audio/mpeg' } }));
    } catch (e) { saved = false; }
  }
  async function fine(b) { const h = new Uint8Array(await b.slice(0, 3).arrayBuffer()); return b.size > 100000 && ((h[0] === 0x49 && h[1] === 0x44 && h[2] === 0x33) || (h[0] === 0xFF && (h[1] & 0xE0) === 0xE0)); }

  // конец трека плавно переходит в начало: второй проигрыватель начинает тихо, но не с нуля
  function turn() {
    const e = a, n = next = make(e.currentSrc || e.src), t0 = performance.now(), len = Math.max(0.3, e.duration - e.currentTime - 0.05) * 1000; n.volume = 0.05;
    n.play().then(() => {
      if (next !== n || !active) return; ramp = setInterval(() => { const x = Math.min(1, (performance.now() - t0) / len), v = vol(); n.volume = Math.max(0.05, Math.min(1, v * Math.sin(x * Math.PI / 2))); e.volume = Math.max(0, Math.min(1, v * Math.cos(x * Math.PI / 2))); if (x >= 1) { clearInterval(ramp); ramp = null; a = n; next = null; seen = -1; since = Date.now(); kill(e); } }, 25);
    }, () => { kill(n); if (next === n) next = null; });
  }

  // четыре раза в секунду смотрим, что звучит на самом деле
  setInterval(() => {
    if (!active) return; if (!a) { if (Date.now() - since > 20000) other('долго'); return; }
    if (a.ended) { clearNext(); a.currentTime = 0; a.volume = SOFT ? vol() : 1; play(); return; }
    if (a.paused && phase === 'play' && !ramp) { active = false; go('pause'); return; }      // остановили снаружи: звонок, отключили наушники
    if (!a.paused && a.currentTime !== seen && a.currentTime > 0) { if (seen >= 0) { if (phase !== 'play') { go('play'); if (Date.now() - begun < 30000) back(a); } since = Date.now(); fails = 0; if (Date.now() - begun > 6000) keep(); } seen = a.currentTime; }
    else {
      const h = heard(), slow = h > got && a.readyState < 3; if (slow) { got = h; since = Date.now(); }      // данные идут, просто медленно, — ждём
      if (phase === 'play' && Date.now() - since > 1000) go('load'); if (Date.now() - since > 4000) { other('тишина'); return; }
    }
    if (SOFT && !next && a.duration - a.currentTime < FADE) turn();
  }, 250);

  // ---------- когда играть ----------
  function sync() { if (want()) { if (active) { if (a && SOFT && !ramp) a.volume = Math.max(0.02, vol()); } else if (phase !== 'fail' && phase !== 'pause') start(); } else if (phase !== 'off') stop(); paint(); }
  const tap = () => { touched = true; if (want() && !active && phase !== 'fail') start(); };
  ['mousedown', 'keydown', 'touchend', 'click'].forEach((ev) => window.addEventListener(ev, tap, { passive: true, capture: true }));
  document.addEventListener('visibilitychange', () => { if (!document.hidden && phase === 'pause') phase = 'off'; sync(); }); window.addEventListener('pagehide', savePos);
  window.addEventListener('pageshow', (e) => { if (e.persisted) { active = false; phase = 'off'; sync(); } });
  window.addEventListener('pgs-change', sync); window.addEventListener('storage', (e) => { if (e.key === 'pgSettings') sync(); });
  window.addEventListener('online', () => { fails = 0; if (active && a && kept && a.src === kept) return; if (phase === 'fail' && want()) start(); });
  function toggle() { touched = true; if (phase === 'fail' || phase === 'pause') phase = 'off'; window.PGS.set({ music: !isOn() }); }
  if (navigator.mediaSession) try { if (window.MediaMetadata) navigator.mediaSession.metadata = new MediaMetadata({ title: NAME, artist: 'Pep Games' }); navigator.mediaSession.setActionHandler('pause', () => window.PGS.set({ music: false })); navigator.mediaSession.setActionHandler('play', () => window.PGS.set({ music: true })); } catch (e) {}
  // Пробуем сразу: если вы уже пользовались сайтом, браузер разрешит музыку без нажатия, а если нет — она начнётся с первого
  if (document.body) sync(); else document.addEventListener('DOMContentLoaded', sync);

  // ---------- надписи ----------
  const status = () => (!isOn() ? 'Своя мелодия в каждой игре' : phase === 'play' ? 'Играет «' + NAME + '»' : phase === 'load' ? 'Загружаем «' + NAME + '»…' : phase === 'pause' ? 'На паузе. Щёлкните в любом месте страницы, чтобы продолжить'
    : phase === 'fail' ? (navigator.onLine === false ? 'Нет интернета, а эта мелодия ещё не сохранена' : 'Сама не включилась. Нажмите ▶ (код ' + code + ')')
    : phase === 'wait' ? (refused > 1 ? 'Браузер запрещает звук на этом сайте. Разрешите его: значок слева от адреса → «Звук»' : 'Заиграет, как только вы щёлкнете в любом месте страницы') : 'Включаем…');
  const rowHtml = (on) => `<div class="pgm-row"><div class="pgm-tx"><b>🎵 Музыка</b><span></span></div>${on && SOFT ? `<input class="pgm-vol" type="range" min="5" max="100" value="${Math.round(volSet() * 100)}" aria-label="Громкость музыки">` : ''}<button type="button" class="pgm-btn${on ? ' on' : ''}" aria-pressed="${on}">${on ? 'Выключить' : 'Включить'}</button></div>`;
  let said = null;
  function paint() {
    const on = isOn(), now = status(); if (now !== said) { said = now; window.dispatchEvent(new Event('pgm-change')); }
    document.querySelectorAll('.pgm-host').forEach((h) => {
      if (h.dataset.on !== String(on)) { h.dataset.on = on; h.innerHTML = rowHtml(on); h.querySelector('.pgm-btn').onclick = toggle; const r = h.querySelector('.pgm-vol'); if (r) r.oninput = () => window.PGS.set({ musicVol: r.value / 100 }); }
      const t = h.querySelector('.pgm-tx span'), v = h.querySelector('.pgm-vol'), n = String(Math.round(volSet() * 100)); if (t.textContent !== now) t.textContent = now; native(h.querySelector('.pgm-tx')); if (v && v.value !== n) v.value = n;
    });
  }
  // последнее средство: обычный плеер самого браузера — такой же, как при открытии файла
  function native(box) { if (!box) return; let n = box.querySelector('audio'); if (phase !== 'fail' || navigator.onLine === false) { if (n && n.paused) n.remove(); return; } if (!n) { n = document.createElement('audio'); n.dataset.pgMusic = '1'; n.controls = true; n.loop = true; n.preload = 'none'; n.src = WEB; n.style.cssText = 'display:block;width:100%;max-width:300px;height:40px;margin-top:8px'; n.addEventListener('play', () => { clearTimeout(retryT); }); box.appendChild(n); } }
  function mount(host) { if (!host) return; host.classList.add('pgm-host'); paint(); }
  const st = document.createElement('style'); st.textContent = '.pgm-row { display:flex; align-items:center; gap:10px; border:1px solid var(--k-line); background:var(--k-surf); padding:10px 12px; margin:12px 0 0; font-size:13.5px; } .pgm-tx { flex:1 1 auto; min-width:0; } .pgm-row b { display:block; } .pgm-row span { color:var(--k-mu); font-size:12.5px; } .pgm-vol { flex:0 1 96px; min-width:54px; height:24px; accent-color:var(--k-acc); cursor:pointer; } .pgm-btn { border:1px solid var(--k-line); background:var(--k-panel); padding:7px 12px; font:700 13px inherit; font-family:inherit; cursor:pointer; color:var(--k-tx); white-space:nowrap; } .pgm-btn.on { background:var(--k-acc); color:#fff; border-color:var(--k-acc); }'; (document.head || document.documentElement).appendChild(st);
  const auto = () => { const s = document.getElementById('sync-row'); if (s && !document.getElementById('pgm-auto')) { const h = document.createElement('div'); h.id = 'pgm-auto'; s.parentNode.insertBefore(h, s); mount(h); } document.querySelectorAll('[data-pgm]').forEach(mount); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', auto); else auto();
  window.PGMusic = { supported: true, start, stop, toggle, mount, soft: SOFT, style: page, track: NAME, native, get playing() { return phase === 'play'; }, get state() { return phase; }, get status() { return status(); }, _: { FILES, get a() { return a; }, get next() { return next; }, get way() { return way; }, get code() { return code; } } };
})();
