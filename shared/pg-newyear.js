// ============ Новогоднее оформление: гирлянда, ёлка, снег на карточках, отсчёт до Нового года ============
// Загружается из pg-settings.js только с 15 декабря по 14 января и только если включено «Сезонное оформление». Удалять ничего не нужно: уйдёт само.
(function () {
  'use strict';
  const root = document.documentElement, COL = ['#E5383B', '#F6C83F', '#2FA36B', '#3D7FE0', '#F28A3C'], NS = 'http://www.w3.org/2000/svg';
  const css = `
.ny-g { position:absolute; left:0; top:0; width:100%; pointer-events:none; overflow:visible; display:block; } .ny-g .w { fill:none; stroke:#2C5B43; stroke-width:2; } html[data-theme="dark"] .ny-g .w { stroke:#5E8C73; }
.ny-g .b { cursor:pointer; pointer-events:auto; } .ny-g .b ellipse { animation:nyTw 2.4s ease-in-out infinite; } .ny-g .b:nth-of-type(3n+1) ellipse { animation-delay:-.8s; } .ny-g .b:nth-of-type(3n+2) ellipse { animation-delay:-1.6s; }
.ny-g[data-m="1"] .b ellipse { animation:nyBl 1.2s steps(1) infinite; } .ny-g[data-m="1"] .b:nth-of-type(even) ellipse { animation-delay:-.6s; } .ny-g[data-m="2"] .b ellipse { animation:none; }
@keyframes nyTw { 50% { opacity:.42; } } @keyframes nyBl { 50% { opacity:.25; } }
html.ny[data-game="home"] body { position:relative; } html.ny[data-game="home"] .top { margin-top:30px; }
html.ny .home-head { position:relative; padding-right:clamp(92px,17vw,210px); }
.ny-tree { position:absolute; right:clamp(0px,2vw,26px); bottom:0; height:min(100%,190px); width:auto; aspect-ratio:150/190; border:none; background:none; padding:0; cursor:pointer; -webkit-tap-highlight-color:transparent; } .ny-tree svg { display:block; width:100%; height:100%; overflow:visible; } .ny-tree .l { animation:nyTw 2s ease-in-out infinite; } .ny-tree .l:nth-of-type(odd) { animation-delay:-1s; } .ny-tree:hover svg { transform:rotate(-2deg); transform-origin:50% 100%; transition:transform .3s; }
.ny-count { margin-top:12px !important; font-weight:600; color:var(--k-tx) !important; } .ny-count b { color:#D32F3A; } html[data-theme="dark"] .ny-count b { color:#FF8A8F; }
html.ny .game::before { content:''; position:absolute; left:0; right:0; top:-3px; height:19px; border-radius:22px 22px 0 0; pointer-events:none; filter:drop-shadow(0 1px 1px rgba(40,60,70,.28)); background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='19'%3E%3Cpath d='M0 0h120v9c-7 0-8 5-15 5s-9-6-17-6-9 10-17 10-9-8-18-8-10 5-18 5-9-7-16-7-9 1-19 1z' fill='%23fff'/%3E%3C/svg%3E") 0 0/120px 19px repeat-x; } html[data-theme="dark"].ny .game::before { opacity:.9; }
html.ny .pg-hero { padding-top:78px; overflow:hidden; } html.ny .pg-hero :is(.back-hub, .gear, .pg-gear) { top:32px; }
@media (max-width:620px) { html.ny .game::before { height:14px; background-size:88px 14px; border-radius:18px 18px 0 0; } html.ny[data-game="home"] .top { margin-top:26px; } html.ny .home-head { padding-right:84px; } .ny-tree { height:112px; right:0; } }
@media (prefers-reduced-motion:reduce) { .ny-g .b ellipse, .ny-tree .l { animation:none !important; } }`;
  const st = document.createElement('style'); st.textContent = css;
  // гирлянда: провод провисает волнами, лампочки висят на нём; нажатие на лампочку меняет режим мигания
  function garland(host, o) {
    const W = Math.round(host.clientWidth); if (!W) return; const n = Math.max(2, Math.round(W / o.span)), step = W / n, per = o.per, s = document.createElementNS(NS, 'svg'); let old = host.querySelector(':scope > .ny-g'), mode = old ? old.dataset.m : '0'; if (old) old.remove();
    s.setAttribute('class', 'ny-g'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('viewBox', `0 0 ${W} ${o.h}`); s.style.height = o.h + 'px'; s.dataset.m = mode; let d = 'M0 2', h = '', k = 0;
    for (let i = 0; i < n; i++) { const x0 = i * step; d += ` Q${x0 + step / 2} ${2 + o.sag * 2} ${x0 + step} 2`; for (let j = 0; j < per; j++) { const t = (j + 0.5) / per, x = x0 + step * t, y = 2 + o.sag * 4 * t * (1 - t), r = o.r, ang = (0.5 - t) * -16; h += `<g class="b" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${ang.toFixed(1)})"><rect x="${-r * 0.45}" y="-1" width="${r * 0.9}" height="${r * 0.8}" rx="1" fill="#31463B"/><ellipse cx="0" cy="${r * 1.75}" rx="${r * 0.82}" ry="${r * 1.2}" fill="${COL[k++ % COL.length]}"/><circle cx="${-r * 0.25}" cy="${r * 1.35}" r="${r * 0.2}" fill="#fff" opacity=".75"/></g>`; } }
    s.innerHTML = `<path class="w" d="${d}"/>${h}`; host.insertBefore(s, host.firstChild); s.addEventListener('click', (e) => { if (e.target.closest('.b')) s.dataset.m = (+s.dataset.m + 1) % 3; });
  }
  function tree() {
    const T = [[34, 46, 28], [66, 62, 44], [104, 84, 62]], L = [[62, 60], [88, 66], [52, 92], [76, 96], [100, 90], [40, 128], [64, 134], [90, 130], [112, 126], [30, 158], [58, 162], [84, 160], [118, 158]]; let g = '';
    const tier = (y0, y1, w, c) => `<path d="M75 ${y0} L${75 + w} ${y1} Q${75 + w * 0.7} ${y1 + 7} ${75 + w * 0.5} ${y1} Q${75 + w * 0.25} ${y1 + 8} 75 ${y1 + 1} Q${75 - w * 0.25} ${y1 + 8} ${75 - w * 0.5} ${y1} Q${75 - w * 0.7} ${y1 + 7} ${75 - w} ${y1} Z" fill="${c}"/>`;
    g += '<rect x="67" y="162" width="16" height="24" rx="2" fill="#7A4B2A"/>' + tier(88, 168, 60, '#1F6B47') + tier(54, 124, 46, '#27805A') + tier(22, 80, 32, '#30966A');
    L.forEach(([x, y], i) => { g += `<circle class="l" cx="${x}" cy="${y}" r="4.6" fill="${COL[(i * 2 + 1) % COL.length]}"/>`; });
    const star = Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 5.6 : 13, a = -Math.PI / 2 + i * Math.PI / 5; return `${(75 + r * Math.cos(a)).toFixed(1)},${(18 + r * Math.sin(a)).toFixed(1)}`; }).join(' ');
    g += `<polygon points="${star}" fill="#F6C83F" stroke="#D9A21B" stroke-width="1"/>`;
    const gift = (x, w, h, c, r) => `<g><rect x="${x}" y="${188 - h}" width="${w}" height="${h}" rx="2" fill="${c}"/><rect x="${x + w / 2 - 2.5}" y="${188 - h}" width="5" height="${h}" fill="${r}"/><path d="M${x + w / 2} ${188 - h} q-9 -9 -9 -2 q0 3 9 2 q9 1 9 -2 q0 -7 -9 2" fill="${r}"/></g>`;
    return `<svg viewBox="0 0 150 190" aria-hidden="true">${g}${gift(14, 30, 24, '#D32F3A', '#FFE9A8')}${gift(98, 24, 18, '#3D7FE0', '#FFFEFA')}</svg>`;
  }
  const pl = (n, a, b, c) => (n % 10 === 1 && n % 100 !== 11 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? b : c);
  function countText() { const n = new Date(); if (n.getMonth() === 0) return `С Новым <b>${n.getFullYear()}</b> годом!`; const d = Math.round((new Date(n.getFullYear() + 1, 0, 1) - new Date(n.getFullYear(), n.getMonth(), n.getDate())) / 864e5); return d === 1 ? '<b>Завтра</b> Новый год!' : `До Нового года <b>${d} ${pl(d, 'день', 'дня', 'дней')}</b>`; }
  const home = root.dataset.game === 'home'; let day = '';
  function draw() { if (!root.classList.contains('ny')) return; if (home) garland(document.body, { span: innerWidth < 620 ? 190 : 250, per: innerWidth < 620 ? 5 : 6, sag: innerWidth < 620 ? 13 : 17, h: 48, r: innerWidth < 620 ? 5.5 : 6.5 }); const hero = document.querySelector('.pg-hero'); if (hero) garland(hero, { span: 190, per: 6, sag: 9, h: 34, r: 4.4 }); }
  function count() { const e = document.querySelector('.ny-count'); if (e && day !== new Date().toDateString()) { day = new Date().toDateString(); e.innerHTML = countText(); } }
  function on() {
    if (root.classList.contains('ny')) return; root.classList.add('ny'); document.head.appendChild(st);
    const hh = home && document.querySelector('.home-head'); if (hh) { const c = document.createElement('p'); c.className = 'ny-count'; hh.appendChild(c); day = ''; count(); const t = document.createElement('button'); t.type = 'button'; t.className = 'ny-tree'; t.title = 'С наступающим!'; t.setAttribute('aria-label', 'Новогодняя ёлка: нажмите, чтобы посыпалось конфетти'); t.innerHTML = tree(); t.onclick = () => window.PGFx && PGFx(); hh.appendChild(t); }
    draw();
  }
  function off() { if (!root.classList.contains('ny')) return; root.classList.remove('ny'); st.remove(); document.querySelectorAll('.ny-g, .ny-tree, .ny-count').forEach((e) => e.remove()); }
  const sync = () => (window.PGS.get().seasonal === false ? off() : on());
  window.addEventListener('pgs-change', sync); let rz = 0; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(draw, 120); }); setInterval(count, 60000);
  // меню скрыто во время партии — при возвращении ширина та же, но после поворота экрана гирлянду нужно перерисовать
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { count(); draw(); } });
  sync();
})();
