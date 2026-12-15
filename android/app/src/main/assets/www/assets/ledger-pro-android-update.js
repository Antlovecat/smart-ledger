/* 智能记账本 · 安卓应用内更新
 * 版本信息走 jsDelivr（国内可达性优于 GitHub 直连），安装包按「局域网 → 坚果云 → GitHub 加速 → GitHub 直连」顺序回退下载，
 * 下载完调起系统安装器覆盖安装，数据保留。
 */
(function () {
  'use strict';
  if (!window.AndroidNative) return;

  var VERSION_URLS = [
    'https://gh-proxy.com/https://raw.githubusercontent.com/Antlovecat/smart-ledger/main/version.json',
    'https://ghfast.top/https://raw.githubusercontent.com/Antlovecat/smart-ledger/main/version.json',
    'https://cdn.jsdelivr.net/gh/Antlovecat/smart-ledger@main/version.json',
    'https://fastly.jsdelivr.net/gh/Antlovecat/smart-ledger@main/version.json',
    'https://raw.githubusercontent.com/Antlovecat/smart-ledger/main/version.json'
  ];
  var PEER_KEY = 'ledgerpro:android-peer';
  var SOURCE_KEY = 'ledgerpro:update-source-v1';
  var CHECK_KEY = 'ledgerpro:last-check-v1';

  function currentVersion() {
    try { return (window.appNative && window.appNative.version) || ''; } catch (e) { return ''; }
  }

  function peer() {
    try { return JSON.parse(localStorage.getItem(PEER_KEY) || '{}') || {}; } catch (e) { return {}; }
  }

  function savedSource() {
    try { return localStorage.getItem(SOURCE_KEY) || ''; } catch (e) { return ''; }
  }

  function rememberSource(url) {
    try { if (url) localStorage.setItem(SOURCE_KEY, url); } catch (e) { /* 忽略 */ }
  }

  function parseVer(v) {
    var s = String(v || '').replace(/^v/i, '').split(/[.\-+]/);
    var out = [];
    for (var i = 0; i < 3; i++) out.push(parseInt(s[i], 10) || 0);
    return out;
  }

  function cmp(a, b) {
    var x = parseVer(a), y = parseVer(b);
    for (var i = 0; i < 3; i++) {
      if (x[i] > y[i]) return 1;
      if (x[i] < y[i]) return -1;
    }
    return 0;
  }

  function withTimeout(promise, ms) {
    return new Promise(function (resolve, reject) {
      var done = false;
      var timer = setTimeout(function () {
        if (done) return;
        done = true;
        reject(new Error('连接超时'));
      }, ms);
      Promise.resolve(promise).then(function (v) {
        if (done) return;
        done = true;
        clearTimeout(timer);
        resolve(v);
      }, function (e) {
        if (done) return;
        done = true;
        clearTimeout(timer);
        reject(e);
      });
    });
  }

  function fetchJson(url) {
    return withTimeout(fetch(url, { cache: 'no-store' }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }), 9000);
  }

  function fetchVersion() {
    // 多个源并行取，取版本号最高的那份：jsDelivr 的 @main 缓存最长 12 小时，
    // 只认「第一个成功的源」会读到旧版本，导致明明有新版却提示已是最新。
    var tasks = VERSION_URLS.map(function (url) {
      return fetchJson(url).then(function (j) {
        if (!j || !j.version) throw new Error('版本文件格式不正确');
        return j;
      });
    });
    return Promise.all(tasks.map(function (p) {
      return p.catch(function () { return null; });
    })).then(function (list) {
      var best = null;
      list.forEach(function (j) {
        if (!j) return;
        if (!best || cmp(String(j.version), String(best.version)) > 0) best = j;
      });
      if (!best) throw new Error('无法获取版本信息');
      return best;
    });
  }

  function candidateUrls(info) {
    var list = [];
    var p = peer();
    if (p && p.host) {
      var host = String(p.host).replace(/^https?:\/\//, '').replace(/\/.*$/, '');
      if (/^\d{1,3}(\.\d{1,3}){3}(:\d+)?$/.test(host)) list.push('http://' + host + '/update.apk');
    }
    var saved = savedSource();
    if (saved) list.push(saved);
    var remote = (info && info.android && Array.isArray(info.android.urls)) ? info.android.urls : [];
    remote.forEach(function (u) { if (u && list.indexOf(u) < 0) list.push(u); });
    return list.filter(function (u) { return /^https?:\/\//.test(u); });
  }

  function check() {
    return fetchVersion().then(function (info) {
      var cur = currentVersion();
      var latest = String(info.version || '');
      var available = cmp(latest, cur) > 0;
      try { localStorage.setItem(CHECK_KEY, String(Date.now())); } catch (e) { /* 忽略 */ }
      return {
        ok: true,
        current: cur,
        version: latest,
        available: available,
        notes: (info.android && info.android.notes) || info.notes || '',
        size: (info.android && info.android.size) || 0,
        urls: candidateUrls(info)
      };
    });
  }

  function fmtSize(n) {
    n = Number(n) || 0;
    if (n <= 0) return '';
    if (n >= 1024 * 1024) return (n / 1024 / 1024).toFixed(1) + ' MB';
    return Math.round(n / 1024) + ' KB';
  }

  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  function downloadOne(url, onProgress) {
    return window.ledgerPro.apkDownload(url, 'SmartLedger-latest.apk').then(function (r) {
      if (!r || !r.ok) throw new Error((r && r.error) || '无法启动下载');
      var lastBytes = 0;
      var stalls = 0;
      var lastTotal = 0;
      function loop() {
        return window.ledgerPro.apkProgress().then(function (p) {
          if (!p || !p.ok) throw new Error('读取下载进度失败');
          lastTotal = p.total || lastTotal;
          if (onProgress) onProgress({ bytes: p.bytes || 0, total: lastTotal });
          if (p.state === 'done') return { ok: true, path: p.path || '' };
          if (p.state === 'error') throw new Error(p.error || '下载失败');
          if ((p.bytes || 0) > lastBytes + 4096) {
            lastBytes = p.bytes || 0;
            stalls = 0;
          } else if (++stalls > 120) {
            throw new Error('下载停滞，已切换到下一个源');
          }
          return sleep(600).then(loop);
        });
      }
      return loop();
    });
  }

  function downloadAndInstall(info, onProgress, onSource) {
    var urls = (info && info.urls && info.urls.length) ? info.urls : candidateUrls(info);
    if (!urls.length) return Promise.reject(new Error('没有可用的下载地址'));
    var i = 0;
    function next() {
      if (i >= urls.length) return Promise.reject(new Error('全部下载源都失败了，请检查网络后重试'));
      var url = urls[i++];
      if (onSource) onSource(url, i, urls.length);
      return downloadOne(url, onProgress).then(function (done) {
        rememberSource(url);
        return window.ledgerPro.apkInstall(done.path || '').then(function (r) {
          if (r && r.ok) return { ok: true, url: url };
          if (r && /未知应用/.test(r.error || '')) {
            return { ok: false, needPerm: true, error: r.error };
          }
          throw new Error((r && r.error) || '调起安装失败');
        });
      }).catch(function (e) {
        if (e && /未知应用/.test(e.message || '')) throw e;
        return next();
      });
    }
    return next();
  }

  window.ledgerProAndroidUpdate = {
    currentVersion: currentVersion,
    check: check,
    downloadAndInstall: downloadAndInstall,
    formatSize: fmtSize,
    compare: cmp,
    permission: function () { return window.ledgerPro.apkPerm(); },
    openPermission: function () { return window.ledgerPro.apkPermOpen(); },
    candidateUrls: candidateUrls
  };

  try { window.appNative = window.appNative || {}; if (window.appNative) window.appNative.updateAvailable = true; } catch (e) { /* 忽略 */ }
})();