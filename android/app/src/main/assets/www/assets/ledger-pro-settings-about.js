/* 设置页「关于与更新」：版本号、自动检查更新开关、手动检查更新 */
(function () {
  var AUTO_KEY = 'ledgerpro:auto-update-v1';
  var CARD_ID = 'lp-about-update-card';
  var CSS = [
    '.lp-about-card{position:relative;}',
    '.lp-about-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:8px;}',
    '.lp-about-title{display:flex;align-items:center;gap:8px;font-size:15px;font-weight:700;color:#0f172a;}',
    '.lp-about-title svg{width:18px;height:18px;color:#2563eb;}',
    '.lp-about-version-badge{padding:2px 8px;border-radius:999px;background:#eef4ff;color:#2563eb;font-size:11px;font-weight:700;}',
    '.lp-about-row{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:12px 0;border-top:1px solid rgba(148,163,184,.18);}',
    '.lp-about-row:first-of-type{border-top:0;}',
    '.lp-about-row-main{min-width:0;flex:1 1 auto;}',
    '.lp-about-row-title{font-size:13px;font-weight:600;color:#1e293b;line-height:19px;}',
    '.lp-about-row-sub{margin-top:2px;font-size:11px;line-height:16px;color:#8491a3;}',
    '.lp-about-check{height:30px;padding:0 12px;border:1px solid rgba(37,99,235,.32);border-radius:8px;background:#fff;color:#2563eb;font-size:12px;font-weight:600;white-space:nowrap;cursor:pointer;}',
    '.lp-about-check:hover{background:#eef4ff;}',
    '.lp-about-check:disabled{opacity:.6;cursor:wait;}',
    '.lp-about-switch{position:relative;display:inline-flex;width:42px;height:24px;flex:0 0 auto;cursor:pointer;}',
    '.lp-about-switch input{position:absolute;opacity:0;width:0;height:0;}',
    '.lp-about-slider{position:absolute;inset:0;border-radius:999px;background:#cbd5e1;transition:background .18s;}',
    '.lp-about-slider:before{content:"";position:absolute;left:2px;top:2px;width:20px;height:20px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(15,23,42,.25);transition:transform .18s;}',
    '.lp-about-switch input:checked+.lp-about-slider{background:#2563eb;}',
    '.lp-about-switch input:checked+.lp-about-slider:before{transform:translateX(18px);}',
    '.lp-about-status{margin-top:2px;padding:8px 10px;border-radius:8px;background:#f8fafc;font-size:11px;line-height:17px;color:#64748b;display:none;}',
    '.lp-about-status.show{display:block;}',
    '.lp-about-status.ok{background:#f0fdf4;color:#15803d;}',
    '.lp-about-status.err{background:#fef2f2;color:#b91c1c;}',
    '.lp-about-progress{display:none;height:6px;margin:10px 0 2px;border-radius:999px;background:#e8eef8;overflow:hidden;}',
    '.lp-about-progress.show{display:block;}',
    '.lp-about-progress i{display:block;height:100%;width:0;border-radius:999px;background:linear-gradient(90deg,#3b82f6,#2563eb);transition:width .25s;}',
    '@media(max-width:640px){.lp-about-row{align-items:flex-start;}.lp-about-check{height:28px;padding:0 10px;}}'
  ].join('\n');

  function platformVersion() {
    try { return (window.appNative && window.appNative.version) || ''; } catch (e) { return ''; }
  }

  function autoEnabled() {
    if (window.ledgerProUpdateUI) return window.ledgerProUpdateUI.isAutoEnabled();
    try { return localStorage.getItem(AUTO_KEY) !== '0'; } catch (e) { return true; }
  }

  function setAutoEnabled(on) {
    if (window.ledgerProUpdateUI) {
      window.ledgerProUpdateUI.setAutoEnabled(on);
      return;
    }
    try { localStorage.setItem(AUTO_KEY, on ? '1' : '0'); } catch (e) { /* 忽略 */ }
  }

  function ensureStyle() {
    if (document.getElementById('lp-about-style')) return;
    var s = document.createElement('style');
    s.id = 'lp-about-style';
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  function icon() {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 8v5"/><path d="M12 16.5h.01"/></svg>';
  }

  function setStatus(card, text, kind) {
    var el = card.querySelector('.lp-about-status');
    if (!el) return;
    el.className = 'lp-about-status' + (text ? ' show' : '') + (kind ? ' ' + kind : '');
    el.textContent = text || '';
  }

  function canSelfUpdate() {
    return !!(window.ledgerProAndroidUpdate && window.ledgerPro && window.ledgerPro.apkDownload);
  }

  function buildCard() {
    var card = document.createElement('div');
    card.id = CARD_ID;
    card.className = 'lp-about-card rounded-xl border border-border bg-card p-6';
    card.dataset.accId = 'about-update';
    var hasUpdater = !!(window.ledgerPro && window.ledgerPro.updates && window.ledgerProUpdateUI);
    var selfUpdate = canSelfUpdate();
    var subText = hasUpdater
      ? '桌面端会从 GitHub Releases 获取新版本。'
      : (selfUpdate ? '可直接在应用内下载并覆盖安装，账本数据不受影响。' : 'Android 版通过下载新 APK 覆盖安装更新。');
    card.innerHTML = '<div class="lp-about-head"><div class="lp-about-title">' + icon() +
      '<span>关于与更新</span><span class="lp-about-version-badge">v' + escapeHtml(platformVersion() || '未知') + '</span></div></div>' +
      '<div class="lp-about-row"><div class="lp-about-row-main"><div class="lp-about-row-title">当前版本 v' + escapeHtml(platformVersion() || '未知') + '</div><div class="lp-about-row-sub">' +
      subText + '</div></div>' + ((hasUpdater || selfUpdate) ? '<button type="button" class="lp-about-check">检查更新</button>' : '') + '</div>' +
      (hasUpdater ? '<div class="lp-about-row"><div class="lp-about-row-main"><div class="lp-about-row-title">自动检查更新</div>' +
        '<div class="lp-about-row-sub">启动时及每 30 分钟检查一次；关闭后仅保留手动检查。</div></div>' +
        '<label class="lp-about-switch"><input type="checkbox" class="lp-about-auto"><span class="lp-about-slider"></span></label></div>' : '') +
      '<div class="lp-about-progress"><i></i></div>' +
      '<div class="lp-about-status"></div>';
    var btn = card.querySelector('.lp-about-check');
    if (btn && selfUpdate && !hasUpdater) {
      btn.addEventListener('click', function () { runAndroidCheck(card, btn); });
    } else if (btn) {
      btn.addEventListener('click', function () {
        btn.disabled = true;
        btn.textContent = '正在检查…';
        setStatus(card, '正在连接 GitHub Releases…', '');
        Promise.resolve(window.ledgerProUpdateUI.check()).then(function (info) {
          btn.disabled = false;
          btn.textContent = '检查更新';
          if (!info) {
            setStatus(card, '已是最新版本。', 'ok');
          } else if (info.available) {
            setStatus(card, '发现新版本 v' + info.version + '，已显示更新提示。', 'ok');
          } else if (info.error) {
            setStatus(card, '检查失败：' + info.error, 'err');
          } else {
            setStatus(card, '已是最新版本。', 'ok');
          }
        }).catch(function (e) {
          btn.disabled = false;
          btn.textContent = '检查更新';
          setStatus(card, '检查失败：' + ((e && e.message) || '请检查网络后重试'), 'err');
        });
      });
    }
    var auto = card.querySelector('.lp-about-auto');
    if (auto) {
      auto.checked = autoEnabled();
      auto.addEventListener('change', function () { setAutoEnabled(auto.checked); });
    }
    return card;
  }

  function setProgress(card, percent) {
    var bar = card.querySelector('.lp-about-progress');
    if (!bar) return;
    var p = Math.max(0, Math.min(100, Number(percent) || 0));
    bar.classList.add('show');
    var fill = bar.querySelector('i');
    if (fill) fill.style.width = p + '%';
    if (p >= 100) setTimeout(function () { bar.classList.remove('show'); }, 1200);
  }

  function runAndroidCheck(card, btn) {
    var api = window.ledgerProAndroidUpdate;
    btn.disabled = true;
    btn.textContent = '正在检查…';
    setStatus(card, '正在获取最新版本信息…', '');
    api.check().then(function (info) {
      btn.disabled = false;
      btn.textContent = '检查更新';
      if (!info.available) {
        setStatus(card, '已是最新版本（v' + (info.current || '未知') + '）。', 'ok');
        return;
      }
      var size = info.size ? '，约 ' + api.formatSize(info.size) : '';
      setStatus(card, '发现新版本 v' + info.version + size + '，点「立即更新」开始下载。', 'ok');
      btn.textContent = '立即更新';
      btn.disabled = false;
      btn.onclick = null;
      btn.addEventListener('click', function once() {
        btn.removeEventListener('click', once);
        startAndroidUpdate(card, btn, info);
      });
    }).catch(function (e) {
      btn.disabled = false;
      btn.textContent = '检查更新';
      setStatus(card, '检查失败：' + ((e && e.message) || '请检查网络后重试'), 'err');
    });
  }

  function startAndroidUpdate(card, btn, info) {
    var api = window.ledgerProAndroidUpdate;
    btn.disabled = true;
    btn.textContent = '下载中…';
    api.permission().then(function (p) {
      if (p && p.ok && p.allowed === false) {
        api.openPermission();
        setStatus(card, '请先在本页允许「安装未知应用」，返回后再次点「立即更新」。', 'err');
        btn.disabled = false;
        btn.textContent = '立即更新';
        throw new Error('need-permission');
      }
    }).catch(function (e) {
      if (e && e.message === 'need-permission') throw e;
    }).then(function () {
      return api.downloadAndInstall(info, function (pr) {
        if (pr && pr.total > 0) {
          setProgress(card, Math.round((pr.bytes / pr.total) * 100));
          setStatus(card, '正在下载 ' + Math.round((pr.bytes / pr.total) * 100) + '%（' +
            api.formatSize(pr.bytes) + ' / ' + api.formatSize(pr.total) + '）', '');
        } else {
          setStatus(card, '正在下载 ' + api.formatSize(pr.bytes) + '…', '');
        }
      }, function (url, index, total) {
        if (index > 1) setStatus(card, '第 ' + index + '/' + total + ' 个下载源：' + url, '');
      });
    }).then(function (r) {
      if (r && r.ok) {
        setProgress(card, 100);
        setStatus(card, '下载完成，已调起系统安装界面，按提示覆盖安装即可（数据保留）。', 'ok');
        btn.textContent = '已下载';
        return;
      }
      if (r && r.needPerm) {
        api.openPermission();
        setStatus(card, '请允许「安装未知应用」后再次点「立即更新」。', 'err');
        btn.disabled = false;
        btn.textContent = '立即更新';
        return;
      }
      throw new Error((r && r.error) || '更新失败');
    }).catch(function (e) {
      if (e && e.message === 'need-permission') return;
      setStatus(card, '更新失败：' + ((e && e.message) || '请稍后重试'), 'err');
      btn.disabled = false;
      btn.textContent = '重试更新';
    });
  }

  function escapeHtml(s) {
    return String(s || '').replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function ensureSettingsOpen() {
    try {
      var key = 'ledgerpro:settings-open';
      var list = JSON.parse(localStorage.getItem(key) || '[]');
      if (!Array.isArray(list)) list = [];
      if (list.indexOf('about-update') < 0) {
        list.push('about-update');
        localStorage.setItem(key, JSON.stringify(list));
      }
    } catch (e) { /* 忽略 */ }
  }

  function mount() {
    if (location.pathname !== '/settings') return;
    ensureStyle();
    var existing = document.getElementById(CARD_ID);
    if (existing) {
      var badge = existing.querySelector('.lp-about-version-badge');
      if (badge && platformVersion()) badge.textContent = 'v' + platformVersion();
      var auto = existing.querySelector('.lp-about-auto');
      if (auto && auto.checked !== autoEnabled()) auto.checked = autoEnabled();
      return;
    }
    var main = document.querySelector('main');
    var box = main && main.firstElementChild;
    if (!box) return;
    ensureSettingsOpen();
    box.appendChild(buildCard());
  }

  setInterval(mount, 700);
  mount();
})();
