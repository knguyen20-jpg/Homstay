param(
  [switch]$LocalOnly,
  [switch]$NoBrowser,
  [switch]$NewTunnel
)

[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$backendDir = Join-Path $root "backend"
$frontendDir = Join-Path $root "frontend"
$cfUrlCache = Join-Path $env:TEMP "nhabong-tunnel-url.txt"

function Test-LocalPort([int]$Port) {
  $client = New-Object System.Net.Sockets.TcpClient
  try {
    $iar = $client.BeginConnect("127.0.0.1", $Port, $null, $null)
    $ok = $iar.AsyncWaitHandle.WaitOne(300, $false)
    if ($ok -and $client.Connected) {
      $client.EndConnect($iar)
      return $true
    }
    return $false
  } catch {
    return $false
  } finally {
    $client.Dispose()
  }
}

$be = $null
$fe = $null
$cf = $null

if (Test-LocalPort 5000) {
  Write-Host "Backend dang chay san tai cong 5000." -ForegroundColor DarkCyan
} else {
  Write-Host "Dang khoi dong Backend Homestay Nha Bong (cong 5000)..." -ForegroundColor Cyan
  $be = Start-Process -FilePath "node" -ArgumentList "src/server.js" -WorkingDirectory $backendDir -WindowStyle Hidden -PassThru
}

if (Test-LocalPort 5173) {
  Write-Host "Frontend dang chay san tai cong 5173." -ForegroundColor DarkCyan
} else {
  Write-Host "Dang khoi dong Frontend Homestay Nha Bong (cong 5173)..." -ForegroundColor Cyan
  $fe = Start-Process -FilePath "node" -ArgumentList "node_modules/vite/bin/vite.js" -WorkingDirectory $frontendDir -WindowStyle Hidden -PassThru
}

for ($i = 0; $i -lt 30; $i++) {
  if ((Test-LocalPort 5000) -and (Test-LocalPort 5173)) { break }
  Start-Sleep -Milliseconds 500
}

$tunnelUrl = $null
if (-not $LocalOnly) {
  if (-not $NewTunnel -and (Get-Process cloudflared -ErrorAction SilentlyContinue) -and (Test-Path $cfUrlCache)) {
    $cached = (Get-Content $cfUrlCache -Raw -ErrorAction SilentlyContinue).Trim()
    if ($cached -match "^https://[a-z0-9-]+\.trycloudflare\.com$") {
      try {
        $resp = Invoke-WebRequest -Uri "$cached/api/health" -UseBasicParsing -TimeoutSec 4 -ErrorAction Stop
        if ($resp.StatusCode -eq 200) {
          $tunnelUrl = $cached
          Write-Host "Dang dung lai link Cloudflare Tunnel dang mo." -ForegroundColor DarkCyan
        }
      } catch {}
    }
  }

  if (-not $tunnelUrl) {
    $cfExe = Join-Path $env:LOCALAPPDATA "cloudflared\cloudflared.exe"
    if (-not (Test-Path $cfExe)) {
      $cmd = Get-Command cloudflared -ErrorAction SilentlyContinue
      if ($cmd) { $cfExe = $cmd.Source }
    }

    if (Test-Path $cfExe) {
      $cfErrLog = Join-Path $env:TEMP "nhabong-cloudflared-err.log"
      $cfOutLog = Join-Path $env:TEMP "nhabong-cloudflared-out.log"

      for ($attempt = 1; $attempt -le 3; $attempt++) {
        Remove-Item $cfErrLog, $cfOutLog -Force -ErrorAction SilentlyContinue
        Write-Host "Dang tao link Cloudflare Tunnel (lan $attempt/3)..." -ForegroundColor Cyan
        $cf = Start-Process -FilePath $cfExe `
          -ArgumentList "tunnel", "--url", "http://127.0.0.1:5173", "--no-autoupdate" `
          -RedirectStandardError $cfErrLog `
          -RedirectStandardOutput $cfOutLog `
          -WindowStyle Hidden `
          -PassThru

        for ($w = 0; $w -lt 30; $w++) {
          Start-Sleep -Milliseconds 500
          $raw = ""
          if (Test-Path $cfErrLog) { $raw += (Get-Content $cfErrLog -Raw -ErrorAction SilentlyContinue) }
          if (Test-Path $cfOutLog) { $raw += (Get-Content $cfOutLog -Raw -ErrorAction SilentlyContinue) }
          if ($raw -match "(https://[a-z0-9-]+\.trycloudflare\.com)") {
            $tunnelUrl = $Matches[1]
            Set-Content -Path $cfUrlCache -Value $tunnelUrl -NoNewline -ErrorAction SilentlyContinue
            break
          }
          if ($cf.HasExited) { break }
        }

        if ($tunnelUrl) { break }
        if ($cf -and !$cf.HasExited) { Stop-Process -Id $cf.Id -Force -ErrorAction SilentlyContinue }
        if ($attempt -lt 3) { Start-Sleep -Seconds 3 }
      }

      if (-not $tunnelUrl) {
        Write-Warning "Chua lay duoc link Cloudflare Tunnel (co the bi gioi han 429 tam thoi). Thu chay lai sau 1 phut hoac dung Local."
      }
    } else {
      Write-Warning "Khong tim thay cloudflared.exe tai $cfExe. Dang chay o che do Local."
    }
  }
}

Write-Host ""
Write-Host "==================================================" -ForegroundColor Green
Write-Host "  HOMESTAY NHA BONG DANG CHAY!" -ForegroundColor Green
Write-Host "  Local:      http://localhost:5173" -ForegroundColor White
Write-Host "  Backend:    http://localhost:5000/api/health" -ForegroundColor White
if ($tunnelUrl) {
  Write-Host "  Cloudflare: $tunnelUrl" -ForegroundColor Yellow
  try {
    Set-Clipboard -Value $tunnelUrl
    Write-Host "  -> Da tu dong copy link Cloudflare vao Clipboard!" -ForegroundColor DarkGreen
  } catch {}
}
Write-Host "==================================================" -ForegroundColor Green
Write-Host "Nhan Ctrl+C hoac dong cua so nay de tat cac tien trinh da mo."
Write-Host ""

if (-not $NoBrowser) {
  if ($tunnelUrl) {
    Start-Process $tunnelUrl
  } else {
    Start-Process "http://localhost:5173"
  }
}

try {
  while ($true) {
    if ($be -and $be.HasExited) { break }
    if ($fe -and $fe.HasExited) { break }
    Start-Sleep -Seconds 2
  }
} finally {
  if ($cf -and !$cf.HasExited) { Stop-Process -Id $cf.Id -Force -ErrorAction SilentlyContinue }
  if ($fe -and !$fe.HasExited) { Stop-Process -Id $fe.Id -Force -ErrorAction SilentlyContinue }
  if ($be -and !$be.HasExited) { Stop-Process -Id $be.Id -Force -ErrorAction SilentlyContinue }
}
