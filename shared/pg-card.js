// ============ Открытка с результатом: картинка в цвете игры, на ней — сама сыгранная партия. Ответы заданий дня на картинке не видны ============
// PGCard.make({ game, title, sub, facts: [[значение, подпись]], pic }) → Promise<Blob>. pic — что нарисовать: { kind: 'five' | 'sudoku' | 'cells' | 'letters' | 'picture' | 'cards' | 'chess' | 'draughts' | 'table', … }
(function () {
  if (window.PGCard) return;
  const W = 1080, H = 1350, P = 84, SITE = 'pepdominator.github.io/pep-chess', FONT = 'Geologica, "Noto Sans", system-ui, sans-serif';
  const COL = { chess: ['#16493C', '#F2F4E6'], draughts: ['#A92F2B', '#FFF3EA'], sudoku: ['#BBD6F0', '#10294A'], crossword: ['#F6C83F', '#231C06'], nonogram: ['#2C3FA6', '#F1F3FF'], sto: ['#5C2352', '#FFEEF8'], words: ['#93D3B4', '#0D3327'], code: ['#F08B52', '#2C1206'], five: ['#25292F', '#F3F4F1'], klondike: ['#3FA675', '#04261A'], spider: ['#0F5B6B', '#EAF8FA'] };
  const BOX = { x: P, y: P, w: W - 2 * P, h: 720 };      // место под рисунок
  const font = (px, w) => `${w || 700} ${px}px ${FONT}`;
  function put(x, t, a, b, px, col, w, align) { x.font = font(px, w); x.fillStyle = col; x.textAlign = align || 'center'; x.fillText(t, a, b); }
  function fit(x, t, px, max, w) { x.font = font(px, w); while (px > 24 && x.measureText(t).width > max) x.font = font(px -= 2, w); return px; }
  function cut(x, t, px, max, w) { x.font = font(px, w); if (x.measureText(t).width <= max) return t; while (t && x.measureText(t + '…').width > max) t = t.slice(0, -1); return t.trimEnd() + '…'; }
  function round(x, a, b, w, h, r, col) { x.fillStyle = col; x.beginPath(); if (x.roundRect) x.roundRect(a, b, w, h, r); else x.rect(a, b, w, h); x.fill(); }
  // сетка по центру места под рисунок
  const place = (R, C, max) => { const s = Math.floor(Math.min(BOX.w / C, BOX.h / R, max || 999)); return { s, x: Math.round(W / 2 - s * C / 2), y: Math.round(BOX.y + BOX.h / 2 - s * R / 2) }; };
  const image = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  const DRAW = {
    five(x, p) { const q = place(p.rows.length, 5, 164), g = Math.round(q.s * 0.07); p.rows.forEach((r, i) => r.forEach((v, j) => round(x, q.x + j * q.s + g / 2, q.y + i * q.s + g / 2, q.s - g, q.s - g, q.s * 0.13, ['#59616B', '#D9A62E', '#3E9A5F'][v]))); },
    sudoku(x, p) {      // условие цифрами, решённое — цветными клетками
      const n = p.n, q = place(n, n), s = q.s, bw = n === 12 ? 4 : 3, w = s * n; x.fillStyle = '#fff'; x.fillRect(q.x, q.y, w, w);
      for (let i = 0; i < n * n; i++) { const a = q.x + (i % n) * s, b = q.y + ((i / n) | 0) * s; if (p.given[i]) put(x, String(p.given[i]), a + s / 2, b + s * 0.71, s * 0.6, '#143158'); else { x.fillStyle = p.hint && p.hint[i] ? '#FBE3A4' : '#8FBDEB'; x.fillRect(a, b, s, s); } }
      x.fillStyle = '#DCE8F5'; for (let i = 1; i < n; i++) { x.fillRect(q.x + i * s - 1, q.y, 2, w); x.fillRect(q.x, q.y + i * s - 1, w, 2); }
      x.fillStyle = '#143158'; const line = (a, b, c, d) => x.fillRect(q.x + a * s - 3, q.y + b * s - 3, c * s + 6, d * s + 6);
      if (p.reg) { for (let i = 0; i < n * n; i++) { const r = (i / n) | 0, c = i % n; if (c < n - 1 && p.reg[i] !== p.reg[i + 1]) line(c + 1, r, 0, 1); if (r < n - 1 && p.reg[i] !== p.reg[i + n]) line(c, r + 1, 1, 0); } } else { for (let i = bw; i < n; i += bw) line(i, 0, 0, n); for (let i = 3; i < n; i += 3) line(0, i, n, 0); }
      line(0, 0, n, 0); line(0, n, n, 0); line(0, 0, 0, n); line(n, 0, 0, n);
    },
    cells(x, p) {      // кроссворд и ключворд: настоящая сетка без букв. n — число в клетке
      const g = p.grid, q = place(g.length, g[0].length, 96), s = q.s, e = Math.max(1.5, s * 0.055);
      g.forEach((row, r) => row.forEach((c, k) => { if (!c) return; const a = q.x + k * s, b = q.y + r * s, n = p.num && p.num[r][k]; x.fillStyle = p.ink; x.fillRect(a - e / 2, b - e / 2, s + e, s + e); x.fillStyle = p.mark && p.mark(r, k) ? p.tint : '#FFFBF0'; x.fillRect(a + e / 2, b + e / 2, s - e, s - e); if (n && p.big && s > 20) put(x, String(n), a + s / 2, b + s * 0.68, s * 0.5, p.ink); else if (n && s > 30) put(x, String(n), a + e + s * 0.07, b + s * 0.36, s * 0.27, p.ink, 600, 'left'); }));
    },
    letters(x, p) {      // филворд: поле букв. own — номера слов, если их можно показать
      const q = place(p.R, p.C, 130), s = q.s, col = ['#176B4D', '#2F5FA8', '#C9701E', '#7A3FA0', '#B53A3A', '#8A7414', '#1F7F8C', '#A2456F'];
      for (let i = 0; i < p.R * p.C; i++) { const a = q.x + (i % p.C) * s, b = q.y + ((i / p.C) | 0) * s, o = p.own ? p.own[i] : -1; round(x, a + s * 0.03, b + s * 0.03, s * 0.94, s * 0.94, s * 0.13, o >= 0 ? col[o % 8] : p.own ? '#F4FBF7' : '#176B4D'); put(x, p.grid[i], a + s / 2, b + s * 0.7, s * 0.54, o < 0 && p.own ? '#5F8574' : '#fff'); }
    },
    picture(x, p) {      // японский кроссворд: решённая картинка, а у картинки дня — только условие
      const { R, C, rows, cols } = p, k = 0.62, L = p.hide ? Math.max(...rows.map((l) => l.length)) * k : 0, T = p.hide ? Math.max(...cols.map((l) => l.length)) * k : 0, s = Math.min(BOX.w / (C + L), BOX.h / (R + T), 60), X = W / 2 - s * (C + L) / 2 + s * L, Y = BOX.y + BOX.h / 2 - s * (R + T) / 2 + s * T;
      x.fillStyle = '#fff'; const m = p.hide ? 0 : s * 0.6; if (m) round(x, X - m, Y - m, s * C + 2 * m, s * R + 2 * m, 14, '#fff'); else x.fillRect(X, Y, s * C, s * R);
      if (!p.hide) { for (let i = 0; i < R * C; i++) if (p.sol[i]) { x.fillStyle = (p.ink && p.ink((i / C) | 0, i % C)) || '#22306F'; x.fillRect(X + (i % C) * s - 0.3, Y + ((i / C) | 0) * s - 0.3, s + 0.6, s + 0.6); } return; }
      rows.forEach((l, r) => l.forEach((n, i) => put(x, String(n), X - (l.length - i - 0.5) * s * k, Y + (r + 0.7) * s, s * 0.52, '#E6EAFF', 600))); cols.forEach((l, c) => l.forEach((n, i) => put(x, String(n), X + (c + 0.5) * s, Y - (l.length - 1 - i) * s * k - s * 0.16, s * 0.52, '#E6EAFF', 600)));
      for (const [N, len, v] of [[C, R, 1], [R, C, 0]]) for (let i = 0; i <= N; i++) { const b = i % 5 === 0 || i === N, w = b ? 4 : 1.5; x.fillStyle = b ? '#8C99E0' : '#C5CDF3'; if (v) x.fillRect(X + i * s - w / 2, Y, w, len * s); else x.fillRect(X, Y + i * s - w / 2, len * s, w); }
      put(x, '?', X + s * C / 2, Y + s * R / 2 + s * Math.min(R, C) * 0.27, s * Math.min(R, C) * 0.75, 'rgba(44,63,166,.2)');
    },
    cards(x, p) {      // веер от короля до девятки
      const w = 300, h = 430, U = { '♥': '#D23B3B', '♦': '#D23B3B' }; ['К', 'Д', 'В', '10', '9'].forEach((r, i) => { const s = p.suits[i], c = U[s] || '#1F2430'; x.save(); x.translate(W / 2, BOX.y + BOX.h + 250); x.rotate((i - 2) * 0.235); x.translate(-w / 2, -h - 420); x.shadowColor = 'rgba(0,0,0,.28)'; x.shadowBlur = 26; round(x, 0, 0, w, h, 28, '#FFFEFA'); x.shadowColor = 'transparent'; put(x, r, 48, 78, 66, c); put(x, s, 48, 140, 58, c, 400); put(x, s, w / 2 + 20, h / 2 + 100, 190, c, 400); x.restore(); });
    },
    async chess(x, p) {
      const q = place(8, 8), s = q.s, I = {}, F = p.fen.split(' ')[0].split('/').map((r) => [...r.replace(/\d/g, (n) => '.'.repeat(n))]); await Promise.all([...new Set(F.flat())].filter((c) => c !== '.').map(async (c) => { I[c] = await image(window.PGArt.PIECES[c]); }));
      for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { const a = q.x + c * s, b = q.y + r * s, ch = p.flip ? F[7 - r][7 - c] : F[r][c]; x.fillStyle = (r + c) % 2 ? '#5B9A7D' : '#E4EFD9'; x.fillRect(a, b, s, s); if (I[ch]) x.drawImage(I[ch], a + s * 0.05, b + s * 0.05, s * 0.9, s * 0.9); }
    },
    draughts(x, p) {
      const n = p.board.length, q = place(n, n), s = q.s; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) { const a = q.x + c * s, b = q.y + r * s, m = p.flip ? p.board[n - 1 - r][n - 1 - c] : p.board[r][c]; x.fillStyle = (r + c) % 2 ? '#CF6A58' : '#FBE9DA'; x.fillRect(a, b, s, s); if (!m) continue; const w = m.color === 'w', o = (k, f) => { x.beginPath(); x.arc(a + s / 2, b + s / 2, s * k, 0, 7); x.lineWidth = s * 0.045; x.strokeStyle = f; x.stroke(); }; x.beginPath(); x.arc(a + s / 2, b + s / 2, s * 0.4, 0, 7); x.fillStyle = w ? '#FFFDF6' : '#2A2320'; x.fill(); o(0.4, w ? '#7A3A31' : '#120D0B'); if (m.king) { x.fillStyle = w ? '#A92F2B' : '#F6C83F'; const k = s * 0.2, X = a + s / 2, Y = b + s / 2; x.beginPath(); x.moveTo(X - k, Y + k * 0.8); x.lineTo(X - k, Y - k * 0.6); x.lineTo(X - k * 0.45, Y); x.lineTo(X, Y - k); x.lineTo(X + k * 0.45, Y); x.lineTo(X + k, Y - k * 0.6); x.lineTo(X + k, Y + k * 0.8); x.fill(); } else o(0.24, w ? '#D9B7A6' : '#5A4C46'); }
    },
    table(x, p) {      // «Сто к одному»: табло с очками по кругам
      const l = p.rows.slice(0, 7), h = Math.min(124, BOX.h / l.length), y0 = BOX.y + (BOX.h - h * l.length) / 2; l.forEach(([n, v], i) => { const y = y0 + i * h; round(x, BOX.x, y + 6, BOX.w, h - 12, 18, '#FFF4D6'); put(x, cut(x, String(n), 42, BOX.w - 260, 700), BOX.x + 36, y + h / 2 + 15, 42, '#4B1B43', 700, 'left'); round(x, BOX.x + BOX.w - 180, y + 20, 156, h - 40, 14, '#5C2352'); put(x, String(v), BOX.x + BOX.w - 102, y + h / 2 + 16, 44, '#FFD766'); });
    }
  };
  async function canvas(d) {
    try { await Promise.race([Promise.all([400, 600, 700].map((w) => document.fonts.load(font(40, w), 'Пример Example 123'))), new Promise((r) => setTimeout(r, 2500))]); } catch (e) {}
    const c = document.createElement('canvas'), x = c.getContext('2d'), [bg, ink] = COL[d.game] || COL.five; c.width = W; c.height = H; x.fillStyle = bg; x.fillRect(0, 0, W, H); x.textBaseline = 'alphabetic';
    x.save(); await DRAW[d.pic.kind](x, d.pic); x.restore(); x.globalAlpha = 1;
    const max = W - 2 * P, big = fit(x, d.title, 84, max, 700); put(x, d.title, P, 928, big, ink, 700, 'left'); if (d.sub) { const t = cut(x, d.sub, 38, max, 500); x.globalAlpha = 0.82; put(x, t, P, 990, 38, ink, 500, 'left'); x.globalAlpha = 1; }
    const f = (d.facts || []).slice(0, 3), w = max / Math.max(3, f.length); f.forEach(([v, l], i) => { const a = P + i * w; put(x, String(v), a, 1132, fit(x, String(v), 72, w - 20, 700), ink, 700, 'left'); const p = fit(x, l, 32, w - 20, 500); x.globalAlpha = 0.82; put(x, l, a, 1178, p, ink, 500, 'left'); x.globalAlpha = 1; });
    x.globalAlpha = 0.25; x.fillStyle = ink; x.fillRect(P, 1226, max, 2); x.globalAlpha = 1; put(x, 'Pep Games', P, 1286, 36, ink, 700, 'left'); x.globalAlpha = 0.82; put(x, SITE, W - P, 1286, 30, ink, 500, 'right'); return c;
  }
  const make = async (d) => { const c = await canvas(d); return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('картинка'))), 'image/png')); };
  window.PGCard = { make };
})();
