
# ============================================
# MEMORIZER - INICIALIZACAO PUBLICA
# npm start + Cloudflare Tunnel + Short.io
# ============================================

$ErrorActionPreference = "Stop"

$ProjectRoot = Split-Path -Parent $PSScriptRoot
$EnvFile = Join-Path $ProjectRoot ".env"

Write-Host ""
Write-Host "======================================" -ForegroundColor Cyan
Write-Host "       MEMORIZER - INICIALIZACAO      " -ForegroundColor Cyan
Write-Host "======================================" -ForegroundColor Cyan

# --------------------------------------------
# Ler variaveis do arquivo .env
# --------------------------------------------

function Get-EnvValue($Name) {
    $line = Get-Content $EnvFile |
        Where-Object { $_ -match "^\s*$Name\s*=" } |
        Select-Object -First 1

    if (!$line) {
        return $null
    }

    $value = ($line -split "=", 2)[1].Trim()
    return $value.Trim('"').Trim("'")
}

if (!(Test-Path $EnvFile)) {
    throw "Arquivo .env nao encontrado."
}

$ApiKey = Get-EnvValue "SHORTIO_API_KEY"
$LinkId = Get-EnvValue "SHORTIO_LINK_ID"

if (!$ApiKey -or !$LinkId) {
    throw "Configure SHORTIO_API_KEY e SHORTIO_LINK_ID no .env."
}

# --------------------------------------------
# Verificar ferramentas
# --------------------------------------------

if (!(Get-Command cloudflared -ErrorAction SilentlyContinue)) {
    throw "cloudflared nao encontrado no PATH."
}

if (!(Get-Command npm -ErrorAction SilentlyContinue)) {
    throw "npm nao encontrado no PATH."
}

# --------------------------------------------
# Iniciar servidor Node.js
# --------------------------------------------

Write-Host "`n[1/4] Iniciando servidor..." -ForegroundColor Yellow

$Server = Start-Process `
    -FilePath "cmd.exe" `
    -ArgumentList "/c npm start" `
    -WorkingDirectory $ProjectRoot `
    -PassThru

# Esperar servidor responder na porta 3000

$ServerReady = $false

for ($i = 0; $i -lt 40; $i++) {
    if ($Server.HasExited) {
        throw "O servidor Node.js encerrou antes de iniciar."
    }

    $Client = New-Object System.Net.Sockets.TcpClient

    try {
        $Client.Connect("127.0.0.1", 3000)
        $ServerReady = $true
        break
    }
    catch {
        Start-Sleep -Seconds 1
    }
    finally {
        $Client.Dispose()
    }
}

if (!$ServerReady) {
    throw "O servidor nao respondeu na porta 3000."
}

Write-Host "Servidor iniciado!" -ForegroundColor Green

# --------------------------------------------
# Iniciar Cloudflare Tunnel
# --------------------------------------------

Write-Host "`n[2/4] Iniciando Cloudflare Tunnel..." -ForegroundColor Yellow

$LogOut = Join-Path $env:TEMP "memorizer-cloudflare-out.log"
$LogErr = Join-Path $env:TEMP "memorizer-cloudflare-err.log"

Remove-Item $LogOut, $LogErr -Force -ErrorAction SilentlyContinue

$Tunnel = Start-Process `
    -FilePath "cloudflared.exe" `
    -ArgumentList @("tunnel", "--url", "http://localhost:3000") `
    -PassThru `
    -RedirectStandardOutput $LogOut `
    -RedirectStandardError $LogErr

# --------------------------------------------
# Capturar URL publica
# --------------------------------------------

Write-Host "Aguardando URL publica..." -ForegroundColor Yellow

$PublicUrl = $null

for ($i = 0; $i -lt 60; $i++) {

    if ($Tunnel.HasExited) {
        throw "Cloudflare Tunnel encerrou inesperadamente."
    }

    $Logs = ""

    if (Test-Path $LogOut) {
        $Logs += Get-Content $LogOut -Raw -ErrorAction SilentlyContinue
    }

    if (Test-Path $LogErr) {
        $Logs += Get-Content $LogErr -Raw -ErrorAction SilentlyContinue
    }

    if ($Logs -match "https://[a-zA-Z0-9-]+\.trycloudflare\.com") {
        $PublicUrl = $Matches[0]
        break
    }

    Start-Sleep -Seconds 2
}

if (!$PublicUrl) {
    throw "Nao foi possivel capturar a URL do Cloudflare."
}

Write-Host "`nURL publica encontrada:" -ForegroundColor Green
Write-Host $PublicUrl -ForegroundColor Cyan


# --------------------------------------------
# Atualizar destino no Short.io
# --------------------------------------------

Write-Host "`n[3/4] Atualizando link curto..." -ForegroundColor Yellow

$ApiUrl = "https://api.short.io/links/$LinkId"

# Atualizar destino e definir redirecionamento 302
$Body = @{
    originalURL = $PublicUrl
    redirectType = 302
} | ConvertTo-Json

$Headers = @{
    Authorization = $ApiKey
    accept = "application/json"
}

Write-Host "Enviando nova URL para o Short.io..." -ForegroundColor Yellow

$Response = Invoke-RestMethod `
    -Uri $ApiUrl `
    -Method Post `
    -Headers $Headers `
    -ContentType "application/json" `
    -Body $Body

Write-Host "Atualizacao enviada. Conferindo destino..." -ForegroundColor Yellow

Start-Sleep -Seconds 2

$Check = Invoke-RestMethod `
    -Uri $ApiUrl `
    -Method Get `
    -Headers $Headers

if (!$Check.originalURL -or
    $Check.originalURL.TrimEnd('/') -ne $PublicUrl.TrimEnd('/')) {
    throw "ERRO: Short.io nao confirmou a nova URL."
}

if ([string]$Check.redirectType -ne "302") {
    throw "ERRO: O redirecionamento nao foi confirmado como 302."
}

Write-Host "Destino atualizado e confirmado!" -ForegroundColor Green
Write-Host "URL: $($Check.originalURL)" -ForegroundColor Cyan
Write-Host "HTTP: $($Check.redirectType)" -ForegroundColor Cyan


Write-Host "`nLink fixo:" -ForegroundColor Green
Write-Host "https://memorizer-vls-portifolio.s.gy/3onRQ4" -ForegroundColor Cyan

Write-Host "`nDestino atual:" -ForegroundColor Green
Write-Host $PublicUrl -ForegroundColor Cyan

Write-Host "`n[4/4] Servidor e tunel em funcionamento."
Write-Host "Pressione CTRL + C para encerrar." -ForegroundColor Yellow

# --------------------------------------------
# Manter processos ativos
# --------------------------------------------

try {
    while (!$Tunnel.HasExited) {
        if ($Server.HasExited) {
            Write-Warning "O servidor Node.js foi encerrado."
            break
        }

        Start-Sleep -Seconds 2
    }
}
finally {
    Write-Host "`nEncerrando Memorizer..." -ForegroundColor Yellow

    if (!$Tunnel.HasExited) {
        Stop-Process -Id $Tunnel.Id -Force -ErrorAction SilentlyContinue
    }

    if (!$Server.HasExited) {
        Stop-Process -Id $Server.Id -Force -ErrorAction SilentlyContinue
    }

    Write-Host "Processos encerrados." -ForegroundColor Green
}
