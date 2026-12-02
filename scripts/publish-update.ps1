param(
  [Parameter(Mandatory = $true)][string]$Installer,
  [Parameter(Mandatory = $true)][string]$Version,
  [Parameter(Mandatory = $true)][string]$Repo,
  [string]$Notes = '',
  [string]$Tag = ''
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$updateRoot = Join-Path $root 'release'
$tagName = if ($Tag) { $Tag } else { "v$Version" }
$name = "SmartLedger-$Version.exe"
$source = (Resolve-Path -LiteralPath $Installer).Path
$hash = (Get-FileHash -LiteralPath $source -Algorithm SHA256).Hash.ToLower()

New-Item -ItemType Directory -Path $updateRoot -Force | Out-Null
$target = Join-Path $updateRoot $name
Copy-Item -LiteralPath $source -Destination $target -Force

[ordered]@{
  version = $Version
  file = $name
  sha256 = $hash
  notes = $Notes
  pubDate = (Get-Date).ToString('s')
  url = "https://github.com/$Repo/releases/download/$tagName/$([uri]::EscapeDataString($name))"
} | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $updateRoot 'latest.json') -Encoding UTF8

Write-Output "更新清单：$(Join-Path $updateRoot 'latest.json')"
Write-Output "安装包：$target"
