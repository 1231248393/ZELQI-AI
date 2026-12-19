$ErrorActionPreference = "Continue"
$base = "http://127.0.0.1:8000"
$checks = @("/", "/api/health", "/api/ai/status", "/api/agents", "/api/tools", "/api/memory")
foreach ($path in $checks) {
    Write-Host "`n=== GET $base$path ===" -ForegroundColor Cyan
    try {
        $result = Invoke-RestMethod -Uri "$base$path" -TimeoutSec 10
        $result | ConvertTo-Json -Depth 8
    } catch {
        Write-Host "FAILED: $($_.Exception.Message)" -ForegroundColor Red
    }
}
Write-Host "`nFrontend should use: http://127.0.0.1:8000/api" -ForegroundColor Green
