// Satranç Koçu: chess.com bot sayfasında tahtayı okur, Stockfish'e sorar, en iyi hamleyi okla çizer.
(() => {
  // Güvenlik kilidi: yalnız bot sayfası. Canlı oyun, bulmaca vb. sayfalarda hiçbir şey yapma.
  const isBotPage = () => location.hostname === 'www.chess.com' && location.pathname.startsWith('/play/computer');
  if (!isBotPage()) return;

  const settings = { enabled: true, movetime: 1000, multipv: 1, onlyMyTurn: true };
  const PIECE_FEN = { wp: 'P', wn: 'N', wb: 'B', wr: 'R', wq: 'Q', wk: 'K', bp: 'p', bn: 'n', bb: 'b', br: 'r', bq: 'q', bk: 'k' };

  let lastKey = '';
  let reqId = 0;
  let overlay = null;
  let panel = null;
  let debounceTimer = null;

  // ---------- Tahtayı okuma ----------
  const getBoard = () => document.querySelector('wc-chess-board#board-play-computer') || document.querySelector('wc-chess-board');

  function readGrid(board) {
    const grid = {}; // "e4" -> "wp"
    board.querySelectorAll('.piece').forEach((el) => {
      let type = null, sq = null;
      el.classList.forEach((c) => {
        if (PIECE_FEN[c]) type = c;
        const m = /^square-(\d)(\d)$/.exec(c);
        if (m) sq = 'abcdefgh'[Number(m[1]) - 1] + m[2];
      });
      if (type && sq && !el.classList.contains('dragging')) grid[sq] = type;
    });
    return grid;
  }

  function highlightSquares(board) {
    const out = [];
    board.querySelectorAll('.highlight').forEach((el) => {
      el.classList.forEach((c) => {
        const m = /^square-(\d)(\d)$/.exec(c);
        if (m) out.push('abcdefgh'[Number(m[1]) - 1] + m[2]);
      });
    });
    return out;
  }

  // Tahtada gösterilen pozisyonun yarım hamle sayısı (hamle listesindeki seçili düğüme göre).
  function displayedPly() {
    const list = document.querySelector('wc-simple-move-list, .move-list');
    if (!list) return null;
    const plies = [...list.querySelectorAll('.main-line-ply')];
    if (!plies.length) return 0;
    const sel = plies.findIndex((p) => p.querySelector('.selected') || p.classList.contains('selected'));
    return sel >= 0 ? sel + 1 : plies.length;
  }

  function sideToMove(grid, hl) {
    const ply = displayedPly();
    if (ply !== null) return ply % 2 === 0 ? 'w' : 'b';
    // Yedek: son hamle vurgusundaki taşın rengi son oynayan taraftır.
    for (const sq of hl) if (grid[sq]) return grid[sq][0] === 'w' ? 'b' : 'w';
    return 'w';
  }

  function castling(grid) {
    let s = '';
    if (grid.e1 === 'wk') { if (grid.h1 === 'wr') s += 'K'; if (grid.a1 === 'wr') s += 'Q'; }
    if (grid.e8 === 'bk') { if (grid.h8 === 'br') s += 'k'; if (grid.a8 === 'br') s += 'q'; }
    return s || '-';
  }

  function enPassant(grid, hl, stm) {
    if (hl.length !== 2) return '-';
    const [a, b] = hl;
    if (a[0] !== b[0] || Math.abs(Number(a[1]) - Number(b[1])) !== 2) return '-';
    const to = grid[a] ? a : grid[b] ? b : null;
    if (!to) return '-';
    const p = grid[to];
    if (p !== (stm === 'w' ? 'bp' : 'wp')) return '-';
    const mid = (Number(a[1]) + Number(b[1])) / 2;
    return to[0] + mid;
  }

  function buildFen(board) {
    const grid = readGrid(board);
    const hl = highlightSquares(board);
    const stm = sideToMove(grid, hl);
    let rows = [];
    for (let r = 8; r >= 1; r--) {
      let row = '', empty = 0;
      for (let f = 0; f < 8; f++) {
        const p = grid['abcdefgh'[f] + r];
        if (p) { if (empty) { row += empty; empty = 0; } row += PIECE_FEN[p]; } else empty++;
      }
      if (empty) row += empty;
      rows.push(row);
    }
    const ply = displayedPly() || 0;
    const fen = `${rows.join('/')} ${stm} ${castling(grid)} ${enPassant(grid, hl, stm)} 0 ${Math.floor(ply / 2) + 1}`;
    const kings = Object.values(grid).filter((p) => p[1] === 'k').length;
    return { fen, stm, valid: kings === 2 };
  }

  const playerColor = (board) => (board.classList.contains('flipped') ? 'b' : 'w');

  // ---------- Ok çizimi ----------
  function ensureOverlay(board) {
    if (overlay && overlay.isConnected && overlay.parentElement === board) return overlay;
    overlay = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    overlay.setAttribute('viewBox', '0 0 100 100');
    overlay.classList.add('sk-overlay');
    overlay.innerHTML = `<defs>
      <marker id="sk-head-0" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="3.2" markerHeight="3.2" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#2ecc71"/></marker>
      <marker id="sk-head-1" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="3.2" markerHeight="3.2" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#f1c40f"/></marker>
      <marker id="sk-head-2" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="3.2" markerHeight="3.2" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#e67e22"/></marker>
    </defs><g class="sk-arrows"></g>`;
    board.appendChild(overlay);
    return overlay;
  }

  function squareCenter(sq, flipped) {
    const f = 'abcdefgh'.indexOf(sq[0]);
    const r = Number(sq[1]) - 1;
    const x = flipped ? (7 - f) : f;
    const y = flipped ? r : (7 - r);
    return [x * 12.5 + 6.25, y * 12.5 + 6.25];
  }

  const COLORS = ['#2ecc71', '#f1c40f', '#e67e22'];

  function drawArrows(board, moves) {
    const svg = ensureOverlay(board);
    const g = svg.querySelector('.sk-arrows');
    g.innerHTML = '';
    const flipped = board.classList.contains('flipped');
    // En iyi hamle en üstte kalsın diye tersten çiz.
    moves.slice().reverse().forEach(({ uci, rank }) => {
      if (!uci || uci.length < 4) return;
      const [x1, y1] = squareCenter(uci.slice(0, 2), flipped);
      const [x2, y2] = squareCenter(uci.slice(2, 4), flipped);
      const len = Math.hypot(x2 - x1, y2 - y1);
      const shorten = 3.2;
      const ex = x2 - ((x2 - x1) / len) * shorten;
      const ey = y2 - ((y2 - y1) / len) * shorten;
      const ns = 'http://www.w3.org/2000/svg';
      const ring = document.createElementNS(ns, 'circle');
      ring.setAttribute('cx', x1); ring.setAttribute('cy', y1); ring.setAttribute('r', 5.4);
      ring.setAttribute('fill', 'none'); ring.setAttribute('stroke', COLORS[rank]);
      ring.setAttribute('stroke-width', rank === 0 ? 1.1 : 0.7); ring.setAttribute('opacity', rank === 0 ? 0.9 : 0.6);
      g.appendChild(ring);
      const line = document.createElementNS(ns, 'line');
      line.setAttribute('x1', x1); line.setAttribute('y1', y1);
      line.setAttribute('x2', ex); line.setAttribute('y2', ey);
      line.setAttribute('stroke', COLORS[rank]);
      line.setAttribute('stroke-width', rank === 0 ? 2.4 : 1.5);
      line.setAttribute('stroke-linecap', 'round');
      line.setAttribute('opacity', rank === 0 ? 0.9 : 0.65);
      line.setAttribute('marker-end', `url(#sk-head-${rank})`);
      g.appendChild(line);
      if (uci.length === 5) {
        const t = document.createElementNS(ns, 'text');
        t.setAttribute('x', x2); t.setAttribute('y', y2 + 1.8);
        t.setAttribute('text-anchor', 'middle'); t.setAttribute('class', 'sk-promo');
        t.textContent = uci[4].toUpperCase();
        g.appendChild(t);
      }
    });
  }

  function clearArrows() {
    if (overlay) { const g = overlay.querySelector('.sk-arrows'); if (g) g.innerHTML = ''; }
  }

  // ---------- Panel ----------
  function buildPanel() {
    panel = document.createElement('div');
    panel.className = 'sk-panel';
    panel.innerHTML = `
      <div class="sk-head"><span class="sk-title">♞ Satranç Koçu</span></div>
      <div class="sk-eval"><div class="sk-eval-bar"><div class="sk-eval-fill"></div></div><span class="sk-eval-text">–</span></div>
      <div class="sk-best">Bekleniyor…</div>
      <div class="sk-row"><label><input type="checkbox" class="sk-on" checked> Açık</label>
        <label><input type="checkbox" class="sk-my" checked> Yalnız benim sıramda</label></div>
      <div class="sk-row"><label>Süre <select class="sk-time">
        <option value="300">0,3 sn</option><option value="1000" selected>1 sn</option>
        <option value="2000">2 sn</option><option value="4000">4 sn</option></select></label>
        <label>Öneri <select class="sk-multi"><option value="1" selected>1</option><option value="3">3</option></select></label></div>
      <div class="sk-foot">Alt+K: aç/kapat · Stockfish 19</div>`;
    document.body.appendChild(panel);

    const on = panel.querySelector('.sk-on');
    const my = panel.querySelector('.sk-my');
    const time = panel.querySelector('.sk-time');
    const multi = panel.querySelector('.sk-multi');
    on.checked = settings.enabled; my.checked = settings.onlyMyTurn;
    time.value = String(settings.movetime); multi.value = String(settings.multipv);
    const save = () => {
      settings.enabled = on.checked; settings.onlyMyTurn = my.checked;
      settings.movetime = Number(time.value); settings.multipv = Number(multi.value);
      chrome.storage.local.set({ sk: settings });
      panel.classList.toggle('sk-off', !settings.enabled);
      lastKey = '';
      if (!settings.enabled) { clearArrows(); setBest('Kapalı'); }
      schedule();
    };
    [on, my, time, multi].forEach((el) => el.addEventListener('change', save));
    panel.classList.toggle('sk-off', !settings.enabled);

    // Sürükleyerek taşınabilir panel (kayıt için yer seçmek kolay olsun).
    const head = panel.querySelector('.sk-head');
    let drag = null;
    head.addEventListener('mousedown', (e) => {
      const r = panel.getBoundingClientRect();
      drag = { dx: e.clientX - r.left, dy: e.clientY - r.top };
      e.preventDefault();
    });
    window.addEventListener('mousemove', (e) => {
      if (!drag) return;
      panel.style.left = `${e.clientX - drag.dx}px`; panel.style.top = `${e.clientY - drag.dy}px`;
      panel.style.right = 'auto'; panel.style.bottom = 'auto';
    });
    window.addEventListener('mouseup', () => { drag = null; });

    window.addEventListener('keydown', (e) => {
      if (e.altKey && (e.key === 'k' || e.key === 'K')) { on.checked = !on.checked; save(); }
    });
  }

  function setBest(text) { if (panel) panel.querySelector('.sk-best').textContent = text; }

  function setEval(line, stm) {
    if (!panel || !line) return;
    // Motor puanı sıra kimdeyse onun açısından; beyaz açısına çevir.
    const sign = stm === 'w' ? 1 : -1;
    let text, pct;
    if (line.scoreType === 'mate') {
      const m = line.score * sign;
      text = m === 0 ? 'Mat' : `M${Math.abs(m)} ${m > 0 ? '(beyaz)' : '(siyah)'}`;
      pct = m > 0 ? 100 : m < 0 ? 0 : (stm === 'w' ? 0 : 100);
    } else {
      const cp = line.score * sign;
      text = `${cp >= 0 ? '+' : ''}${(cp / 100).toFixed(2)}`;
      pct = 50 + 50 * (2 / (1 + Math.exp(-0.004 * cp)) - 1);
    }
    panel.querySelector('.sk-eval-text').textContent = text;
    panel.querySelector('.sk-eval-fill').style.width = `${pct}%`;
  }

  const fmtMove = (uci) => uci ? `${uci.slice(0, 2)} → ${uci.slice(2, 4)}${uci[4] ? ' =' + uci[4].toUpperCase() : ''}` : '–';

  // ---------- Ana döngü ----------
  function schedule() {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(tick, 120);
  }

  async function tick() {
    if (!isBotPage()) { clearArrows(); return; }
    if (!settings.enabled) return;
    const board = getBoard();
    if (!board) return;
    if (board.querySelector('.piece.dragging')) return; // taş sürüklenirken bekle
    const { fen, stm, valid } = buildFen(board);
    const me = playerColor(board);
    const key = `${fen}|${me}|${settings.onlyMyTurn}|${settings.movetime}|${settings.multipv}`;
    if (key === lastKey) return;
    lastKey = key;
    if (!valid) { clearArrows(); setBest('Tahta okunamadı'); return; }
    if (settings.onlyMyTurn && stm !== me) { clearArrows(); setBest('Rakibin sırası…'); return; }

    const id = ++reqId;
    setBest('Düşünüyor…');
    let res;
    try {
      res = await chrome.runtime.sendMessage({ type: 'analyze', id, fen, movetime: settings.movetime, multipv: settings.multipv });
    } catch (e) {
      setBest('Motor hatası: ' + e.message); return;
    }
    if (id !== reqId || !settings.enabled) return; // pozisyon değişti, eski sonuç
    if (!res || res.error) { setBest('Motor hatası'); return; }
    if (!res.bestmove || res.bestmove === '(none)') { clearArrows(); setBest('Hamle yok (oyun bitti)'); return; }

    const lines = res.lines && res.lines.length ? res.lines : [{ pv: [res.bestmove], multipv: 1 }];
    const moves = lines.slice(0, settings.multipv).map((l, i) => ({ uci: l.pv[0], rank: i }));
    if (!moves.length || moves[0].uci !== res.bestmove) moves.unshift({ uci: res.bestmove, rank: 0 });
    const b = getBoard();
    if (b) drawArrows(b, moves.slice(0, 3));
    setBest(`En iyi: ${fmtMove(res.bestmove)}` + (lines[0] && lines[0].depth ? ` · derinlik ${lines[0].depth}` : ''));
    setEval(lines[0], stm);
  }

  function start() {
    buildPanel();
    const observer = new MutationObserver(schedule);
    observer.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
    // chess.com tek sayfa uygulaması: sayfa değişirse kendini kapat.
    setInterval(() => {
      const ok = isBotPage();
      if (panel) panel.style.display = ok ? '' : 'none';
      if (!ok) clearArrows();
    }, 1000);
    schedule();
  }

  chrome.storage.local.get('sk', (data) => {
    if (data && data.sk) Object.assign(settings, data.sk);
    start();
  });
})();
