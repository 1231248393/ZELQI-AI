$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
Set-Location -LiteralPath $Root

$Python = Join-Path $Root ".venv\Scripts\python.exe"
if (-not (Test-Path $Python)) {
    $Python = (Get-Command python -ErrorAction Stop).Source
}
Write-Host "Starting ZELQI API at http://127.0.0.1:8000" -ForegroundColor Cyan
& $Python -m uvicorn backend.main:app --reload --host 127.0.0.1 --port 8000
