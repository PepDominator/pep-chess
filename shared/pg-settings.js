// ============ Общие настройки Pep Games (одни и те же во всех трёх страницах: общее меню, шахматы, шашки) ============
(function () {
  if (window.PGS) return;
  const KEY = 'pgSettings';
  const THEMES = {
    classic: { n: 'Классика', l: '#F6F4EB', d: '#C7CAB4' },
    green: { n: 'Зелёная', l: '#EEEED2', d: '#769656' },
    blue: { n: 'Голубая', l: '#DEE3E6', d: '#8CA2AD' },
    wood: { n: 'Дерево', l: '#F0D9B5', d: '#B58863' },
    marble: { n: 'Мрамор', l: '#EEEDE8', d: '#A9A79F' },
    coral: { n: 'Коралл', l: '#F4E1D2', d: '#C97C63' },
    night: { n: 'Синяя ночь', l: '#C9D3E6', d: '#51628A' }
  };
  const DEFAULTS = { sound: true, music: false, musicVol: 0.5, musicSet: 'all', musicMix: false, musicFade: true, confirm: false, board: 'classic', nums: true, chat: true, showGames: true, theme: 'auto', palLight: 'paper', palDark: 'night', vibro: true, seasonal: true, notify: false };
  function get() { try { return Object.assign({}, DEFAULTS, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { return Object.assign({}, DEFAULTS); } }
  // Тема оформления: светлая, тёмная или как в системе
  const mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  const isDark = (th) => th === 'dark' || ((th || 'auto') === 'auto' && !!(mq && mq.matches));
  // палитры оформления: у светлой и у тёмной темы — свои
  const PAL_LIGHT = [['paper', 'Бумага', '#EEF0E7', '#3B5D4A'], ['sepia', 'Сепия', '#EFE6D4', '#8A5A2B'], ['sea', 'Море', '#E4EDF0', '#1D6A7A'], ['pine', 'Хвоя', '#D6E3D2', '#24543A'], ['contrast', 'Контрастная', '#FFFFFF', '#000000']];
  const PAL_DARK = [['night', 'Ночь', '#131815', '#8CC3A0'], ['studio', 'Ночная студия', '#111A2E', '#E9C46A']];
  const PAL_BG = {}; PAL_LIGHT.concat(PAL_DARK).forEach(([k, , bg]) => { PAL_BG[k] = bg; });
  function applyTheme() {
    const s = get(), dark = isDark(s.theme), r = document.documentElement; r.dataset.theme = dark ? 'dark' : 'light'; r.dataset.pal = dark ? (s.palDark || 'night') : (s.palLight || 'paper');
    let m = document.querySelector('meta[name="theme-color"]'); if (!m && document.head) { m = document.createElement('meta'); m.name = 'theme-color'; document.head.appendChild(m); } if (m) m.content = PAL_BG[r.dataset.pal] || (dark ? '#131815' : '#EEF0E7');
  }
  if (mq) { const h = () => applyTheme(); if (mq.addEventListener) mq.addEventListener('change', h); else if (mq.addListener) mq.addListener(h); }
  function apply() {
    const s = get(), r = document.documentElement, own = { chess: { l: '#E4EFD9', d: '#6BA688' }, draughts: { l: '#FBE9DA', d: '#CF7462' }, sudoku: { l: '#FFFFFF', d: '#C6DCF1' } }[r.dataset.game], t = (s.board && s.board !== 'classic' && THEMES[s.board]) || own || THEMES.classic;      // «классическая» доска — в цвете игры
    r.style.setProperty('--sq-light', t.l); r.style.setProperty('--sq-dark', t.d); r.classList.toggle('no-nums', !s.nums); applyTheme();
  }
  function set(patch) { const v = Object.assign(get(), patch); try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} apply(); window.dispatchEvent(new Event('pgs-change')); return v; }
  // ---------- Установка как приложение («Добавить на главный экран») ----------
  const INST = 'pgInstall', UA = navigator.userAgent || '';
  const iSt = () => { try { return JSON.parse(localStorage.getItem(INST) || '{}') || {}; } catch (e) { return {}; } }, iSave = (o) => { try { localStorage.setItem(INST, JSON.stringify(o)); } catch (e) {} };
  const isStandalone = () => { try { return (window.matchMedia && (matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches)) || window.navigator.standalone === true; } catch (e) { return false; } };
  const isIOS = () => /iphone|ipad|ipod/i.test(UA) || (/Macintosh/i.test(UA) && navigator.maxTouchPoints > 1);
  const isAndroid = () => /android/i.test(UA), isFirefox = () => /firefox|fxios/i.test(UA) && !isIOS();
  let deferredPrompt = null; const instEmit = () => window.dispatchEvent(new Event('pg-install-ready'));
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredPrompt = e; instEmit(); });
  window.addEventListener('appinstalled', () => { deferredPrompt = null; const o = iSt(); o.installed = true; iSave(o); const b = document.getElementById('pgi-banner'); if (b) b.remove(); instEmit(); });
  (function countVisit() { const o = iSt(), today = new Date().toISOString().slice(0, 10); if (o.lastDay !== today) { o.lastDay = today; o.visits = (o.visits || 0) + 1; iSave(o); } })();
  const installed = () => isStandalone() || !!iSt().installed;
  async function doInstall() { if (!deferredPrompt) return 'none'; const e = deferredPrompt; deferredPrompt = null; try { e.prompt(); const r = await e.userChoice; if (r && r.outcome === 'accepted') { const o = iSt(); o.installed = true; iSave(o); } instEmit(); return (r && r.outcome) || 'dismissed'; } catch (err) { return 'error'; } }
  function showInstallHelp() {
    if (document.getElementById('pgi-ov')) return; const ov = document.createElement('div'); ov.className = 'pgi-ov'; ov.id = 'pgi-ov'; let steps, note = 'Приложение запускается с главного экрана на весь экран и открывается без интернета.';
    if (isIOS()) { steps = ['Откройте сайт в <b>Safari</b> (в других браузерах на iPhone значок может выглядеть иначе).', 'Нажмите <b>«Поделиться»</b> — квадрат со стрелкой вверх внизу экрана.', 'Прокрутите список и выберите <b>«На экран “Домой”»</b>.', 'Нажмите <b>«Добавить»</b>: значок Pep Games появится на главном экране.']; }
    else if (isAndroid()) { steps = ['Нажмите <b>⋮</b> (меню браузера) в правом верхнем углу.', 'Выберите <b>«Установить приложение»</b> или <b>«Добавить на главный экран»</b>.', 'Подтвердите — значок появится среди ваших приложений.']; }
    else if (isFirefox()) { steps = ['Firefox на компьютере не умеет ставить сайты как приложения.', 'Откройте Pep Games в <b>Chrome</b> или <b>Edge</b> и установите оттуда.']; note = 'А в Firefox на Android есть пункт «Установить» в меню ⋮.'; }
    else { steps = ['Найдите значок установки <b>⊕</b> справа в адресной строке браузера.', 'Или откройте меню <b>⋮</b> → <b>«Установить Pep Games…»</b> (в Edge: «Приложения» → «Установить этот сайт как приложение»).', 'Подтвердите — приложение появится в меню «Пуск» или на рабочем столе.']; }
    ov.innerHTML = `<div class="pgi-panel" role="dialog"><button class="pgi-x" aria-label="Закрыть">✕</button><h3>Установить как приложение</h3><ol class="pgi-steps">${steps.map((x) => `<li><span>${x}</span></li>`).join('')}</ol><div class="pgi-note">${note}</div></div>`;
    const close = () => { ov.remove(); document.removeEventListener('keydown', onKey); }; const onKey = (e) => { if (e.key === 'Escape') close(); };
    ov.querySelector('.pgi-x').onclick = close; ov.addEventListener('click', (e) => { if (e.target === ov) close(); }); document.addEventListener('keydown', onKey); document.body.appendChild(ov);
  }
  function mountInstallRow(host) {
    if (!host) return; const draw = () => {
      if (installed()) { host.innerHTML = ''; return; }
      host.innerHTML = '<div class="pg-row" style="flex-wrap:wrap"><div><b>Установить как приложение</b><span class="d">Запуск с главного экрана, без адресной строки, работает без интернета</span></div><button type="button" class="pgi-btn" id="pgi-go">' + (deferredPrompt ? 'Установить' : 'Как установить') + '</button></div>';
      host.querySelector('#pgi-go').onclick = async () => { if (deferredPrompt) await doInstall(); else showInstallHelp(); };
    }; draw(); const h = () => { if (document.body.contains(host)) draw(); else window.removeEventListener('pg-install-ready', h); }; window.addEventListener('pg-install-ready', h);
  }
  // Ненавязчивое напоминание на главной: со второго дня визитов, повтор не чаще раза в 2 недели
  function maybeShowInstallBanner() {
    const o = iSt(); if (installed() || o.never || (o.snooze && Date.now() < o.snooze) || (o.visits || 0) < 2 || document.getElementById('pgi-banner')) return;
    if (!deferredPrompt && !isIOS()) return; const b = document.createElement('div'); b.id = 'pgi-banner';
    b.innerHTML = `<img src="icon-192.png?v=4" alt=""><div class="t"><b>Pep Games как приложение</b>Запуск с главного экрана, работает без интернета.</div><div class="a"><button type="button" class="pgi-btn" id="pgi-yes">${deferredPrompt ? 'Установить' : 'Как это сделать'}</button><button type="button" class="x" id="pgi-later">Не сейчас</button></div>`;
    document.body.appendChild(b);
    b.querySelector('#pgi-yes').onclick = async () => { if (deferredPrompt) { b.remove(); await doInstall(); } else { showInstallHelp(); } };
    b.querySelector('#pgi-later').onclick = () => { const s = iSt(); s.snooze = Date.now() + 14 * 86400000; s.dismissed = (s.dismissed || 0) + 1; if (s.dismissed >= 3) s.never = true; iSave(s); b.remove(); };
  }
  window.PGS = { get, set, apply, THEMES, isDark, install: { standalone: isStandalone, installed, canPrompt: () => !!deferredPrompt, prompt: doInstall, help: showInstallHelp, banner: maybeShowInstallBanner, mountRow: mountInstallRow } };
  const THEME_OPTS = [['light', 'Светлая'], ['dark', 'Тёмная'], ['auto', 'Как в системе']];
  // Строка выбора темы оформления; используется и в панели настроек, и в судоку с кроссвордами
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { if (document.getElementById('pga-btn')) setTimeout(() => window.PGS.install.banner(), 2500); }); else if (document.getElementById('pga-btn')) setTimeout(() => window.PGS.install.banner(), 2500);
  window.PGS.mountThemeRow = function (host) {
    if (!host) return; const st = get(), cur = st.theme || 'auto';
    const sw = (list, key, val) => '<div class="pg-pals" role="group">' + list.map(([k, n, bg, ac]) => '<button type="button" data-' + key + '="' + k + '" class="' + (val === k ? 'on' : '') + '" title="' + n + '"><i style="background:' + bg + ';border-color:' + ac + '"><i style="background:' + ac + '"></i></i>' + n + '</button>').join('') + '</div>';
    host.innerHTML = '<div class="pg-row" style="flex-wrap:wrap"><div><b>Тема оформления</b><span class="d">Светлая, тёмная или как настроено в телефоне и компьютере</span></div><div class="pg-seg" role="group" aria-label="Тема оформления">' + THEME_OPTS.map(([k, n]) => '<button type="button" data-th="' + k + '" class="' + (cur === k ? 'on' : '') + '">' + n + '</button>').join('') + '</div></div>'
      + '<div class="pg-row pg-palrow"><div><b>Светлое оформление</b>' + sw(PAL_LIGHT, 'pl', st.palLight || 'paper') + '</div></div>'
      + '<div class="pg-row pg-palrow"><div><b>Тёмное оформление</b>' + sw(PAL_DARK, 'pd', st.palDark || 'night') + '</div></div>';
    host.querySelectorAll('.pg-seg button').forEach((b) => { b.onclick = () => { set({ theme: b.dataset.th }); window.PGS.mountThemeRow(host); }; });
    host.querySelectorAll('[data-pl]').forEach((b) => { b.onclick = () => { const sysDark = isDark('auto'); set({ palLight: b.dataset.pl, theme: st.theme === 'auto' && !sysDark ? 'auto' : 'light' }); window.PGS.mountThemeRow(host); }; });
    host.querySelectorAll('[data-pd]').forEach((b) => { b.onclick = () => { const sysDark = isDark('auto'); set({ palDark: b.dataset.pd, theme: st.theme === 'auto' && sysDark ? 'auto' : 'dark' }); window.PGS.mountThemeRow(host); }; });
  };
  // Звук: одно место, через которое проходят все звуки приложения.
  const origPlay = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function (...args) {
    const s = get(), isMusic = this.dataset.pgMusic === '1';      // у музыки свой выключатель: «Звук» относится только к звукам игры
    if (!(isMusic ? s.music : s.sound)) return Promise.resolve();
    return origPlay.apply(this, args);
  };
  apply(); window.addEventListener('storage', (e) => { if (e.key === KEY) apply(); });
  window.addEventListener('pgsync-applied', (e) => { if (e.detail && e.detail.key === KEY) { apply(); window.dispatchEvent(new Event('pgs-change')); } });

  const css = `
.pg-gear { position:absolute; top:12px; right:14px; background:none; border:none; font-size:20px; line-height:1; color:var(--k-mu2); cursor:pointer; padding:4px 8px; z-index:3; font-family:inherit; }
.pg-gear:hover { color:var(--k-tx); background:var(--k-hover); } .pg-gear.static { position:static; }
.pg-ov { position:fixed; inset:0; z-index:400; background:rgba(42,46,36,.38); display:flex; align-items:center; justify-content:center; padding:16px; font-family:Geologica,system-ui,sans-serif; }
.pg-panel { background:var(--k-panel); border:1px solid var(--k-line); width:100%; max-width:420px; max-height:calc(100dvh - 32px); overflow-y:auto; box-shadow:0 30px 80px rgba(42,46,36,.3); color:var(--k-tx); }
.pg-panel h3 { margin:0; padding:22px 24px 6px; font:700 24px Geologica,system-ui,sans-serif; }
.pg-row { display:flex; align-items:center; justify-content:space-between; gap:14px; padding:14px 24px; border-bottom:1px solid var(--k-line); }
.pg-row b { display:block; font-size:14px; font-weight:600; } .pg-row span.d { display:block; font-size:12px; color:var(--k-mu); margin-top:2px; line-height:1.4; }
.pg-sw { position:relative; width:44px; height:24px; flex-shrink:0; background:var(--k-line2); border:none; cursor:pointer; transition:background .15s; padding:0; }
.pg-sw::after { content:''; position:absolute; top:3px; left:3px; width:18px; height:18px; background:var(--k-panel); transition:transform .15s; }
.pg-sw.on { background:var(--k-acc); } .pg-sw.on::after { transform:translateX(20px); }
.pg-themes { display:grid; grid-template-columns:repeat(4,1fr); gap:8px; padding:6px 24px 16px; }
.pg-th { border:2px solid transparent; background:none; padding:4px; cursor:pointer; font:inherit; font-size:11.5px; color:var(--k-mu); text-align:center; }
.pg-th.on { border-color:var(--k-acc); color:var(--k-tx); font-weight:700; }
.pg-th i { display:block; aspect-ratio:1/1; margin-bottom:4px; box-shadow:0 0 0 1px rgba(42,46,36,.15); }
.pg-title2 { padding:14px 24px 0; font-size:14px; font-weight:600; }
.pgi-ov { position:fixed; inset:0; z-index:450; background:rgba(42,46,36,.45); display:flex; align-items:center; justify-content:center; padding:14px; font-family:Geologica,system-ui,sans-serif; }
.pgi-panel { position:relative; background:var(--k-panel); border:1px solid var(--k-line); width:100%; max-width:440px; max-height:calc(100dvh - 28px); overflow-y:auto; color:var(--k-tx); padding:22px 20px 18px; box-shadow:0 30px 80px rgba(42,46,36,.3); }
.pgi-panel h3 { margin:0 0 10px; font:700 24px Geologica,system-ui,sans-serif; } .pgi-x { position:absolute; top:10px; right:12px; background:none; border:none; font-size:18px; color:var(--k-mu2); cursor:pointer; }
.pgi-steps { margin:0; padding:0; list-style:none; counter-reset:s; } .pgi-steps li { counter-increment:s; display:flex; gap:11px; padding:9px 0; border-bottom:1px solid var(--k-line); font-size:14px; line-height:1.45; } .pgi-steps li:last-child { border-bottom:none; } .pgi-steps li::before { content:counter(s); flex-shrink:0; width:24px; height:24px; border-radius:50%; background:var(--k-acc); color:#fff; font:700 13px Geologica,system-ui,sans-serif; display:flex; align-items:center; justify-content:center; }
.pgi-note { margin-top:10px; font-size:12px; color:var(--k-mu); line-height:1.45; } .pgi-btn { background:var(--k-acc); color:#fff; border:none; padding:9px 14px; font:700 13px Geologica,system-ui,sans-serif; cursor:pointer; } .pgi-btn.alt { background:var(--k-surf); color:var(--k-tx); border:1px solid var(--k-line); }
#pgi-banner { position:fixed; left:50%; transform:translateX(-50%); bottom:14px; z-index:410; width:min(460px, calc(100vw - 24px)); background:var(--k-panel); border:1px solid var(--k-line); box-shadow:0 16px 44px rgba(42,46,36,.28); padding:12px 14px; display:flex; gap:12px; align-items:center; font-family:Geologica,system-ui,sans-serif; color:var(--k-tx); animation:pgiIn .4s ease; } #pgi-banner img { width:46px; height:46px; border-radius:11px; flex-shrink:0; } #pgi-banner .t { flex:1; min-width:0; font-size:13px; line-height:1.4; color:var(--k-mu); } #pgi-banner .t b { display:block; font-size:14px; color:var(--k-tx); } #pgi-banner .a { display:flex; flex-direction:column; gap:5px; } #pgi-banner .x { background:none; border:none; font-size:12px; color:var(--k-mu2); cursor:pointer; padding:2px; }
@keyframes pgiIn { from { transform:translate(-50%,20px); opacity:0; } to { transform:translate(-50%,0); opacity:1; } }
.pg-palrow { padding-top:4px; } .pg-palrow > div { width:100%; } .pg-pals { display:flex; flex-wrap:wrap; gap:6px; margin-top:6px; } .pg-pals button { display:flex; align-items:center; gap:6px; border:1px solid var(--k-line); background:var(--k-surf); padding:6px 9px; font:600 12.5px Geologica,system-ui,sans-serif; color:var(--k-tx); cursor:pointer; } .pg-pals button.on { border-color:var(--k-acc); box-shadow:inset 0 0 0 1px var(--k-acc); background:var(--k-panel); } .pg-pals button > i { width:18px; height:18px; border:2px solid; display:inline-flex; align-items:center; justify-content:center; } .pg-pals button > i > i { width:8px; height:8px; display:block; }
.pg-vol { padding-top:10px; padding-bottom:10px; } .pg-vol span { font-size:13px; color:var(--k-mu); white-space:nowrap; } .pg-vol input { flex:1 1 auto; min-width:0; max-width:220px; height:24px; accent-color:var(--k-acc); cursor:pointer; }
.pg-seg { display:flex; width:100%; border:1px solid var(--k-line); } .pg-seg button { flex:1; background:var(--k-surf); border:none; border-right:1px solid var(--k-line); padding:8px 6px; font:600 12.5px Geologica,system-ui,sans-serif; color:var(--k-mu); cursor:pointer; } .pg-seg button:last-child { border-right:none; } .pg-seg button.on { background:var(--k-acc); color:#fff; }
.pg-small { background:var(--k-surf); border:1px solid var(--k-line); padding:7px 12px; font:700 12.5px Geologica,system-ui,sans-serif; color:var(--k-tx); cursor:pointer; flex-shrink:0; } .pg-small:hover { background:var(--k-hover); }
.pg-close { display:block; width:calc(100% - 48px); margin:18px 24px 22px; padding:12px; background:var(--k-acc); color:#fff; border:none; font:700 14px inherit; cursor:pointer; }
#pg-confirm { position:fixed; left:50%; bottom:18px; transform:translateX(-50%); z-index:350; display:none; align-items:center; gap:10px; background:#2F3A56; color:#fff; padding:10px 12px 10px 16px; box-shadow:0 10px 30px rgba(0,0,0,.35); font:600 14px Geologica,system-ui,sans-serif; max-width:calc(100vw - 20px); }
#pg-confirm button { border:none; padding:9px 14px; font:700 13px inherit; cursor:pointer; }
#pg-confirm .ok { background:var(--k-acc); color:#fff; } #pg-confirm .no { background:var(--k-hover); color:var(--k-tx); }
.snd-btn, .clock .snd-btn { background:none; border:none; color:var(--k-tx); cursor:pointer; width:36px; height:36px; padding:0; border-radius:10px; display:inline-flex; align-items:center; justify-content:center; flex:none; } .snd-btn:hover { background:var(--k-hover); } .snd-btn.off, .clock .snd-btn.off { color:var(--k-rt); } .snd-wrap { display:inline-flex; align-items:center; gap:4px; flex:none; } button.snd-btn { padding:0 !important; } .snd-btn svg { width:20px; height:20px; flex:none; display:block; } @media (max-width:380px) { #game .topbar { gap:5px !important; } .topbar .snd-wrap { gap:0; } .topbar .snd-btn { width:30px; } .topbar .tb { padding-left:8px !important; padding-right:8px !important; font-size:12.5px !important; } .topbar .lv { font-size:12.5px !important; min-width:0; } } @media (max-width:340px) { #game .topbar { gap:3px !important; } .topbar .tb { padding-left:6px !important; padding-right:6px !important; font-size:12px !important; } .topbar .snd-btn { width:26px; } .topbar #timer { font-size:14px !important; } .topbar > div:last-child { gap:4px !important; } }
.pg-pending { box-shadow:inset 0 0 0 1000px rgba(47,58,86,.38) !important; }
.no-nums .sq .num { display:none !important; }`;
  const st = document.createElement('style'); st.textContent = css; (document.head || document.documentElement).appendChild(st);

  // ---- кнопка звука внутри партии: одно нажатие выключает всё — и звуки игры, и музыку; второе возвращает то, что играло ----
  const SPK = (on) => '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z" fill="currentColor"/>' + (on ? '<path d="M15.500 9a4.200 4.200 0 0 1 0 6M18.200 6.300a8 8 0 0 1 0 11.400"/>' : '<path d="M16 9.500l5 5M21 9.500l-5 5"/>') + '</svg>';
  const audible = () => { const s = get(); return !!(s.sound || s.music); };
  function paintSnd() { const on = audible(); document.querySelectorAll('.snd-btn').forEach((b) => { if (b.dataset.on !== String(on)) { b.dataset.on = on; b.innerHTML = SPK(on); } b.title = on ? 'Выключить весь звук' : 'Включить звук'; b.setAttribute('aria-label', b.title); b.classList.toggle('off', !on); }); }
  function muteAll() { const s = get(); if (audible()) set({ sound: false, music: false, unmute: { sound: !!s.sound, music: !!s.music } }); else { const u = s.unmute && (s.unmute.sound || s.unmute.music) ? s.unmute : { sound: true, music: false }; set({ sound: !!u.sound, music: !!u.music, unmute: null }); } }
  document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('.snd-btn'); if (b) muteAll(); });
  // в играх с верхней полоской кнопка встаёт рядом с «Меню»
  function placeSnd() { const m = document.querySelector('#game .topbar > #menu-btn'); if (m && !document.querySelector('.snd-btn')) { const w = document.createElement('span'), b = document.createElement('button'); w.className = 'snd-wrap'; b.type = 'button'; b.className = 'snd-btn'; m.parentNode.insertBefore(w, m); w.append(m, b); } paintSnd(); }
  window.addEventListener('pgs-change', paintSnd); window.addEventListener('storage', (e) => { if (e.key === KEY) paintSnd(); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', placeSnd); else placeSnd();

  // ---- панель «Настройки» ----
  window.openPgSettings = function () {
    if (document.getElementById('pg-ov')) return;
    const ov = document.createElement('div'); ov.className = 'pg-ov'; ov.id = 'pg-ov';
    const isDr = !!window.PG_DRAUGHTS, noBoard = document.documentElement.dataset.game === 'five';      // в «Пяти буквах» нет доски и соперника — лишние строки не показываем
    const musText = (s) => (s.music && window.PGMusic && window.PGMusic.status ? window.PGMusic.status : '36 композиций в трёх коллекциях, у каждой игры свои мелодии. Около 4 МБ каждая, загружаются по одной');
    const musLive = () => { const e = ov.querySelector('#pg-mus-st'), t = musText(get()); if (e && e.textContent !== t) e.textContent = t; if (e && window.PGMusic && window.PGMusic.native) window.PGMusic.native(e.parentNode); };      // надпись меняется вместе с тем, что слышно
    function paint() {
      const s = get();
      const sw = (k) => `<button class="pg-sw ${s[k] ? 'on' : ''}" data-k="${k}" role="switch" aria-checked="${s[k]}"></button>`;
      ov.innerHTML = `<div class="pg-panel" role="dialog" aria-modal="true"><h3>Настройки</h3>
        <div id="pg-theme-row"></div>
        <div id="pg-install-row"></div>
        <div class="pg-row"><div><b>Звук</b><span class="d">${noBoard ? 'Звуки букв, промахов и победы' : 'Звуки ходов, взятий и окончания партии'}</span></div>${sw('sound')}</div>
        <div class="pg-row"><div><b>Вибрация</b><span class="d">Лёгкий отклик телефона на верный ответ, промах и победу</span></div>${sw('vibro')}</div>
        <div class="pg-row"><div><b>Сезонное оформление</b><span class="d">Гирлянда и ёлка на Новый год, снежинки зимой, листья осенью, лепестки весной</span></div>${sw('seasonal')}</div>
        <div class="pg-row"><div><b>Музыка</b><span class="d" id="pg-mus-st">${musText(s)}</span></div>${sw('music')}</div>
        ${s.music && !(window.PGMusic && window.PGMusic.soft === false) ? `<label class="pg-row pg-vol"><span>Громкость музыки</span><input type="range" min="5" max="100" value="${Math.round(s.musicVol * 100)}"></label>` : ''}${s.music && window.PGMusic && window.PGMusic.panel ? '<div id="pg-mus-panel"></div>' : ''}
        ${noBoard ? '' : `<div class="pg-row"><div><b>Подтверждать ход</b><span class="d">После хода появляется кнопка «Подтвердить» — удобно на телефоне, чтобы не ходить случайно</span></div>${sw('confirm')}</div>
        <div class="pg-row"><div><b>Чат в партии</b><span class="d">Кнопка чата и сообщения соперника в онлайн-партиях. Выключите, если не хотите видеть сообщения</span></div>${sw('chat')}</div>`}
        <div id="pg-game-row"></div>
        <div id="pg-sync-row"></div>
        <div id="pg-bak-row"></div>
        ${noBoard ? '' : `<div class="pg-row"><div><b>Показывать мои партии другим</b><span class="d">Ваши онлайн-партии (когда оба игрока вошли через Google и согласны) видны в профиле и в списке «Идущие партии». Действует на новые партии</span></div>${sw('showGames')}</div>`}
                ${isDr ? `<div class="pg-row"><div><b>Номера клеток</b><span class="d">Стандартная нумерация 1–50 на тёмных клетках</span></div>${sw('nums')}</div>` : ''}
        <div class="pg-row" id="pg-hide-row" style="display:none"><div><b>Скрыть прошлые партии</b><span class="d">Удалить публичные копии ваших прошлых партий (в профиле и по ссылкам)</span></div><button class="pg-small" id="pg-hide-btn">Скрыть</button></div>
        ${noBoard ? '' : `<div class="pg-title2">Оформление доски</div>
        <div class="pg-themes">${Object.entries(THEMES).map(([k, t]) => `<button class="pg-th ${s.board === k ? 'on' : ''}" data-b="${k}"><i style="background:linear-gradient(135deg,${t.l} 50%,${t.d} 50%)"></i>${t.n}</button>`).join('')}</div>`}
        <button class="pg-close">Готово</button></div>`;
      window.PGS.mountThemeRow(ov.querySelector('#pg-theme-row')); window.PGS.install.mountRow(ov.querySelector('#pg-install-row'));
      if (window.PGGameRow) window.PGGameRow(ov.querySelector('#pg-game-row')); if (window.PGSync) window.PGSync.mountRow(ov.querySelector('#pg-sync-row')); if (window.PGHome) window.PGHome.row(ov.querySelector('#pg-bak-row'));
      ov.querySelectorAll('.pg-sw[data-k]').forEach((b) => { b.onclick = () => { const k = b.dataset.k; set({ [k]: !get()[k] }); paint(); }; });
      if (window.PGMusic && window.PGMusic.panel) window.PGMusic.panel(ov.querySelector('#pg-mus-panel')); const mv = ov.querySelector('.pg-vol input'); if (mv) mv.oninput = () => set({ musicVol: mv.value / 100 });
      ov.querySelectorAll('.pg-th').forEach((b) => { b.onclick = () => { set({ board: b.dataset.b }); paint(); }; });
      const hideRow = ov.querySelector('#pg-hide-row'); if (hideRow && typeof window.pgHideMine === 'function') { hideRow.style.display = 'flex'; ov.querySelector('#pg-hide-btn').onclick = async (e) => { const b = e.target; b.disabled = true; b.textContent = '…'; try { const n = await window.pgHideMine(); b.textContent = n ? 'Скрыто: ' + n : 'Нечего скрывать'; } catch (err) { console.error(err); b.textContent = 'Не удалось'; } }; }
      ov.querySelector('.pg-close').onclick = close;
    }
    // громкость или переключатель изменили в другом месте (меню игры, другая вкладка, синхронизация) — показываем как есть
    function follow(e) { if (e.type === 'storage' && e.key !== KEY) return; const s = get(), mv = ov.querySelector('.pg-vol input'); if (!!mv !== !!(s.music && !(window.PGMusic && window.PGMusic.soft === false))) { paint(); return; } const n = String(Math.round(s.musicVol * 100)); if (mv && mv.value !== n) mv.value = n; ov.querySelectorAll('.pg-sw[data-k]').forEach((b) => { b.classList.toggle('on', !!s[b.dataset.k]); b.setAttribute('aria-checked', String(!!s[b.dataset.k])); }); musLive(); }
    window.addEventListener('pgm-change', musLive); window.addEventListener('pgs-change', follow); window.addEventListener('storage', follow);
    function close() { ov.remove(); window.removeEventListener('pgm-change', musLive); document.removeEventListener('keydown', onKey); window.removeEventListener('pgs-change', follow); window.removeEventListener('storage', follow); }
    function onKey(e) { if (e.key === 'Escape') close(); }
    ov.addEventListener('click', (e) => { if (e.target === ov) close(); }); document.addEventListener('keydown', onKey);
    paint(); document.body.appendChild(ov);
  };

  // ---- плашка «Подтвердить ход» ----
  let bar = null;
  window.pgConfirm = {
    show(text, ok, cancel) {
      if (!bar) { bar = document.createElement('div'); bar.id = 'pg-confirm'; document.body.appendChild(bar); }
      bar.innerHTML = '<span></span><button class="ok">✓ Подтвердить</button><button class="no">✕</button>';
      bar.firstChild.textContent = text; bar.style.display = 'flex';
      bar.querySelector('.ok').onclick = () => { ok(); }; bar.querySelector('.no').onclick = () => { cancel(); };
    },
    hide() { if (bar) bar.style.display = 'none'; },
    get visible() { return !!bar && bar.style.display !== 'none'; }
  };
})();
// ============ Звуки Pep Games для словесных игр: короткие сигналы прямо в браузере, слушаются переключателя «Звук» ============
(function () {
  if (window.PGSfx || !window.PGS) return;
  const AC = window.AudioContext || window.webkitAudioContext; let ctx = null;
  const f = (m) => 440 * Math.pow(2, (m - 69) / 12);
  function tone(m, t, dur, vol, type, slide) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f(m), t); if (slide) o.frequency.exponentialRampToValueAtTime(f(m + slide), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + dur + 0.02);
  }
  const SOUNDS = {
    ok: (t) => { tone(76, t, 0.16, 0.16, 'triangle'); tone(83, t + 0.09, 0.26, 0.14, 'triangle'); },             // верно: два восходящих звоночка
    bad: (t) => { tone(45, t, 0.32, 0.12, 'sawtooth', -2); tone(44, t, 0.32, 0.08, 'square', -2); },              // промах: низкое «бзз»
    tap: (t) => { tone(88, t, 0.05, 0.05, 'sine'); },                                                           // касание: тихий щелчок
    turn: (t) => { tone(79, t, 0.22, 0.2, 'triangle'); tone(74, t + 0.14, 0.22, 0.18, 'triangle'); tone(83, t + 0.28, 0.5, 0.2, 'triangle'); },      // ваш ход, пока вы на другой вкладке
    flip: (t) => { tone(67, t, 0.12, 0.09, 'triangle', 7); },                                                   // открылась строка
    win: (t) => { [72, 76, 79, 84].forEach((m, k) => tone(m, t + k * 0.11, 0.42, 0.13, 'triangle')); }          // победа: арпеджио
  };
  function play(name) {
    if (!AC || !window.PGS.get().sound || !SOUNDS[name]) return;
    try { if (!ctx) ctx = new AC(); if (ctx.state === 'suspended') ctx.resume(); SOUNDS[name](ctx.currentTime + 0.01); } catch (e) {}
  }
  window.PGSfx = { play };
})();
// ============ Pep Games: вибрация, «Поделиться результатом», сезонное оформление ============
(function () {
  if (window.PGShare || !window.PGS) return;
  // ---- вибрация: короткие отклики на телефоне (в iPhone браузеры её не поддерживают — там просто тишина) ----
  const VIB = { ok: 18, bad: [30, 40, 30], win: [20, 60, 20, 60, 40], tap: 8, flip: 12 };
  if (window.PGSfx && !window.PGSfx.__vib) { const orig = window.PGSfx.play; window.PGSfx.play = (n) => { orig(n); try { if (window.PGS.get().vibro !== false && navigator.vibrate && VIB[n]) navigator.vibrate(VIB[n]); } catch (e) {} }; window.PGSfx.__vib = true; }
  // ---- «Поделиться результатом»: карточка-текст, как у Wordle ----
  const SITE = 'https://pepdominator.github.io/pep-chess/';
  const months = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
  const fmt = (ms) => { const s = Math.round(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  function text(d) {
    const dt = d.date ? new Date(d.date + 'T12:00:00') : new Date(), day = dt.getDate() + ' ' + months[dt.getMonth()];
    if (d.text) return d.text + '\n' + SITE + (d.path || ''); const lines = [`${d.icon || '🧩'} ${d.title} · ${d.date === undefined && d.sub ? d.sub : day}`, `⏱ ${fmt(d.time)}${d.hints ? ` · подсказок: ${d.hints}` : ' · без подсказок'}${d.extra ? ' · ' + d.extra : ''}`];
    if (d.streak > 1) lines.push(`🔥 серия ${d.streak} ${d.streak % 10 === 1 && d.streak % 100 !== 11 ? 'день' : d.streak % 10 >= 2 && d.streak % 10 <= 4 && (d.streak % 100 < 10 || d.streak % 100 >= 20) ? 'дня' : 'дней'} подряд`);
    lines.push(SITE + (d.path || ''));
    return lines.join('\n');
  }
  // Отправка текста. На телефоне — системное меню «Поделиться». На компьютере оно ненадёжно (в Windows может просто не появиться, и ошибки при этом нет),
  // поэтому там всегда показываем своё окно: текст уже скопирован, рядом кнопки мессенджеров
  const PHONE = () => !!navigator.share && (/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (/Mac/.test(navigator.platform || '') && navigator.maxTouchPoints > 1));
  async function copy(t) {
    try { await Promise.race([navigator.clipboard.writeText(t), new Promise((_, no) => setTimeout(() => no(new Error('time')), 1500))]); return true; } catch (e) {}
    const ta = document.createElement('textarea'), was = document.activeElement; ta.value = t; ta.readOnly = true; ta.style.cssText = 'position:fixed;left:0;top:0;opacity:0;'; (document.querySelector('.pgs-sheet') || document.body).appendChild(ta); ta.select(); ta.setSelectionRange(0, t.length); let ok = false; try { ok = document.execCommand('copy'); } catch (e) {} ta.remove(); if (was && was.focus) was.focus({ preventScroll: true }); return ok;
  }
  function sheet(t, title, d) {      // d — открытка: тогда главное в окне картинка, а текст — запасной вариант
    const old = document.querySelector('.pgs-sheet'); if (old) old.remove(); const back = document.activeElement, m = t.match(/https?:\/\/\S+\s*$/), url = m ? m[0].trim() : SITE, body = m ? t.slice(0, m.index).trim() : t, E = encodeURIComponent;
    const o = document.createElement('div'); o.className = 'pgs-sheet'; o.innerHTML = `<div role="dialog" aria-modal="true" aria-labelledby="pgs-sh-t"><h3 id="pgs-sh-t"></h3><p role="status"></p><pre></pre><div class="r"><a target="_blank" rel="noopener" href="https://t.me/share/url?url=${E(url)}&text=${E(body)}">Telegram</a><a target="_blank" rel="noopener" href="https://wa.me/?text=${E(t)}">WhatsApp</a><a href="viber://forward?text=${E(t)}">Viber</a></div><button type="button" class="m">Скопировать</button><button type="button" class="x">Закрыть</button></div>`;
    o.querySelector('h3').textContent = title || 'Поделиться результатом'; o.querySelector('pre').textContent = t; document.body.appendChild(o);
    const say = o.querySelector('p'), btn = o.querySelector('.m'), close = () => { o.remove(); window.removeEventListener('keydown', esc, true); if (back && back.focus && document.contains(back)) back.focus({ preventScroll: true }); };
    const esc = (e) => { if (!document.contains(o)) return window.removeEventListener('keydown', esc, true); if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); return; }
      if (e.key === 'Tab') { const f = [...o.querySelectorAll('a,button')], i = f.indexOf(document.activeElement); e.preventDefault(); e.stopImmediatePropagation(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus(); return; } e.stopImmediatePropagation(); };      // игра под окном нажатий не получает
    if (d) {
      const u = URL.createObjectURL(d.blob), im = new Image(), pre = o.querySelector('pre'), two = document.createElement('div'), mac = /Mac/.test(navigator.platform || ''); im.src = u; im.alt = 'Картинка с результатом'; im.className = 'pic'; pre.replaceWith(im); two.className = 'r'; two.innerHTML = '<button type="button" data-s>Сохранить файл</button><button type="button" data-t>Скопировать текст</button>'; btn.after(two); o.querySelector('div > .r').before(btn, two); o.querySelector('.r a').parentElement.insertAdjacentHTML('beforebegin', '<small>Или отправить текстом со ссылкой:</small>'); btn.textContent = 'Скопировать картинку';
      const hint = PHONE() ? 'Картинка скопирована. Вставьте её в сообщение.' : `Картинка скопирована. Откройте чат и нажмите ${mac ? '⌘' : 'Ctrl'} + V.`, go = async () => { const ok = await copyImage(d); say.textContent = ok ? hint : 'Скопировать картинку не получилось. Сохраните её файлом и отправьте в чат.'; btn.textContent = ok ? 'Картинка скопирована ✓' : 'Скопировать картинку'; if (ok) setTimeout(() => { btn.textContent = 'Скопировать ещё раз'; }, 1800); };
      two.querySelector('[data-s]').onclick = () => { save(d); say.textContent = 'Файл сохранён в загрузки. Прикрепите его к сообщению.'; }; two.querySelector('[data-t]').onclick = async () => { say.textContent = await copy(t) ? 'Текст со ссылкой скопирован.' : 'Скопировать текст не получилось.'; };
      window.addEventListener('keydown', esc, true); o.onclick = (e) => { if (e.target === o) close(); }; btn.onclick = go; o.querySelector('.x').onclick = () => { close(); URL.revokeObjectURL(u); }; btn.focus({ preventScroll: true }); go(); return;
    }
    const run = async () => { const ok = await copy(t); say.textContent = ok ? 'Текст скопирован. Вставьте его в сообщение или выберите приложение:' : 'Выделите текст и скопируйте его или выберите приложение:'; btn.textContent = ok ? 'Скопировано ✓' : 'Скопировать'; if (ok) setTimeout(() => { btn.textContent = 'Скопировать ещё раз'; }, 1800); };
    window.addEventListener('keydown', esc, true); o.onclick = (e) => { if (e.target === o) close(); }; btn.onclick = run; o.querySelector('.x').onclick = close; btn.focus({ preventScroll: true }); run();
  }
  async function send(t, title) {
    if (!PHONE()) return sheet(t, title); const at = Date.now();
    try { await navigator.share({ text: t }); } catch (e) { if (!(e && e.name === 'AbortError' && Date.now() - at > 700)) sheet(t, title); }      // отказ «мгновенно» — меню не открылось, показываем своё окно
  }
  // ---- открытка: картинка с результатом (рисует pg-card.js) ----
  const dayName = (k) => { const [y, m, d] = k.split('-').map(Number); return d + ' ' + months[m - 1] + ' ' + y; };
  function card(d) {      // рисуем заранее, при показе итога: по нажатию картинка уже готова
    if (!d.pic || !window.PGCard) return Promise.reject(new Error('нет рисунка')); if (d.made) return d.made; const pl = window.PGPl || ((n, a, b, c) => c);
    const facts = d.facts || [[fmt(d.time), 'время'], d.hints ? [d.hints, pl(d.hints, 'подсказка', 'подсказки', 'подсказок')] : ['0', 'подсказок']].concat(d.streak > 1 ? [[d.streak, pl(d.streak, 'день подряд', 'дня подряд', 'дней подряд')]] : []);
    d.made = window.PGCard.make({ game: d.path.split('/')[0], title: d.title, sub: d.sub || (d.date ? dayName(d.date) : ''), facts, pic: d.pic }); d.made.then((b) => { d.blob = b; }).catch(() => {}); return d.made;
  }
  const fileOf = (d) => new File([d.blob], 'pep-games-' + d.path.split('/')[0] + '.png', { type: 'image/png' });
  async function copyImage(d) { try { if (!window.ClipboardItem || !navigator.clipboard || !navigator.clipboard.write) return false; await Promise.race([navigator.clipboard.write([new ClipboardItem({ 'image/png': d.blob })]), new Promise((_, no) => setTimeout(() => no(new Error('time')), 2500))]); return true; } catch (e) { return false; } }
  function save(d) { const u = URL.createObjectURL(d.blob), a = document.createElement('a'); a.href = u; a.download = 'pep-games-' + d.path.split('/')[0] + '.png'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); }
  async function share(d) {
    try { await Promise.race([card(d), new Promise((_, no) => setTimeout(() => no(new Error('time')), 6000))]); } catch (e) { return send(text(d)); }
    const t = text(d); if (PHONE()) { const at = Date.now(), files = [fileOf(d)], q = { files, text: (d.short || t.split('\n')[0]) + '\n' + SITE + (d.path || '') };
      if (navigator.canShare && navigator.canShare(q)) try { return await navigator.share(q); } catch (e) { if (e && e.name === 'AbortError' && Date.now() - at > 700) return; } else return send(t); }
    sheet(t, null, d);
  }
  // кнопка под строкой рекордов в окне победы
  function attach(host, d) {
    if (!host) return; let b = host.parentNode.querySelector('.pgs-share'); if (b) b.remove();
    b = document.createElement('button'); b.type = 'button'; b.className = 'pgs-share'; b.textContent = '📤 Поделиться результатом'; b.onclick = () => share(d); setTimeout(() => card(d).catch(() => {}), 60);
    host.parentNode.insertBefore(b, host.nextSibling); return b;
  }
  // ---- сезонное оформление на главной: зимой снежинки, весной лепестки, осенью листья ----
  function season() {
    const old = document.querySelector('.pgs-season'); if (old) old.remove(); if (window.PGS.get().seasonal === false || !document.getElementById('pga-btn')) return;
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const m = new Date().getMonth() + 1, d = new Date().getDate(), md = m * 100 + d;
    const kind = md >= 1215 || md <= 115 ? 'snow' : md >= 920 && md <= 1130 ? 'leaf' : md >= 320 && md <= 515 ? 'petal' : null; if (!kind) return;
    const sym = { snow: ['❄', '❅', '❆'], leaf: ['🍂', '🍁', '🍂'], petal: ['🌸', '🌼', '🌸'] }[kind];
    const box = document.createElement('div'); box.className = 'pgs-season ' + kind; box.setAttribute('aria-hidden', 'true');
    for (let k = 0; k < (kind === 'snow' ? 14 : 9); k++) { const i = document.createElement('i'); i.textContent = sym[k % sym.length]; i.style.cssText = `left:${(k * 7.3 + Math.random() * 5) % 100}%;animation-duration:${11 + Math.random() * 9}s;animation-delay:${-Math.random() * 18}s;font-size:${12 + Math.random() * 12}px;opacity:${kind === 'snow' ? 0.85 : 0.5}`; box.appendChild(i); }
    document.body.appendChild(box);
  }
  const css = '.pgs-share { display:block; margin:10px auto 0; border:1px solid var(--k-line,var(--k-line)); background:var(--k-panel,var(--k-panel)); color:var(--k-tx,var(--k-tx)); padding:10px 16px; font:700 14px "Noto Sans",system-ui,sans-serif; cursor:pointer; } .pgs-share:hover { background:var(--k-hover,var(--k-hover)); }'
    + ' .pgs-sheet { position:fixed; inset:0; z-index:100000; display:flex; align-items:center; justify-content:center; padding:16px; background:rgba(0,0,0,.5); } .pgs-sheet > div { box-sizing:border-box; width:100%; max-width:400px; max-height:100%; overflow-y:auto; padding:20px; border:1px solid var(--k-line); border-radius:14px; background:var(--k-panel); color:var(--k-tx); font:400 14.5px/1.45 Geologica,"Noto Sans",system-ui,sans-serif; } .pgs-sheet h3 { margin:0 0 6px; font-size:20px; } .pgs-sheet p { margin:0 0 12px; min-height:42px; } .pgs-sheet pre { margin:0 0 12px; padding:12px; max-height:210px; overflow:auto; border:1px solid var(--k-line); border-radius:10px; font:inherit; white-space:pre-wrap; overflow-wrap:anywhere; user-select:text; -webkit-user-select:text; } .pgs-sheet .pic { display:block; width:auto; max-width:100%; height:min(46vh,430px); margin:0 auto 14px; border-radius:12px; } .pgs-sheet small { display:block; margin:6px 0 8px; font-size:13.5px; } .pgs-sheet .r { display:flex; gap:8px; } .pgs-sheet :is(a,button) { box-sizing:border-box; display:block; flex:1; width:100%; min-height:44px; margin:0 0 8px; padding:11px 6px; border:1px solid var(--k-line); border-radius:10px; background:var(--k-panel); color:var(--k-tx); font:600 14px Geologica,"Noto Sans",system-ui,sans-serif; text-align:center; text-decoration:none; cursor:pointer; } .pgs-sheet button.m { background:var(--k-tx); color:var(--k-panel); } .pgs-sheet button.x { margin:0; } .pgs-sheet :is(a,button):hover { filter:brightness(1.08); }'
    + ' .pgs-season { position:fixed; inset:0; pointer-events:none; z-index:1; overflow:hidden; } .pgs-season i { position:absolute; top:-40px; font-style:normal; animation:pgsFall linear infinite; } .pgs-season.snow i { color:#fff; text-shadow:0 0 1px #5E9DBF, 0 0 3px #8FC3DD; } @keyframes pgsFall { 0% { transform:translate(0,-40px) rotate(0deg); } 50% { transform:translate(30px,50vh) rotate(160deg); } 100% { transform:translate(-10px,105vh) rotate(320deg); } }';
  const st = document.createElement('style'); st.textContent = css; (document.head || document.documentElement).appendChild(st);
  // Новый год: 15 декабря — 14 января. Гирлянда и ёлка — в отдельном файле, в остальное время он не загружается
  const base = ((document.currentScript || {}).src || '').replace(/pg-settings\.js.*$/, '');
  function newYear() { const n = new Date(), md = (n.getMonth() + 1) * 100 + n.getDate(); if (!base || (md < 1215 && md > 114)) return; const j = document.createElement('script'); j.src = base + 'pg-newyear.js'; document.head.appendChild(j); }
  const seasonAll = () => { season(); newYear(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', seasonAll); else seasonAll();
  let seasonOn = window.PGS.get().seasonal !== false; window.addEventListener('pgs-change', () => { const v = window.PGS.get().seasonal !== false; if (v !== seasonOn) { seasonOn = v; season(); } });      // переключатель действует сразу
  window.PGShare = { text, share, send, copy, attach, card, dayName };
})();

// ============ App Check: Firebase принимает запросы только с нашего сайта (защита квоты от чужих скриптов) ============
// Ключ САЙТА reCAPTCHA (публичный, не секретный); он же указан в консоли Firebase: App Check → Apps → Fraud Defense (бывший reCAPTCHA Enterprise). С пустым ключом защита выключена.
window.PG_APPCHECK_KEY = window.PG_APPCHECK_KEY || '6LdtBE8uAAAAAAmMN46WjGIExqRxysYCDjpBmsng';
window.pgInitAppCheck = function (app) {
  const key = window.PG_APPCHECK_KEY; if (!key || !app) return Promise.resolve();
  // На странице Firebase подключают несколько модулей: все ждут один и тот же запуск, иначе второй успел бы обратиться к базе без отметки App Check.
  if (!app.__pgAppCheck) app.__pgAppCheck = (async () => {
    try { const AC = await import('https://www.gstatic.com/firebasejs/10.13.0/firebase-app-check.js');
      AC.initializeAppCheck(app, { provider: new AC.ReCaptchaEnterpriseProvider(key), isTokenAutoRefreshEnabled: true });
    } catch (e) { console.warn('App Check не запустился (без интернета это нормально):', e); }
  })();
  return app.__pgAppCheck;
};

// Когда вместо меню открывается сама игра, страница поднимается наверх: иначе на телефоне прокрутка меню сохраняется и верх доски оказывается обрезан.
(function () {
  const boot = () => {
    const g = document.getElementById('game-ui') || document.getElementById('game'); if (!g || !window.MutationObserver) return;
    const shown = () => getComputedStyle(g).display !== 'none'; let was = shown();
    new MutationObserver(() => { const now = shown(); if (now && !was) window.scrollTo(0, 0); was = now; }).observe(g, { attributes: true, attributeFilter: ['class', 'style'] });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();


// ============ Общее для игр с заданием дня: серия дней, защита начатой партии, смена суток ============
(function () {
  const key = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'), today = () => key(new Date());
  const before = (k) => { const [y, m, d] = k.split('-').map(Number); return key(new Date(y, m - 1, d - 1)); };
  // серия «живая», только если последнее задание решено сегодня или вчера
  window.PGStreak = (d) => (d && d.last && (d.last === today() || d.last === before(today())) ? d.streak || 0 : 0);
  window.PGDayBefore = before;
  // Победы в пасьянсах по вариантам: не меньше, чем насчитали достижения. В 2.17.0 запись с другого устройства могла затереть статистику.
  window.PGCardWins = (id, st) => { let c = {}; try { c = JSON.parse(localStorage.getItem('pgAch') || '{}').c || {}; } catch (e) {} const n = (x) => +x || 0, a = id === 'spider' ? { 2: n(c.sp2), 4: n(c.sp4) } : { 3: n(c.kl3) }; a[1] = Math.max(0, n(id === 'spider' ? c.sp : c.kl) - Object.values(a).reduce((x, y) => x + y, 0)); const o = {}; for (const k in a) { const v = ((st || {}).v || {})[k] || {}, w = Math.max(n(v.w), a[k]); o[k] = { w, p: Math.max(n(v.p), w) }; } return o; };
  const SAVE = { sudoku: 'sudokuSave', crossword: 'crosswordSave', nonogram: 'nonogramSave', words: 'wordsSave', code: 'codeSave', klondike: 'klondikeSave', spider: 'spiderSave', sto: 'stoSave' };
  const BUSY = { sto: 'Начатая игра ещё не закончена. Новая займёт её место.', sudoku: 'Начатое судоку ещё не закончено. Новое займёт его место.', crossword: 'Начатый кроссворд ещё не закончен. Новый займёт его место.', nonogram: 'Начатая головоломка ещё не закончена. Новая займёт её место.', words: 'Начатый филворд ещё не закончен. Новый займёт его место.', code: 'Начатый ключворд ещё не закончен. Новый займёт его место.', klondike: 'Начатый пасьянс ещё не закончен. Новый займёт его место.', spider: 'Начатый пасьянс ещё не закончен. Новый займёт его место.' };
  // есть ли что терять в сохранении: хоть один ход или больше 20 секунд
  window.PGDirty = (g, s) => { if (!s) return false; try {
    if (g === 'klondike' || g === 'spider') return s.mv.length > 0; if (g === 'sto') return s.round > 1 || !!(s.cur && (s.cur.open.length || s.cur.strikes)); if ((s.time || 0) > (g === 'words' || g === 'code' ? 20 : 20000)) return true;
    if (g === 'sudoku') return s.val.join() !== s.puz.join() || s.notes.some(Boolean); if (g === 'crossword') return s.val.some(Boolean); if (g === 'words') return s.found.length > 0 || s.hints > 0; if (g === 'code') return s.ans.filter(Boolean).length > s.p.keys.length;
    if (g === 'nonogram') { let n = 0; for (const c of s.cells) if (c !== '0') n++; return n > (s.givens || []).length; } } catch (e) {} return true; };
  // Последние шаги «отменить / вернуть» хранятся вместе с игрой: их можно отменить и после перезапуска. Размер ограничен, чтобы сохранение оставалось небольшим
  window.PGHist = { cut(list, size, max) { const out = []; let n = 0; for (let i = list.length - 1; i >= 0 && out.length < 100; i--) { n += size(list[i]); if (n > max) break; out.unshift(list[i]); } return out; }, ok: (list, good) => (Array.isArray(list) && list.every((x) => { try { return good(x); } catch (e) { return false; } }) ? list : []) };
  const keyFor = (g) => (window.PGSlot && window.PGSlot(g)) || SAVE[g];      // у судоку для особых видов своё сохранение
  window.PGUnfinished = (g) => { try { const s = JSON.parse(localStorage.getItem(keyFor(g)) || 'null'); return !!s && !s.done && window.PGDirty(g, s); } catch (e) { return false; } };
  // начать обычную партию, но сначала спросить, если она сотрёт незаконченную
  window.PGFresh = (g, go) => { if (!window.PGUnfinished(g)) return go(); let s = null; try { s = JSON.parse(localStorage.getItem(keyFor(g))); } catch (e) {} window.PGAsk('Начать новую игру?', s && s.mode === 'line' ? 'Начатый поиск слов ещё не закончен. Новый займёт его место.' : BUSY[g], 'Начать', go); };
  // число и слово к нему: 1 ход, 2 хода, 5 ходов
  window.PGPl = (n, a, b, c) => { const x = Math.abs(n) % 100, y = x % 10; return y === 1 && x !== 11 ? a : y >= 2 && y <= 4 && (x < 12 || x > 14) ? b : c; };
  // «Новая игра» и «Задание дня» не стирают начатую партию молча; начатое задание дня продолжается с того же места
  window.PGAsk = (title, text, yes, go) => {
    const o = document.createElement('div'); o.className = 'pg-ask'; o.innerHTML = '<div role="dialog" aria-modal="true"><b></b><p></p><div class="bt"><button type="button" class="no">Отмена</button><button type="button" class="go"></button></div></div>';
    o.querySelector('b').textContent = title; o.querySelector('p').textContent = text; o.querySelector('.go').textContent = yes; const close = () => { o.remove(); document.removeEventListener('keydown', esc, true); }, esc = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
    o.querySelector('.no').onclick = close; o.onclick = (e) => { if (e.target === o) close(); }; o.querySelector('.go').onclick = () => { close(); go(); }; document.addEventListener('keydown', esc, true); document.body.appendChild(o); o.querySelector('.go').focus();
  };
  // Ссылка «Продолжить» с главной: ?continue=ключ сохранения — сразу открываем эту игру теми же кнопками, что и в меню
  (() => {
    const m = /[?&]continue=(\w+)/.exec(location.search); if (!m) return; const k = window.PGContinue = m[1]; try { history.replaceState(null, '', location.pathname); } catch (e) {}
    const ids = /VarSave$/.test(k) ? ['var-btn'] : /ArchWeekSave$/.test(k) ? ['old-archw-btn'] : k === 'fiveArchSave' ? ['m-arch'] : /ArchSave$/.test(k) ? ['old-arch-btn'] : /WeekSave$/.test(k) ? ['old-week-btn', 'week-btn'] : k === 'fiveDailySave' ? ['m-daily'] : k === 'fiveSave' ? ['m-free'] : /DailySave$/.test(k) ? ['old-daily-btn', 'daily-btn'] : ['resume-btn'], shown = (e) => e && !e.disabled && e.getClientRects().length > 0; let n = 0;
    const go = () => { if (localStorage.getItem(k) === null) return; const b = ids.map((i) => document.getElementById(i)).find(shown); if (b && b.onclick !== null || (b && b.getAttribute('onclick'))) { b.click(); return; } if (n++ < 60) setTimeout(go, 100); }; const run = () => setTimeout(go, 60); if (document.readyState === 'complete') run(); else window.addEventListener('load', run);
  })();
  // выбор из двух равных вариантов: закрыть, не ответив, нельзя
  window.PGChoose = (title, text, one, two) => {
    document.querySelectorAll('.pg-ask.two').forEach((e) => e.remove()); const o = document.createElement('div'); o.className = 'pg-ask two'; o.innerHTML = '<div role="dialog" aria-modal="true"><b></b><p></p><div class="bt"><button type="button" class="go"></button><button type="button" class="no"></button></div></div>';
    o.querySelector('b').textContent = title; o.querySelector('p').textContent = text; [['.go', one], ['.no', two]].forEach(([q, x]) => { const e = o.querySelector(q); e.textContent = x[0]; e.onclick = () => { o.remove(); x[1](); }; }); document.body.appendChild(o); o.querySelector('.go').focus();
  };
  let pass = false;
  document.addEventListener('click', (e) => {
    const g = document.documentElement.dataset.game, b = e.target.closest && e.target.closest('#new-btn'); if (pass || !b || !SAVE[g] || g === 'klondike' || g === 'spider') return;
    const rc = document.getElementById('resume-card'); if (!rc || (!window.PGSlot && rc.classList.contains('hidden')) || !window.PGUnfinished(g)) return;
    e.preventDefault(); e.stopPropagation(); window.PGFresh(g, () => { pass = true; b.click(); pass = false; });
  }, true);
  // страница открыта со вчера: меню обновляем, чтобы задание дня было сегодняшним
  // приложение могло днями висеть открытым: вернулись на вкладку или в меню игры — проверяем, не вышла ли новая версия, чтобы устройства не работали на разных.
  // Обновляемся, только когда прерывать нечего: не идёт партия или слово, не ждём соперника, не открыто окно, ничего не печатают
  const ver = (t) => (/(\d+\.\d+\.\d+) · \d+ [а-я]+ 20\d\d/.exec(t) || [])[1], seen = (e) => !!e && e.getClientRects().length > 0; let asked = Date.now(), menuWas = true;
  const menuEl = () => document.getElementById('menu') || document.getElementById('setup');
  function idle() {
    const g = document.documentElement.dataset.game, f = window.__five, a = document.activeElement; if (g === 'five') { if (!f || !f.G || (f.G.guesses.length && !f.G.done) || f.G.cur) return false; } else if (g !== 'home' && !seen(menuEl())) return false;
    return !document.hidden && !seen(document.getElementById('wait-title')) && !(a && /^(INPUT|TEXTAREA)$/.test(a.tagName) && a.type !== 'range' && a.type !== 'checkbox' && a.value) && ![...document.querySelectorAll('.ov, .pg-ask, .pg-ov, .pga-ov, [role=dialog]')].some(seen);
  }
  async function renew() {
    if (document.hidden || navigator.onLine === false || Date.now() - asked < 600000 || !idle()) return; asked = Date.now();
    try { const mine = ver(document.documentElement.innerHTML), r = await fetch(location.pathname, { cache: 'no-cache' }), now = r.ok && ver(await r.text()); if (mine && now && now !== mine && idle()) location.reload(); } catch (e) {}
  }
  document.addEventListener('visibilitychange', renew);
  document.addEventListener('DOMContentLoaded', () => { const m = menuEl(); if (!m || !window.MutationObserver) return; menuWas = seen(m); new MutationObserver(() => { const now = seen(m); if (now && !menuWas) setTimeout(renew, 1500); menuWas = now; }).observe(m, { attributes: true, attributeFilter: ['class', 'style'] }); });
  const day = today(); document.addEventListener('visibilitychange', () => { const m = document.getElementById('menu'); if (!document.hidden && today() !== day && m && !m.classList.contains('hidden') && !document.querySelector('.ov, .pg-ask')) location.reload(); });
})();

// ============ Праздничные бумажки при победе (в цветах игры; выключаются системной настройкой «меньше движения») ============
window.PGFx = function () {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || document.querySelector('.pg-fx')) return;
  const cv = document.createElement('canvas'), dpr = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = innerHeight, g = getComputedStyle(document.documentElement).getPropertyValue('--g').trim() || '#3FA675';
  cv.className = 'pg-fx'; cv.width = W * dpr; cv.height = H * dpr; cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:200'; document.body.appendChild(cv);
  const x = cv.getContext('2d'), ny = document.documentElement.classList.contains('ny'), cols = ny ? ['#D32F3A', '#F6C83F', '#2FA36B', '#FFFEFA', '#8CC8EE'] : [g, '#F6C83F', '#E9573F', '#4C8FD6', '#FFFEFA', '#3FA675'], n = Math.min(140, 60 + W / 10), P = [];
  for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1; P.push({ x: s > 0 ? -10 : W + 10, y: H * (0.55 + Math.random() * 0.25), vx: s * (3 + Math.random() * 9) * Math.sqrt(W / 900 + 0.25), vy: -(8 + Math.random() * 11) * Math.sqrt(H / 800), w: 6 + Math.random() * 6, h: 9 + Math.random() * 7, a: Math.random() * 6, va: (Math.random() - 0.5) * 0.35, c: cols[i % cols.length], t: Math.random() * 6 }); }
  let last = performance.now(), T = 0; const step = (now) => {
    const k = Math.min(3, (now - last) / 16.7); last = now; T += k; x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H); x.globalAlpha = Math.max(0, Math.min(1, (170 - T) / 40));
    for (const p of P) { p.vx *= Math.pow(0.985, k); p.vy = Math.min(4.2, p.vy + 0.36 * k); p.x += p.vx * k; p.y += p.vy * k; p.a += p.va * k; p.t += 0.16 * k; x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.scale(1, Math.cos(p.t)); x.fillStyle = p.c; if (ny && p.c === '#8CC8EE') { x.font = p.h * 1.9 + 'px sans-serif'; x.fillText('❄', -p.h * 0.9, p.h * 0.6); } else x.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); x.restore(); }
    if (T < 170) requestAnimationFrame(step); else cv.remove(); }; requestAnimationFrame(step);
};

// ============ Окно коллекции: главы с номерами заданий (ключворды, филворды, судоку) ============
// o: title, text, chapters: [{ name, note, items: [{ id, label, sub }] }], done — Set решённых id, now — начатое, pick(id), rows — главы в одну строку
window.PGSet = {
  next: (o) => { for (const c of o.chapters) for (const x of c.items) if (!o.done.has(x.id)) return x; return null; },
  open(o) {
    const old = document.querySelector('.pg-set'); if (old) old.remove(); const ov = document.createElement('div'), was = document.activeElement, all = o.chapters.reduce((n, c) => n + c.items.length, 0), got = o.chapters.reduce((n, c) => n + c.items.filter((x) => o.done.has(x.id)).length, 0), nx = window.PGSet.next(o); ov.className = 'pg-set'; ov.innerHTML = '<div role="dialog" aria-modal="true" aria-labelledby="pg-set-t"><h3 id="pg-set-t"></h3><p></p><div class="bar"><i></i></div><button type="button" class="go"></button><div class="l"></div><button type="button" class="x">Закрыть</button></div>';
    ov.querySelector('h3').textContent = o.title; ov.querySelector('p').textContent = `${o.text} Решено ${got} из ${all}.`; ov.querySelector('.bar i').style.width = 100 * got / all + '%'; const go = ov.querySelector('.go'); go.textContent = o.now != null ? 'Продолжить начатое' : got ? 'Следующее задание' : 'Начать с первого'; go.hidden = !nx && o.now == null; go.onclick = () => { close(); o.pick(o.now != null ? o.now : nx.id); };
    ov.querySelector('.l').innerHTML = o.chapters.map((c, i) => { const d = c.items.filter((x) => o.done.has(x.id)).length; return `<section class="${o.rows ? 'row' : ''}"><h4>${c.name}<small>${d === c.items.length ? '✓ пройдено' : d ? `${d} из ${c.items.length}` : c.note || ''}</small></h4><div>${c.items.map((x) => `<button type="button" data-c="${i}" data-id="${x.id}" class="${o.done.has(x.id) ? 'done' : ''}${o.now === x.id ? ' now' : ''}" aria-label="${c.name}, ${x.label}${x.sub ? ', ' + x.sub : ''}${o.done.has(x.id) ? ', решено' : ''}">${x.label}${x.sub ? `<small>${x.sub}</small>` : ''}</button>`).join('')}</div></section>`; }).join('');
    function close() { ov.remove(); document.removeEventListener('keydown', key, true); if (was && was.focus) was.focus({ preventScroll: true }); } const key = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } };
    document.addEventListener('keydown', key, true); ov.onclick = (e) => { const b = e.target.closest('[data-id]'); if (b) { close(); o.pick(+b.dataset.id); } else if (e.target === ov || e.target.closest('.x')) close(); }; document.body.appendChild(ov); const cur = ov.querySelector(`[data-id="${o.now != null ? o.now : nx ? nx.id : -1}"]`); if (cur && got) cur.scrollIntoView({ block: 'center' }); ov.firstChild.scrollTop = Math.max(0, ov.firstChild.scrollTop - 60); go.focus({ preventScroll: true });
  }
};
{ const st = document.createElement('style'); st.textContent = '.pg-set { position:fixed; inset:0; z-index:400; background:rgba(20,26,22,.5); display:flex; align-items:center; justify-content:center; padding:16px; } .pg-set > div { box-sizing:border-box; width:100%; max-width:600px; max-height:calc(100dvh - 32px); overflow-y:auto; border-radius:22px; padding:22px; background:var(--k-panel); color:var(--k-tx); } .pg-set h3 { margin:0 0 8px; font-size:23px; } .pg-set p { margin:0 0 12px; color:var(--k-mu); font-size:14px; line-height:1.5; } .pg-set .bar { height:8px; border-radius:4px; background:var(--k-hover); overflow:hidden; } .pg-set .bar i { display:block; height:100%; background:var(--k-acc); } .pg-set button { border:1px solid var(--k-line); border-radius:12px; background:var(--k-surf); color:var(--k-tx); font:650 15px inherit; font-family:inherit; cursor:pointer; } .pg-set .go, .pg-set .x { display:block; width:100%; min-height:48px; margin-top:14px; } .pg-set .go { background:var(--k-acc); border-color:var(--k-acc); color:#fff; } .pg-set .go[hidden] { display:none; } .pg-set h4 { margin:18px 0 8px; font-size:15.5px; display:flex; justify-content:space-between; align-items:baseline; gap:10px; } .pg-set h4 small { font-weight:400; font-size:13px; color:var(--k-mu); text-align:right; } .pg-set section > div { display:grid; grid-template-columns:repeat(auto-fill,minmax(52px,1fr)); gap:7px; } .pg-set section button { min-height:44px; padding:5px 0; } .pg-set section button small { display:block; font-size:11px; font-weight:400; opacity:.8; } .pg-set .done { background:var(--k-acc); border-color:var(--k-acc); color:#fff; } .pg-set .now { outline:2px solid var(--k-tx); outline-offset:1px; } .pg-set .row { display:grid; grid-template-columns:minmax(0,1fr) auto; align-items:center; gap:10px; border-top:1px solid var(--k-line); padding:9px 0; margin-top:0; } .pg-set .row:first-child { margin-top:14px; } .pg-set .row h4 { display:block; margin:0; } .pg-set .row h4 small { display:block; text-align:left; margin-top:1px; } .pg-set .row > div { grid-template-columns:repeat(4,48px); }'; document.head.appendChild(st); }

// ============ Незаметное обновление открытой страницы ============
// При каждом открытии сайт и так берёт свежие файлы. Здесь — про вкладку, которая висит давно, и приложение, которое свернули и развернули.
// Узнаём из version.json, что вышла новая версия, и перезагружаем страницу, только когда это никому не мешает: открыто меню, нет окон, музыки, ожидания соперника и набранного текста.
// Лучше всего — пока вкладка скрыта; иначе — сразу при возвращении, пока ничего не нажали, или после двух минут без действий. Идущую игру не трогаем никогда
window.PGVersion = '3.0.1';
(function () {
  const src = (document.currentScript || {}).src || ''; if (!src || window.PGUpdate) return; const FILE = src.replace(/shared\/pg-settings\.js.*$/, 'version.json'), KEY = 'pgUpdate', IDLE = 120000;
  let fresh = null, last = 0, input = Date.now(), back = 0, going = false;
  const newer = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; };
  const seen = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
  function quiet() {
    try {
      if (window.PGQuiet) { if (!window.PGQuiet()) return false; } else { const m = document.getElementById('menu') || document.getElementById('setup'), g = document.getElementById('game') || document.getElementById('game-ui'); if ((m && !seen(m)) || seen(g)) return false; }
      if (['setup-view-waiting', 'setup-view-join-prompt', 'v-wait', 'v-invite', 'lobby'].some((i) => seen(document.getElementById(i)))) return false;
      if (window.PGMusic && window.PGMusic.state !== 'off') return false; if (window.PGTutor && window.PGTutor.active && window.PGTutor.active()) return false;
      if ([...document.querySelectorAll('[role="dialog"], .pg-ov, .pg-ask, .ov, .pga-ov, .pgf-ov, .pgi-ov, .pgl-ov, .pgs-sheet')].some(seen)) return false;
      const a = document.activeElement; if (a && (a.isContentEditable || /^(TEXTAREA|SELECT)$/.test(a.tagName) || (a.tagName === 'INPUT' && !/^(button|checkbox|radio|range)$/.test(a.type)))) return false;
      if ([...document.querySelectorAll('textarea')].some((t) => t.value && seen(t))) return false;
      for (let e = document.elementFromPoint(innerWidth / 2, innerHeight / 2); e && e !== document.body; e = e.parentElement) if (getComputedStyle(e).position === 'fixed') { const r = e.getBoundingClientRect(); if (r.width > innerWidth * 0.6 && r.height > innerHeight * 0.6 && e.id !== 'menu' && e.id !== 'setup') return false; }      // поверх меню открыто окно
      return true;
    } catch (e) { return false; }
  }
  function apply() {
    if (!fresh || going || navigator.onLine === false) return; const now = Date.now(); if (!document.hidden && !(back && input < back && now - back < 6000) && now - Math.max(input, back) < (window.__pgIdle || IDLE)) return; if (!quiet()) return;
    // GitHub раздаёт новые файлы не мгновенно: если после перезагрузки версия прежняя, повторяем не чаще раза в десять минут и не больше трёх раз
    try { const o = JSON.parse(sessionStorage.getItem(KEY) || '{}'), n = o.v === fresh ? o.n : 0; if (n && (n >= 3 || now - o.t < 600000)) return; sessionStorage.setItem(KEY, JSON.stringify({ v: fresh, n: n + 1, t: now })); if (!sessionStorage.getItem(KEY)) return; } catch (e) { return; }
    going = true; location.reload();
  }
  async function check() {
    if (going || navigator.onLine === false || Date.now() - last < (window.__pgUpdGap || 60000)) return apply(); last = Date.now();
    try { const r = await fetch(FILE, { cache: 'no-store' }), v = r.ok && (await r.json()).version; if (/^\d+\.\d+\.\d+$/.test(v || '') && newer(v, window.PGVersion)) fresh = v; } catch (e) {} apply();
  }
  ['pointerdown', 'keydown', 'wheel', 'touchstart', 'input'].forEach((n) => window.addEventListener(n, () => { input = Date.now(); }, { capture: true, passive: true }));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) back = Date.now(); check(); }); window.addEventListener('pageshow', (e) => { if (e.persisted) { back = Date.now(); check(); } }); window.addEventListener('online', () => setTimeout(check, 3000));
  setInterval(() => { if (Date.now() - last > 600000) check(); else apply(); }, 15000); setTimeout(check, 8000);
  window.PGUpdate = { check, quiet, newer, get found() { return fresh; } };
})();
