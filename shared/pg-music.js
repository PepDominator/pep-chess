// ============ Музыка Pep Games: своя композиция в каждой игре ============
// Джаз-фанк, босса-нова, свинг и немного латины. Темы сочинены для Pep Games; все инструменты синтезируются прямо в браузере (Web Audio).
// Это запасная музыка: основная — записи из shared/music (см. FILES ниже).
// Барабаны, бас, электропиано, гитара и вибрафон — короткие заранее рассчитанные звуки; духовые и синтезатор звучат «вживую».
// Каждая пьеса: вступление — тема — тема с духовыми — припев — тема — соло (каждый раз новое) — припев — брейк — и по кругу.
(function () {
  if (window.PGMusic || !window.PGS) return;
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) { window.PGMusic = { supported: false }; return; }
  const page = (location.pathname.match(/\/(chess|draughts|sudoku|crossword|nonogram|sto|words|code|five|klondike|spider)\//) || [, 'hub'])[1];

  // ---------- ноты ----------
  // ch — аккорды по тактам («/» делит такт пополам), a и b — мелодии: «нота:длительность в шестнадцатых», «-» — пауза, такты разделены «|»
  const TRACKS = {
    hub: { name: 'Добрый вечер', bpm: 100, sw: 0.55, groove: 'fusion', lead: 'sax', solo: 'rhodes', color: 'brass',
      cha: 'Fmaj9 Em7b5/A7b9 Dm9 Cm9/F13 Bbmaj9 Bbm6 Am7/D7b9 Gm9/C13', chb: 'Dbmaj9 Dbmaj9 Cm9 Cm9 Bbm9 Eb13 Abmaj9 Gm7/C13',
      a: '-:2 C5:2 A4:2 C5:1 D5:1 E5:4 -:2 C5:2 | D5:3 C5:1 Bb4:2 G4:2 A4:6 -:2 | -:2 F4:2 A4:2 C5:2 E5:3 D5:1 C5:2 A4:2 | Bb4:3 G4:1 Bb4:2 C5:2 D5:6 -:2 | -:2 D5:2 F5:2 D5:2 C5:3 D5:1 C5:2 A4:2 | G4:3 Bb4:1 Db5:2 F5:2 G5:4 F5:2 Db5:2 | E5:3 C5:1 G4:2 A4:2 F#4:3 A4:1 C5:2 Eb5:2 | D5:4 Bb4:2 A4:2 G4:2 A4:2 -:4',
      b: 'Ab4:2 C5:2 F5:2 Eb5:6 C5:2 Ab4:2 | -:4 C5:2 Db5:2 Eb5:2 C5:2 Ab4:4 | G4:2 Bb4:2 D5:2 Eb5:2 D5:4 Bb4:2 G4:2 | -:4 Bb4:2 C5:2 D5:2 Eb5:2 G5:4 | F5:3 Db5:1 C5:2 Ab4:2 C5:6 -:2 | -:2 C5:2 Db5:2 F5:2 G5:3 F5:1 Db5:2 Bb4:2 | C5:6 G4:2 Bb4:4 -:4 | -:2 D5:2 F5:2 D5:2 E5:4 C5:2 Bb4:2' },
    chess: { name: 'Ход конём', bpm: 84, sw: 0.57, groove: 'cool', lead: 'horn', solo: 'guitar', color: 'pad',
      cha: 'Dm9 Dm9 Bbmaj9 Bbmaj9 Gm9 Gm9 Em7b5 A7#9', chb: 'Fmaj9 C13sus Bbmaj9 Am9 Gm9 C13 Fmaj9 A7b9',
      a: '-:4 A4:2 D5:2 F5:6 E5:2 | D5:3 C5:1 A4:8 -:4 | -:4 A4:2 C5:2 D5:4 C5:2 A4:2 | F4:3 G4:1 A4:8 -:4 | -:2 Bb4:2 D5:2 F5:2 A5:4 G5:2 F5:2 | D5:6 Bb4:2 A4:4 -:4 | -:2 G4:2 Bb4:2 D5:2 E5:4 D5:2 Bb4:2 | C#5:4 E5:2 G5:2 A4:4 -:4',
      b: 'C5:4 A4:2 C5:2 G5:6 E5:2 | F5:4 D5:2 C5:2 A4:4 -:4 | D5:4 Bb4:2 D5:2 A5:6 F5:2 | G5:3 E5:1 C5:4 B4:4 -:4 | -:2 D5:2 F5:2 A5:2 Bb5:3 A5:1 F5:2 D5:2 | E5:4 D5:2 C5:2 A4:6 -:2 | G4:2 A4:2 C5:2 E5:2 G5:4 E5:2 C5:2 | Bb4:4 C#5:2 E5:2 G5:2 E5:2 C#5:4' },
    draughts: { name: 'Дамки в деле', bpm: 94, sw: 0.58, groove: 'funk', lead: 'guitar', solo: 'synth', color: 'brass', chk: 1,
      cha: 'Gm7 Gm7 C9 C9 Gm7 Gm7 Eb9 D7#9', chb: 'Cm9 F13 Bbmaj9 Ebmaj9 Am7b5 D7b9 Gm9 G7#9',
      a: 'G4:1 -:1 Bb4:1 C5:1 D5:2 -:2 F5:2 D5:1 C5:1 Bb4:2 G4:2 | -:2 G4:1 Bb4:1 C5:2 D5:2 G4:4 -:4 | E5:2 D5:1 C5:1 Bb4:2 C5:2 G4:4 Bb4:2 C5:2 | D5:3 C5:1 Bb4:2 G4:2 E4:4 -:4 | G4:1 -:1 Bb4:1 C5:1 D5:2 -:2 F5:2 D5:1 C5:1 Bb4:2 G4:2 | -:2 D5:1 F5:1 G5:2 F5:2 D5:4 -:4 | Bb4:2 Db5:2 F5:2 Eb5:2 Db5:2 Bb4:2 G4:4 | F#4:2 A4:2 C5:2 F5:2 D5:4 -:4',
      b: 'G5:4 F5:2 Eb5:2 D5:4 Bb4:4 | A4:2 C5:2 D5:2 F5:2 G5:4 -:4 | F5:4 D5:2 C5:2 A4:4 C5:4 | D5:2 F5:2 G5:2 Bb5:2 A5:2 G5:2 D5:4 | C5:4 Eb5:2 G5:2 Eb5:4 C5:4 | D5:2 C5:2 A4:2 F#4:2 Eb5:4 C5:4 | Bb4:6 A4:2 G4:4 -:4 | -:4 B4:2 D5:2 F5:2 D5:2 Bb4:4' },
    sudoku: { name: 'Девять клеток', bpm: 78, sw: 0.58, groove: 'cool', lead: 'vibes', solo: 'rhodes', color: 'pad',
      cha: 'Cmaj9 Bm7/E7b9 Am9 Gm9/C13 Fmaj9 Fm6 Em7/A7b9 Dm9/G13', chb: 'Fmaj9 Em9 Dm9 Cmaj9 Bbmaj9 Am9 Abmaj9 G13sus',
      a: 'E5:4 G5:2 E5:2 D5:4 B4:4 | -:2 A4:2 B4:2 D5:2 G#4:4 B4:4 | C5:4 E5:2 C5:2 B4:4 G4:4 | -:2 F4:2 Bb4:2 D5:2 E5:4 D5:4 | C5:4 A4:2 G4:2 E4:4 G4:4 | Ab4:4 C5:2 D5:2 F5:4 D5:4 | G4:4 B4:2 D5:2 C#5:4 G4:4 | F5:4 E5:2 C5:2 E5:4 -:4',
      b: 'A4:2 C5:2 E5:2 G5:2 A5:4 G5:4 | F#5:4 D5:2 B4:2 G4:8 | A4:2 C5:2 F5:2 E5:2 C5:4 A4:4 | D5:4 B4:2 G4:2 E4:8 | -:2 F4:2 A4:2 C5:2 D5:4 F5:4 | E5:4 C5:2 B4:2 G4:8 | Eb5:4 C5:2 Bb4:2 G4:4 C5:4 | D5:6 C5:2 A4:4 -:4' },
    crossword: { name: 'По горизонтали', bpm: 70, sw: 0.5, groove: 'bossa', lead: 'flute', solo: 'guitar', color: 'pad',
      cha: 'Bbmaj9 Bbmaj9 C9 C9 Cm9 F13 Bbmaj9 Dm7/G7b9', chb: 'Ebmaj9 Ab13 Dm9 G7b9 Cm9 F13 Bbmaj9 F13sus',
      a: 'D5:3 F5:1 A5:4 G5:2 F5:2 D5:4 | C5:3 D5:1 F5:4 A4:4 -:4 | D5:3 E5:1 G5:4 F#5:2 E5:2 D5:4 | Bb4:3 D5:1 E5:4 D5:4 -:4 | Eb5:3 F5:1 G5:4 Bb5:2 G5:2 Eb5:4 | D5:3 Eb5:1 G5:2 F5:2 A4:4 C5:4 | D5:4 F5:2 G5:2 F5:4 D5:4 | C5:3 A4:1 F5:4 Ab4:2 B4:2 D5:4',
      b: 'G5:6 F5:2 D5:4 Bb4:4 | F5:6 Eb5:2 C5:4 Bb4:4 | E5:6 D5:2 A4:4 F4:4 | Ab4:2 B4:2 D5:2 F5:2 D5:4 B4:4 | Eb5:6 D5:2 Bb4:4 G4:4 | A4:2 C5:2 Eb5:2 G5:2 F5:4 D5:4 | F5:6 D5:2 C5:4 A4:4 | G4:2 Bb4:2 C5:2 Eb5:2 D5:4 C5:4' },
    nonogram: { name: 'Клетка за клеткой', bpm: 108, sw: 0.52, groove: 'electro', lead: 'synth', solo: 'vibes', color: 'pad', chk: 1,
      cha: 'Em9 Em9 A13 A13 Cmaj9 Cmaj9 F#m7b5 B7#9', chb: 'Am9 D13 Gmaj9 Cmaj9 F#m7b5 B7b9 Em9 E7#9',
      a: 'B4:2 E5:1 -:1 G5:2 F#5:2 E5:2 D5:2 B4:4 | -:4 D5:2 E5:2 F#5:2 E5:1 D5:1 B4:4 | C#5:2 E5:1 -:1 G5:2 F#5:2 E5:2 C#5:2 A4:4 | -:4 B4:2 C#5:2 E5:2 F#5:2 E5:4 | G5:4 F#5:2 E5:2 B4:4 D5:4 | E5:3 D5:1 B4:2 G4:2 E4:4 -:4 | A4:2 C5:2 E5:2 F#5:2 A5:2 E5:2 C5:4 | D#5:2 F#5:2 A5:2 G5:2 F#5:4 -:4',
      b: 'C5:2 E5:2 G5:2 B5:2 A5:4 G5:4 | F#5:2 E5:2 C5:2 B4:2 D5:4 -:4 | B4:2 D5:2 F#5:2 A5:2 G5:4 F#5:4 | E5:2 D5:2 B4:2 G4:2 B4:4 -:4 | A4:2 C5:2 E5:2 G5:2 F#5:4 E5:4 | D#5:2 C5:2 A4:2 F#4:2 B4:4 D#5:4 | E5:3 F#5:1 G5:4 F#5:2 D5:2 B4:4 | G#4:2 B4:2 D5:2 G5:2 E5:4 -:4' },
    sto: { name: 'Полная студия', bpm: 116, sw: 0.53, groove: 'party', lead: 'brass', solo: 'sax', color: 'brass', chk: 1,
      cha: 'C9 C9 F9 F9 C9 A7#9 Dm9 G13', chb: 'Fmaj9 E7#9 Am9 D13 Fmaj9 F#dim7 C6 G13sus',
      a: 'G4:1 -:1 C5:1 -:1 E5:2 D5:1 C5:1 Eb5:1 E5:3 C5:4 | -:4 Bb4:1 C5:1 D5:2 C5:2 A4:2 G4:4 | A4:1 -:1 C5:1 -:1 F5:2 Eb5:1 C5:1 D5:1 Eb5:3 C5:4 | -:4 C5:1 D5:1 F5:2 G5:2 F5:2 Eb5:4 | G4:1 -:1 C5:1 -:1 E5:2 D5:1 C5:1 Eb5:1 E5:3 C5:4 | -:2 C#5:2 E5:2 G5:2 A5:2 G5:2 E5:2 C#5:2 | D5:2 F5:2 A5:2 G5:2 F5:2 E5:2 D5:4 | B4:2 D5:2 F5:2 A5:2 G5:4 -:4',
      b: 'A5:4 G5:2 E5:2 C5:4 E5:4 | D5:2 G#4:2 B4:2 D5:2 G5:4 E5:4 | E5:4 C5:2 B4:2 G4:4 A4:4 | F#5:2 E5:2 C5:2 B4:2 A4:4 -:4 | C5:2 E5:2 G5:2 A5:2 G5:4 E5:4 | Eb5:4 C5:2 A4:2 F#4:4 A4:4 | G4:2 C5:2 E5:2 G5:2 A5:4 G5:4 | F5:4 D5:2 C5:2 D5:4 -:4' },
    words: { name: 'Змейкой по сетке', bpm: 98, sw: 0.51, groove: 'latin', lead: 'marimba', solo: 'flute', color: 'brass',
      cha: 'Am9 D13 Am9 D13 Fmaj9 E7b9 Am9 E7#9', chb: 'Dm9 G13 Cmaj9 Fmaj9 Bm7b5 E7b9 Am9 A7#9',
      a: 'E5:2 C5:1 A4:1 B4:2 C5:2 E5:2 G5:2 E5:4 | F#5:2 E5:1 C5:1 B4:2 A4:2 B4:4 -:4 | C5:2 E5:1 G5:1 A5:2 G5:2 E5:2 C5:2 B4:4 | A4:2 B4:1 C5:1 E5:2 F#5:2 E5:4 -:4 | A5:2 G5:1 E5:1 C5:2 E5:2 G5:4 E5:4 | F5:2 E5:1 D5:1 B4:2 G#4:2 B4:4 D5:4 | C5:2 B4:1 A4:1 G4:2 A4:2 B4:2 C5:2 E5:4 | -:2 G#4:2 B4:2 D5:2 G5:4 -:4',
      b: 'F5:4 E5:2 C5:2 A4:4 C5:4 | E5:4 D5:2 B4:2 G4:4 -:4 | D5:4 B4:2 G4:2 E4:4 G4:4 | C5:4 A4:2 G4:2 E4:4 -:4 | D5:2 F5:2 A5:2 G5:2 F5:4 D5:4 | B4:2 D5:2 F5:2 E5:2 G#4:4 B4:4 | C5:6 B4:2 G4:4 E4:4 | -:4 C#5:2 E5:2 G5:4 E5:4' },
    code: { name: 'Тайный шифр', bpm: 90, sw: 0.58, groove: 'spy', lead: 'guitar', solo: 'horn', color: 'pad', chk: 1,
      cha: 'Em9 Em9 C#m7b5 C#m7b5 Cmaj9 Cmaj9 F#7b9 B7#9', chb: 'Am9 D13 Gmaj9 Cmaj9 F#m7b5 B7b9 Em9 Em9',
      a: '-:2 B4:2 E5:2 F#5:2 G5:4 F#5:2 E5:2 | D5:2 B4:2 G4:4 B4:4 -:4 | -:2 B4:2 E5:2 G5:2 F#5:4 E5:2 C#5:2 | B4:2 G4:2 E4:4 G4:4 -:4 | -:2 B4:2 D5:2 E5:2 G5:4 E5:2 D5:2 | B4:2 A4:2 G4:4 E4:4 -:4 | A#4:2 C#5:2 E5:2 G5:2 F#5:4 E5:4 | D#5:2 F#5:2 A5:2 D5:2 B4:4 -:4',
      b: 'E5:4 C5:4 B4:2 C5:2 E5:4 | F#5:4 D5:4 C5:2 B4:2 A4:4 | D5:4 B4:4 A4:2 B4:2 D5:4 | E5:4 D5:2 B4:2 G4:8 | A4:2 C5:2 E5:4 A5:2 E5:2 C5:4 | B4:2 D#5:2 F#5:4 A5:2 F#5:2 C5:4 | B4:4 G5:4 F#5:2 E5:2 D5:4 | B4:6 G4:2 E4:4 -:4' },
    five: { name: 'На пять', bpm: 112, sw: 0.54, bar: 20, groove: 'five', lead: 'sax', solo: 'rhodes', color: 'brass',      // размер 5/4 — по числу букв
      cha: 'Fm9 Fm9 Dbmaj9 Eb13 Fm9 Fm9 Bbm9 C7#9', chb: 'Abmaj9 Eb13 Dbmaj9 C7b9 Abmaj9 Eb13 Dbmaj9 C7#9',
      a: 'C5:3 Eb5:3 F5:2 G5:2 Ab5:4 G5:2 Eb5:4 | F5:3 Eb5:3 C5:2 Bb4:2 C5:6 -:4 | C5:3 Eb5:3 F5:2 Ab5:2 G5:4 F5:2 Eb5:4 | Db5:3 C5:3 Bb4:2 G4:2 C5:6 -:4 | C5:3 Eb5:3 F5:2 G5:2 Ab5:4 G5:2 Eb5:4 | F5:3 G5:3 Ab5:2 Bb5:2 G5:6 -:4 | Ab5:3 F5:3 Db5:2 C5:2 Eb5:4 Db5:2 C5:4 | E5:3 G5:3 Bb5:2 Ab5:2 G5:6 -:4',
      b: 'G5:5 Eb5:3 C5:4 Bb4:4 C5:4 | Db5:5 C5:3 Bb4:4 G4:8 | F5:5 Eb5:3 C5:4 Ab4:4 C5:4 | Db5:5 Bb4:3 G4:4 E4:8 | C5:3 Eb5:3 G5:4 Bb5:6 G5:4 | F5:3 Db5:3 C5:4 Bb4:6 G4:4 | Ab4:3 C5:3 Eb5:4 F5:6 Eb5:4 | G4:3 Bb4:3 E5:4 Eb5:6 C5:4' },
    klondike: { name: 'Зелёное сукно', bpm: 132, sw: 0.64, sw8: 1, groove: 'swing', lead: 'piano', solo: 'horn', color: 'pad',
      cha: 'Ebmaj9 C7b9 Fm9 Bb13 Gm7 C7b9 Fm9 Bb13', chb: 'Bbm9 Eb13 Abmaj9 Db13 Ebmaj9 F13 Fm9 Bb13',
      a: 'G4:4 Bb4:2 D5:2 C5:4 Bb4:4 | Db5:4 Bb4:2 G4:2 E4:4 -:4 | Ab4:4 C5:2 Eb5:2 G5:4 Eb5:4 | D5:4 C5:2 Ab4:2 G4:4 -:4 | F5:4 D5:2 Bb4:2 D5:4 F5:4 | E5:4 Db5:2 Bb4:2 G4:4 -:4 | Ab4:2 C5:2 Eb5:2 F5:2 Eb5:4 C5:4 | D5:2 F5:2 Ab4:2 C5:2 Bb4:4 -:4',
      b: 'C5:4 Db5:2 F5:2 Ab5:4 F5:4 | G5:4 F5:2 Db5:2 C5:4 -:4 | Bb4:4 C5:2 Eb5:2 G5:4 Eb5:4 | F5:4 Eb5:2 B4:2 Bb4:4 -:4 | G5:4 D5:2 Bb4:2 G4:4 Bb4:4 | A4:4 C5:2 Eb5:2 D5:4 C5:4 | Ab4:2 Bb4:2 C5:2 Eb5:2 G5:4 Ab5:4 | F5:4 D5:2 C5:2 Bb4:4 -:4' },
    spider: { name: 'Восемь лап', bpm: 102, sw: 0.56, groove: 'slink', lead: 'synth', solo: 'sax', color: 'brass', chk: 1,
      cha: 'Cm9 Cm9 Cm9 Fm9 Cm9 Cm9 Abmaj9 G7#9', chb: 'Ebmaj9 Bb13 Abmaj9 G7b9 Ebmaj9 Bb13 Abmaj9 G7#9',
      a: '-:2 G4:1 Bb4:1 C5:2 Eb5:2 D5:3 C5:1 Bb4:2 G4:2 | C5:6 -:2 Eb5:1 D5:1 C5:2 Bb4:4 | -:2 G4:1 Bb4:1 C5:2 Eb5:2 G5:3 F5:1 Eb5:2 C5:2 | F5:4 Eb5:2 C5:2 Ab4:4 -:4 | -:2 G4:1 Bb4:1 C5:2 Eb5:2 D5:3 C5:1 Bb4:2 G4:2 | C5:4 D5:2 Eb5:2 G5:4 -:4 | C5:2 Eb5:2 G5:2 Bb5:2 G5:4 Eb5:4 | B4:2 D5:2 F5:2 Bb4:2 B4:4 G4:4',
      b: 'G5:4 F5:2 D5:2 Bb4:4 D5:4 | C5:4 Ab4:2 G4:2 F4:4 -:4 | Eb5:4 C5:2 Bb4:2 G4:4 C5:4 | B4:2 D5:2 F5:2 Ab5:2 G5:4 -:4 | Bb5:4 G5:2 F5:2 D5:4 F5:4 | G5:4 F5:2 D5:2 C5:4 -:4 | C5:2 Eb5:2 G5:2 Eb5:2 Bb4:4 C5:4 | D5:4 B4:2 F4:2 G4:8' }
  };

  // ---------- грувы ----------
  // k — бочка, s — малый («x» удар, «g» тихая дробь), r — обод, h — хэт («x» акцент, «-» тихо, «o» открытый), sh — шейкер, c — конги («l», «h»), rd — райд
  // bass — [шаг, ступень, длительность, сила]; ступени: 1 прима, 8 октава, 5, 7 септима, 3, a — подход к следующему аккорду; comp — [шаг, длительность, сила]
  const GROOVES = {
    fusion: { k: 'x..x..x...x.....', s: '....x..g.g..x..g', h: 'x-x-x-x-x-x-x-o-', bass: [[0, 1, 2, 1], [3, 1, 1, .7], [4, 8, 1, .8], [6, 7, 2, .8], [10, 1, 1.5, .9], [12, 5, 1, .7], [14, 'a', 2, .85]], comp: [[[0, 2, 1], [6, 1, .7], [11, 3, .85]], [[2, 1, .7], [4, 3, .9], [10, 1, .7], [14, 2, .8]], [[0, 3, 1], [7, 1, .7], [10, 4, .85]]] },
    cool: { k: 'x.....x...x.....', r: '....x.......x...', h: 'x-x-x-x-x-x-x-x-', sh: '-', bass: [[0, 1, 5, 1], [6, 5, 1.5, .7], [8, 1, 3, .85], [11, 8, 1, .6], [14, 'a', 2, .75]], comp: [[[0, 6, .9], [10, 4, .7]], [[2, 5, .8], [11, 4, .7]], [[0, 3, .85], [6, 6, .75]]] },
    funk: { k: 'x.....x..x......', s: '....x..g.g.gx...', h: 'x-x-x-x-x-xox-x-', bass: [[0, 1, 1.5, 1], [2, 1, .8, .7], [3, 8, .8, .9], [6, 7, 1, .8], [7, 1, 1, .8], [10, 5, 1, .8], [11, 7, 1, .85], [14, 'a', 1.5, .8]], comp: [[[3, 1, .8], [6, 1, .9], [11, 1, .8], [14, 1, .7]], [[0, 1, .9], [6, 1, .8], [10, 2, .85]], [[3, 1, .8], [7, 2, .85], [14, 1, .8]]] },
    bossa: { k: 'x..xx..xx..xx..x', r: 'x..x..x...x..x..', h: 'x-x-x-x-x-x-x-x-', soft: 1, bass: [[0, 1, 3, 1], [3, 5, 1, .7], [4, 5, 3, .85], [7, 1, 1, .7], [8, 1, 3, .95], [11, 5, 1, .7], [12, 5, 2, .8], [14, 'a', 2, .75]], comp: [[[0, 2, .8], [3, 2, .7], [6, 3, .8], [10, 2, .7], [13, 2, .75]], [[1, 2, .7], [4, 2, .8], [7, 3, .75], [11, 3, .75]]] },
    electro: { k: 'x...x...x...x..x', s: '....x.......x...', cl: '....x.......x...', h: '--x---x---x---o-', bass: [[0, 1, 1, 1], [2, 8, .8, .8], [3, 1, .8, .7], [6, 8, 1, .85], [7, 7, 1, .7], [8, 1, 1, .9], [10, 5, 1, .8], [11, 7, 1, .8], [14, 'a', 1.5, .8]], comp: [[[0, 1, .9], [3, 1, .8], [6, 2, .85], [11, 1, .7], [14, 2, .8]], [[2, 1, .8], [6, 1, .8], [8, 3, .9]]] },
    party: { k: 'x..x..x.x.x.....', s: '....x..g....x.g.', cl: '....x.......x...', h: 'x-x-x-xox-x-x-xo', bass: [[0, 1, 1, 1], [2, 1, 1, .8], [3, 3, 1, .8], [4, 5, 1.5, .85], [6, 8, 1, .9], [8, 7, 1, .8], [10, 5, 1, .85], [12, 1, 1, .8], [14, 'a', 1.5, .85]], comp: [[[0, 1, 1], [3, 1, .8], [6, 1, .9], [10, 1, .8], [12, 2, .8]], [[2, 1, .8], [6, 2, .9], [11, 1, .8], [14, 1, .9]]] },
    latin: { k: 'x.....x.x.....x.', r: 'x..x..x...x.x...', h: '--x---x---x---x-', sh: '-', c: '..h...ll..h...ll', bass: [[0, 1, 3, .9], [3, 5, 3, .9], [6, 8, 2, .9], [11, 5, 2, .8], [14, 'a', 2, .9]], comp: [[[0, 1, .9], [3, 1, .8], [5, 1, .75], [8, 1, .85], [10, 1, .8], [13, 2, .85]], [[2, 1, .8], [5, 1, .8], [7, 1, .75], [10, 2, .85], [14, 1, .8]]] },
    spy: { k: 'x......xx.......', s: '....x..g.g..x...', h: 'x-x-x-x-x-x-x-o-', bass: [[0, 1, 2, 1], [3, 1, 1, .8], [4, 3, 1.5, .85], [6, 5, 2, .9], [8, 8, 1.5, .85], [10, 7, 1.5, .8], [12, 5, 1.5, .8], [14, 'a', 1.5, .8]], comp: [[[4, 1, .8], [12, 1, .8]], [[2, 1, .7], [4, 3, .85], [12, 2, .8]], [[0, 2, .85], [7, 1, .7], [10, 4, .8]]] },
    five: { k: 'x..x......x...x.....', s: '......x..g....g.x...', h: 'x-x-x-x-x-x-x-x-x-o-', bass: [[0, 1, 2.5, 1], [3, 8, 2, .85], [6, 7, 3, .9], [10, 5, 2, .9], [12, 7, 2, .8], [14, 1, 2, .85], [18, 'a', 2, .8]], comp: [[[0, 2, .9], [3, 2, .85], [6, 3, .9], [10, 3, .85], [14, 4, .85]], [[3, 2, .85], [6, 3, .9], [14, 5, .85]]] },
    swing: { k: 'x...-...x...-...', s: '......g.......g.', rd: 'x...x.x.x...x.x.', hf: '....x.......x...', walk: 1, bass: [], comp: [[[0, 2, .8], [6, 2, .85]], [[6, 4, .85], [14, 2, .75]], [[2, 2, .75], [10, 4, .8]], [[0, 5, .8]]] },
    slink: { k: 'x.....x...x....x', s: '....x..g....x.g.', h: 'x---x---x---x-o-', sh: '-', bass: [[0, 1, 1.5, 1], [2, 3, 1, .8], [3, 'q', 1, .8], [4, 5, 1.5, .9], [7, 7, 1, .85], [8, 8, 1.5, .9], [10, 7, 1, .8], [11, 5, 1, .8], [13, 3, 1, .8], [14, 'a', 1.5, .85]], comp: [[[4, 1, .8], [7, 1, .7], [12, 2, .8]], [[0, 3, .85], [10, 2, .8]], [[6, 2, .8], [14, 2, .75]]] }
  };

  // ---------- гармония ----------
  const PC = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
  const Q = {      // v — голоса электропиано без баса, s — лад для соло, t3/t5/t7 — ступени для баса
    maj9: { v: [4, 7, 11, 14], s: [0, 2, 4, 7, 9, 11], b: [4, 7, 9] }, m9: { v: [3, 7, 10, 14], s: [0, 2, 3, 5, 7, 9, 10], b: [3, 7, 10] }, m7: { v: [3, 7, 10, 12], s: [0, 2, 3, 5, 7, 10], b: [3, 7, 10] },
    13: { v: [4, 10, 14, 21], s: [0, 2, 4, 7, 9, 10], b: [4, 7, 10] }, 9: { v: [4, 7, 10, 14], s: [0, 2, 3, 4, 7, 9, 10], b: [4, 7, 10] }, '7#9': { v: [4, 7, 10, 15], s: [0, 3, 4, 7, 10], b: [4, 7, 10] }, '7b9': { v: [4, 7, 10, 13], s: [0, 1, 4, 5, 7, 8, 10], b: [4, 7, 10] },
    m7b5: { v: [3, 6, 10, 12], s: [0, 3, 5, 6, 8, 10], b: [3, 6, 10] }, m6: { v: [3, 7, 9, 14], s: [0, 2, 3, 5, 7, 9], b: [3, 7, 9] }, '13sus': { v: [5, 10, 14, 21], s: [0, 2, 5, 7, 9, 10], b: [5, 7, 10] }, dim7: { v: [3, 6, 9, 12], s: [0, 3, 6, 9], b: [3, 6, 9] }, 6: { v: [4, 7, 9, 14], s: [0, 2, 4, 7, 9], b: [4, 7, 9] }
  };
  const chord = (n) => { const m = n.match(/^([A-G][#b]?)(.+)$/); return Object.assign({ n, root: PC[m[1]] }, Q[m[2]]); };
  const note = (n) => { const m = n.match(/^([A-G][#b]?)(\d)$/); return PC[m[1]] + 12 * (+m[2] + 1); };
  const parseCh = (s) => s.split(' ').map((b) => b.split('/').map(chord)), parseMel = (s) => s.split('|').map((b) => { let at = 0; const out = []; for (const x of b.trim().split(/\s+/)) { const [n, d] = x.split(':'); if (n !== '-') out.push([at, note(n), +d]); at += +d; } out.len = at; return out; });

  // ---------- звуки: рассчитываются один раз ----------
  function makeKit(ctx) {
    const R = 32000, buf = {}, rnd = (() => { let a = 7; return () => ((a = (a * 16807) % 2147483647) / 1073741823.5) - 1; })();
    const make = (sec, fn) => { const n = Math.floor(sec * R), b = ctx.createBuffer(1, n, R), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = fn(i / R, i); const f = Math.min(400, n >> 2); for (let i = 0; i < f; i++) d[n - 1 - i] *= i / f; return b; };
    const hp = (c) => { let x0 = 0, y0 = 0; const a = 1 / (1 + 2 * Math.PI * c / R); return (x) => { const y = a * (y0 + x - x0); x0 = x; y0 = y; return y; }; }, lp = (c) => { let y = 0; const a = 1 - Math.exp(-2 * Math.PI * c / R); return (x) => (y += a * (x - y)); };
    const drums = {
      kick: () => { let ph = 0; const l = lp(3000); return make(0.32, (t) => { ph += 2 * Math.PI * (47 + 95 * Math.exp(-t * 38)) / R; return Math.tanh(1.7 * Math.sin(ph) * Math.exp(-t * 11)) * 0.85 + l(rnd()) * 0.25 * Math.exp(-t * 260); }); },
      snare: () => { const h = hp(1100), l = lp(8200); return make(0.24, (t) => l(h(rnd())) * 0.62 * Math.exp(-t * 21) + (Math.sin(2 * Math.PI * 188 * t) * 0.5 + Math.sin(2 * Math.PI * 331 * t) * 0.22) * Math.exp(-t * 34)); },
      rim: () => { const h = hp(900); return make(0.09, (t) => (Math.sin(2 * Math.PI * 1720 * t) * 0.5 + Math.sin(2 * Math.PI * 820 * t) * 0.45) * Math.exp(-t * 95) + h(rnd()) * 0.2 * Math.exp(-t * 320)); },
      hat: () => { const h = hp(7200); return make(0.07, (t) => h(rnd()) * 0.55 * Math.exp(-t * 75)); },
      open: () => { const h = hp(6500); return make(0.34, (t) => h(rnd()) * 0.42 * Math.exp(-t * 11)); },
      ride: () => { const h = hp(5200); return make(0.7, (t) => (h(rnd()) * 0.2 + (Math.sin(2 * Math.PI * 3127 * t) + Math.sin(2 * Math.PI * 4391 * t) + Math.sin(2 * Math.PI * 5873 * t)) * 0.045) * Math.exp(-t * 6.5)); },
      shaker: () => { const h = hp(5000); return make(0.09, (t) => h(rnd()) * 0.3 * Math.min(1, t * 90) * Math.exp(-t * 48)); },
      clap: () => { const h = hp(900), l = lp(5200); return make(0.2, (t) => l(h(rnd())) * 0.6 * (t < 0.03 ? Math.exp(-((t * 1000) % 10) / 4) : Math.exp(-(t - 0.03) * 26))); },
      congl: () => { let ph = 0; return make(0.3, (t) => { ph += 2 * Math.PI * (196 + 40 * Math.exp(-t * 60)) / R; return Math.sin(ph) * 0.6 * Math.exp(-t * 15) + rnd() * 0.12 * Math.exp(-t * 200); }); },
      congh: () => { let ph = 0; return make(0.22, (t) => { ph += 2 * Math.PI * (292 + 50 * Math.exp(-t * 60)) / R; return Math.sin(ph) * 0.55 * Math.exp(-t * 19) + rnd() * 0.16 * Math.exp(-t * 200); }); },
      chk: () => { const h = hp(700), l = lp(3600); return make(0.06, (t) => l(h(rnd())) * 0.5 * Math.exp(-t * 85) + Math.sin(2 * Math.PI * 392 * t) * 0.12 * Math.exp(-t * 90)); }
    };
    // струны и клавиши: сумма затухающих гармоник; у каждого инструмента — свой набор
    const TW = 2 * Math.PI, harm = (f, sec, n, amp, dec, inh) => { const N = Math.min(n, Math.floor(R * 0.42 / f)), C = [], D = [], Y1 = [], Y2 = []; for (let k = 1; k <= N; k++) { const w = TW * f * k * Math.sqrt(1 + (inh || 0) * k * k) / R, q = Math.exp(-dec(k) / R); C.push(2 * q * Math.cos(w)); D.push(q * q); Y1.push(0); Y2.push(-amp(k) * Math.sin(w) / q); } return make(sec, (t) => { let y = 0; for (let k = 0; k < N; k++) { const v = C[k] * Y1[k] - D[k] * Y2[k]; y += Y1[k]; Y2[k] = Y1[k]; Y1[k] = v; } return y * Math.min(1, t * 700); }); };
    const tone = {
      bass: [3, 0.95, (f) => { const b = harm(f, 0.95, 14, (k) => Math.sin(k * Math.PI * 0.21) / Math.pow(k, 0.85), (k) => 1.4 + 1.15 * k), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.tanh(d[i] * 1.35) * 0.72; return b; }],
      rhodes: [4, 2.2, (f) => { const br = Math.min(1, 520 / f); return make(2.2, (t) => (Math.sin(TW * f * t + 1.25 * br * Math.exp(-t * 3.2) * Math.sin(TW * f * t)) * 0.62 * Math.exp(-t * 1.5) + Math.sin(TW * f * t + 0.35 * Math.sin(TW * f * 2 * t)) * 0.2 * Math.exp(-t * 2.4) + Math.sin(TW * Math.min(f * 7.02, 5200) * t) * 0.075 * br * Math.exp(-t * 17)) * Math.min(1, t * 420)); }],
      guitar: [4, 1.3, (f) => harm(f, 1.3, 16, (k) => 0.75 * Math.sin(k * Math.PI * 0.29) / Math.pow(k, 1.12), (k) => 2.1 + 0.75 * k, 0.00004)],
      piano: [4, 1.7, (f) => harm(f, 1.7, 14, (k) => 0.6 * Math.sin(k * Math.PI * 0.13) * 2.1 / Math.pow(k, 1.25), (k) => 1.5 + 0.55 * k * Math.max(1, f / 400), 0.00025)],
      vibes: [5, 2.4, (f) => make(2.4, (t) => (Math.sin(TW * f * t) * 0.62 * Math.exp(-t * 1.6) * (1 + 0.16 * Math.sin(TW * 5.1 * t)) + Math.sin(TW * f * 4 * t) * 0.13 * Math.exp(-t * 5) + Math.sin(TW * Math.min(f * 9.9, 7000) * t) * 0.035 * Math.exp(-t * 26)) * Math.min(1, t * 600))],
      marimba: [5, 0.7, (f) => make(0.7, (t) => (Math.sin(TW * f * t) * 0.8 * Math.exp(-t * 7) + Math.sin(TW * f * 3.93 * t) * 0.2 * Math.exp(-t * 22) + Math.sin(TW * Math.min(f * 9.2, 7500) * t) * 0.07 * Math.exp(-t * 60)) * Math.min(1, t * 900))]
    };
    const f0 = (m) => 440 * Math.pow(2, (m - 69) / 12);
    return {
      drum: (n) => buf[n] || (buf[n] = drums[n]()),
      // ближайший рассчитанный звук и скорость воспроизведения для нужной высоты
      tone: (n, m) => { const [step, , fn] = tone[n], c = Math.round(m / step) * step, k = n + c; return [buf[k] || (buf[k] = fn(f0(c))), Math.pow(2, (m - c) / 12)]; }, f0,
      noise: () => buf.noise || (buf.noise = make(1, () => rnd() * 0.6)),
      room: () => { const Q = ctx.sampleRate, n = Math.floor(Q * 1.25), b = ctx.createBuffer(2, n, Q); for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch), l = lp(4200); for (let i = 0; i < n; i++) d[i] = l(rnd()) * Math.pow(1 - i / n, 2.6) * 0.5; } return b; }
    };
  }

  // ---------- оркестр ----------
  function makeBand(ctx, T) {
    const kit = makeKit(ctx), G = GROOVES[T.groove], N = T.bar || 16, step = 60 / T.bpm / 4, out = ctx.createGain(), comp = ctx.createDynamicsCompressor(), rand = Math.random;
    comp.threshold.value = -15; comp.ratio.value = 3.2; comp.attack.value = 0.012; comp.release.value = 0.2; comp.connect(out);
    const bus = (g, send, pan) => { const b = ctx.createGain(); b.gain.value = g; let o = b; if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; b.connect(p); o = p; } o.connect(comp); if (send) { const s = ctx.createGain(); s.gain.value = send; o.connect(s); s.connect(room); } return b; };
    const room = ctx.createConvolver(); room.buffer = kit.room(); const wet = ctx.createGain(); wet.gain.value = 0.5; room.connect(wet); wet.connect(comp);
    const dly = ctx.createDelay(1.5), fb = ctx.createGain(), dw = ctx.createGain(); dly.delayTime.value = Math.min(1.4, step * 3); fb.gain.value = 0.26; dw.gain.value = 0.2; dly.connect(fb); fb.connect(dly); dly.connect(dw); dw.connect(comp);
    const B = { drums: bus(G.soft ? 0.5 : 0.62, 0.1), perc: bus(0.8, 0.18, 0.35), bass: bus(0.46, 0), keys: bus(0.45, 0.28, -0.22), gtr: bus(1.5, 0.15, 0.4), lead: bus(0.4, 0.34, 0.06), color: bus(T.color === 'brass' ? 0.5 : 0.34, 0.4, -0.1) }; B.lead.connect(dly);
    // лёгкое «покачивание» электропиано
    if (ctx.createStereoPanner) { const l = ctx.createOscillator(), a = ctx.createGain(); l.frequency.value = 4.6; a.gain.value = 0.05; l.connect(a); a.connect(B.keys.gain); l.start(); }
    const play = (b, t, v, to, rate, dur) => { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; if (rate) s.playbackRate.value = rate; g.gain.setValueAtTime(v, t); if (dur) { g.gain.setValueAtTime(v, t + dur); g.gain.setTargetAtTime(0, t + dur, 0.035); } s.connect(g); g.connect(to); s.start(t); if (dur) s.stop(t + dur + 0.25); };
    const tn = (n, m, t, dur, v, to) => { const [b, r] = kit.tone(n, m); play(b, t, v, to, r, dur); };
    // духовые, флейта, синтезатор: непрерывный звук с вибрато
    const WIND = { sax: { w: ['sawtooth', 'square'], mix: 0.42, cut: [700, 2500], q: 1.1, att: 0.028, air: 0.05, v: 0.42 }, horn: { w: ['sawtooth', 'triangle'], mix: 0.7, cut: [420, 1350], q: 0.7, att: 0.045, air: 0.03, v: 0.52 }, flute: { w: ['triangle', 'sine'], mix: 0.35, cut: [1500, 3200], q: 0.5, att: 0.05, air: 0.1, v: 0.62 }, synth: { w: ['square', 'sawtooth'], mix: 0.5, cut: [900, 3000], q: 3.2, att: 0.01, air: 0, v: 0.3, det: 7, glide: 0.035 }, brass: { w: ['sawtooth', 'sawtooth'], mix: 0.6, cut: [600, 3300], q: 0.8, att: 0.022, air: 0, v: 0.34, det: 9 } };
    let prev = 0;
    function wind(name, m, t, dur, v, to, plain) {
      const W = WIND[name], f = kit.f0(m), g = ctx.createGain(), lp = ctx.createBiquadFilter(), end = t + dur; lp.type = 'lowpass'; lp.Q.value = W.q; lp.frequency.setValueAtTime(W.cut[0] + f, t); lp.frequency.linearRampToValueAtTime(W.cut[1] * (0.6 + 0.4 * Math.min(1, v)) + f, t + 0.07); lp.frequency.setTargetAtTime(W.cut[1] * 0.62 + f, t + 0.09, 0.25);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * W.v, t + W.att); g.gain.setTargetAtTime(v * W.v * 0.78, t + W.att, 0.18); g.gain.setTargetAtTime(0, end - 0.03, 0.03); lp.connect(g); g.connect(to);
      let vib = null; if (!plain && dur > 0.32) { vib = ctx.createOscillator(); vib.frequency.value = 5.2; const d = ctx.createGain(); d.gain.setValueAtTime(0, t); d.gain.setValueAtTime(0, t + 0.16); d.gain.linearRampToValueAtTime(f * 0.0068, t + Math.min(dur, 0.5)); vib.connect(d); vib.start(t); vib.stop(end + 0.2); vib.d = d; }
      W.w.forEach((w, i) => { const o = ctx.createOscillator(), a = ctx.createGain(); o.type = w; o.detune.value = W.det ? (i ? W.det : -W.det) : 0; a.gain.value = i ? W.mix : 1 - W.mix * 0.4; const from = plain ? f : W.glide && prev ? kit.f0(prev) : f * 0.978; o.frequency.setValueAtTime(from, t); o.frequency.setTargetAtTime(f, t, W.glide || 0.014); if (vib) vib.d.connect(o.frequency); o.connect(a); a.connect(lp); o.start(t); o.stop(end + 0.22); });
      if (W.air) { const s = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), a = ctx.createGain(); s.buffer = kit.noise(); s.loop = true; bp.type = 'bandpass'; bp.frequency.value = Math.min(6000, f * 3); bp.Q.value = 0.8; a.gain.value = W.air; s.connect(bp); bp.connect(a); a.connect(g); s.start(t); s.stop(end + 0.2); }
      if (!plain) prev = m;
    }
    const LG = { sax: 1.55, horn: 1.5, flute: 1.15, synth: 1.9, brass: 2.3, guitar: 1.25, vibes: 1.4, marimba: 1.6, rhodes: 1.45, piano: 1 };      // чтобы солист был слышен одинаково, на чём бы ни играл
    const solo1 = (name, m, t, dur, v) => { v *= LG[name]; if (WIND[name]) wind(name, m, t, Math.max(0.09, dur * 0.94), v, B.lead); else tn(name, m, t, name === 'marimba' || name === 'vibes' ? 0 : dur, v, B.lead); };

    const S = { a: { ch: parseCh(T.cha), mel: parseMel(T.a) }, b: { ch: parseCh(T.chb), mel: parseMel(T.b) } };
    const FORM = [['intro', 4], ['a', 8], ['a2', 8], ['b', 8], ['a', 8], ['solo', 8], ['solo2', 8], ['b', 8], ['a2', 8], ['break', 4]];
    let part = 0, bar = 0, voic = [57, 60, 64, 67], cp = 0, line = [], sNote = 72;
    // свинг: слабые доли чуть запаздывают
    const at = (t0, s) => { const b = Math.floor(s / 4), p = s / 4 - b, r = T.sw, w = T.sw8 ? (p < 0.5 ? p * 2 * r : r + (p - 0.5) * 2 * (1 - r)) : (Math.floor(p * 2 + 1e-6) / 2 + (p * 2 - Math.floor(p * 2 + 1e-6)) * 0.5 * (r / 0.5)); return t0 + (b + w) * 4 * step + (rand() - 0.5) * 0.007; };
    const near = (pc, c) => { let m = c + ((pc - c) % 12 + 12) % 12; if (m - c > 6) m -= 12; return m; };
    // голоса электропиано двигаются плавно: каждый новый аккорд — ближайшее обращение
    function voice(c) { const mid = Math.max(59, Math.min(65, voic.reduce((a, b) => a + b, 0) / voic.length)), set = []; c.v.forEach((i, k) => { let m = near((c.root + i) % 12, mid + (k - 1.5) * 3.2); while (set.includes(m)) m += 12; set.push(m); }); voic = set.map((m) => (m < 53 ? m + 12 : m > 73 ? m - 12 : m)).sort((a, b) => a - b); return voic; }
    // соло: фразы по два такта с паузой, шаг по ладу аккорда, на сильных долях — аккордовые звуки
    const RHY = [[0, 2, 4, 6, 7, 8, 12], [2, 3, 4, 6, 8, 11], [0, 3, 6, 8, 10, 12, 14], [4, 6, 7, 8, 10], [0, 1, 2, 4, 8, 10, 11, 12], [2, 4, 8, 12]];
    function improvise(chs, b) {
      if (b % 4 === 3) { const c = chs[0], m = near((c.root + c.v[0]) % 12, sNote); return [[0, m, 6]]; } const r = RHY[Math.floor(rand() * RHY.length)].concat(N > 16 ? [16, 18] : []), res = []; let dir = sNote > 77 ? -1 : sNote < 69 ? 1 : rand() < 0.5 ? 1 : -1;
      r.forEach((s, i) => { const c = chs[chs.length > 1 && s >= N / 2 ? 1 : 0], strong = s % 4 === 0, pool = []; for (let m = 64; m <= 84; m++) if ((strong ? c.v.map((x) => x % 12).concat(0) : c.s).includes(((m - c.root) % 12 + 12) % 12)) pool.push(m); let j = pool.reduce((q, m, k) => (Math.abs(m - sNote) < Math.abs(pool[q] - sNote) ? k : q), 0); j += dir * (rand() < 0.2 ? 2 : 1); if (j < 0 || j >= pool.length) { dir = -dir; j = Math.max(0, Math.min(pool.length - 1, j + 2 * dir)); } if (rand() < 0.22) dir = -dir; sNote = pool[j]; res.push([s, sNote, Math.min(4, (i + 1 < r.length ? r[i + 1] : N) - s)]); }); return res;
    }
    // ---------- один такт ----------
    function playBar(t0) {
      const [name, len] = FORM[part], sec = name === 'b' ? S.b : S.a, i = bar % 8, chs = sec.ch[i], next = (bar + 1 < len ? sec.ch[(bar + 1) % 8] : (FORM[(part + 1) % FORM.length][0] === 'b' ? S.b : S.a).ch[0])[0];
      const intro = name === 'intro', brk = name === 'break', soloing = name.startsWith('solo'), last = bar === len - 1, hum = () => 0.92 + rand() * 0.16, cAt = (s) => chs[chs.length > 1 && s >= N / 2 ? 1 : 0], X = (s) => s * step;
      // барабаны
      const full = !(intro && bar < 2) && !(brk && bar < 2), fill = last && !brk && !intro && !G.soft, fromFill = N - 4;
      for (let s = 0; s < N; s++) {
        const t = at(t0, s), P = (p) => (p ? p[s % p.length] : '.'), cut = fill && s >= fromFill;
        if (full && !cut) { if (P(G.k) === 'x') play(kit.drum('kick'), t, 0.95 * hum(), B.drums); if (P(G.s) === 'x') play(kit.drum('snare'), t, 0.62 * hum(), B.drums); else if (P(G.s) === 'g') play(kit.drum('snare'), t, 0.1 * hum(), B.drums); if (P(G.cl) === 'x') play(kit.drum('clap'), t, 0.3 * hum(), B.drums); }
        if (cut) { if (s % 2 === 0 || rand() < 0.5) play(kit.drum(s % 4 === 3 ? 'kick' : 'snare'), t, (0.25 + 0.09 * (s - fromFill)) * hum(), B.drums); }
        if (P(G.r) === 'x' && (full || G.soft)) play(kit.drum('rim'), t, 0.34 * hum(), B.drums);
        const h = P(G.h); if (h === 'x') play(kit.drum('hat'), t, 0.42 * hum(), B.drums); else if (h === '-') play(kit.drum('hat'), t, 0.16 * hum(), B.drums); else if (h === 'o') play(kit.drum(full ? 'open' : 'hat'), t, 0.3 * hum(), B.drums);
        if (P(G.rd) === 'x') play(kit.drum('ride'), t, (s % 8 === 4 ? 0.5 : 0.36) * hum(), B.drums); if (P(G.hf) === 'x') play(kit.drum('hat'), t, 0.3, B.drums);
        if (G.sh && s % 2 === 0 || G.sh && rand() < 0.75) play(kit.drum('shaker'), t, (s % 4 === 2 ? 1 : 0.5) * hum(), B.perc);
        const c = P(G.c); if (c === 'l' || c === 'h') play(kit.drum('cong' + c), t, 0.6 * hum(), B.perc);
        if (T.chk && full && !brk && [2, 3, 6, 9, 11, 14].includes(s % 16) && rand() < 0.8) play(kit.drum('chk'), t, 0.55 * hum(), B.gtr);
      }
      if (bar === 0 && !intro && !G.soft && !G.walk) play(kit.drum('open'), t0, 0.5, B.drums);
      // бас
      const bRoot = (c) => { let m = 24 + c.root; while (m < 30) m += 12; return m > 41 ? m - 12 : m; };
      if (G.walk) { for (let q = 0; q < 4; q++) { const c = cAt(q * 4), r = bRoot(c), up = bar % 2 ? [0, c.b[1], c.b[0], null] : [0, c.b[0], c.b[1], null], m = q < 3 ? r + up[q] : near(next.root, r) + (rand() < 0.5 ? 1 : -1); tn('bass', m < 28 ? m + 12 : m, at(t0, q * 4), X(3.6), 0.78 * hum(), B.bass); if (rand() < 0.18) tn('bass', r + 12, at(t0, q * 4 + 2), X(1), 0.35, B.bass); } }
      else if (!(brk && bar < 1)) for (const [s, d, len16, v] of G.bass) { const c = cAt(s), r = bRoot(c), nx = bRoot(s < N / 2 && chs[1] ? chs[1] : next), m = d === 1 ? r : d === 8 ? r + 12 : d === 3 ? r + c.b[0] : d === 5 ? r + c.b[1] : d === 7 ? r + c.b[2] - (r + c.b[2] > 45 ? 12 : 0) : d === 'q' ? r + 5 : nx + (rand() < 0.6 ? -1 : 1); tn('bass', m, at(t0, s), X(len16) * 0.92, v * 0.92 * hum(), B.bass); }
      // электропиано
      if (bar % 2 === 0) cp = Math.floor(rand() * G.comp.length); const cs = brk && bar < 1 ? [[0, N, 0.9]] : G.comp[cp]; let vc = null, lc = null;
      for (const [s, d, v] of cs) { const c = cAt(s); if (c !== lc) { vc = voice(c); lc = c; } vc.forEach((m, k) => tn('rhodes', m, at(t0, s) + k * 0.004, X(d) * 0.95, v * (k === vc.length - 1 ? 0.62 : 0.5) * hum(), B.keys)); }
      if (chs[1] && !cs.some(([s]) => s >= N / 2)) voice(chs[1]).forEach((m) => tn('rhodes', m, at(t0, N / 2), X(5), 0.45 * hum(), B.keys));
      // мелодия или соло
      const mel = intro || brk ? [] : soloing ? improvise(chs, bar) : sec.mel[i], inst = soloing ? T.solo : T.lead, first = (s) => 0.82 + (s % 4 === 0 ? 0.14 : 0) + rand() * 0.06;
      for (const [s, m, d] of mel) { const t = at(t0, s), v = first(s) * (soloing ? 0.85 : 1); solo1(inst, m, t, X(d), v); if (name === 'b' && !WIND[inst]) tn(inst, m - 12, t, X(d), v * 0.4, B.lead); }
      // вторая тема: духовые подголоски или мягкие струнные
      if (T.color === 'brass' && (name === 'a2' || name === 'b') && i % 2 === 1) for (const [s, d] of name === 'b' ? [[0, 5]] : [[10, 1.4], [13, 2.4]]) voice(cAt(s)).slice(1).forEach((m) => wind('brass', m + (m < 60 ? 12 : 0), at(t0, s), X(d), 0.62, B.color, true));
      if (T.color === 'pad' && (name === 'b' || name === 'a2' || name === 'solo2')) for (let h = 0; h < chs.length; h++) voice(chs[h]).slice(0, 3).forEach((m) => { const o = ctx.createOscillator(), g = ctx.createGain(), l = ctx.createBiquadFilter(), t = t0 + h * X(N / 2), d = X(N / chs.length); o.type = 'sawtooth'; o.detune.value = (rand() - 0.5) * 12; o.frequency.value = kit.f0(m + 12); l.type = 'lowpass'; l.frequency.value = 950; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.17, t + 0.35); g.gain.setTargetAtTime(0, t + d - 0.15, 0.12); o.connect(l); l.connect(g); g.connect(B.color); o.start(t); o.stop(t + d + 0.6); });
      if (++bar >= len) { bar = 0; part = part + 1 >= FORM.length ? 1 : part + 1; }
      return N * step;
    }
    // заранее считаем звуки маленькими порциями, чтобы игра не «спотыкалась»: сначала — без чего нельзя начать, потом — ноты мелодии
    const must = ['kick', 'snare', 'hat', 'open', G.r && 'rim', G.sh && 'shaker', G.rd && 'ride', G.cl && 'clap', G.c && 'congl', G.c && 'congh', T.chk && 'chk'].filter(Boolean).map((n) => () => kit.drum(n)), later = [];
    for (let m = 30; m <= 54; m += 3) must.push(() => kit.tone('bass', m)); for (let m = 52; m <= 76; m += 4) must.push(() => kit.tone('rhodes', m)); for (const n of [T.lead, T.solo]) if (!WIND[n]) for (let m = 60; m <= 84; m += 4) later.push(() => kit.tone(n, m));
    return { out, playBar, B, must, later, seek(p) { part = p; bar = 0; }, get part() { return FORM[part][0]; }, barLen: N * step, kit };
  }

  // ---------- записанная музыка: альбом «Pep Games — Jazz Fusion Edition», по треку на раздел ----------
  // Файл (около 4 МБ) скачивается, только когда музыка включена, и остаётся в хранилище браузера: дальше он играет сразу и без интернета.
  // Если скачать не вышло или включена экономия трафика, звучит пьеса, которую браузер играет сам (TRACKS).
  const FILES = {
    hub: ["hub-main-street-groove.mp3", "Main Street Groove"],
    chess: ["chess-knight-shift.mp3", "Knight Shift"],
    draughts: ["draughts-double-jump.mp3", "Double Jump"],
    sudoku: ["sudoku-nine-in-a-row.mp3", "Nine in a Row"],
    crossword: ["crossword-across-down.mp3", "Across & Down"],
    nonogram: ["nonogram-pixel-motion.mp3", "Pixel Motion"],
    words: ["words-word-sprint.mp3", "Word Sprint"],
    code: ["code-cipher-funk.mp3", "Cipher Funk"],
    five: ["five-fifth-avenue.mp3", "Fifth Avenue"],
    sto: ["sto-studio-rush.mp3", "Studio Rush"],
    klondike: ["klondike-ace-high.mp3", "Ace High"],
    spider: ["spider-eight-legs.mp3", "Eight Legs"]
  };
  const T = TRACKS[page], FILE = FILES[page], STORE = 'pep-music', DIR = new URL('music/', document.currentScript ? document.currentScript.src : location.href).href, FADE = 3;      // FADE — секунды: конец трека плавно переходит в начало
  let ctx = null, band = null, timer = null, nextT = 0, playing = false, mode = null, loading = null, deck = null, cur = 0, bus = null, sounding = null;      // sounding — что слышно на самом деле; mode: 'file' — запись, 'synth' — браузер играет сам
  const volSet = () => { const v = Number(window.PGS.get().musicVol); return v >= 0 && v <= 1 ? v : 0.5; }, vol = () => (mode === 'file' ? Math.min(1, 1.15 * Math.pow(volSet(), 0.85)) : 1.15 * Math.pow(volSet(), 1.6));
  // Запись играет обычный проигрыватель браузера, громкость меняем у него самого. Через Web Audio — только на iPhone (там громкость проигрывателя менять нельзя) и для запасных мелодий:
  // этот движок браузер иногда держит «спящим», и музыка молчала бы
  const SOFT = (() => { try { const a = new Audio(); a.volume = 0.5; return Math.abs(a.volume - 0.5) < 0.01; } catch (e) { return false; } })();
  let goal = 0, slow = 0.1, cross = null, fader = null, faded = 0;
  function put() { deck.forEach((d) => { const v = Math.max(0, Math.min(1, bus.gain.value * d.g.gain.value)); if (d.node) d.node.gain.setTargetAtTime(v, ctx.currentTime, 0.012); else if (d.el.volume !== v) d.el.volume = v; }); }
  function fade() {
    const now = performance.now(), dt = (now - faded) / 1000; faded = now; bus.gain.value += (goal - bus.gain.value) * (1 - Math.exp(-dt / slow)); if (Math.abs(goal - bus.gain.value) < 0.004) bus.gain.value = goal;
    if (cross) { const x = Math.min(1, (now - cross.t) / cross.len); cross.on.g.gain.value = Math.sin(x * Math.PI / 2); cross.off.g.gain.value = Math.cos(x * Math.PI / 2); if (x >= 1) { cross.off.g.gain.value = 0; cross = null; } }
    put(); if (!cross && bus.gain.value === goal) { clearInterval(fader); fader = null; }
  }
  function glide() { if (!fader) { faded = performance.now(); fader = setInterval(fade, 25); } }
  function level(to, tau) {
    if (mode === 'file') { if (bus) { goal = to; slow = tau; glide(); } return; }
    if (mode === 'synth' && band) { const g = band.out.gain; g.cancelScheduledValues(ctx.currentTime); g.setTargetAtTime(to, ctx.currentTime, tau); }
  }
  function engine() { if (!ctx) { ctx = new AC({ latencyHint: 'playback' }); ctx.onstatechange = () => paint(); } if (ctx.state !== 'running') { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); } }
  const saving = () => !!(navigator.connection && navigator.connection.saveData), POS = 'pgMus:' + page;
  const LIM = { spare: 8000, stall: 15000, again: [30000, 120000, 300000] };      // не скачалось за 8 с — пока играем сами; 15 с без новых данных — обрываем; потом пробуем ещё
  const oops = (text, bad) => Object.assign(new Error(text), { bad: !!bad }), URL_ = DIR + FILE[0];
  let bad = 0, tries = 0, lastTry = 0, netBack = 0, againT = null, blobUrl = null;
  const drop = async () => { try { await (await caches.open(STORE)).delete(URL_); } catch (e) {} };
  // скачиваем по кусочкам: если данные перестали приходить, не ждём вечно
  async function download(a) {
    let t = null; const alive = () => { clearTimeout(t); t = setTimeout(() => a.abort(), LIM.stall); }; alive();
    try {
      const res = await fetch(URL_, { signal: a.signal }); if (!res.ok || /text\/html/.test(res.headers.get('content-type') || '')) throw oops('нет файла');
      const size = res.headers.get('content-encoding') ? 0 : +res.headers.get('content-length') || 0; let b;
      if (res.body && res.body.getReader) { const rd = res.body.getReader(), parts = []; for (;;) { alive(); const x = await rd.read(); if (x.done) break; parts.push(x.value); } b = new Blob(parts, { type: 'audio/mpeg' }); } else b = await res.blob();
      if (size && b.size !== size) throw oops('скачался не целиком'); return b;
    } finally { clearTimeout(t); }
  }
  // запись попадает в хранилище только после проверки; испорченную удаляем и качаем заново
  async function obtain(a) {
    const quit = () => { if (a.signal.aborted) throw oops('отмена'); };      // после каждого шага: отменённая загрузка больше ничего не трогает — ни проигрыватель, ни хранилище
    let c = null, b = null; try { c = await caches.open(STORE); const hit = await c.match(URL_); if (hit) b = await hit.blob(); } catch (e) {}
    quit();
    if (b) try { return await ready(b); } catch (e) { quit(); if (!e.bad) throw e; bad++; await drop(); quit(); }
    if (saving()) throw oops('экономия трафика'); if (bad > 2) throw oops('запись не читается');
    b = await download(a); quit(); try { await ready(b); } catch (e) { quit(); if (e.bad) bad++; throw e; }
    quit(); if (c) try { const own = new Set(Object.values(FILES).map((f) => DIR + f[0])); for (const q of await c.keys()) if (!own.has(q.url)) await c.delete(q); quit(); await c.put(URL_, new Response(b, { headers: { 'content-type': 'audio/mpeg' } })); } catch (e) {}      // нет места — просто играем
  }
  // два проигрывателя: пока один доигрывает конец, второй начинает сначала
  const HUSH = 'data:audio/wav;base64,UklGRrQBAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YZABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';
  function makeDeck() {      // создаём и «будим» прямо по нажатию: иначе iPhone не разрешит играть потом, когда файл скачается
    bus = { gain: { value: 0 } }; if (!SOFT) engine();
    deck = [0, 1].map(() => {
      const el = new Audio(), d = { el, g: { gain: { value: 0 } }, node: null }; el.preload = 'auto';
      if (!SOFT) { d.node = ctx.createGain(); d.node.gain.value = 0; ctx.createMediaElementSource(el).connect(d.node); d.node.connect(ctx.destination); } else el.volume = 0;
      el.src = HUSH; el.addEventListener('error', () => failFile(true)); return d;
    }); wake();
  }
  function wake() { deck.forEach((d) => { if (d.woke || mode === 'file') return; const p = d.el.play(); if (p && p.then) p.then(() => { d.woke = true; }, () => {}); }); }
  const flat = (d, v) => { if (cross && (cross.on === d || cross.off === d)) cross = null; d.g.gain.value = v; if (bus) put(); };
  let turning = false, still = 0, seen = -1, begun = 0, again = 0;
  function watch() {
    if (!playing || mode !== 'file') return; const d = deck[cur], left = d.el.duration - d.el.currentTime;
    if (d.el.ended) { d.el.currentTime = 0; d.el.play().catch(fileErr); flat(d, 1); bad = 0; return; }      // второй проигрыватель не запустился — начинаем сначала этим же
    if (d.el.paused) { if (Date.now() - begun < 6000 && again++ < 3) { run(); return; } idle('pause'); return; }      // остановили снаружи (звонок, кнопка на наушниках) — продолжим со следующего нажатия
    if (d.el.currentTime !== seen) { seen = d.el.currentTime; still = 0; } else if ((SOFT || ctx.state === 'running') && ++still > 24) { failFile(false); return; }      // шесть секунд ни с места
    if (turning || !(left < FADE)) return; turning = true; const n = deck[1 - cur], len = Math.max(0.2, left - 0.05); n.el.currentTime = 0;
    n.el.play().then(() => { if (!playing) { n.el.pause(); return; } flat(n, 0); flat(d, 1); cross = { on: n, off: d, t: performance.now(), len: len * 1000 }; glide(); cur = 1 - cur; bad = 0; }).catch(() => {}).then(() => setTimeout(() => { turning = false; }, FADE * 1000 + 500));
  }
  async function playFile() {
    const d = deck[cur], was = deck[1 - cur]; was.el.pause(); flat(was, 0); flat(d, 1); turning = false;
    try { const at = +sessionStorage.getItem(POS); if (at > 0 && d.el.currentTime < 1 && d.el.duration > at + 10) d.el.currentTime = at; } catch (e) {}      // вернулись в раздел — продолжаем с того же места
    still = 0; seen = -1; begun = Date.now(); if (!SOFT) engine(); const go = d.el.play(); clearInterval(timer); timer = setInterval(watch, 250);
    await go; if (!playing || mode !== 'file') { d.el.pause(); return; } level(vol(), 0.4); sounding = 'file'; aborts = 0; why = ''; refused = 0; paint();
  }
  let check = 0;
  function ready(b) {
    const my = ++check;
    const url = URL.createObjectURL(b), old = blobUrl; blobUrl = url;
    return Promise.all(deck.map(({ el }) => new Promise((ok, no) => {
      const end = (e) => { clearTimeout(t); el.removeEventListener('loadedmetadata', good); el.removeEventListener('error', fail); if (e) no(e); else ok(); }, t = setTimeout(() => end(oops('долго')), 15000);
      const good = () => end(my !== check ? oops('отмена') : el.duration > 20 ? null : oops('запись обрывается', true)), fail = () => end(my !== check ? oops('отмена') : oops('не читается', true));
      el.src = url; el.load(); el.addEventListener('loadedmetadata', good); el.addEventListener('error', fail);
    }))).then(() => { if (old) URL.revokeObjectURL(old); });
  }
  // запись не играет: переходим на запасную мелодию, испорченный файл убираем
  function failFile(broken) {
    if (mode !== 'file') return; clearInterval(timer); timer = null; level(0, 0.05); mode = 'synth'; sounding = null; bus.gain.value = goal = 0; deck.forEach((d) => { d.el.pause(); flat(d, 0); });
    if (broken) { bad++; drop(); } plan(); if (playing) run(); paint();
  }
  let aborts = 0, lateAt = 0;
  function fileErr(e) { if (!playing || mode !== 'file') return; const n = e && e.name; if (n === 'NotAllowedError') { refused++; idle('no'); } else if (n === 'AbortError' && aborts++ < 2) clearInterval(timer), timer = null, setTimeout(() => { if (playing && mode === 'file') run(); }, 300); else failFile(n === 'NotSupportedError'); }
  let why = '', refused = 0;
  function idle(w) { why = w || ''; again = 0; playing = false; sounding = null; clearInterval(timer); timer = null; paint(); }      // браузер ждёт нажатия — начнём со следующего касания
  function tick() { if (!playing || mode !== 'synth') return; if (nextT < ctx.currentTime - 0.2) nextT = ctx.currentTime + 0.08; while (nextT < ctx.currentTime + 0.9) nextT += band.playBar(nextT); }
  function warm(list, done) { const go = () => { if (!playing) return; const t = Date.now(); while (list.length && Date.now() - t < 9) list.shift()(); if (list.length) setTimeout(go, 12); else done(); }; go(); }
  function playSynth() {
    engine(); lateAt = Date.now(); setTimeout(paint, 3200);
    if (!band) { band = makeBand(ctx, T); band.out.gain.value = 0; band.out.connect(ctx.destination); }
    warm(band.must, () => { if (timer || mode !== 'synth') return; nextT = Math.max(nextT, ctx.currentTime + 0.12); level(vol(), 0.4); tick(); timer = setInterval(tick, 250); sounding = 'synth'; paint(); warm(band.later, () => {}); });
  }
  function run() {
    if (mode === 'synth') { if (Date.now() - lastTry > LIM.again[0]) load(); return playSynth(); } if (mode === 'file') return playFile().catch(fileErr);
    load(); paint();
  }
  // качаем запись; пока её нет, через LIM.spare секунд включается запасная мелодия, а когда запись готова — плавно меняем
  function load() {
    if (loading || mode === 'file' || !deck) return; clearTimeout(againT); const me = loading = new AbortController(); lastTry = Date.now();
    const t = setTimeout(() => { if (loading === me && !mode) { mode = 'synth'; if (playing) run(); paint(); } }, LIM.spare);
    obtain(me).then(() => true, () => false).then((ok) => {
      clearTimeout(t); if (loading !== me) return; loading = null;
      if (ok) { tries = 0; const swap = sounding === 'synth'; if (swap) { level(0, 0.25); clearInterval(timer); timer = null; } mode = 'file'; sounding = null; if (playing) setTimeout(() => { if (playing && mode === 'file') run(); }, swap ? 900 : 0); }
      else { mode = 'synth'; plan(); if (playing && !sounding) run(); } paint();
    });
  }
  function plan() { clearTimeout(againT); if (saving() || bad > 2) return; againT = setTimeout(() => { if (mode === 'synth' && playing) load(); }, netBack > lastTry ? 2000 : LIM.again[Math.min(tries++, LIM.again.length - 1)]); }
  function start() {
    if (playing) return; if (!deck) makeDeck(); else wake(); if (ctx || !SOFT) engine(); playing = true; run();
  }
  const savePos = () => { if (mode === 'file') try { sessionStorage.setItem(POS, String(Math.floor(deck[cur].el.currentTime))); } catch (e) {} };
  function stop() { if (!playing) return; playing = false; sounding = null; clearInterval(timer); timer = null; savePos(); level(0, 0.18); setTimeout(() => { if (playing) return; if (deck && !loading) deck.forEach((d) => d.el.pause()); if (ctx) ctx.suspend(); }, 900); }
  window.addEventListener('pagehide', savePos);
  // появился интернет — сразу пробуем запись ещё раз, даже если уже играет запасная мелодия
  window.addEventListener('online', () => { netBack = Date.now(); tries = 0; if (mode === 'synth') { if (playing) { clearTimeout(againT); againT = setTimeout(load, 1000); } else mode = null; } });
  // музыку выключили: загрузку прекращаем, а при следующем включении начинаем с записи
  function forget() { bad = 0; why = ''; refused = 0; tries = 0; clearTimeout(againT); if (loading) { loading.abort(); loading = null; } if (mode === 'synth') mode = null; }
  const want = () => !!window.PGS.get().music && !document.hidden;
  function sync() { if (want()) { if (armed) { if (playing) level(vol(), 0.1); else start(); } } else { stop(); if (!window.PGS.get().music) forget(); } paint(); }
  // браузеры разрешают звук только после действия человека — ждём первого касания или клавиши
  let armed = false; const arm = () => { armed = true; if (!want()) return; if (!playing) return start(); if (deck) wake(); if (ctx && ctx.state !== 'running') engine(); };
  ['mousedown', 'keydown', 'touchend', 'pointerup', 'click'].forEach((ev) => window.addEventListener(ev, () => { arm(); paint(); }, { passive: true }));      // pointerdown не годится: на телефоне он ещё не считается нажатием
  document.addEventListener('visibilitychange', sync); window.addEventListener('pgs-change', sync); window.addEventListener('storage', (e) => { if (e.key === 'pgSettings') sync(); });
  function toggle() { armed = true; window.PGS.set({ music: !window.PGS.get().music }); sync(); }
  const title = () => (mode === 'synth' ? T.name : FILE[1]);
  // состояние для надписей: off — выключена, wait — ждём нажатия, load — загружаем, play — играет запись, spare — играет запасная мелодия
  const state = () => (!window.PGS.get().music ? 'off' : !armed || !playing || ((mode === 'synth' || !SOFT) && (!ctx || ctx.state !== 'running')) ? 'wait' : sounding === 'file' ? 'play' : sounding === 'synth' ? 'spare' : 'load');
  const waiting = () => (!armed ? 'Заиграет, как только вы нажмёте в любом месте страницы' : why === 'pause' ? 'На паузе. Нажмите в любом месте страницы, чтобы продолжить' : why === 'no' ? (refused > 2 ? 'Браузер запрещает звук на этом сайте. Разрешите его: значок слева от адреса → «Звук»' : 'Браузер не включил звук. Нажмите ещё раз в любом месте страницы')
    : playing && Date.now() - lateAt > 3000 ? 'Звук не запускается. Проверьте колонки или наушники и перезапустите браузер' : 'Включаем…');
  const status = () => { const st = state(); return st === 'off' ? 'Своя мелодия в каждой игре' : st === 'wait' ? waiting() : st === 'play' ? 'Играет «' + FILE[1] + '»' : st === 'load' ? 'Загружаем «' + FILE[1] + '»…'
    : (loading ? 'Запись ещё загружается. Пока играет «' : navigator.onLine === false ? 'Нет интернета. Играет запасная мелодия «' : saving() ? 'Экономия трафика. Играет запасная мелодия «' : 'Запись не загрузилась. Играет запасная мелодия «') + T.name + '»'; };
  function rowHtml(on) { return `<div class="pgm-row"><div class="pgm-tx"><b>🎵 Музыка</b><span>${status()}</span></div>${on ? `<input class="pgm-vol" type="range" min="5" max="100" value="${Math.round(volSet() * 100)}" aria-label="Громкость музыки">` : ''}<button type="button" class="pgm-btn${on ? ' on' : ''}" aria-pressed="${on}">${on ? 'Выключить' : 'Включить'}</button></div>`; }
  let said = null;
  function paint() {
    const on = !!window.PGS.get().music, now = status(); if (now !== said) { said = now; window.dispatchEvent(new Event('pgm-change')); }
    document.querySelectorAll('.pgm-host').forEach((h) => { const key = on + '|' + now; if (h.dataset.on === key) { const v = h.querySelector('.pgm-vol'); const n = String(Math.round(volSet() * 100)); if (v && v.value !== n) v.value = n; return; } h.dataset.on = key; h.innerHTML = rowHtml(on); h.querySelector('.pgm-btn').onclick = toggle; const r = h.querySelector('.pgm-vol'); if (r) r.oninput = () => window.PGS.set({ musicVol: r.value / 100 }); });
  }
  function mount(host) { if (!host) return; host.classList.add('pgm-host'); paint(); }
  const st = document.createElement('style'); st.textContent = '.pgm-row { display:flex; align-items:center; gap:10px; border:1px solid var(--k-line); background:var(--k-surf); padding:10px 12px; margin:12px 0 0; font-size:13.5px; } .pgm-tx { flex:1 1 auto; min-width:0; } .pgm-row b { display:block; } .pgm-row span { color:var(--k-mu); font-size:12.5px; } .pgm-vol { flex:0 1 96px; min-width:54px; height:24px; accent-color:var(--k-acc); cursor:pointer; } .pgm-btn { border:1px solid var(--k-line); background:var(--k-panel); padding:7px 12px; font:700 13px inherit; font-family:inherit; cursor:pointer; color:var(--k-tx); white-space:nowrap; } .pgm-btn.on { background:var(--k-acc); color:#fff; border-color:var(--k-acc); }'; (document.head || document.documentElement).appendChild(st);
  const auto = () => { const s = document.getElementById('sync-row'); if (s && !document.getElementById('pgm-auto')) { const h = document.createElement('div'); h.id = 'pgm-auto'; s.parentNode.insertBefore(h, s); mount(h); } document.querySelectorAll('[data-pgm]').forEach(mount); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', auto); else auto();
  window.PGMusic = { supported: true, start, stop, toggle, mount, get playing() { return playing; }, style: page, get track() { return title(); }, get state() { return state(); }, get status() { return status(); }, _: { LIM, SOFT, get loading() { return !!loading; }, get mode() { return mode; }, get deck() { return deck; }, get cur() { return cur; }, get bus() { return bus; }, FILES, TRACKS, GROOVES, makeBand, parseCh, parseMel, get ctx() { return ctx; }, get band() { return band; } } };
})();
