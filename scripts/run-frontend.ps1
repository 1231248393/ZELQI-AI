$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
$Frontend = Join-Path $Root "frontend"
if (-not (Test-Path (Join-Path $Frontend "package.json"))) {
    throw "frontend/package.json was not found. Run this script from the extracted ZELQI project."
}
Set-Location -LiteralPath $Frontend
Write-Host "Starting ZELQI Web at http://127.0.0.1:5173" -ForegroundColor Cyan
npm run dev
