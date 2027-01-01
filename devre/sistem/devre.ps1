# Devre motorunu Satranç Koçu eklentisine bağlar.
#   -Kur    : DEVRE-KUR.bat çalıştırır. Motoru indirir, dener ve tarayıcılara tanıtır.
#   -Kaldir : DEVRE-KALDIR.bat çalıştırır. Kaydı ve indirilen motoru siler.
#   (boş)   : Tarayıcı çalıştırır. Eklentiyle standart giriş/çıkıştan konuşur, ağ bağlantısı açmaz.
param([switch]$Kur, [switch]$Kaldir)
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
if ($Kur -or $Kaldir) { try { [Console]::OutputEncoding = New-Object System.Text.UTF8Encoding($false) } catch {} }
[Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12

$Kaynak = 'https://github.com/OmerFarukTutkun/Devre/releases/download/v7.0/'
# İlki yeni işlemciler için. Açılmazsa eski işlemci sürümü denenir.
$Surumler = @(
  @{ Ad = 'devre-7.0-avx2.exe';  Sha = '65a43ab9d50d78cdc5ef83d8bc722434de20bee1d22ec70ad5400240d4245f8c' },
  @{ Ad = 'devre-7.0-ssse3.exe'; Sha = 'e2bb87587eb6fcf868de86935cd486c1c5a10a36e63e723840ce766c2348599f' }
)
$Klasor = Join-Path (Split-Path -Parent $PSScriptRoot) 'motor'
$Kimlik = 'com.satranc_kocu.devre'
$Eklenti = 'chrome-extension://hbeghkinpnjefgoblkgodkecpconnfcj/'   # manifest.json içindeki "key" bu kimliği sabit tutar
$Kayit = Join-Path $PSScriptRoot "$Kimlik.json"
# Opera, Brave ve Vivaldi de Chrome'un kaydına bakar.
$Yerler = 'Software\Google\Chrome', 'Software\Chromium', 'Software\Microsoft\Edge' | ForEach-Object { "$_\NativeMessagingHosts\$Kimlik" }
$script:Motor = $null; $script:Okuma = $null; $script:Ad = 'Devre'; $script:Yol = $null

function Get-MotorDosyasi($s) {
  $yol = Join-Path $Klasor $s.Ad
  if (-not (Test-Path -LiteralPath $yol)) {
    New-Item -ItemType Directory -Force $Klasor | Out-Null
    Write-Host '  Devre indiriliyor (31 MB). İnternetine göre birkaç dakika sürebilir...'
    $gecici = "$yol.indiriliyor"
    Invoke-WebRequest -UseBasicParsing -Uri ($Kaynak + $s.Ad) -OutFile $gecici
    Move-Item -LiteralPath $gecici -Destination $yol -Force
  }
  # Dosya resmî sürümle birebir aynı değilse çalıştırma.
  if ((Get-FileHash -LiteralPath $yol -Algorithm SHA256).Hash -ne $s.Sha) {
    Remove-Item -LiteralPath $yol -Force
    throw 'İndirilen dosya resmî Devre dosyasıyla aynı değil, silindi. Bu dosyaya yeniden çift tıkla.'
  }
  $yol
}

function Read-Satir([int]$ms) {
  # Süre dolunca $null döner, yarım kalan okuma bir sonraki çağrıda sürer.
  if (-not $script:Okuma) { $script:Okuma = $script:Motor.StandardOutput.ReadLineAsync() }
  if (-not $script:Okuma.Wait($ms)) { return $null }
  $satir = $script:Okuma.Result; $script:Okuma = $null
  if ($null -eq $satir) { throw 'Motor kapandı' }
  $satir.Trim()
}
function Send-Komut($s) { $script:Motor.StandardInput.WriteLine($s); $script:Motor.StandardInput.Flush() }
function Wait-Satir($son, [int]$ms) {
  $saat = [Diagnostics.Stopwatch]::StartNew()
  while ($saat.ElapsedMilliseconds -lt $ms) {
    $s = Read-Satir 200
    if ($null -eq $s) { continue }
    if ($s.StartsWith('id name ')) { $script:Ad = $s.Substring(8).Trim() }
    if ($s -eq $son) { return }
  }
  throw 'Motor cevap vermedi'
}
function Start-Motor($yol) {
  Stop-Motor
  $b = New-Object Diagnostics.ProcessStartInfo $yol
  $b.UseShellExecute = $false; $b.CreateNoWindow = $true
  $b.RedirectStandardInput = $true; $b.RedirectStandardOutput = $true
  $script:Okuma = $null
  $script:Motor = [Diagnostics.Process]::Start($b)
  Send-Komut ''   # Windows'un ilk satıra ekleyebildiği işaret 'uci' komutunu bozmasın
  Send-Komut 'uci'; Wait-Satir 'uciok' 15000
  $cekirdek = [Math]::Max(1, [Math]::Min(4, [int][Math]::Floor([Environment]::ProcessorCount / 2)))
  Send-Komut "setoption name Threads value $cekirdek"
  Send-Komut 'setoption name Hash value 128'
  Send-Komut 'isready'; Wait-Satir 'readyok' 15000
  $script:Yol = $yol
}
function Stop-Motor { if ($script:Motor) { try { if (-not $script:Motor.HasExited) { $script:Motor.Kill() } } catch {} ; $script:Motor = $null } }

function Get-Analiz($fen, [int]$sure) {
  Send-Komut 'isready'; Wait-Satir 'readyok' 10000
  Send-Komut "position fen $fen"
  Send-Komut "go movetime $sure"
  $satirlar = @{}; $durduruldu = $false; $saat = [Diagnostics.Stopwatch]::StartNew()
  while ($saat.ElapsedMilliseconds -lt $sure + 15000) {
    # Oyuncu beklemeden oynadıysa eski hesabı kısa kes.
    if (-not $durduruldu -and (Test-YeniMesaj)) { Send-Komut 'stop'; $durduruldu = $true }
    $s = Read-Satir 30
    if ($null -eq $s) { continue }
    if ($s -match '^info .*\bscore (cp|mate) (-?\d+).* pv (.+)$') {
      $tur = $Matches[1]; $puan = [int]$Matches[2]; $pv = @($Matches[3].Trim() -split '\s+')
      $no = 1; if ($s -match ' multipv (\d+)') { $no = [int]$Matches[1] }
      $derinlik = 0; if ($s -match ' depth (\d+)') { $derinlik = [int]$Matches[1] }
      $satirlar[$no] = @{ multipv = $no; depth = $derinlik; scoreType = $tur; score = $puan; pv = $pv }
    } elseif ($s -match '^bestmove (\S+)') {
      return @{ bestmove = $Matches[1]; motor = $script:Ad; lines = @($satirlar.Keys | Sort-Object | ForEach-Object { $satirlar[$_] }) }
    }
  }
  Stop-Motor; throw 'Motor cevap vermedi'
}

# ---------- Tarayıcıyla konuşma: 4 bayt uzunluk + JSON ----------
$script:Giris = $null; $script:Cikis = $null; $script:Bas = $null; $script:BasTampon = New-Object byte[] 4
function Start-Dinleme { if (-not $script:Bas) { $script:Bas = $script:Giris.ReadAsync($script:BasTampon, 0, 4) } }
function Test-YeniMesaj { Start-Dinleme; $script:Bas.IsCompleted }   # tarayıcı kapanınca da doğru olur
function Read-Tam($tampon, [int]$alinan) {
  while ($alinan -lt $tampon.Length) {
    $n = $script:Giris.Read($tampon, $alinan, $tampon.Length - $alinan)
    if ($n -le 0) { return $false }
    $alinan += $n
  }
  $true
}
function Read-Mesaj {
  Start-Dinleme
  $n = $script:Bas.Result; $script:Bas = $null
  if ($n -le 0 -or -not (Read-Tam $script:BasTampon $n)) { return $null }
  $boy = [BitConverter]::ToInt32($script:BasTampon, 0)
  if ($boy -le 0 -or $boy -gt 4096) { return $null }
  $govde = New-Object byte[] $boy
  if (-not (Read-Tam $govde 0)) { return $null }
  ConvertFrom-Json ([Text.Encoding]::UTF8.GetString($govde))
}
function Send-Mesaj($veri) {
  $g = [Text.Encoding]::UTF8.GetBytes((ConvertTo-Json $veri -Depth 6 -Compress))
  $script:Cikis.Write([BitConverter]::GetBytes([int]$g.Length), 0, 4)
  $script:Cikis.Write($g, 0, $g.Length); $script:Cikis.Flush()
}
function Get-Cevap($v) {
  if (-not $script:Motor -or $script:Motor.HasExited) {
    $s = $Surumler | Where-Object { Test-Path -LiteralPath (Join-Path $Klasor $_.Ad) } | Select-Object -First 1
    if (-not $s) { return @{ kapali = 'kur' } }
    try { Start-Motor (Get-MotorDosyasi $s) } catch { Stop-Motor; return @{ kapali = 'bozuk' } }
  }
  if ($v.is -eq 'durum') { return @{ motor = $script:Ad } }
  if ("$($v.fen)" -cnotmatch '\A[pnbrqkPNBRQK1-8/]{15,80} [wb] (-|[KQkq]{1,4}) (-|[a-h][36]) \d{1,3} \d{1,4}\z') { return @{ error = 'geçersiz pozisyon' } }
  try { Get-Analiz $v.fen ([Math]::Max(50, [Math]::Min(10000, [int]$v.movetime))) }
  catch { Stop-Motor; @{ error = 'Devre cevap vermedi, yeniden dene' } }
}
function Start-Kopru {
  $script:Giris = [Console]::OpenStandardInput(); $script:Cikis = [Console]::OpenStandardOutput()
  while ($true) {
    $v = Read-Mesaj
    if (-not $v) { return }   # tarayıcı kapandı ya da bağlantıyı kesti
    $c = Get-Cevap $v; $c.no = $v.no
    Send-Mesaj $c
  }
}

# ---------- Kurulum ve kaldırma ----------
function Install-Devre {
  Write-Host ''; Write-Host '  Devre kuruluyor, bu pencereyi kapatma.'; Write-Host ''
  foreach ($s in $Surumler) {
    $dosya = Get-MotorDosyasi $s
    try { Start-Motor $dosya; break } catch { Stop-Motor; Remove-Item -LiteralPath $dosya -Force -ErrorAction SilentlyContinue; Write-Host '  Bu sürüm işlemcine uymadı, öteki deneniyor.' }
  }
  if (-not $script:Motor) { throw 'Devre bu bilgisayarda çalışmadı. Eklentide Stockfish seçip oynayabilirsin.' }
  $veri = [ordered]@{ name = $Kimlik; description = 'Devre satranç motoru'; path = (Join-Path $PSScriptRoot 'kopru.bat'); type = 'stdio'; allowed_origins = @($Eklenti) }
  [IO.File]::WriteAllText($Kayit, (ConvertTo-Json $veri), (New-Object Text.UTF8Encoding($false)))
  foreach ($y in $Yerler) { $k = [Microsoft.Win32.Registry]::CurrentUser.CreateSubKey($y); $k.SetValue('', $Kayit); $k.Close() }
  Write-Host '  KURULUM BİTTİ' -ForegroundColor Green; Write-Host ''
  Write-Host '  Bu pencereyi kapatabilirsin. Satranç sayfasına dön ve panelden Devre''yi seç.'
  Write-Host '  Devre bundan sonra kendiliğinden açılır. İndirdiğin klasörü silme ve taşıma.'; Write-Host ''
}
function Uninstall-Devre {
  foreach ($y in $Yerler) { [Microsoft.Win32.Registry]::CurrentUser.DeleteSubKeyTree($y, $false) }
  Remove-Item -LiteralPath $Kayit -Force -ErrorAction SilentlyContinue
  if (Test-Path -LiteralPath $Klasor) {
    try { Remove-Item -LiteralPath $Klasor -Recurse -Force } catch { throw 'Devre şu an açık. Tarayıcıyı tamamen kapatıp yeniden dene.' }
  }
  Write-Host ''; Write-Host '  Devre kaldırıldı. Eklenti Stockfish ile çalışmaya devam eder.' -ForegroundColor Green; Write-Host ''
}

try {
  if ($Kur) { Install-Devre } elseif ($Kaldir) { Uninstall-Devre } else { Start-Kopru | Out-Null }
} catch {
  if ($Kur -or $Kaldir) {
    $ileti = $_.Exception.Message
    if ($_.Exception -is [Net.WebException]) { $ileti = 'Devre indirilemedi. İnternet bağlantına bakıp bu dosyaya yeniden çift tıkla.' }
    Write-Host ''; Write-Host "  $ileti" -ForegroundColor Red; Write-Host ''
  }
  exit 1
} finally { Stop-Motor }
