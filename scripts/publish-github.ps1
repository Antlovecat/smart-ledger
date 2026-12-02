param(
  [Parameter(Mandatory = $true)][string]$Token,
  [string]$Owner = '',
  [string]$RepoName = 'smart-ledger',
  [ValidateSet('public', 'private')][string]$Visibility = 'public',
  [string]$ReleaseVersion = '',
  [string]$Installer = '',
  [string]$Apk = '',
  [string]$Notes = ''
)

# 不依赖本地 git：通过 GitHub Git Data API 把当前目录作为一次提交上传。
# Token 需要 repo 权限（经典令牌勾选 repo，细粒度令牌勾选 Contents: Read and write）。
# 示例：
#   $env:GITHUB_TOKEN = 'github_pat_...'
#   powershell -ExecutionPolicy Bypass -File scripts/publish-github.ps1 -Token $env:GITHUB_TOKEN
#
# 如果同时传 -ReleaseVersion 和 -Installer，会创建 Release 并上传 exe、latest.json、APK。

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$api = 'https://api.github.com'
$headers = @{
  Authorization          = "Bearer $Token"
  Accept                 = 'application/vnd.github+json'
  'X-GitHub-Api-Version' = '2022-11-28'
  'User-Agent'           = 'smart-ledger-publish'
}

function Invoke-GitHub {
  param([string]$Method, [string]$Path, $Body = $null, [string]$ContentType = 'application/json')
  $uri = if ($Path -like 'http*') { $Path } else { "$api$Path" }
  $args = @{ Uri = $uri; Method = $Method; Headers = $headers; TimeoutSec = 60 }
  if ($null -ne $Body) {
    $args.Body = if ($ContentType -eq 'application/json') { $Body | ConvertTo-Json -Depth 20 -Compress } else { $Body }
    $args.ContentType = $ContentType
  }
  Invoke-RestMethod @args
}

$me = Invoke-GitHub 'GET' '/user'
if (-not $Owner) { $Owner = $me.login }
Write-Host "GitHub 账号：$Owner"

$repoPath = "/repos/$Owner/$RepoName"
try {
  $repo = Invoke-GitHub 'GET' $repoPath
  Write-Host "仓库已存在：$($repo.full_name)"
} catch {
  $repo = Invoke-GitHub 'POST' '/user/repos' @{
    name = $RepoName
    private = ($Visibility -eq 'private')
    auto_init = $true
    description = '智能记账本：离线优先的个人记账桌面端与安卓端'
  }
  Write-Host "已创建仓库：$($repo.full_name)"
  Start-Sleep -Seconds 3
}

$branch = if ($repo.default_branch) { $repo.default_branch } else { 'main' }
$ref = Invoke-GitHub 'GET' "$repoPath/git/ref/heads/$branch"
$parentSha = $ref.object.sha
$parentCommit = Invoke-GitHub 'GET' "$repoPath/git/commits/$parentSha"
$baseTree = $parentCommit.tree.sha

# 让仓库中的更新源指向本仓库的 Latest Release
$feedFile = Join-Path $root 'desktop\update-feed.json'
@{
  url = "https://github.com/$Owner/$RepoName/releases/latest/download/latest.json"
} | ConvertTo-Json | Set-Content -LiteralPath $feedFile -Encoding UTF8

$tree = @()
$files = Get-ChildItem -Path $root -Recurse -File | Where-Object {
  $rel = $_.FullName.Substring($root.Length + 1).Replace('\', '/')
  $rel -notmatch '^(\.git|node_modules|release|desktop/dist)/' -and
  $rel -notmatch '(^|/)(local\.properties|keystore\.properties|.*\.jks|.*\.keystore)$'
}
Write-Host "待上传文件：$($files.Count) 个"
$i = 0
foreach ($file in $files) {
  $rel = $file.FullName.Substring($root.Length + 1).Replace('\', '/')
  $b64 = [Convert]::ToBase64String([IO.File]::ReadAllBytes($file.FullName))
  $blob = Invoke-GitHub 'POST' "$repoPath/git/blobs" @{ content = $b64; encoding = 'base64' }
  $tree += @{ path = $rel; mode = '100644'; type = 'blob'; sha = $blob.sha }
  $i++
  if ($i % 20 -eq 0) { Write-Host "  已上传 $i / $($files.Count)" }
}

$newTree = Invoke-GitHub 'POST' "$repoPath/git/trees" @{ base_tree = $baseTree; tree = $tree }
$commit = Invoke-GitHub 'POST' "$repoPath/git/commits" @{
  message = 'chore: publish smart-ledger source'
  tree = $newTree.sha
  parents = @($parentSha)
}
$null = Invoke-GitHub 'PATCH' "$repoPath/git/refs/heads/$branch" @{ sha = $commit.sha; force = $false }
Write-Host "源码已提交：https://github.com/$Owner/$RepoName/commit/$($commit.sha)"

if ($ReleaseVersion -and $Installer) {
  $tag = "v$ReleaseVersion"
  $release = Invoke-GitHub 'POST' "$repoPath/releases" @{
    tag_name = $tag
    target_commitish = $commit.sha
    name = "智能记账本 $ReleaseVersion"
    body = $Notes
    draft = $false
    prerelease = $false
  }
  $assets = @()
  $assets += (Resolve-Path -LiteralPath $Installer).Path
  if ($Apk -and (Test-Path -LiteralPath $Apk)) { $assets += (Resolve-Path -LiteralPath $Apk).Path }
  $latest = Join-Path $root 'release\latest.json'
  if (Test-Path -LiteralPath $latest) { $assets += $latest }
  foreach ($asset in $assets) {
    $name = [IO.Path]::GetFileName($asset)
    $uri = "https://uploads.github.com/repos/$Owner/$RepoName/releases/$($release.id)/assets?name=$([uri]::EscapeDataString($name))"
    $null = Invoke-RestMethod -Uri $uri -Method POST -Headers $headers -ContentType 'application/octet-stream' -InFile $asset -TimeoutSec 600
    Write-Host "已上传 Release 资产：$name"
  }
  Write-Host "Release：https://github.com/$Owner/$RepoName/releases/tag/$tag"
}
