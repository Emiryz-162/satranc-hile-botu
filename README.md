# Satranç Koçu

Chess.com'da **botlara ve eğitmenlere** karşı oynarken sana en iyi hamleyi tahtanın üstünde okla gösterir.

Bilgisayardan anlamana gerek yok. Aşağıdaki adımları sırayla yap, kod yazmayacaksın.

İçinde iki satranç motoru var. Motor, hamleyi hesaplayan programdır. İstediğini seçersin:

| Motor | Ok rengi | Ek kurulum |
|---|---|---|
| **Stockfish 19**, dünyanın en güçlülerinden | Yeşil | Gerekmez |
| **Devre 7.0**, Ömer Faruk Tutkun'un yazdığı yerli motor | Turkuaz | Bir kez çift tıklarsın (yalnız Windows) |

> **Gerçek insanlara karşı çalışmaz.** Bu bilerek böyle. Gerçek rakibe karşı motor kullanmak hiledir ve hesabını kapattırır.

**Gerekenler:** bir bilgisayar (telefonda olmaz) ve Chrome, Opera, Opera GX ya da Edge.

---

## 1. Bölüm: Eklentiyi kur

**1. Dosyayı indir.** [Buraya tıkla](https://github.com/Emiryz-162/satranc-hile-botu/archive/refs/heads/main.zip). `satranc-hile-botu-main.zip` adlı bir dosya iner, genelde **İndirilenler** klasörüne gider.

**2. Dosyayı klasöre çıkar.** İnen dosyaya **sağ tıkla**, **Tümünü ayıkla**'yı seç, **Ayıkla**'ya bas. Bu adımı atlama, ZIP'in içinden çalışmaz.

**3. Klasörü kalıcı bir yere koy.** Mesela Belgeler'e taşı. Eklenti hep bu klasörden çalışır, sonradan silersen ya da taşırsan bozulur.

**4. Tarayıcında eklentiler sayfasını aç.** Aşağıdakilerden sana uyanı kopyala, yukarıdaki adres çubuğuna yapıştır, Enter'a bas:

- Chrome: `chrome://extensions`
- Opera ve Opera GX: `opera://extensions`
- Edge: `edge://extensions`

**5. Geliştirici modu'nu aç.** Sayfadaki **Geliştirici modu** düğmesidir. Açınca yeni düğmeler çıkar.

**6. Paketlenmemiş öğe yükle'ye bas** ve klasörü seç. Çıkardığın klasöre gir, içindeki **`eklenti`** klasörünü bir kez tıkla ve **Klasör Seç**'e bas.

Listede "Satranç Koçu" göründüyse oldu.

## 2. Bölüm: Oyna

1. Chess.com'da [bir bot maçı aç](https://www.chess.com/play/computer). Sayfa zaten açıksa klavyeden **F5**'e bas.
2. Sağ altta **Satranç Koçu** paneli çıkar.
3. Sıra sana gelince tahtada bir ok belirir. Okun başladığı taşı, gösterdiği kareye oyna.

Stockfish ile oynayacaksan bu kadar, kurulum bitti.

## 3. Bölüm: Yerli motor Devre'yi kur (istersen)

Bunu **yalnız bir kez** yaparsın. Sonrasında Devre, panelden seçtiğinde kendiliğinden açılır, tarayıcıyı kapatınca kapanır.

1. Çıkardığın klasörde **`devre`** klasörünü aç.
2. **`DEVRE-KUR`** dosyasına çift tıkla. (Yanında `.bat` yazabilir, aynı dosyadır.)
3. Siyah bir pencere açılır ve Devre'yi indirir (31 MB). Yeşil **KURULUM BİTTİ** yazısını bekle.
4. Pencereyi kapat, satranç sayfasına dön ve panelden **Devre**'yi seç.

**Windows uyarı gösterirse:** Windows, internetten inen ve tanımadığı dosyalarda uyarır. Dosyayı bu sayfadan indirdiysen **Ek bilgi**'ye, sonra **Yine de çalıştır**'a (ya da yalnız **Çalıştır**'a) basabilirsin. İçin rahat etmezse Devre'yi kurma, eklenti Stockfish ile eksiksiz çalışır.

---

## Takıldıysan

| Ne görüyorsun? | Ne yapacaksın? |
|---|---|
| "Manifest dosyası eksik veya okunamıyor" | Yanlış klasörü seçtin. Büyük klasörü değil, onun **içindeki `eklenti`** klasörünü seç. |
| Panel hiç çıkmıyor | F5'e bas. Çıkmazsa bir bot ya da eğitmen maçında olduğuna bak. |
| "Devre için tek seferlik kurulum" | 3. Bölüm'ü yap. Yaptıysan ve klasörü sonradan taşıdıysan `DEVRE-KUR`'a yeniden çift tıkla. |
| "Devre açılamadı, yeniden kur" | `DEVRE-KUR`'a yeniden çift tıkla, sonra paneldeki **Yeniden dene**'ye bas. |
| "Önce ZIP dosyasını bir klasöre çıkarman gerekiyor" | 1. Bölüm'ün 2. adımını atlamışsın. |
| "Sayfayı yenile (F5)" | Klavyeden F5'e bas. |
| İki ok üst üste çıkıyor | Eski sürüm de yüklü. Eklentiler sayfasından eskisini kaldır. |
| Eklenti birden kayboldu | Klasör silinmiş ya da taşınmış. 1. Bölüm'ün 6. adımını yeniden yap. |
| "Tahta okunamadı" | Chess.com sayfasını değiştirmiş olabilir. |

Çözülmediyse [buraya yaz](https://github.com/Emiryz-162/satranc-hile-botu/issues), ekran görüntüsü de ekle.

## Ayarlar

- **Alt+K** okları gizler, yeniden basınca geri getirir.
- Paneldeki ayar düğmesinden düşünme süresini uzatabilirsin. Uzun süre, daha güçlü hamle demektir.
- Stockfish'te 3 öneri açabilirsin. Sarı ve turuncu oklar ikinci ve üçüncü seçenektir. Devre tek öneri verir.
- Paneli üstünden tutup taşıyabilirsin.

## Yeni sürüme geçmek

Eklentiler sayfasından eski Satranç Koçu'nu **kaldır**, eski klasörü sil ve kurulumu baştan yap. Devre kullanıyorsan `DEVRE-KUR`'a da yeniden çift tıkla.

## Kaldırmak

Tarayıcıyı kapat, `devre` klasöründeki **`DEVRE-KALDIR`** dosyasına çift tıkla (Devre'yi kurduysan). Sonra eklentiler sayfasından Satranç Koçu'nu kaldır ve klasörü sil.

---

## Meraklısına

- **Gizlilik:** hamleler senin bilgisayarında hesaplanır, eklenti hiçbir yere veri göndermez.
- **`DEVRE-KUR` ne yapar?** Devre'yi [resmî sayfasından](https://github.com/OmerFarukTutkun/Devre/releases/tag/v7.0) indirir, dosyanın resmî sürümle aynı olduğunu kontrol eder ve tarayıcıya "bu eklenti Devre'yi açabilir" diye kaydeder (Native Messaging). Yönetici izni istemez. Kodu `devre/sistem/devre.ps1` dosyasında okuyabilirsin.
- **Bilinen sınır:** rok hakkı, şah ve kalenin yerinden tahmin edilir. Şah gidip geri döndüyse motor nadiren geçersiz bir rok önerebilir.
- **Motorlar:** [Stockfish](https://stockfishchess.org/), tarayıcı sürümü [Stockfish.js](https://github.com/nmrugg/stockfish.js) (GPL-3.0, lisans metni `eklenti/engine/Copying.txt`). [Devre](https://github.com/OmerFarukTutkun/Devre) (GPL-3.0), bu depoda dağıtılmaz, kendi sayfasından indirilir.
