// İçerik betiği ile iki motor arasında aracı:
// Stockfish tarayıcının içinde (offscreen belgedeki Web Worker) çalışır.
// Devre ayrı bir programdır: DEVRE-KUR.bat bir kez çalıştırıldıysa tarayıcı onu kendisi açar ve kapatır.
const DEVRE = 'com.satranc_kocu.devre';
const BOSTA = 5 * 60 * 1000; // bu kadar süre soru gelmezse Devre kapanır, sonraki soruda yeniden açılır
const OFFSCREEN_URL = 'offscreen.html';
let creating = null;

async function ensureOffscreen() {
  const contexts = await chrome.runtime.getContexts({
    contextTypes: ['OFFSCREEN_DOCUMENT'],
    documentUrls: [chrome.runtime.getURL(OFFSCREEN_URL)]
  });
  if (contexts.length) return;
  if (!creating) {
    creating = chrome.offscreen.createDocument({
      url: OFFSCREEN_URL,
      reasons: ['WORKERS'],
      justification: 'Stockfish motorunu Web Worker içinde çalıştırmak'
    }).finally(() => { creating = null; });
  }
  await creating;
}

async function stockfish(msg) {
  await ensureOffscreen();
  return chrome.runtime.sendMessage({ ...msg, target: 'offscreen' });
}

let hat = null, sayac = 0, bosta = null;
const bekleyen = new Map();

function devreHatti() {
  if (hat) return hat;
  const h = hat = chrome.runtime.connectNative(DEVRE);
  h.onMessage.addListener((c) => {
    const coz = bekleyen.get(c.no);
    bekleyen.delete(c.no);
    if (coz) coz(c);
  });
  h.onDisconnect.addListener(() => {
    const neden = (chrome.runtime.lastError && chrome.runtime.lastError.message) || '';
    if (hat !== h) return;
    hat = null;
    clearTimeout(bosta);
    // Kayıt yoksa kurulum yapılmamıştır, kayıt varken kapandıysa program açılamamıştır.
    const kapali = /not found/i.test(neden) ? 'kur' : 'bozuk';
    for (const coz of bekleyen.values()) coz({ kapali });
    bekleyen.clear();
  });
  return h;
}

function devre(veri) {
  return new Promise((coz) => {
    const no = ++sayac;
    bekleyen.set(no, coz);
    devreHatti().postMessage({ no, ...veri });
    clearTimeout(bosta);
    bosta = setTimeout(() => { if (hat && !bekleyen.size) { hat.disconnect(); hat = null; } }, BOSTA);
  });
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg || msg.target) return;
  const is = msg.type === 'analyze'
    ? (msg.motor === 'devre' ? () => devre({ is: 'analiz', fen: msg.fen, movetime: msg.movetime }) : () => stockfish(msg))
    : msg.type === 'devre-durum' ? () => devre({ is: 'durum' }) : null;
  if (!is) return;
  is().then(sendResponse, (e) => sendResponse({ error: String(e && e.message || e) }));
  return true; // async cevap
});
