// Stockfish 19 lite (tek iş parçacıklı WASM) burada çalışır.
const engine = new Worker('engine/stockfish-19-lite-single.js');
let ready = false;
let readyWaiters = [];
let current = null;          // { resolve, lines, fen }
let chain = Promise.resolve();

engine.onmessage = (ev) => {
  const line = typeof ev.data === 'string' ? ev.data : String(ev.data);
  if (line === 'readyok') {
    ready = true;
    readyWaiters.splice(0).forEach((f) => f());
    return;
  }
  if (!current) return;
  if (line.startsWith('info') && line.includes(' pv ')) {
    const m = parseInfo(line);
    if (m) current.lines[m.multipv] = m;
  } else if (line.startsWith('bestmove')) {
    const best = line.split(' ')[1];
    const done = current;
    current = null;
    done.resolve({ bestmove: best, lines: Object.values(done.lines).sort((a, b) => a.multipv - b.multipv) });
  }
};

function parseInfo(line) {
  const t = line.split(' ');
  const get = (k) => { const i = t.indexOf(k); return i >= 0 ? t[i + 1] : null; };
  const pvIdx = t.indexOf('pv');
  const scoreIdx = t.indexOf('score');
  if (pvIdx < 0 || scoreIdx < 0) return null;
  return {
    multipv: Number(get('multipv') || 1),
    depth: Number(get('depth') || 0),
    scoreType: t[scoreIdx + 1],          // 'cp' veya 'mate'
    score: Number(t[scoreIdx + 2]),      // hamle sırası olan taraf açısından
    pv: t.slice(pvIdx + 1)
  };
}

function waitReady() {
  return new Promise((r) => { readyWaiters.push(r); engine.postMessage('isready'); });
}

engine.postMessage('uci');
waitReady();

function analyze({ fen, movetime, multipv }) {
  return new Promise(async (resolve) => {
    if (!ready) await waitReady();
    engine.postMessage('ucinewgame');
    engine.postMessage(`setoption name MultiPV value ${multipv || 1}`);
    await waitReady();
    current = { resolve, lines: {}, fen };
    engine.postMessage(`position fen ${fen}`);
    engine.postMessage(`go movetime ${movetime || 1000}`);
  });
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg || msg.target !== 'offscreen' || msg.type !== 'analyze') return;
  // Eski analiz sürüyorsa durdur; istekler sırayla işlenir.
  if (current) engine.postMessage('stop');
  chain = chain.then(() => analyze(msg)).then((res) => {
    sendResponse({ id: msg.id, fen: msg.fen, ...res });
  }, (e) => sendResponse({ id: msg.id, error: String(e) }));
  return true;
});
