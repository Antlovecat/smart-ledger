# 构建 Windows 安装包
# 用法：powershell -ExecutionPolicy Bypass -File scripts/build-windows.ps1

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Push-Location (Join-Path $root 'desktop')
try {
    if (-not (Test-Path -LiteralPath 'node_modules')) {
        npm install
    }
    npm run dist
    Write-Host ''
    Write-Host "安装包输出目录：$(Join-Path (Get-Location) 'dist')"
    Get-ChildItem -Path 'dist' -Filter '*.exe' | Select-Object Name,Length,LastWriteTime
} finally {
    Pop-Location
}
