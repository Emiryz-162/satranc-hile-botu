# Satranç Koçu

Chess.com'da **botlara ve eğitmenlere** karşı oynarken en iyi hamleyi tahtada okla gösteren tarayıcı eklentisi. İki motordan birini seçersin:

- **Stockfish 19**: dünyanın en güçlü satranç motorlarından biri. Eklentinin içinde gelir, kurulum istemez. Oku yeşildir.
- **Devre 7.0**: Ömer Faruk Tutkun'un yazdığı yerli motor. Bilgisayarında ayrı bir pencerede çalışır (yalnız Windows). Oku turkuazdır.

Yalnız `chess.com/play/computer` ve `chess.com/play/coach` sayfalarında çalışır. Gerçek insanlara karşı oyunda, bulmacada ve analizde açılmaz. Gerçek rakibe karşı motor kullanmak hiledir ve hesabını kapattırır.

## Kurulum
1. [ZIP dosyasını indir](https://github.com/Emiryz-162/satranc-hile-botu/archive/refs/heads/main.zip) ve klasöre çıkar.
2. Chrome'da `chrome://extensions`, Opera'da `opera://extensions`, Edge'de `edge://extensions` sayfasını aç.
3. **Geliştirici modu**nu aç.
4. **Paketlenmemiş öğe yükle**ye bas ve çıkardığın `satranc-hile-botu-main` klasörünün **içindeki `eklenti`** klasörünü seç.
5. Chess.com'da bir bot oyunu başlat. Sayfa zaten açıksa F5 ile yenile. Sağ altta "Satranç Koçu" paneli çıkar.

Eski sürümü kullanıyorsan önce onu kaldır, yoksa iki eklenti üst üste ok çizer.

> **"Manifest dosyası eksik veya okunamıyor" hatası alıyorsan** yanlış klasörü seçmişsindir. `satranc-hile-botu-main` klasörünü değil, içindeki `eklenti` klasörünü seç.

## Devre'yi açmak
1. İndirdiğin klasörde `devre` klasörünü aç, **`DEVRE-BASLAT.bat`** dosyasına çift tıkla.
2. İlk seferde Devre'yi [resmî sayfasından](https://github.com/OmerFarukTutkun/Devre/releases/tag/v7.0) indirir (31 MB) ve dosyanın resmî sürümle aynı olduğunu kontrol eder.
3. "Devre 7.0 hazır" yazınca panelden **Devre**'yi seç. Oynarken pencereyi kapatma.

Windows internetten inen dosya için uyarı gösterebilir. Ne çalıştırdığını görmek istersen `devre.ps1` dosyasını Not Defteri ile açıp okuyabilirsin. Python ya da başka bir program gerekmez.

## Kullanım
- **Alt+K** okları açar ve kapatır.
- Ayarlar düğmesinden düşünme süresini ve Stockfish için öneri sayısını değiştirebilirsin. Sarı ve turuncu oklar ikinci ve üçüncü seçenektir. Devre tek öneri verir.
- Paneli başlığından tutup taşıyabilir, küçültebilirsin. Yerini ve ayarlarını hatırlar.

## Çalışmıyorsa
- **Panel yok:** sayfayı F5 ile yenile, adresin bot ya da eğitmen sayfası olduğuna bak.
- **"Devre kapalı":** `DEVRE-BASLAT.bat` penceresi açık değildir.
- **"Tahta okunamadı":** chess.com sayfasını değiştirmiş olabilir, [buradan haber ver](https://github.com/Emiryz-162/satranc-hile-botu/issues).
- Rok hakkı, şah ve kalenin yerinden tahmin edilir. Şah gidip geri döndüyse motor nadiren geçersiz bir rok önerebilir.

## Gizlilik
Hamleler senin bilgisayarında hesaplanır. Eklenti hiçbir yere veri göndermez, Devre penceresi yalnız kendi bilgisayarından gelen isteği kabul eder.

## Motorlar
- [Stockfish](https://stockfishchess.org/), tarayıcı sürümü [Stockfish.js](https://github.com/nmrugg/stockfish.js) (GPL-3.0, lisans metni `eklenti/engine/Copying.txt`)
- [Devre](https://github.com/OmerFarukTutkun/Devre) (GPL-3.0), bu depoda dağıtılmaz, kendi sayfasından indirilir
