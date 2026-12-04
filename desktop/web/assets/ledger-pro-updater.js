/* 智能记账本：桌面端自动更新提示 */
(function () {
  if (!window.ledgerPro || !window.ledgerPro.updates) return;
  var DISMISS_KEY = 'ledgerpro:update-dismissed-v1';
  var AUTO_KEY = 'ledgerpro:auto-update-v1';
  var checking = false;
  var installing = false;
  var currentInfo = null;
  var progressOff = null;

  function autoEnabled() {
    try { return localStorage.getItem(AUTO_KEY) !== '0'; } catch (e) { return true; }
  }

  function setAutoEnabled(on) {
    try { localStorage.setItem(AUTO_KEY, on ? '1' : '0'); } catch (e) { /* 忽略 */ }
    if (on) setTimeout(function () { check(false); }, 120);
  }

  function dismissedVersion() {
    try { return sessionStorage.getItem(DISMISS_KEY) || ''; } catch (e) { return ''; }
  }

  function ensureStyle() {
    if (document.getElementById('lp-update-style')) return;
    var s = document.createElement('style');
    s.id = 'lp-update-style';
    s.textContent = [
      '.lp-update-card{position:fixed;left:22px;bottom:22px;z-index:9999;width:min(360px,calc(100vw - 44px));padding:16px 16px 13px;border:1px solid rgba(37,99,235,.28);border-radius:14px;background:rgba(255,255,255,.98);box-shadow:0 12px 34px rgba(15,23,42,.18);font-family:inherit;}',
      '.lp-update-card h3{margin:0;font-size:15px;line-height:22px;font-weight:800;color:#1e293b;display:flex;align-items:center;gap:7px;}',
      '.lp-update-dot{width:8px;height:8px;border-radius:50%;background:#2563eb;box-shadow:0 0 0 4px rgba(37,99,235,.12);}',
      '.lp-update-meta{margin-top:3px;font-size:11px;color:#64748b;line-height:17px;}',
      '.lp-update-notes{margin-top:8px;font-size:12px;line-height:19px;color:#475569;white-space:pre-wrap;max-height:96px;overflow:auto;background:#f8fafc;border-radius:8px;padding:7px 9px;}',
      '.lp-update-actions{display:flex;align-items:center;gap:8px;margin-top:11px;}',
      '.lp-update-primary{flex:1;height:34px;border:0;border-radius:9px;background:#2563eb;color:#fff;font-size:13px;font-weight:700;cursor:pointer;}',
      '.lp-update-primary:hover{background:#1d4ed8;}',
      '.lp-update-primary:disabled{opacity:.62;cursor:wait;}',
      '.lp-update-later{height:34px;padding:0 13px;border:1px solid rgba(148,163,184,.45);border-radius:9px;background:#fff;color:#64748b;font-size:12px;cursor:pointer;}',
      '.lp-update-later:hover{background:#f1f5f9;color:#334155;}',
      '.lp-update-error{margin-top:8px;font-size:12px;line-height:18px;color:#dc2626;}',
      '.lp-update-error a{color:#2563eb;text-decoration:underline;word-break:break-all;}',
      '.lp-update-progress{display:none;margin-top:9px;}',
      '.lp-update-progress.show{display:block;}',
      '.lp-update-bar{height:7px;border-radius:999px;background:#e2e8f0;overflow:hidden;}',
      '.lp-update-bar i{display:block;height:100%;width:0;border-radius:999px;background:linear-gradient(90deg,#2563eb,#60a5fa);transition:width .18s;}',
      '.lp-update-progress-text{margin-top:5px;font-size:11px;line-height:16px;color:#64748b;display:flex;justify-content:space-between;gap:8px;}',
      '@media(max-width:640px){.lp-update-card{left:12px;right:12px;bottom:84px;width:auto;padding:13px;}.lp-update-notes{max-height:64px;}}'
    ].join('\n');
    document.head.appendChild(s);
  }

  function close() {
    var card = document.getElementById('lp-update-card');
    if (card) card.remove();
    if (progressOff) {
      try { progressOff(); } catch (e) { /* 忽略 */ }
      progressOff = null;
    }
  }

  function formatBytes(n) {
    var x = Number(n) || 0;
    if (x >= 1024 * 1024 * 1024) return (x / 1024 / 1024 / 1024).toFixed(2) + ' GB';
    if (x >= 1024 * 1024) return (x / 1024 / 1024).toFixed(1) + ' MB';
    if (x >= 1024) return Math.round(x / 1024) + ' KB';
    return x + ' B';
  }

  function setBar(card, percent) {
    var fill = card.querySelector('.lp-update-bar i');
    var text = card.querySelector('.lp-update-progress-text');
    var p = Math.max(0, Math.min(100, Number(percent) || 0));
    if (fill) fill.style.width = p + '%';
    if (text) text.dataset.percent = String(p);
  }

  function showProgressText(card, left, right) {
    var text = card.querySelector('.lp-update-progress-text');
    if (!text) return;
    text.innerHTML = '<span>' + escapeHtml(left || '') + '</span><span>' + escapeHtml(right || '') + '</span>';
  }

  function updateProgress(card, payload) {
    if (!card || !payload) return;
    var box = card.querySelector('.lp-update-progress');
    if (box) box.classList.add('show');
    if (payload.phase === 'downloading') {
      setBar(card, payload.percent || 0);
      var received = Number(payload.received) || 0;
      var total = Number(payload.total) || 0;
      showProgressText(card, '正在下载 ' + (payload.percent || 0) + '%', total ? formatBytes(received) + ' / ' + formatBytes(total) : formatBytes(received));
    } else if (payload.phase === 'verifying') {
      setBar(card, 99);
      showProgressText(card, '正在校验安装包…', '');
    } else if (payload.phase === 'installing') {
      setBar(card, 100);
      showProgressText(card, '正在安装，软件将自动重启…', '');
    }
  }

  function openExternal(url) {
    var target = String(url || '').trim();
    if (!/^https:\/\//i.test(target)) return;
    try {
      if (window.ledgerPro && window.ledgerPro.updates && window.ledgerPro.updates.openExternal) {
        window.ledgerPro.updates.openExternal(target);
      }
    } catch (e) { /* 忽略 */ }
  }

  function show(info) {
    ensureStyle();
    close();
    currentInfo = info;
    var card = document.createElement('div');
    card.id = 'lp-update-card';
    card.className = 'lp-update-card';
    var safeNotes = String(info.notes || '').trim();
    var meta;
    if (info.cached) meta = '当前版本 v' + escapeHtml(info.currentVersion) + ' · 更新包已缓存';
    else if (info.size) meta = '当前版本 v' + escapeHtml(info.currentVersion) + ' · 更新包 ' + formatBytes(info.size) + '，点击后开始下载';
    else meta = '当前版本 v' + escapeHtml(info.currentVersion) + ' · 点击后开始下载';
    card.innerHTML = '<h3><span class="lp-update-dot"></span>发现新版本 v' + escapeHtml(info.version) + '</h3>' +
      '<div class="lp-update-meta">' + meta + '</div>' +
      (safeNotes ? '<div class="lp-update-notes">' + escapeHtml(safeNotes) + '</div>' : '') +
      '<div class="lp-update-actions"><button type="button" class="lp-update-primary">立即更新</button><button type="button" class="lp-update-later">稍后</button></div>' +
      '<div class="lp-update-progress"><div class="lp-update-bar"><i></i></div><div class="lp-update-progress-text"></div></div>' +
      '<div class="lp-update-error" style="display:none"></div>';
    document.body.appendChild(card);
    var primary = card.querySelector('.lp-update-primary');
    var later = card.querySelector('.lp-update-later');
    var err = card.querySelector('.lp-update-error');
    later.addEventListener('click', function () {
      try { sessionStorage.setItem(DISMISS_KEY, info.version); } catch (e) { /* 忽略 */ }
      close();
    });
    function fail(message, manualUrl) {
      installing = false;
      primary.disabled = false;
      primary.textContent = '重试更新';
      later.disabled = false;
      err.style.display = 'block';
      err.textContent = message || '更新启动失败，请重试';
      var link = String(manualUrl || '').trim();
      if (/^https:\/\//i.test(link)) {
        err.appendChild(document.createElement('br'));
        var a = document.createElement('a');
        a.href = '#';
        a.textContent = '下载失败？点击打开手动下载地址';
        a.addEventListener('click', function (e) {
          e.preventDefault();
          openExternal(link);
        });
        err.appendChild(a);
      }
    }
    primary.addEventListener('click', function () {
      if (installing) return;
      installing = true;
      primary.disabled = true;
      primary.textContent = '准备下载…';
      later.disabled = true;
      err.style.display = 'none';
      err.textContent = '';
      var box = card.querySelector('.lp-update-progress');
      if (box) box.classList.add('show');
      showProgressText(card, '准备下载…', '');
      if (!progressOff && window.ledgerPro.updates.onProgress) {
        progressOff = window.ledgerPro.updates.onProgress(function (payload) {
          if (payload && payload.phase === 'downloading') {
            primary.textContent = '正在下载 ' + (payload.percent || 0) + '%';
          } else if (payload && payload.phase === 'verifying') {
            primary.textContent = '正在校验安装包…';
          } else if (payload && payload.phase === 'installing') {
            primary.textContent = '正在安装，软件将自动重启…';
          }
          updateProgress(card, payload);
        });
      }
      window.ledgerPro.updates.install().then(function (r) {
        if (!r || !r.ok) {
          fail((r && r.error) || '更新启动失败，请重试', r && r.manualUrl);
        }
      }).catch(function (e) {
        fail('更新启动失败：' + (e && e.message ? e.message : e), info.manualUrl);
      });
    });
  }

  function escapeHtml(s) {
    return String(s || '').replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function check(force) {
    if (checking || installing) return Promise.resolve(null);
    if (!force && !autoEnabled()) return Promise.resolve(null);
    checking = true;
    return window.ledgerPro.updates.check().then(function (info) {
      checking = false;
      if (!info || !info.available) {
        if (force) close();
        return info || null;
      }
      if (!force && dismissedVersion() === info.version) return info;
      show(info);
      return info;
    }).catch(function (e) {
      checking = false;
      if (force) throw e;
      return null;
    });
  }

  window.ledgerProUpdateUI = {
    check: function () { return check(true); },
    show: show,
    close: close,
    isAutoEnabled: autoEnabled,
    setAutoEnabled: setAutoEnabled
  };

  setTimeout(function () { check(false); }, 1200);
  setInterval(function () { check(false); }, 30 * 60 * 1000);
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) setTimeout(function () { check(false); }, 200);
  });
})();
