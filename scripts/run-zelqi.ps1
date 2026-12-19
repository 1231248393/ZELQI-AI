$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
Set-Location -LiteralPath $Root
$EnvFile = Join-Path $Root ".env"
if (-not (Test-Path $EnvFile)) { Copy-Item (Join-Path $Root ".env.example") $EnvFile }

# Persistently migrate legacy mock/demo configuration to local Ollama.
$lines = Get-Content -LiteralPath $EnvFile
$providerLine = $lines | Where-Object { $_ -match '^\s*AI_PROVIDER\s*=' } | Select-Object -First 1
$modelLine = $lines | Where-Object { $_ -match '^\s*AI_MODEL\s*=' } | Select-Object -First 1
if (-not $providerLine -or $providerLine -match '=\s*mock\s*$') {
    if ($providerLine) { $lines = $lines | ForEach-Object { if ($_ -match '^\s*AI_PROVIDER\s*=') { 'AI_PROVIDER=ollama' } else { $_ } } }
    else { $lines += 'AI_PROVIDER=ollama' }
}
if (-not $modelLine -or $modelLine -match '=\s*$') {
    if ($modelLine) { $lines = $lines | ForEach-Object { if ($_ -match '^\s*AI_MODEL\s*=') { 'AI_MODEL=qwen3:1.7b' } else { $_ } } }
    else { $lines += 'AI_MODEL=qwen3:1.7b' }
}
Set-Content -LiteralPath $EnvFile -Value $lines -Encoding utf8

if (-not (Get-Command ollama -ErrorAction SilentlyContinue)) {
    throw 'Ollama is not installed. Install it from https://ollama.com/download, open Ollama once, then rerun this script.'
}
$tags = $null
try { $tags = Invoke-RestMethod -Uri 'http://127.0.0.1:11434/api/tags' -TimeoutSec 3 } catch {
    Start-Process -FilePath 'ollama' -ArgumentList 'serve' -WindowStyle Hidden
    Start-Sleep -Seconds 3
    try { $tags = Invoke-RestMethod -Uri 'http://127.0.0.1:11434/api/tags' -TimeoutSec 5 } catch { throw 'Ollama is not responding at http://127.0.0.1:11434. Open Ollama and retry.' }
}
$values = Get-Content -LiteralPath $EnvFile
$model = (($values | Where-Object { $_ -match '^\s*AI_MODEL\s*=' } | Select-Object -First 1) -split '=', 2)[1].Trim()
if (-not ($tags.models | Where-Object { $_.name -eq $model })) {
    Write-Host "Downloading local model $model (one-time download)..." -ForegroundColor Cyan
    & ollama pull $model
    if ($LASTEXITCODE -ne 0) { throw "Could not download model $model." }
}

if (-not (Test-Path (Join-Path $Root ".venv\Scripts\python.exe"))) { throw 'Python environment is missing. First run: .\scripts\setup-windows.ps1' }
if (-not (Test-Path (Join-Path $Root "frontend\node_modules"))) { throw 'Frontend dependencies are missing. First run: .\scripts\setup-windows.ps1' }
$BackendScript = Join-Path $PSScriptRoot "run-backend.ps1"
$FrontendScript = Join-Path $PSScriptRoot "run-frontend.ps1"
Start-Process powershell.exe -ArgumentList @('-NoExit','-ExecutionPolicy','Bypass','-File',$BackendScript)
Start-Sleep -Seconds 2
Start-Process powershell.exe -ArgumentList @('-NoExit','-ExecutionPolicy','Bypass','-File',$FrontendScript)
Start-Sleep -Seconds 2
Write-Host 'ZELQI started with persistent local Ollama AI.' -ForegroundColor Green
Write-Host 'Web:      http://127.0.0.1:5173'
Write-Host 'API:      http://127.0.0.1:8000'
Write-Host 'AI status http://127.0.0.1:8000/api/ai/status'
