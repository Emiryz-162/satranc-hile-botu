# Satranç Koçu (Chrome eklentisi, yalnız Chess.com botları)

Video için: Chess.com bot oyunlarında Stockfish 19'un en iyi hamlesini tahtada yeşil okla gösterir.

- **Yalnız** `chess.com/play/computer` (bot) sayfasında çalışır; canlı oyun, bulmaca, analiz sayfalarında hiç yüklenmez.
- Motor: [Stockfish.js](https://github.com/nmrugg/stockfish.js) 19, lite tek iş parçacıklı WASM (GPL-3.0, ücretsiz). Tamamen yerelde çalışır, internete bir şey göndermez.

## Kurulum
1. [ZIP dosyasını indir](https://github.com/Emiryz-162/satranc-hile-botu/archive/refs/heads/main.zip) ve klasöre çıkar.
2. Chrome'da `chrome://extensions` aç.
3. Sağ üstten **Geliştirici modu**nu aç.
4. **Paketlenmemiş öğe yükle**ye bas, çıkardığın `satranc-hile-botu-main` klasörünün **içindeki `eklenti`** klasörünü seç.
5. chess.com/play/computer'da bir botla oyun başlat; sağ altta "Satranç Koçu" paneli çıkar.

> **"Manifest dosyası eksik veya okunamıyor" hatası alıyorsan** yanlış klasörü seçmişsindir. `satranc-hile-botu-main` klasörünü değil, içindeki `eklenti` klasörünü seç.

## Kullanım
- Yeşil ok: en iyi hamle. "Öneri: 3" seçilirse sarı ve turuncu oklar 2. ve 3. seçenek.
- **Alt+K**: aç/kapat (kayıtta hızlı gizlemek için).
- Süre: motorun hamle başına düşünme süresi (0,3 / 1 / 2 / 4 sn). Botlara karşı 1 sn bol bol yeter.
- "Yalnız benim sıramda": rakibin sırasında ok çizilmez.
- Panel başlığından tutup sürüklenebilir.

## Bilinen sınırlar
- Tahtayı chess.com'un sayfa yapısından okur (`wc-chess-board`, `square-XY`). Chess.com sayfayı değiştirirse okuma bozulabilir; panelde "Tahta okunamadı" yazar.
- Rok hakkı şah/kale başlangıç karesinde mi diye tahmin edilir; şah gidip geri döndüyse motor nadiren yanlış rok önerebilir.
