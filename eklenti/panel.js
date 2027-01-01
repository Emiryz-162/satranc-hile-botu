// Panelin görünüşü. Gölge DOM içinde durur, chess.com'un stilleriyle karışmaz.
const SK_MOTOR = {
  stockfish: { ad: 'Stockfish', surum: 'Stockfish 19', renk: '#5fce7b' },
  devre: { ad: 'Devre', surum: 'Devre 7.0', renk: '#37c8d6' }
};

function skPanel(ayar, olay) {
  const kok = document.createElement('div');
  kok.className = 'sk-kok';
  kok.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:99999';
  const g = kok.attachShadow({ mode: 'open' });
  g.innerHTML = `<style>
    :host{--r:#5fce7b;--zemin:#1d1f22;--alt:#2a2d31;--ust:#3a3e44;--yazi:#f4f4f1;--soluk:#a9adb3}
    *{box-sizing:border-box;margin:0}
    .p{width:272px;background:var(--zemin);color:var(--yazi);border-radius:14px;box-shadow:0 10px 32px #0009;font:400 14px/1.4 system-ui,"Segoe UI",sans-serif;user-select:none;overflow:hidden}
    button,select{font:inherit;color:inherit;border:0;cursor:pointer}
    button:focus-visible,select:focus-visible,input:focus-visible{outline:2px solid var(--r);outline-offset:2px}
    header{display:flex;align-items:center;gap:8px;padding:10px 8px 8px 14px;cursor:move;font-weight:600}
    header span{flex:1}
    .ik{width:28px;height:28px;border-radius:8px;background:none;display:grid;place-items:center}.ik:hover{background:var(--alt)}
    .ik svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
    .ic{padding:0 14px 14px;display:grid;gap:12px}
    .sec{display:grid;grid-template-columns:1fr 1fr;gap:4px;padding:4px;border-radius:10px;background:var(--alt)}
    .sec button{padding:7px 4px;border-radius:7px;background:none;color:var(--soluk);font-weight:600}
    .sec button[aria-checked=true]{background:var(--r);color:#10181a}
    .hamle{font-size:28px;font-weight:700;line-height:1.15;letter-spacing:-.01em;min-height:32px;display:flex;align-items:center;gap:10px;font-variant-numeric:tabular-nums}
    .hamle.sessiz{font-size:17px;font-weight:500;color:var(--soluk);letter-spacing:0}
    .hamle svg{width:22px;height:22px;stroke:var(--r);stroke-width:3;fill:none;stroke-linecap:round;stroke-linejoin:round}
    .puan{display:grid;grid-template-columns:1fr auto;align-items:center;gap:10px;font-variant-numeric:tabular-nums}
    .puan b{font-weight:600;min-width:58px;text-align:right}
    .cubuk{height:10px;border-radius:5px;background:#0c0d0e;overflow:hidden}.cubuk i{display:block;height:100%;width:50%;background:#f4f4f1;transition:width .3s}
    .uyari{background:var(--alt);border-radius:10px;padding:11px 12px;display:grid;gap:9px;font-size:13.5px}.uyari ol{padding-left:20px;display:grid;gap:4px}.uyari button{justify-self:start;background:var(--ust);border-radius:7px;padding:5px 11px;font-weight:600}
    .ayar{display:grid;gap:9px;padding-top:12px;border-top:1px solid var(--ust)}
    .ayar label{display:flex;justify-content:space-between;align-items:center;gap:10px}
    .ayar select:disabled{opacity:.5;cursor:default}.ayar select{background:var(--alt);padding:5px 8px;border-radius:7px}.ayar option{background:var(--alt)}
    .ayar input{width:17px;height:17px;accent-color:var(--r)}
    .ayar p{font-size:12.5px;color:var(--soluk)}
    [hidden]{display:none!important}
    .kucuk .ic{display:none}.kucuk{width:auto}.kucuk header{padding-bottom:10px}
    @media (prefers-reduced-motion:reduce){.cubuk i{transition:none}}
  </style>
  <div class="p">
    <header><span>Satranç Koçu</span>
      <button class="ik" id="ayarAc" title="Ayarlar" aria-label="Ayarlar" aria-expanded="false"><svg viewBox="0 0 24 24"><path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.5"/><circle cx="8" cy="17" r="2.5"/></svg></button>
      <button class="ik" id="kucult" title="Küçült" aria-label="Küçült"><svg viewBox="0 0 24 24"><path d="M6 12h12"/></svg></button>
    </header>
    <div class="ic">
      <div class="sec" role="radiogroup" aria-label="Motor"><button role="radio" data-m="stockfish">Stockfish</button><button role="radio" data-m="devre">Devre</button></div>
      <div class="hamle sessiz" id="hamle">Bekleniyor</div>
      <div class="puan" id="puan"><div class="cubuk"><i></i></div><b>0,00</b></div>
      <div class="uyari" id="uyari" hidden><b id="baslik"></b><ol><li>İndirdiğin klasörde <b>devre</b> klasörünü aç.</li><li><b>DEVRE-KUR</b> dosyasına çift tıkla.</li><li>"KURULUM BİTTİ" yazınca buraya dön.</li></ol><div id="ek"></div><button id="tekrar">Yeniden dene</button></div>
      <div class="ayar" id="ayar" hidden>
        <label>Okları göster <input type="checkbox" id="acik"></label>
        <label>Yalnız benim sıramda <input type="checkbox" id="benim"></label>
        <label>Düşünme süresi <select id="sure"><option value="300">0,3 sn</option><option value="1000">1 sn</option><option value="2000">2 sn</option><option value="4000">4 sn</option></select></label>
        <label>Öneri sayısı <select id="sayi"><option value="1">1</option><option value="3">3</option></select></label>
        <p id="tek">Devre her hamlede tek öneri verir.</p>
        <p>Alt+K okları açar ve kapatır. Yalnız botlara ve eğitmenlere karşı çalışır.</p>
      </div>
    </div>
  </div>`;
  const $ = (s) => g.querySelector(s), p = $('.p'), head = $('header');
  const OK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg>';

  function ciz() {
    kok.style.setProperty('--r', SK_MOTOR[ayar.motor].renk);
    g.host.style.setProperty('--r', SK_MOTOR[ayar.motor].renk);
    g.querySelectorAll('[data-m]').forEach((b) => { const s = b.dataset.m === ayar.motor; b.setAttribute('aria-checked', s); b.tabIndex = s ? 0 : -1; });
    $('#acik').checked = ayar.enabled; $('#benim').checked = ayar.onlyMyTurn;
    $('#sure').value = String(ayar.movetime); $('#sayi').value = ayar.motor === 'devre' ? '1' : String(ayar.multipv);
    $('#sayi').disabled = ayar.motor === 'devre'; $('#tek').hidden = ayar.motor !== 'devre';
    p.classList.toggle('kucuk', ayar.kucuk);
    $('#kucult').title = ayar.kucuk ? 'Büyüt' : 'Küçült'; $('#kucult').setAttribute('aria-label', $('#kucult').title);
    $('#kucult path').setAttribute('d', ayar.kucuk ? 'M6 12h12M12 6v12' : 'M6 12h12');
    $('#ayarAc').hidden = ayar.kucuk;
  }
  const degis = (y) => { Object.assign(ayar, y); ciz(); olay.degisti(); };

  g.querySelectorAll('[data-m]').forEach((b) => {
    b.onclick = () => { if (ayar.motor !== b.dataset.m) degis({ motor: b.dataset.m }); };
    b.onkeydown = (e) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { const o = g.querySelector('[data-m][aria-checked=false]'); o.click(); o.focus(); e.preventDefault(); e.stopPropagation(); } };
  });
  $('#acik').onchange = (e) => degis({ enabled: e.target.checked });
  $('#benim').onchange = (e) => degis({ onlyMyTurn: e.target.checked });
  $('#sure').onchange = (e) => degis({ movetime: +e.target.value });
  $('#sayi').onchange = (e) => degis({ multipv: +e.target.value });
  $('#kucult').onclick = () => { degis({ kucuk: !ayar.kucuk }); sigdir(); };
  $('#ayarAc').onclick = () => { const a = $('#ayar'); a.hidden = !a.hidden; $('#ayarAc').setAttribute('aria-expanded', !a.hidden); sigdir(); };
  $('#tekrar').onclick = () => olay.tekrar();

  // Sürüklenebilir, yeri hatırlanır, pencerenin dışına taşmaz.
  function koy(x, y) {
    const r = kok.getBoundingClientRect();
    x = Math.max(0, Math.min(innerWidth - r.width, x)); y = Math.max(0, Math.min(innerHeight - r.height, y));
    Object.assign(kok.style, { left: `${x}px`, top: `${y}px`, right: 'auto', bottom: 'auto' });
    return { x, y };
  }
  function sigdir() { if (kok.style.left) { const r = kok.getBoundingClientRect(); koy(r.left, r.top); } }
  let tut = null;
  head.onpointerdown = (e) => { if (e.target.closest('button')) return; const r = kok.getBoundingClientRect(); tut = { dx: e.clientX - r.left, dy: e.clientY - r.top }; head.setPointerCapture(e.pointerId); };
  head.onpointermove = (e) => { if (tut) tut.son = koy(e.clientX - tut.dx, e.clientY - tut.dy); };
  head.onpointerup = head.onpointercancel = () => { if (tut && tut.son) { ayar.yer = tut.son; olay.kaydet(); } tut = null; };
  addEventListener('resize', sigdir);

  document.body.appendChild(kok);
  ciz();
  if (ayar.yer) koy(ayar.yer.x, ayar.yer.y);

  return {
    kok, ciz,
    yaz(metin) { const h = $('#hamle'); h.className = 'hamle sessiz'; h.textContent = metin; },
    hamle(uci) { const h = $('#hamle'); h.className = 'hamle'; h.innerHTML = `${uci.slice(0, 2)}${OK}${uci.slice(2, 4)}${{ q: ' vezir', r: ' kale', b: ' fil', n: ' at' }[uci[4]] || ''}`; },
    puan(metin, yuzde) { $('#puan b').textContent = metin; $('#puan i').style.width = `${yuzde}%`; },
    // k: false, 'kur' (hiç kurulmamış) ya da 'bozuk' (kurulmuş ama açılamadı)
    kapali(k) {
      $('#uyari').hidden = !k; $('#hamle').hidden = $('#puan').hidden = !!k;
      $('#baslik').textContent = k === 'bozuk' ? 'Devre açılamadı, yeniden kur' : 'Devre için tek seferlik kurulum';
      $('#ek').textContent = k === 'bozuk' ? 'Kurulumdan sonra aşağıdaki düğmeye bas. Bu sırada Stockfish ile oynayabilirsin.' : 'Bir daha yapman gerekmez. Yalnız Windows. İstemezsen yukarıdan Stockfish seç.';
      sigdir();
    }
  };
}
