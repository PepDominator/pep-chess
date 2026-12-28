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

  // phase: off — не играем, load — ждём запись, play — играет, wait — браузер ждёт нажатия, pause — остановили снаружи, fail — запись не открылась
  let phase = 'off', els = null, cur = 0, src = WEB, blob = null, active = false, touched = false, refused = 0, retryT = null, fails = 0, seen = -1, playedAt = 0, saved = false, run = 0;
  const go = (p) => { phase = p; paint(); };

  // ---------- громкость: общая и для перехода ----------
  const lv = [1, 0]; let master = 0, goal = 0, speed = 3, cross = null, fader = null, last = 0;
  function put() { if (SOFT && els) els.forEach((e, i) => { const v = Math.max(0, Math.min(1, master * lv[i])); if (Math.abs(e.volume - v) > 0.0005) e.volume = v; }); }
  function fade() {
    const now = performance.now(), dt = (now - last) / 1000; last = now; master = goal > master ? Math.min(goal, master + speed * dt) : Math.max(goal, master - speed * dt);
    if (cross) { const x = Math.min(1, (now - cross.t) / cross.len); lv[cross.to] = Math.sin(x * Math.PI / 2); lv[1 - cross.to] = Math.cos(x * Math.PI / 2); if (x >= 1) { lv[1 - cross.to] = 0; els[1 - cross.to].pause(); cross = null; } }
    put(); if (!cross && master === goal) { clearInterval(fader); fader = null; if (!goal && !active) els.forEach((e) => e.pause()); }
  }
  function glide(to, perSec) { goal = to; speed = perSec; if (!fader) { last = performance.now(); fader = setInterval(fade, 25); } }

  // ---------- запись ----------
  // сохранённая копия готовится заранее, ещё до нажатия
  const prep = (async () => { try { const c = await caches.open(STORE), hit = await c.match(WEB); if (hit) { const b = await hit.blob(); if (b.size > 100000) { blob = src = URL.createObjectURL(b); saved = true; } else await c.delete(WEB); } } catch (e) {} })();
  // копия для игры без интернета: сохраняем, когда музыка уже звучит, и только целый файл
  async function keep() {
    if (saved || (navigator.connection && navigator.connection.saveData)) return; saved = true;
    try {
      const r = await fetch(WEB), len = r.headers.get('content-encoding') ? 0 : +r.headers.get('content-length') || 0; if (!r.ok) throw new Error('нет файла');
      const b = await r.blob(), h = new Uint8Array(await b.slice(0, 3).arrayBuffer()), mp3 = (h[0] === 0x49 && h[1] === 0x44 && h[2] === 0x33) || (h[0] === 0xFF && (h[1] & 0xE0) === 0xE0);
      if (!mp3 || b.size < 100000 || (len && len !== b.size)) throw new Error('файл не целый');
      const c = await caches.open(STORE), own = new Set(Object.values(FILES).map((f) => DIR + f[0])); for (const q of await c.keys()) if (!own.has(q.url)) await c.delete(q);
      await c.put(WEB, new Response(b, { headers: { 'content-type': 'audio/mpeg' } }));
    } catch (e) { saved = false; }
  }
  function make() {
    els = [0, 1].map((i) => { const e = new Audio(); e.preload = i ? 'none' : 'auto'; e.loop = !SOFT; e.addEventListener('error', () => { if (e === els[cur] && e.getAttribute('src')) broken(); }); return e; });
    put();
  }
  function broken() {
    if (!active) return; seen = -1;
    if (src === blob && blob) { src = WEB; blob = null; saved = false; caches.open(STORE).then((c) => c.delete(WEB)).catch(() => {}); els.forEach((e) => { e.removeAttribute('src'); }); play(); return; }      // сохранённая копия испорчена — играем с сайта
    active = false; run++; els.forEach((e) => e.removeAttribute('src')); go('fail'); clearTimeout(retryT); retryT = setTimeout(() => { if (want()) start(); }, [5000, 20000, 60000][Math.min(fails++, 2)]);
  }
  function play() {
    const e = els[cur], my = ++run; if (!e.getAttribute('src')) {
      e.src = src; let at = 0; try { at = +sessionStorage.getItem(POS) || 0; } catch (x) {}
      if (at > 1) e.addEventListener('loadedmetadata', () => { if (e.duration > at + 10) e.currentTime = at; }, { once: true });      // вернулись в раздел — продолжаем с того же места
    }
    if (phase !== 'play') go('load');
    e.play().then(() => { if (my !== run) return; if (!active) { e.pause(); return; } refused = 0; glide(vol(), 3); }, (x) => {
      if (my !== run || !active) return; const n = x && x.name; if (n === 'NotAllowedError') { active = false; if (touched) refused++; go('wait'); } else if (n === 'AbortError') setTimeout(() => { if (my === run && active) play(); }, 200); else broken();
    });
  }
  function start() { if (active) return; if (!els) make(); active = true; clearTimeout(retryT); play(); }
  function stop() { savePos(); if (cross) { cross = null; lv[cur] = 1; lv[1 - cur] = 0; els[1 - cur].pause(); } clearTimeout(retryT); active = false; run++; if (els) { if (document.hidden) { goal = master = 0; put(); els.forEach((e) => e.pause()); } else glide(0, 4); } go('off'); }
  function savePos() { if (els && els[cur].currentTime > 1) try { sessionStorage.setItem(POS, String(Math.floor(els[cur].currentTime))); } catch (e) {} }

  // раз в четверть секунды смотрим, что звучит на самом деле
  setInterval(() => {
    if (!active || !els) return; const e = els[cur];
    if (e.paused && !e.ended && !cross && phase === 'play') { active = false; go('pause'); return; }      // остановили снаружи: звонок, отключили наушники
    if (e.currentTime !== seen) { if (seen >= 0 && !e.paused) { playedAt = playedAt || Date.now(); fails = 0; if (phase !== 'play') go('play'); if (Date.now() - playedAt > 4000) keep(); } seen = e.currentTime; }
    else if (phase === 'play' && e.readyState < 3) go('load');      // связь прервалась — ждём продолжения
    if (SOFT && !cross && e.duration - e.currentTime < FADE) {
      const n = els[1 - cur], len = Math.max(0.2, e.duration - e.currentTime - 0.05); if (!n.getAttribute('src')) n.src = e.src; n.currentTime = 0; lv[1 - cur] = 0; put();
      cross = { to: 1 - cur, t: performance.now(), len: len * 1000 }; cur = 1 - cur; seen = -1; n.play().catch(() => { cross = null; cur = 1 - cur; lv[cur] = 1; lv[1 - cur] = 0; e.currentTime = 0; play(); }); glide(goal, speed);
    } else if (SOFT && e.ended && !cross) { e.currentTime = 0; lv[cur] = 1; play(); }
  }, 250);

  // ---------- когда играть ----------
  function sync() { if (want()) { if (active) glide(vol(), 3); else if (phase !== 'fail' && phase !== 'pause') start(); } else if (phase !== 'off') stop(); paint(); }
  const tap = () => { touched = true; if (want() && !active) start(); };
  ['mousedown', 'keydown', 'touchend', 'click'].forEach((ev) => window.addEventListener(ev, tap, { passive: true, capture: true }));
  document.addEventListener('visibilitychange', () => { if (!document.hidden && phase === 'pause') phase = 'off'; sync(); }); window.addEventListener('pagehide', savePos);
  window.addEventListener('pageshow', (e) => { if (e.persisted) { active = false; phase = 'off'; sync(); } });
  window.addEventListener('pgs-change', sync); window.addEventListener('storage', (e) => { if (e.key === 'pgSettings') sync(); });
  window.addEventListener('online', () => { fails = 0; if (phase === 'fail' && want()) start(); });
  function toggle() { touched = true; if (phase === 'fail' || phase === 'pause') phase = 'off'; window.PGS.set({ music: !isOn() }); }
  if (navigator.mediaSession) try { if (window.MediaMetadata) navigator.mediaSession.metadata = new MediaMetadata({ title: NAME, artist: 'Pep Games' }); navigator.mediaSession.setActionHandler('pause', () => window.PGS.set({ music: false })); navigator.mediaSession.setActionHandler('play', () => window.PGS.set({ music: true })); } catch (e) {}
  // Пробуем сразу: если вы уже пользовались сайтом, браузер разрешит музыку без нажатия, а если нет — она начнётся с первого
  prep.then(sync);

  // ---------- надписи ----------
  const status = () => (!isOn() ? 'Своя мелодия в каждой игре' : phase === 'play' ? 'Играет «' + NAME + '»' : phase === 'load' ? 'Загружаем «' + NAME + '»…' : phase === 'pause' ? 'На паузе. Щёлкните в любом месте страницы, чтобы продолжить'
    : phase === 'fail' ? (navigator.onLine === false ? 'Нет интернета, а эта мелодия ещё не сохранена' : 'Не удалось загрузить мелодию. Пробуем ещё раз…')
    : phase === 'wait' ? (refused > 1 ? 'Браузер запрещает звук на этом сайте. Разрешите его: значок слева от адреса → «Звук»' : 'Заиграет, как только вы щёлкнете в любом месте страницы') : 'Включаем…');
  const rowHtml = (on) => `<div class="pgm-row"><div class="pgm-tx"><b>🎵 Музыка</b><span></span></div>${on && SOFT ? `<input class="pgm-vol" type="range" min="5" max="100" value="${Math.round(volSet() * 100)}" aria-label="Громкость музыки">` : ''}<button type="button" class="pgm-btn${on ? ' on' : ''}" aria-pressed="${on}">${on ? 'Выключить' : 'Включить'}</button></div>`;
  let said = null;
  function paint() {
    const on = isOn(), now = status(); if (now !== said) { said = now; window.dispatchEvent(new Event('pgm-change')); }
    document.querySelectorAll('.pgm-host').forEach((h) => {
      if (h.dataset.on !== String(on)) { h.dataset.on = on; h.innerHTML = rowHtml(on); h.querySelector('.pgm-btn').onclick = toggle; const r = h.querySelector('.pgm-vol'); if (r) r.oninput = () => window.PGS.set({ musicVol: r.value / 100 }); }
      const t = h.querySelector('.pgm-tx span'), v = h.querySelector('.pgm-vol'), n = String(Math.round(volSet() * 100)); if (t.textContent !== now) t.textContent = now; if (v && v.value !== n) v.value = n;
    });
  }
  function mount(host) { if (!host) return; host.classList.add('pgm-host'); paint(); }
  const st = document.createElement('style'); st.textContent = '.pgm-row { display:flex; align-items:center; gap:10px; border:1px solid var(--k-line); background:var(--k-surf); padding:10px 12px; margin:12px 0 0; font-size:13.5px; } .pgm-tx { flex:1 1 auto; min-width:0; } .pgm-row b { display:block; } .pgm-row span { color:var(--k-mu); font-size:12.5px; } .pgm-vol { flex:0 1 96px; min-width:54px; height:24px; accent-color:var(--k-acc); cursor:pointer; } .pgm-btn { border:1px solid var(--k-line); background:var(--k-panel); padding:7px 12px; font:700 13px inherit; font-family:inherit; cursor:pointer; color:var(--k-tx); white-space:nowrap; } .pgm-btn.on { background:var(--k-acc); color:#fff; border-color:var(--k-acc); }'; (document.head || document.documentElement).appendChild(st);
  const auto = () => { const s = document.getElementById('sync-row'); if (s && !document.getElementById('pgm-auto')) { const h = document.createElement('div'); h.id = 'pgm-auto'; s.parentNode.insertBefore(h, s); mount(h); } document.querySelectorAll('[data-pgm]').forEach(mount); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', auto); else auto();
  window.PGMusic = { supported: true, start, stop, toggle, mount, soft: SOFT, style: page, track: NAME, get playing() { return phase === 'play'; }, get state() { return phase; }, get status() { return status(); }, _: { FILES, lv, get els() { return els; }, get cur() { return cur; }, get master() { return master; } } };
})();
