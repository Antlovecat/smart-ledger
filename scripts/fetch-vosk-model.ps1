# 下载 Vosk 中文离线语音模型
#
# 仓库不包含约 60 MB 的语音模型文件，首次构建安卓端前运行本脚本：
#   powershell -ExecutionPolicy Bypass -File scripts/fetch-vosk-model.ps1
#
# 模型来源：https://alphacephei.com/vosk/models
# 许可证：Apache-2.0

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$assets = Join-Path $root 'android\app\src\main\assets'
$target = Join-Path $assets 'model-cn'
$url = 'https://alphacephei.com/vosk/models/vosk-model-small-cn-0.22.zip'

if (Test-Path -LiteralPath (Join-Path $target 'am\final.mdl')) {
    Write-Host "语音模型已存在：$target"
    exit 0
}

$tmp = Join-Path $env:TEMP ('vosk-model-' + [Guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $tmp -Force | Out-Null
$zip = Join-Path $tmp 'model.zip'

Write-Host "下载语音模型：$url"
Invoke-WebRequest -Uri $url -OutFile $zip -TimeoutSec 600
Expand-Archive -LiteralPath $zip -DestinationPath $tmp -Force

$extracted = Get-ChildItem -Path $tmp -Directory | Where-Object { $_.Name -like 'vosk-model-*' } | Select-Object -First 1
if (-not $extracted) { throw '压缩包内未找到模型目录' }
if (Test-Path -LiteralPath $target) { Remove-Item -LiteralPath $target -Recurse -Force }
Move-Item -LiteralPath $extracted.FullName -Destination $target
Remove-Item -LiteralPath $tmp -Recurse -Force

Write-Host "语音模型已放入：$target"
