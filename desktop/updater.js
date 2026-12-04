const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawn } = require('child_process');

const DEFAULT_FEED = 'https://github.com/Antlovecat/smart-ledger/releases/latest/download/latest.json';

function versionParts(v) {
  return String(v || '0')
    .replace(/^v/i, '')
    .split(/[.\-+]/)
    .map((x) => parseInt(x, 10) || 0);
}

function compareVersion(a, b) {
  const pa = versionParts(a);
  const pb = versionParts(b);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const x = pa[i] || 0;
    const y = pb[i] || 0;
    if (x > y) return 1;
    if (x < y) return -1;
  }
  return 0;
}

function sha256(file) {
  return new Promise((resolve, reject) => {
    const h = crypto.createHash('sha256');
    const s = fs.createReadStream(file);
    s.on('data', (d) => h.update(d));
    s.on('error', reject);
    s.on('end', () => resolve(h.digest('hex')));
  });
}

function quotePs(value) {
  return "'" + String(value).replace(/'/g, "''") + "'";
}

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (e) {
    return null;
  }
}

const GITHUB_MIRRORS = [
  'https://ghfast.top/',
  'https://gh-proxy.com/'
];

function cacheBust(url) {
  return url + (url.includes('?') ? '&' : '?') + 't=' + Date.now();
}

async function fetchBuffer(url) {
  if (typeof fetch !== 'function') throw new Error('当前运行时不支持网络请求');
  const candidates = [url];
  // github.com 在部分网络环境下无法直连；仅对 GitHub 资产追加镜像前缀。
  // 安装包仍会用 latest.json 中的 SHA-256 校验，镜像无法篡改文件内容。
  if (/^https:\/\/github\.com\//i.test(url)) {
    for (const mirror of GITHUB_MIRRORS) candidates.push(mirror + url);
  }
  let lastError = null;
  for (const candidate of candidates) {
    try {
      const res = await fetch(candidate, {
        redirect: 'follow',
        signal: AbortSignal.timeout(180000),
        headers: { 'User-Agent': 'SmartLedger-Updater' }
      });
      if (!res.ok) throw new Error('HTTP ' + res.status + ' ' + res.statusText);
      return Buffer.from(await res.arrayBuffer());
    } catch (e) {
      lastError = e;
    }
  }
  throw lastError || new Error('网络请求失败');
}

function manualUrls(version, file) {
  const v = String(version || '').replace(/^v/i, '');
  const asset = encodeURIComponent(path.basename(String(file || '')));
  return {
    page: 'https://github.com/Antlovecat/smart-ledger/releases/tag/v' + encodeURIComponent(v),
    direct: 'https://github.com/Antlovecat/smart-ledger/releases/download/v' + encodeURIComponent(v) + '/' + asset
  };
}

function looksLikeInstaller(file) {
  return /\.(exe|msi)$/i.test(String(file || ''));
}

async function downloadToFile(url, dest, expectedSize, expectedSha, emit) {
  const candidates = [url];
  if (/^https:\/\/github\.com\//i.test(url)) {
    for (const mirror of GITHUB_MIRRORS) candidates.push(mirror + url);
  }
  const tmp = dest + '.part';
  let lastError = null;
  for (const candidate of candidates) {
    try {
      emit({ phase: 'downloading', received: 0, total: expectedSize || 0, percent: 0, url: candidate });
      const res = await fetch(candidate, {
        redirect: 'follow',
        signal: AbortSignal.timeout(300000),
        headers: { 'User-Agent': 'SmartLedger-Updater' }
      });
      if (!res.ok) throw new Error('HTTP ' + res.status + ' ' + res.statusText);
      const total = Number(res.headers.get('content-length')) || Number(expectedSize) || 0;
      const reader = res.body && res.body.getReader ? res.body.getReader() : null;
      if (!reader) throw new Error('当前运行时无法读取下载流');
      const fd = fs.openSync(tmp, 'w');
      let received = 0;
      let lastTick = 0;
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          const chunk = Buffer.from(value);
          fs.writeSync(fd, chunk);
          received += chunk.length;
          const now = Date.now();
          if (now - lastTick > 180 || (total && received >= total)) {
            lastTick = now;
            const percent = total ? Math.min(99, Math.floor((received / total) * 100)) : 0;
            emit({ phase: 'downloading', received, total, percent, url: candidate });
          }
        }
      } finally {
        fs.closeSync(fd);
      }
      if (expectedSize && received !== Number(expectedSize)) {
        throw new Error('更新包大小不符：' + received + ' / ' + expectedSize);
      }
      if (expectedSha) {
        emit({ phase: 'verifying', percent: 99 });
        const actual = (await sha256(tmp)).toLowerCase();
        if (actual !== String(expectedSha).toLowerCase()) throw new Error('更新包 SHA-256 校验失败');
      }
      fs.renameSync(tmp, dest);
      emit({ phase: 'downloading', received, total: received, percent: 100, url: candidate });
      return { size: received, url: candidate };
    } catch (e) {
      lastError = e;
      try { if (fs.existsSync(tmp)) fs.unlinkSync(tmp); } catch (err) { /* 忽略 */ }
    }
  }
  throw lastError || new Error('下载更新包失败');
}

function createUpdater({ app, log, onProgress }) {
  const exeDir = path.dirname(app.getPath('exe'));
  const cacheDir = path.join(app.getPath('userData'), 'updates-cache');
  const candidates = [
    path.join(app.getPath('userData'), 'updates'),
    path.join(exeDir, 'updates'),
    path.join(__dirname, 'updates')
  ];
  let installing = false;

  function emit(payload) {
    try {
      if (typeof onProgress === 'function') onProgress(payload);
    } catch (e) { /* 忽略进度回调失败 */ }
  }

  function writeLog(level, message) {
    try {
      if (typeof log === 'function') log(level, message);
    } catch (e) { /* 忽略日志失败 */ }
  }

  function feedConfig() {
    const files = [
      path.join(app.getPath('userData'), 'update-feed.json'),
      path.join(exeDir, 'update-feed.json'),
      path.join(__dirname, 'update-feed.json')
    ];
    for (const file of files) {
      if (!fs.existsSync(file)) continue;
      const cfg = readJson(file);
      if (cfg && typeof cfg.url === 'string' && /^(https:\/\/|http:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?\/)/i.test(cfg.url.trim())) {
        return { url: cfg.url.trim(), file };
      }
    }
    return { url: DEFAULT_FEED, file: 'built-in' };
  }

  function localManifest() {
    const items = [];
    for (const dir of candidates) {
      const manifestFile = path.join(dir, 'latest.json');
      if (!fs.existsSync(manifestFile)) continue;
      const manifest = readJson(manifestFile);
      if (!manifest) continue;
      const version = String(manifest.version || '').trim();
      const file = path.basename(String(manifest.file || '').trim());
      if (!version || !file) continue;
      const installer = path.join(dir, file);
      if (!fs.existsSync(installer)) continue;
      items.push({
        available: compareVersion(version, app.getVersion()) > 0,
        currentVersion: app.getVersion(),
        version,
        notes: String(manifest.notes || ''),
        file,
        dir,
        size: fs.statSync(installer).size,
        sha256: String(manifest.sha256 || ''),
        cached: true,
        manualUrl: manualUrls(version, file).page,
        directUrl: manualUrls(version, file).direct,
        source: 'local'
      });
    }
    items.sort((a, b) => compareVersion(b.version, a.version));
    return items[0] || null;
  }

  function installerUrl(feedUrl, manifest) {
    const explicit = String(manifest.url || manifest.downloadUrl || '').trim();
    if (/^(https:\/\/|http:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?\/)/i.test(explicit)) return explicit;
    const m = feedUrl.match(/^https:\/\/(?:www\.)?github\.com\/([^/]+)\/([^/]+)\/releases\/latest\/download\/latest\.json(?:\?.*)?$/i);
    if (!m) return '';
    const version = String(manifest.version || '').trim().replace(/^v/i, '');
    const file = encodeURIComponent(path.basename(String(manifest.file || '').trim()));
    return 'https://github.com/' + m[1] + '/' + m[2] + '/releases/download/v' + encodeURIComponent(version) + '/' + file;
  }

  async function remoteManifest(feed) {
    const buf = await fetchBuffer(cacheBust(feed.url));
    const manifest = JSON.parse(buf.toString('utf8'));
    const version = String(manifest.version || '').trim();
    const file = path.basename(String(manifest.file || '').trim());
    if (!version || !file) throw new Error('远程更新清单格式不完整');
    if (compareVersion(version, app.getVersion()) <= 0) {
      return {
        available: false,
        currentVersion: app.getVersion(),
        version,
        notes: String(manifest.notes || ''),
        source: 'github'
      };
    }
    const downloadUrl = installerUrl(feed.url, manifest);
    if (!downloadUrl) throw new Error('无法确定 GitHub 安装包下载地址');
    if (!looksLikeInstaller(file)) throw new Error('更新清单中的安装包格式不正确');

    fs.mkdirSync(cacheDir, { recursive: true });
    const installer = path.join(cacheDir, file);
    const expected = String(manifest.sha256 || '').trim().toLowerCase();
    const expectedSize = Number(manifest.size) || 0;
    let cached = false;
    if (fs.existsSync(installer) && expected) {
      try {
        const actualSize = fs.statSync(installer).size;
        cached = (!expectedSize || actualSize === expectedSize)
          && (await sha256(installer)).toLowerCase() === expected;
      } catch (e) {
        cached = false;
      }
    }
    const links = manualUrls(version, file);
    return {
      available: true,
      currentVersion: app.getVersion(),
      version,
      notes: String(manifest.notes || ''),
      file,
      dir: cacheDir,
      size: expectedSize,
      sha256: expected,
      cached,
      downloadUrl,
      manualUrl: links.page,
      directUrl: links.direct,
      source: 'github'
    };
  }

  async function check() {
    const local = localManifest();
    if (local && local.available) return local;

    const feed = feedConfig();
    if (!feed) {
      return local || { available: false, currentVersion: app.getVersion(), error: '未配置 GitHub 更新源' };
    }
    try {
      const remote = await remoteManifest(feed);
      if (remote.available) return remote;
      return local || remote;
    } catch (e) {
      writeLog('ERROR', '检查 GitHub 更新失败：' + (e && e.message ? e.message : e));
      const info = local || { available: false, currentVersion: app.getVersion() };
      info.error = '检查 GitHub 更新失败：' + (e && e.message ? e.message : e);
      return info;
    }
  }

  function dirWritable(dir) {
    try {
      const probe = path.join(dir, '.sl-write-test-' + Date.now());
      fs.writeFileSync(probe, 'ok');
      fs.unlinkSync(probe);
      return true;
    } catch (e) {
      return false;
    }
  }

  async function ensurePackage(info) {
    fs.mkdirSync(info.dir, { recursive: true });
    const installer = path.join(info.dir, info.file);
    if (fs.existsSync(installer)) {
      const sizeOk = !info.size || fs.statSync(installer).size === Number(info.size);
      if (sizeOk && info.sha256) {
        try {
          if ((await sha256(installer)).toLowerCase() === String(info.sha256).toLowerCase()) {
            emit({ phase: 'downloading', received: fs.statSync(installer).size, total: info.size || 0, percent: 100 });
            return installer;
          }
        } catch (e) { /* 重新下载 */ }
      }
    }
    if (!info.downloadUrl) throw new Error('缺少安装包下载地址');
    writeLog('INFO', '开始下载更新包 version=' + info.version + ' url=' + info.downloadUrl);
    const result = await downloadToFile(cacheBust(info.downloadUrl), installer, info.size, info.sha256, emit);
    writeLog('INFO', '更新包下载完成 bytes=' + result.size + ' source=' + result.url);
    return installer;
  }

  function buildInstallScript({ installer, oldExe, installDir, appPid, logFile }) {
    const lines = [
      "$ErrorActionPreference = 'SilentlyContinue'",
      '$log = ' + quotePs(logFile),
      'function Write-UpdateLog($m) { try { Add-Content -LiteralPath $log -Value ((Get-Date -Format o) + " " + $m) -Encoding UTF8 } catch {} }',
      'Write-UpdateLog "update start pid=' + appPid + ' installer=' + installer.replace(/"/g, '') + '"',
      'Wait-Process -Id ' + appPid + ' -Timeout 40',
      'Write-UpdateLog "old process exited"',
      'Start-Sleep -Seconds 2',
      '$inst = @("/S")',
      installDir ? ('$installDir = ' + quotePs(installDir) + '; $inst += ("/D=" + $installDir)') : '$installDir = $null',
      'Write-UpdateLog ("run installer " + ' + quotePs(installer) + ' + " " + ($inst -join " "))',
      '$p = Start-Process -FilePath ' + quotePs(installer) + ' -ArgumentList $inst -Wait -PassThru',
      'Write-UpdateLog ("installer exit=" + $p.ExitCode)',
      'Start-Sleep -Seconds 1',
      '$target = ""',
      'if ($installDir) { $cand = Join-Path $installDir "智能记账本.exe"; if (Test-Path -LiteralPath $cand) { $target = $cand } }',
      'if (-not $target) {',
      '  $keys = @("HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*","HKLM:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*","HKLM:\\Software\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*")',
      '  $item = Get-ItemProperty $keys | Where-Object { $_.DisplayName -like "智能记账本*" } | Sort-Object DisplayVersion -Descending | Select-Object -First 1',
      '  if ($item) {',
      '    $icon = [string]$item.DisplayIcon; if ($icon) { $target = ($icon -replace ",\\d+$", "").Trim().Trim([char]34) }',
      '    if (-not $target -and $item.InstallLocation) { $cand = Join-Path $item.InstallLocation "智能记账本.exe"; if (Test-Path -LiteralPath $cand) { $target = $cand } }',
      '  }',
      '}',
      'if (-not $target -or -not (Test-Path -LiteralPath $target)) { $target = ' + quotePs(oldExe) + ' }',
      'Write-UpdateLog ("restart target=" + $target)',
      'Start-Sleep -Seconds 1',
      'Start-Process -FilePath $target',
      'Write-UpdateLog "update script done"'
    ];
    return '\uFEFF' + lines.join('\r\n');
  }

  async function install() {
    if (installing) return { ok: false, error: '正在更新中' };
    const info = await check();
    if (!info.available) {
      return { ok: false, error: info.error || '当前已是最新版本', manualUrl: info.manualUrl || '', directUrl: info.directUrl || '' };
    }
    let installer;
    try {
      installer = await ensurePackage(info);
    } catch (e) {
      const msg = '下载更新包失败：' + (e && e.message ? e.message : e);
      writeLog('ERROR', msg);
      emit({ phase: 'error', error: msg });
      return { ok: false, error: msg, manualUrl: info.manualUrl || '', directUrl: info.directUrl || '' };
    }

    const oldExe = app.getPath('exe');
    const installDir = dirWritable(exeDir) ? exeDir : '';
    const scriptPath = path.join(app.getPath('temp'), 'smart-ledger-update-' + Date.now() + '.ps1');
    const logFile = path.join(app.getPath('temp'), 'smart-ledger-update.log');
    fs.writeFileSync(scriptPath, buildInstallScript({
      installer,
      oldExe,
      installDir,
      appPid: process.pid,
      logFile
    }), { encoding: 'utf8' });

    try {
      installing = true;
      emit({ phase: 'installing', percent: 100 });
      writeLog('INFO', '启动更新安装程序 installer=' + installer + ' installDir=' + (installDir || 'default'));
      // 注意：不能直接 spawn('powershell.exe', ..., {detached:true, stdio:'ignore'})。
      // Windows 下 detached + stdio ignore 会以 DETACHED_PROCESS 启动，
      // Windows PowerShell 在这种无控制台环境下会立刻退出，脚本一行都不执行，
      // 表现就是界面停在“正在安装”，既不重启也不升级。
      // 改为通过 cmd 的 start 拉起一个独立控制台的 PowerShell，父进程退出后仍继续执行。
      const inner = 'start "" /min powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "' + scriptPath + '"';
      const child = spawn(process.env.ComSpec || 'cmd.exe', ['/c', inner], {
        detached: true,
        stdio: 'ignore',
        windowsHide: true,
        windowsVerbatimArguments: true
      });
      child.on('error', (e) => {
        writeLog('ERROR', '启动更新脚本失败：' + (e && e.message ? e.message : e));
      });
      child.unref();
      setTimeout(() => app.exit(0), 700);
      return { ok: true, version: info.version };
    } catch (e) {
      installing = false;
      const msg = '启动更新程序失败: ' + (e && e.message ? e.message : e);
      emit({ phase: 'error', error: msg });
      return { ok: false, error: msg, manualUrl: info.manualUrl || '', directUrl: info.directUrl || '' };
    }
  }

  return { check, install, buildInstallScript };
}

module.exports = { createUpdater, compareVersion, downloadToFile };
