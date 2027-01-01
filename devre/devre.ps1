# Devre motorunu indirir, açar ve Satranç Koçu eklentisine bağlar.
# Yalnız bu bilgisayardan (127.0.0.1) ve yalnız tarayıcı eklentilerinden gelen isteği kabul eder.
param([int]$Port = 8765)
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
try { [Console]::OutputEncoding = New-Object System.Text.UTF8Encoding($false) } catch {}
[Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12

$Kaynak = 'https://github.com/OmerFarukTutkun/Devre/releases/download/v7.0/'
# İlki yeni işlemciler için. Açılmazsa eski işlemci sürümü denenir.
$Surumler = @(
  @{ Ad = 'devre-7.0-avx2.exe';  Sha = '65a43ab9d50d78cdc5ef83d8bc722434de20bee1d22ec70ad5400240d4245f8c' },
  @{ Ad = 'devre-7.0-ssse3.exe'; Sha = 'e2bb87587eb6fcf868de86935cd486c1c5a10a36e63e723840ce766c2348599f' }
)
$Klasor = Join-Path $PSScriptRoot 'motor'
$script:Motor = $null; $script:Okuma = $null; $script:Ad = 'Devre'; $script:Yol = $null

function Get-MotorDosyasi($s) {
  $yol = Join-Path $Klasor $s.Ad
  if (-not (Test-Path -LiteralPath $yol)) {
    New-Item -ItemType Directory -Force $Klasor | Out-Null
    Write-Host "Devre 7.0 indiriliyor (31 MB, yalnız ilk seferde)..."
    $gecici = "$yol.indiriliyor"
    Invoke-WebRequest -UseBasicParsing -Uri ($Kaynak + $s.Ad) -OutFile $gecici
    Move-Item -LiteralPath $gecici -Destination $yol -Force
  }
  # Dosya resmî sürümle birebir aynı değilse çalıştırma.
  if ((Get-FileHash -LiteralPath $yol -Algorithm SHA256).Hash -ne $s.Sha) {
    Remove-Item -LiteralPath $yol -Force
    throw 'İndirilen dosya resmî Devre dosyasıyla aynı değil, silindi. Yeniden dene.'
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

function Get-Analiz($fen, [int]$sure, $dinleyici) {
  if (-not $script:Motor -or $script:Motor.HasExited) { Start-Motor $script:Yol }
  Send-Komut 'isready'; Wait-Satir 'readyok' 10000
  Send-Komut "position fen $fen"
  Send-Komut "go movetime $sure"
  $satirlar = @{}; $durduruldu = $false; $saat = [Diagnostics.Stopwatch]::StartNew()
  while ($saat.ElapsedMilliseconds -lt $sure + 15000) {
    # Oyuncu beklemeden oynadıysa eski hesabı kısa kes.
    if (-not $durduruldu -and $dinleyici.Pending()) { Send-Komut 'stop'; $durduruldu = $true }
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

function Read-Istek($akis) {
  $bayt = New-Object Collections.Generic.List[byte]
  while ($true) {
    $b = $akis.ReadByte()
    if ($b -lt 0) { return $null }
    $bayt.Add([byte]$b); $n = $bayt.Count
    if ($n -ge 4 -and $bayt[$n-1] -eq 10 -and $bayt[$n-2] -eq 13 -and $bayt[$n-3] -eq 10) { break }
    if ($n -gt 16384) { return $null }
  }
  $satir = [Text.Encoding]::ASCII.GetString($bayt.ToArray()) -split "`r`n"
  $ilk = $satir[0] -split ' '; $kaynak = ''; $boy = 0
  foreach ($x in $satir) {
    if ($x -match '^origin:\s*(.+)$') { $kaynak = $Matches[1].Trim() }
    if ($x -match '^content-length:\s*(\d{1,5})\s*$') { $boy = [int]$Matches[1] }
  }
  if ($boy -gt 4096) { return $null }
  $govde = New-Object byte[] $boy; $alinan = 0
  while ($alinan -lt $boy) { $n = $akis.Read($govde, $alinan, $boy - $alinan); if ($n -le 0) { return $null }; $alinan += $n }
  @{ Yontem = $ilk[0]; Yol = $ilk[1]; Kaynak = $kaynak; Govde = [Text.Encoding]::UTF8.GetString($govde) }
}
function Send-Cevap($akis, $kod, $veri) {
  $g = [Text.Encoding]::UTF8.GetBytes((ConvertTo-Json $veri -Depth 6 -Compress))
  $b = [Text.Encoding]::ASCII.GetBytes("HTTP/1.1 $kod`r`nContent-Type: application/json; charset=utf-8`r`nContent-Length: $($g.Length)`r`nConnection: close`r`n`r`n")
  $akis.Write($b, 0, $b.Length); $akis.Write($g, 0, $g.Length); $akis.Flush()
}

$dinleyici = $null
try {
  $dinleyici = New-Object Net.Sockets.TcpListener ([Net.IPAddress]::Loopback, $Port)
  $dinleyici.ExclusiveAddressUse = $true
  try { $dinleyici.Start() } catch { throw 'Devre zaten açık görünüyor. Öteki pencereyi kapatıp yeniden dene.' }
  foreach ($s in $Surumler) {
    $dosya = Get-MotorDosyasi $s
    try { Start-Motor $dosya; break } catch { Stop-Motor; Write-Host "$($s.Ad) bu bilgisayarda açılmadı." }
  }
  if (-not $script:Motor) { throw 'Devre bu bilgisayarda çalışmadı. Eklentide Stockfish seçip oynayabilirsin.' }
  Write-Host ''
  Write-Host "  $($script:Ad) hazır." -ForegroundColor Cyan
  Write-Host '  Eklentide "Devre" seç ve oyna. Oynarken bu pencereyi kapatma.'
  Write-Host ''
  while ($true) {
    if (-not $dinleyici.Pending()) { Start-Sleep -Milliseconds 15; continue }
    $c = $dinleyici.AcceptTcpClient()
    try {
      $c.ReceiveTimeout = 1000; $c.SendTimeout = 3000; $akis = $c.GetStream()
      $i = Read-Istek $akis
      if (-not $i) { continue }
      if (-not $i.Kaynak.StartsWith('chrome-extension://')) { Send-Cevap $akis '403 Forbidden' @{ error = 'yalnız eklenti' }; continue }
      if ($i.Yontem -eq 'POST' -and $i.Yol -eq '/durum') { Send-Cevap $akis '200 OK' @{ motor = $script:Ad }; continue }
      if ($i.Yontem -ne 'POST' -or $i.Yol -ne '/analiz') { Send-Cevap $akis '404 Not Found' @{ error = 'yol yok' }; continue }
      $v = $null; try { $v = ConvertFrom-Json $i.Govde } catch {}
      if (-not $v -or "$($v.fen)" -cnotmatch '\A[pnbrqkPNBRQK1-8/]{15,80} [wb] (-|[KQkq]{1,4}) (-|[a-h][36]) \d{1,3} \d{1,4}\z') { Send-Cevap $akis '400 Bad Request' @{ error = 'geçersiz pozisyon' }; continue }
      $sure = [Math]::Max(50, [Math]::Min(10000, [int]$v.movetime))
      try { $sonuc = Get-Analiz $v.fen $sure $dinleyici; Send-Cevap $akis '200 OK' $sonuc }
      catch { Stop-Motor; Send-Cevap $akis '500 Error' @{ error = 'Devre cevap vermedi, yeniden dene' } }
    } catch [IO.IOException] { } finally { $c.Close() }
  }
} catch {
  Write-Host ''; Write-Host "  $($_.Exception.Message)" -ForegroundColor Red; exit 1
} finally {
  Stop-Motor
  if ($dinleyici) { $dinleyici.Stop() }
}
