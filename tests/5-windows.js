// Ни одна кнопка не должна уходить за край окна или прятаться под другой
const { GAMES, page, wait } = require('./lib'), SIZES = [[340, 620], [420, 800], [600, 480], [765, 620], [905, 620], [1100, 800], [1280, 480]];
const probe = () => {
  const vw = document.documentElement.clientWidth, vh = innerHeight, bad = [], wide = Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - vw; if (wide > 1) bad.push('страница шире окна на ' + wide); const name = (e) => (e.id ? '#' + e.id : e.tagName.toLowerCase()) + ' «' + (e.textContent.trim() || e.title || e.getAttribute('aria-label') || '').slice(0, 16) + '»';
  const seen = (e) => { const s = getComputedStyle(e), r = e.getBoundingClientRect(); return s.visibility !== 'hidden' && s.display !== 'none' && r.width > 0; }, box = [...document.querySelectorAll('.pg-ov, [role=dialog]')].filter(seen).pop();
  for (const e of (box || document).querySelectorAll('button, a, select')) { const s = getComputedStyle(e), r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2 || s.visibility === 'hidden' || s.opacity === '0') continue; let scroll = false; for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) if (/auto|scroll/.test(getComputedStyle(a).overflowX) && a.scrollWidth > a.clientWidth + 1) scroll = true; if (!scroll && (r.right > vw + 1 || r.left < -1)) bad.push(name(e) + ' за краем'); if (e.tagName === 'BUTTON' && [...e.childNodes].some((n) => { if (n.nodeType !== 3 || !n.textContent.trim()) return false; const t = document.createRange(); t.selectNodeContents(n); const q = t.getBoundingClientRect(); return q.width > 0 && (q.right > r.right + 1 || q.left < r.left - 1); })) bad.push(name(e) + ' текст не помещается'); }
  if (box) { const q = box.querySelector('.pg-panel') || box.firstElementChild, r = q && q.getBoundingClientRect(); let ok = false; for (let a = q; a; a = a.parentElement) if (/auto|scroll/.test(getComputedStyle(a).overflowY)) ok = true; if (r && (r.top < -1 || r.bottom > vh + 1) && !ok) bad.push('окно не помещается и не прокручивается'); } return bad;
};
module.exports = async ({ b, url, report }) => {
  for (const g of [''].concat(GAMES, 'chess/puzzles', 'chess/openings', 'chess/endgames', 'sudoku/learn', 'draughts/tasks', 'draughts/openings', 'nonogram/color')) {
    const p = await page(b, report), found = {}; await p.open(url + (g ? g + '/' : ''));
    for (const st of ['меню', 'игра', 'настройки']) {
      if (st === 'игра') { if (!g) continue; await p.click({ chess: '#start-btn', draughts: '#start-btn', sto: '#play-btn', five: '#m-free', 'chess/openings': '.op', 'draughts/openings': '.op', 'chess/endgames': '#list button', 'sudoku/learn': '[data-k]' }[g] || '#new-btn'); await wait(1600); await p.tidy(); } if (st === 'настройки') { await p.evaluate(() => openPgSettings()); await wait(200); }
      for (const [width, height] of SIZES) { await p.setViewportSize({ width, height }); await wait(130); for (const x of await p.evaluate(probe)) (found[st + ': ' + x] ||= []).push(width + '×' + height); }
    }
    const l = Object.entries(found); report(!l.length, (g || 'главная') + ': всё помещается', l.slice(0, 4).map(([k, v]) => `${k} (${v.join(', ')})`).join('; ')); await p.context().close();
  }
};
