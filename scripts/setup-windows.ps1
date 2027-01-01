$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
Set-Location -LiteralPath $Root

Write-Host "=== ZELQI Windows setup ===" -ForegroundColor Cyan
if (-not (Test-Path ".env")) {
    Copy-Item ".env.example" ".env"
    Write-Host "Created .env from .env.example. Add provider credentials only if needed." -ForegroundColor Green
} else {
    Write-Host "Existing .env preserved." -ForegroundColor Yellow
}

$PythonCommand = $null
$PythonArgs = @()
$py = Get-Command py -ErrorAction SilentlyContinue
if ($py) {
    & py -3.12 --version *> $null
    if ($LASTEXITCODE -eq 0) {
        $PythonCommand = "py"
        $PythonArgs = @("-3.12")
    }
}
if (-not $PythonCommand) {
    $python = Get-Command python -ErrorAction SilentlyContinue
    if (-not $python) {
        throw "Python was not found. Install Python 3.12 and enable its PATH/py launcher."
    }
    $PythonCommand = "python"
    $PythonArgs = @()
    Write-Warning "Python 3.12 launcher was not found; using the available python command. Python 3.12 is recommended."
}

if (-not (Test-Path ".venv\Scripts\python.exe")) {
    & $PythonCommand @PythonArgs -m venv .venv
    if ($LASTEXITCODE -ne 0) { throw "Could not create .venv." }
}
$VenvPython = Join-Path $Root ".venv\Scripts\python.exe"
& $VenvPython -m pip install --upgrade pip
if ($LASTEXITCODE -ne 0) { throw "pip upgrade failed." }
& $VenvPython -m pip install -r requirements.txt
if ($LASTEXITCODE -ne 0) { throw "Backend dependency installation failed." }

Push-Location (Join-Path $Root "frontend")
try {
    if (Test-Path "package-lock.json") {
        npm ci
    } else {
        npm install
    }
    if ($LASTEXITCODE -ne 0) { throw "Frontend npm dependency installation failed." }
} finally {
    Pop-Location
}

Write-Host "`nSetup complete." -ForegroundColor Green
Write-Host "Start both services with: .\scripts\run-zelqi.ps1"
