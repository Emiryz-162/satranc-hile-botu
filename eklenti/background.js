// İçerik betiği ile iki motor arasında aracı:
// Stockfish tarayıcının içinde (offscreen belgedeki Web Worker), Devre bilgisayarda (DEVRE-BASLAT.bat) çalışır.
const DEVRE = 'http://127.0.0.1:8765';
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

async function devre(yol, veri) {
  let r;
  try {
    r = await fetch(DEVRE + yol, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(veri)
    });
  } catch {
    return { kapali: true };
  }
  return r.json();
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg || msg.target) return;
  const is = msg.type === 'analyze'
    ? (msg.motor === 'devre' ? () => devre('/analiz', { fen: msg.fen, movetime: msg.movetime }) : () => stockfish(msg))
    : msg.type === 'devre-durum' ? () => devre('/durum', {}) : null;
  if (!is) return;
  is().then(sendResponse, (e) => sendResponse({ error: String(e && e.message || e) }));
  return true; // async cevap
});
