const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawn } = require('child_process');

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

function createUpdater({ app, log }) {
  const exeDir = path.dirname(app.getPath('exe'));
  const cacheDir = path.join(app.getPath('userData'), 'updates-cache');
  const candidates = [
    path.join(app.getPath('userData'), 'updates'),
    path.join(exeDir, 'updates'),
    path.join(__dirname, 'updates')
  ];
  let installing = false;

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
    return null;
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

    fs.mkdirSync(cacheDir, { recursive: true });
    const installer = path.join(cacheDir, file);
    const expected = String(manifest.sha256 || '').trim().toLowerCase();
    let valid = false;
    if (fs.existsSync(installer) && expected) {
      try {
        valid = (await sha256(installer)).toLowerCase() === expected;
      } catch (e) {
        valid = false;
      }
    }
    if (!valid) {
      writeLog('INFO', `下载 GitHub 更新包 version=${version} url=${downloadUrl}`);
      const tmp = installer + '.part';
      const body = await fetchBuffer(cacheBust(downloadUrl));
      fs.writeFileSync(tmp, body);
      if (expected) {
        const actual = (await sha256(tmp)).toLowerCase();
        if (actual !== expected) {
          try { fs.unlinkSync(tmp); } catch (e) { /* 忽略 */ }
          throw new Error('更新包 SHA-256 校验失败');
        }
      }
      fs.renameSync(tmp, installer);
    }
    return {
      available: true,
      currentVersion: app.getVersion(),
      version,
      notes: String(manifest.notes || ''),
      file,
      dir: cacheDir,
      size: fs.statSync(installer).size,
      sha256: expected,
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

  async function install() {
    if (installing) return { ok: false, error: '正在更新中' };
    const info = await check();
    if (!info.available) return { ok: false, error: info.error || '当前已是最新版本' };
    const installer = path.join(info.dir, info.file);
    if (!fs.existsSync(installer)) return { ok: false, error: '更新包文件不存在' };
    if (info.sha256) {
      const actual = await sha256(installer);
      if (actual.toLowerCase() !== info.sha256.toLowerCase()) {
        return { ok: false, error: '更新包校验失败，请重新获取安装包' };
      }
    }

    const scriptPath = path.join(app.getPath('temp'), 'smart-ledger-update-' + Date.now() + '.ps1');
    const appExe = app.getPath('exe');
    const lines = [
      "$ErrorActionPreference = 'Stop'",
      'Start-Sleep -Seconds 2',
      'Start-Process -FilePath ' + quotePs(installer) + " -ArgumentList '/S' -Wait",
      'Start-Sleep -Seconds 2',
      'Start-Process -FilePath ' + quotePs(appExe),
      'Remove-Item -LiteralPath ' + quotePs(scriptPath) + ' -Force -ErrorAction SilentlyContinue'
    ];
    fs.writeFileSync(scriptPath, '\uFEFF' + lines.join('\r\n'), { encoding: 'utf8' });

    try {
      installing = true;
      const child = spawn('powershell.exe', [
        '-NoProfile',
        '-ExecutionPolicy', 'Bypass',
        '-WindowStyle', 'Hidden',
        '-File', scriptPath
      ], { detached: true, stdio: 'ignore', windowsHide: true });
      child.unref();
      setTimeout(() => app.exit(0), 500);
      return { ok: true, version: info.version };
    } catch (e) {
      installing = false;
      return { ok: false, error: '启动更新程序失败: ' + (e && e.message ? e.message : e) };
    }
  }

  return { check, install };
}

module.exports = { createUpdater, compareVersion };
