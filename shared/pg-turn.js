// ============ Оповещение о ходе соперника, если вы ушли на другую вкладку или в другое окно ============
// Заголовок вкладки мигает «Ваш ход», на значке появляется красная точка, звучит короткий сигнал (если звук включён),
// а с разрешения игрока браузер показывает обычное уведомление. Когда игрок возвращается, всё само убирается.
(function () {
  if (window.PGTurn || !window.PGS) return;
  const away = () => document.hidden || !document.hasFocus(), canNotify = 'Notification' in window;
  let title0 = null, icon0 = null, dotIcon = null, timer = null, note = null, on = false; const seen = new Set(), TAG = 'pg-turn-' + Math.random().toString(36).slice(2, 10);      // у каждой вкладки своё уведомление: две партии сразу друг другу не мешают
  const link = () => document.querySelector('link[rel="icon"]');
  // значок вкладки с красной точкой рисуем заранее
  function prepare() { const l = link(); if (!l || dotIcon) return; const im = new Image(); im.onload = () => { try { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 64; x.drawImage(im, 0, 0, 64, 64); x.beginPath(); x.arc(46, 18, 18, 0, 7); x.fillStyle = '#fff'; x.fill(); x.beginPath(); x.arc(46, 18, 14, 0, 7); x.fillStyle = '#E0302B'; x.fill(); dotIcon = c.toDataURL(); if (on) { icon0 = l.href; l.href = dotIcon; } } catch (e) {} }; im.src = l.href; }
  function clear() {
    if (note) { try { note.close(); } catch (e) {} note = null; } if (!on) return; on = false; clearInterval(timer); timer = null; document.title = title0; const l = link(); if (l && icon0) l.href = icon0; icon0 = null;
    if (navigator.serviceWorker) navigator.serviceWorker.getRegistration().then((r) => r && r.getNotifications && r.getNotifications({ tag: TAG }).then((a) => a.forEach((n) => n.close()))).catch(() => {});
  }
  const allowed = () => canNotify && Notification.permission === 'granted' && window.PGS.get().notify === true;
  function notify(head, text) {
    if (!allowed()) return; const o = { body: text || '', tag: TAG, renotify: true, silent: !window.PGS.get().sound, icon: new URL('icon-192.png', location.href).href, data: { url: location.href } };
    try { note = new Notification(head, o); note.onclick = () => { try { window.focus(); } catch (e) {} clear(); }; }
    catch (e) { if (navigator.serviceWorker) navigator.serviceWorker.ready.then((r) => { if (away() && r.active) r.active.postMessage({ pgNotify: [head, o] }); }).catch(() => {}); }      // на Android уведомления показывает служебный файл; он запоминает, из какой вкладки пришла просьба
  }
  // key — чтобы об одном и том же событии сообщить один раз (состояние партии приходит с сервера повторно)
  function ping(key, head, text) {
    if (seen.has(key)) return; seen.add(key); if (seen.size > 400) seen.delete(seen.values().next().value); if (!away()) return;
    if (!on) { on = true; title0 = document.title; const l = link(); if (l && dotIcon) { icon0 = l.href; l.href = dotIcon; } } else clearInterval(timer);
    let k = 0; const step = () => { document.title = k++ % 2 ? title0 : '🔴 ' + head; }; step(); timer = setInterval(step, 1200);
    if (window.PGSfx) window.PGSfx.play('turn'); notify(head, text);
  }
  const back = () => { if (!away()) clear(); };
  document.addEventListener('visibilitychange', back); window.addEventListener('focus', back); window.addEventListener('pointerdown', back); window.addEventListener('pagehide', clear);
  // ---------- переключатель «Уведомлять о ходе» ----------
  function rowHtml() {
    const d = canNotify && Notification.permission === 'denied', a = allowed(); if (!canNotify) return '';
    return `<div class="pgtn-row"><div><b>🔔 Уведомления о ходе</b><span>${d ? 'Запрещены в браузере. Нажмите на значок слева от адреса сайта и разрешите уведомления' : a ? 'Включены: браузер сообщит о ходе соперника' : 'Если уйдёте на другую вкладку, браузер сообщит о ходе соперника'}</span></div>${d ? '' : `<button type="button" class="pgtn-btn${a ? ' on' : ''}" aria-pressed="${a}">${a ? 'Выключить' : 'Включить'}</button>`}</div>`;
  }
  function paint() { document.querySelectorAll('[data-pgturn]').forEach((h) => { const t = rowHtml(); if (h.__t === t) return; h.__t = t; h.innerHTML = t; const b = h.querySelector('.pgtn-btn'); if (b) b.onclick = toggle; }); }
  async function toggle() { if (allowed()) window.PGS.set({ notify: false }); else { let p = Notification.permission; if (p === 'default') { try { p = await Notification.requestPermission(); } catch (e) {} } window.PGS.set({ notify: p === 'granted' }); } paint(); }
  const st = document.createElement('style'); st.textContent = '.pgtn-row { display:flex; align-items:center; gap:12px; text-align:left; border:1px solid var(--k-line); border-radius:12px; background:var(--k-surf); padding:10px 12px; margin:12px 0; font-size:13.5px; } .pgtn-row > div { flex:1 1 auto; min-width:0; } .pgtn-row b { display:block; } .pgtn-row span { color:var(--k-mu); font-size:12.5px; line-height:1.35; } .pgtn-btn { flex:none; border:1px solid var(--k-line); border-radius:10px; background:var(--k-panel); padding:8px 12px; font:600 13px Geologica,system-ui,sans-serif; cursor:pointer; color:var(--k-tx); } .pgtn-btn.on { background:var(--k-acc); color:#fff; border-color:var(--k-acc); }'; document.head.appendChild(st);
  window.addEventListener('pgs-change', paint); window.addEventListener('focus', paint);
  const go = () => { prepare(); paint(); }; if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
  window.PGTurn = { ping, clear, paint, get active() { return on; } };
})();
