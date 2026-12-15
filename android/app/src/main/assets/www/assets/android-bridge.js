/* 安卓原生桥：把桌面版页面需要的能力接到 Android 原生实现上 */
(function () {
  'use strict';
  if (!window.AndroidNative) return;

  var DATA_KEY = '__miaoda___global____:__app_pac_all_data_v1';
  var pending = {};
  var seq = 0;

  // 页面里的父窗口通信默认会向 https://miaoda.feishu.cn 发消息（不是 iframe 时只会产生
  // “target origin does not match” 警告）。把父窗口来源设成本地 origin，消除这条无害警告。
  try { sessionStorage.setItem('__parentOrigin', location.origin); } catch (e) {}

  window.__androidResolve = function (id, payload) {
    var cb = pending[id];
    if (!cb) return;
    delete pending[id];
    try { cb(JSON.parse(payload)); } catch (e) { cb({ ok: false, error: '原生返回解析失败' }); }
  };

  function call(method, args) {
    return new Promise(function (resolve) {
      var id = ++seq;
      pending[id] = resolve;
      try { window.AndroidNative.invoke(id, method, JSON.stringify(args || [])); }
      catch (e) { delete pending[id]; resolve({ ok: false, error: '原生调用失败：' + e.message }); }
    });
  }

  var appVersion = '1.1.0';
  try {
    if (window.AndroidNative && typeof window.AndroidNative.getAppVersion === 'function') {
      appVersion = window.AndroidNative.getAppVersion() || appVersion;
    }
  } catch (e) { /* 忽略 */ }

  window.appNative = {
    platform: 'android',
    version: appVersion,
    isOffline: true,
    getStorageSnapshot: function () {
      var out = {};
      try {
        for (var i = 0; i < localStorage.length; i++) {
          var k = localStorage.key(i);
          out[k] = localStorage.getItem(k);
        }
      } catch (e) { /* 忽略 */ }
      return out;
    }
  };

  // ---------- OCR 文本 -> 账单行（与桌面版规则一致的精简版） ----------
  function normalizeOcrText(t) {
    var s = String(t || '');
    s = s.replace(/．/g, '.').replace(/：/g, ':').replace(/，/g, ',');
    for (var i = 0; i < 3; i++) s = s.replace(/([\u4e00-\u9fa5])\s+([\u4e00-\u9fa5])/g, '$1$2');
    s = s.replace(/(\d)\s*一\s*(?=\d)/g, '$1-');
    s = s.replace(/(20\d{2})\s*[-—]\s*(\d{1,2})\s*[-—]\s*(\d{1,2})/g, '$1-$2-$3');
    s = s.replace(/(\d)\s*[-—]\s*(\d{1,2})\s+(\d{1,2})/g, '$1-$2-$3');
    s = s.replace(/(20\d{2}-\d{1,2}-\d{1,2})/g, '\n$1 ');
    s = s.replace(/(?:¥|￥)\s*/g, '\n¥');
    s = s.replace(/[ \t]{2,}/g, ' ');
    return s;
  }

  function parseOcrText(text) {
    var lines = normalizeOcrText(text).split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean);
    var dateRe = /(20\d{2})[-/.年](\d{1,2})[-/.月](\d{1,2})/;
    var moneyRe = /([-+])?\s*(?:¥|￥)?\s*(\d[\d,]*(?:\.\d{1,2})?)/g;
    var rows = [];
    var seen = {};

    function hasChinese(s) { return /[\u4e00-\u9fa5]/.test(s); }
    function money(s) {
      var m, best = null;
      moneyRe.lastIndex = 0;
      while ((m = moneyRe.exec(s))) {
        var v = parseFloat(String(m[2]).replace(/,/g, ''));
        if (!v) continue;
        best = { v: v, dir: m[1] === '+' ? '收入' : '支出' };
      }
      return best;
    }
    function dateOnly(s) {
      var m = s.match(dateRe);
      if (!m) return '';
      return m[1] + '-' + String(m[2]).padStart(2, '0') + '-' + String(m[3]).padStart(2, '0');
    }
    function cleanName(s) {
      return s.replace(dateRe, ' ').replace(/([-+])?\s*(?:¥|￥)?\s*\d[\d,]*(\.\d+)?/g, ' ')
        .replace(/[|·:：]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 30);
    }
    function push(date, name, v, dir) {
      var n = cleanName(name || '');
      if (!hasChinese(n) || !v) return;
      var key = date + '|' + v.toFixed(2) + '|' + n.slice(0, 4);
      if (seen[key]) return;
      seen[key] = 1;
      rows.push({ date: date || '', counterparty: n, product: '', amount: v.toFixed(2), direction: dir || '支出', paymentMethod: '' });
    }

    var i = 0;
    while (i < lines.length) {
      var line = lines[i];
      var d = dateOnly(line);
      if (d) {
        var rest = line.replace(dateRe, ' ');
        var m0 = money(rest);
        if (m0) { push(d, rest, m0.v, m0.dir); i++; continue; }
        var name = '';
        var hit = -1;
        for (var j = i + 1; j < Math.min(lines.length, i + 7); j++) {
          if (dateOnly(lines[j])) break;
          var mj = money(lines[j]);
          if (mj) { hit = j; push(d, name, mj.v, mj.dir); break; }
          if (!name && hasChinese(lines[j]) && !/\d+\.\d{1,2}/.test(lines[j])) name = lines[j];
        }
        if (hit >= 0) { i = hit + 1; continue; }
        i++;
        continue;
      }
      if (hasChinese(line) && !money(line) && lines[i + 1] && !dateOnly(lines[i + 1])) {
        var m1 = money(lines[i + 1]);
        if (m1) { push('', line, m1.v, m1.dir); i += 2; continue; }
      }
      i++;
    }

    // 单据样式（收款方 / 支付时间 / 支付金额分行）解析不出来时，做一次整体兜底
    if (!rows.length) {
      var date = '';
      var best = null;
      var name = '';
      for (var k = 0; k < lines.length; k++) {
        var ln = lines[k];
        if (!date) date = dateOnly(ln);
        if (!name && /收款方|商户|商家|收款单位|店铺名称|店铺/.test(ln)) {
          name = ln.replace(/^.*?(收款方|商户名称|商户|商家名称|商家|收款单位|店铺名称|店铺)/, '').replace(/[:：]/g, ' ').trim();
        }
        if (/余额|优惠|折扣|退款金额/.test(ln)) continue;
        // 日期、时间、单号行里的数字不是金额
        if (dateOnly(ln) || /\d{1,2}:\d{2}/.test(ln) || /订单号|单号|卡号|流水号/.test(ln)) continue;
        var mk = money(ln);
        if (mk && (!best || mk.v > best.v)) best = mk;
      }
      name = name.replace(/支付时间|交易时间|支付方式|创建时间|时间/g, '').trim();
      if (!name) {
        for (var n = 0; n < lines.length; n++) {
          if (/微信|支付宝|支付凭证|账单|支付时间|支付方式|零钱|银行卡|商品说明|订单号/.test(lines[n])) continue;
          if (hasChinese(lines[n]) && !dateOnly(lines[n])) { name = lines[n]; break; }
        }
      }
      if (best && hasChinese(name)) push(date, name, best.v, best.dir);
    }
    return rows;
  }

  // ---------- 让内置的「账单识别 / 语音记账」页面走本机原生能力 ----------
  // 桌面版这两个页面要求用户自己填 AI 接口地址；安卓端改为内置模型，用本地伪协议接管 fetch。
  var AI_CFG_KEY = '__app_ai_api_config__';
  var AI_CFG_KEY_NS = '__miaoda___global____:__app_ai_api_config__';
  try {
    var aiCfg = null;
    try { aiCfg = JSON.parse(localStorage.getItem(AI_CFG_KEY_NS) || localStorage.getItem(AI_CFG_KEY) || '{}') || {}; } catch (e2) { aiCfg = {}; }
    if (!aiCfg.ocrEndpoint) aiCfg.ocrEndpoint = 'android-ocr://native';
    if (!aiCfg.voiceEndpoint) aiCfg.voiceEndpoint = 'android-stt://native';
    var cfgText = JSON.stringify(aiCfg);
    localStorage.setItem(AI_CFG_KEY, cfgText);
    localStorage.setItem(AI_CFG_KEY_NS, cfgText);
  } catch (e) { /* 忽略 */ }

  function blobToBase64(blob) {
    return new Promise(function (resolve, reject) {
      var fr = new FileReader();
      fr.onload = function () { var s = String(fr.result || ''); resolve(s.indexOf(',') >= 0 ? s.split(',')[1] : ''); };
      fr.onerror = function () { reject(fr.error || new Error('读取文件失败')); };
      fr.readAsDataURL(blob);
    });
  }
  function jsonResponse(obj) {
    return new Response(JSON.stringify(obj), { status: 200, headers: { 'Content-Type': 'application/json' } });
  }
  function nativeOcr(body) {
    var files = [];
    try { files = body.getAll('images') || []; } catch (e) { files = []; }
    if (!files.length) return Promise.reject(new Error('没有收到图片'));
    return Promise.all(files.slice(0, 6).map(blobToBase64)).then(function (arr) {
      return call('ocr', [arr.map(function (b) { return { base64: b, type: 'image/jpeg', name: 'bill.jpg' }; })]);
    }).then(function (r) {
      if (!r || !r.ok) throw new Error((r && r.error) || '识别失败');
      var rows = (r.transactions && r.transactions.length) ? r.transactions : parseOcrText(r.text || '');
      return jsonResponse({ transactions: rows, text: r.text || '' });
    });
  }
  function nativeStt(body) {
    var audio = null;
    try { audio = body.get('audio'); } catch (e) { audio = null; }
    if (!audio) return Promise.reject(new Error('没有收到录音'));
    return blobToBase64(audio).then(function (b64) {
      return call('stt', [b64]);
    }).then(function (r) {
      if (!r || !r.ok) throw new Error((r && r.error) || '识别失败');
      return jsonResponse({ text: r.text || '' });
    });
  }
  var rawFetch = window.fetch ? window.fetch.bind(window) : null;
  window.fetch = function (input, init) {
    var url = typeof input === 'string' ? input : ((input && input.url) || '');
    if (init && init.body && window.FormData && init.body instanceof FormData) {
      if (url.indexOf('android-ocr://') === 0) return nativeOcr(init.body);
      if (url.indexOf('android-stt://') === 0) return nativeStt(init.body);
    }
    return rawFetch ? rawFetch(input, init) : Promise.reject(new Error('fetch 不可用'));
  };

  window.ledgerPro = {
    indexHistory: function (key) { return call('indexHistory', [key]); },
    fundNav: function (code) { return call('fundNav', [code]); },
    assetHistory: function (kind, symbol) { return call('assetHistory', [kind, symbol]); },
    metals: function () { return call('metals', []); },
    futures: function () { return call('futures', []); },
    stt: function (b64) { return call('stt', [b64]); },
    micStatus: function () { return call('micStatus', []); },
    recStart: function () { return call('recStart', []); },
    recStop: function () { return call('recStop', []); },
    recCancel: function () { return call('recCancel', []); },
    asrStart: function () { return call('asrStart', []); },
    asrStop: function () { return call('asrStop', []); },
    asrCancel: function () { return call('asrCancel', []); },
    ocr: function (images) {
      return call('ocr', [images]).then(function (r) {
        if (r && r.ok && (!r.transactions || !r.transactions.length)) {
          r.transactions = parseOcrText(r.text || '');
          if (!r.transactions.length && r.text) r.text = r.text;
        }
        return r;
      });
    },
    lanInfo: function () { return Promise.resolve({ ok: false, mode: 'android' }); },
    lanSeed: function () { return Promise.resolve(false); },
    lanPull: function () { return Promise.resolve([]); },
    lanAck: function () { return Promise.resolve(0); },
    bioStatus: function () { return call('bioStatus', []); },
    bioPrompt: function () { return call('bioPrompt', []); },
    notifStatus: function () { return call('notifStatus', []); },
    notifPeek: function () { return call('notifPeek', []); },
    notifClear: function () { return call('notifClear', []); },
    notifOpenSettings: function () { return call('notifOpenSettings', []); },
    overlayStart: function () { return call('overlayStart', []); },
    overlayStop: function () { return call('overlayStop', []); },
    overlayOpenSettings: function () { return call('overlayOpenSettings', []); },
    httpRequest: function (opts) {
      opts = opts || {};
      return call('httpRequest', [opts.method || 'GET', opts.url || '', JSON.stringify(opts.headers || {}), opts.body == null ? '' : String(opts.body)]);
    },
    apkDownload: function (url, fileName) { return call('apkDownload', [url, fileName || 'SmartLedger-latest.apk']); },
    apkProgress: function () { return call('apkProgress', []); },
    apkInstall: function (path) { return call('apkInstall', [path || '']); },
    apkPerm: function () { return call('apkPerm', []); },
    apkPermOpen: function () { return call('apkPermOpen', []); }
  };

  // 跨域 HTTP（坚果云 WebDAV）：走原生 HTTP 栈，绕开 WebView 的跨域限制
  window.__lpNet = {
    available: true,
    request: function (opts) {
      return window.ledgerPro.httpRequest(opts || {}).then(function (r) {
        if (!r || !r.ok) return { ok: false, error: (r && r.error) || '网络请求失败' };
        return { ok: true, status: r.status || 0, body: r.body || '' };
      });
    }
  };

  // 给页面主包用的原生语音入口：主包直接调 getUserMedia 时在鸿蒙 WebView 会报
  // NotReadableError，所以改成原生 AudioRecord 录音，再拿 WAV 走离线 Vosk。
  function b64ToBlob(b64, type) {
    var bin = atob(b64 || '');
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new Blob([bytes], { type: type || 'audio/wav' });
  }
  window.__lpNativeRec = {
    available: !!(window.ledgerPro && typeof window.ledgerPro.recStart === 'function'),
    start: function () { return window.ledgerPro.recStart(); },
    stop: function () { return window.ledgerPro.recStop(); },
    cancel: function () { return window.ledgerPro.recCancel(); },
    wavBlob: function (b64) { return b64ToBlob(b64, 'audio/wav'); }
  };
  window.__lpNativeAsr = {
    available: !!(window.ledgerPro && typeof window.ledgerPro.asrStart === 'function'),
    start: function () { return window.ledgerPro.asrStart(); },
    stop: function () { return window.ledgerPro.asrStop(); },
    cancel: function () { return window.ledgerPro.asrCancel(); }
  };

  // ---------- 导出文件保存到系统下载目录 ----------
  function saveBlobLink(a) {
    var name = a.getAttribute('download') || '智能记账本导出文件';
    fetch(a.href).then(function (r) { return r.blob(); }).then(function (blob) {
      var fr = new FileReader();
      fr.onload = function () {
        var s = String(fr.result);
        var b64 = s.indexOf(',') >= 0 ? s.split(',')[1] : '';
        if (b64) window.AndroidNative.saveFile(name, b64);
      };
      fr.readAsDataURL(blob);
    }).catch(function () { /* 忽略 */ });
  }
  var origClick = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    if (this.download && /^(blob:|data:)/.test(this.href || '')) { saveBlobLink(this); return; }
    return origClick.apply(this, arguments);
  };
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[download]') : null;
    if (!a) return;
    if (!/^(blob:|data:)/.test(a.href || '')) return;
    e.preventDefault();
    e.stopPropagation();
    saveBlobLink(a);
  }, true);

  // ---------- 局域网同步面板 ----------
  var style = document.createElement('style');
  style.textContent = [
    '#lpSyncMask{position:fixed;inset:0;background:rgba(12,22,40,.45);z-index:9999;display:none;align-items:flex-end;justify-content:center;}',
    '#lpSyncMask.on{display:flex;}',
    '#lpSyncCard{width:100%;max-width:560px;background:#fff;border-radius:18px 18px 0 0;padding:18px 16px calc(20px + env(safe-area-inset-bottom));box-sizing:border-box;box-shadow:0 -8px 30px rgba(15,23,42,.18);max-height:92vh;overflow:auto;}',
    '#lpSyncCard h3{margin:0 0 4px;font-size:17px;color:#0f172a;}',
    '#lpSyncCard .sub{font-size:12px;color:#8290a8;margin-bottom:14px;line-height:1.6;}',
    '#lpSyncCard label{display:block;font-size:12px;color:#6b7688;margin:10px 0 5px;}',
    '#lpSyncCard input{width:100%;box-sizing:border-box;border:1px solid #dfe6f1;border-radius:10px;padding:11px 12px;font-size:15px;background:#fbfcff;}',
    '#lpSyncCard .row{display:flex;gap:8px;margin-top:12px;}',
    '#lpSyncCard .row button{flex:1;border:0;border-radius:10px;padding:12px 8px;font-size:14px;font-weight:600;}',
    '#lpSyncCard .primary{background:#2563eb;color:#fff;}',
    '#lpSyncCard .ghost{background:#eef2f9;color:#33507a;}',
    '#lpSyncCard .warn{background:#fff4e5;color:#b26a00;}',
    '#lpSyncCard .danger{background:#fdecec;color:#c53030;}',
    '#lpSyncCard .status{margin-top:12px;font-size:12px;color:#4a5568;background:#f7f9fd;border-radius:10px;padding:10px 12px;line-height:1.7;min-height:18px;}',
    '#lpSyncCard .close{position:absolute;right:14px;top:10px;border:0;background:none;font-size:22px;color:#9aa4b8;}',
    '#lpSyncCard{position:relative;}',
    '#lpSyncFab{position:fixed;right:14px;bottom:calc(92px + env(safe-area-inset-bottom));z-index:9998;width:52px;height:52px;border-radius:50%;background:#0f766e;color:#fff;display:flex;align-items:center;justify-content:center;font-size:24px;line-height:1;box-shadow:0 10px 24px rgba(15,118,110,.35);-webkit-tap-highlight-color:transparent;user-select:none;cursor:pointer;}',
    '#lpSyncFab:active{transform:scale(.94);}',
    '.lp-dock-btn.lp-android-sync{background:#0f766e;}'
  ].join('');
  document.head.appendChild(style);

  function readData() {
    try { return JSON.parse(localStorage.getItem(DATA_KEY) || '{}') || {}; } catch (e) { return {}; }
  }
  function writeData(d) {
    try { localStorage.setItem(DATA_KEY, JSON.stringify(d)); return true; } catch (e) { return false; }
  }
  function peerCfg() {
    try { return JSON.parse(localStorage.getItem('ledgerpro:android-peer') || '{}') || {}; } catch (e) { return {}; }
  }
  function savePeer(host, token) {
    try { localStorage.setItem('ledgerpro:android-peer', JSON.stringify({ host: host, token: token })); } catch (e) { /* 忽略 */ }
  }

  function openSync() {
    var mask = document.getElementById('lpSyncMask');
    if (!mask) {
      mask = document.createElement('div');
      mask.id = 'lpSyncMask';
      mask.innerHTML =
        '<div id="lpSyncCard">' +
        '<button class="close" type="button">×</button>' +
        '<h3>局域网同步</h3>' +
        '<div class="sub">电脑上打开「智能记账本」→ 点右下角「手机同步」，把那里的<b>地址</b>和<b>同步码</b>填到下面。手机和电脑要在同一个 WiFi。</div>' +
        '<label>电脑地址</label><input id="lpSyncHost" placeholder="例如 192.168.1.10:8899" autocapitalize="off" autocorrect="off" />' +
        '<label>同步码</label><input id="lpSyncToken" placeholder="电脑上显示的 6 位数字" inputmode="numeric" maxlength="12" />' +
        '<div class="row"><button class="ghost" id="lpSyncTest">测试连接</button><button class="primary" id="lpSyncSmart">智能同步</button></div>' +
        '<div class="row"><button class="ghost" id="lpSyncPush">只上传手机新增</button><button class="ghost" id="lpSyncMerge">只导入电脑新增</button></div>' +
        '<div class="row"><button class="danger" id="lpSyncOver">覆盖本机（慎用）</button></div>' +
        '<div class="status" id="lpSyncStatus">未连接电脑</div>' +
        '</div>';
      document.body.appendChild(mask);
      mask.addEventListener('click', function (e) { if (e.target === mask) closeSync(); });
      mask.querySelector('.close').addEventListener('click', closeSync);
      bindSyncButtons(mask);
      var cfg = peerCfg();
      if (cfg.host) mask.querySelector('#lpSyncHost').value = cfg.host;
      if (cfg.token) mask.querySelector('#lpSyncToken').value = cfg.token;
    }
    mask.classList.add('on');
  }
  function closeSync() { var m = document.getElementById('lpSyncMask'); if (m) m.classList.remove('on'); }

  function fields(mask) {
    return {
      host: mask.querySelector('#lpSyncHost').value.trim(),
      token: mask.querySelector('#lpSyncToken').value.trim()
    };
  }
  function setStatus(mask, text) { mask.querySelector('#lpSyncStatus').innerHTML = text; }
  function fmtDate(ts) {
    if (!ts) return '';
    var d = new Date(ts);
    return d.toLocaleString('zh-CN', { hour12: false });
  }

  /* ---------- 双端数据比对：条数 / 最新日期 / 各自独有记录 ---------- */
  function ledgerStats(d) {
    var tx = (d && d.transactions) || [];
    var ids = {};
    var latest = '';
    tx.forEach(function (t) {
      if (!t || !t.id) return;
      ids[t.id] = 1;
      var s = String(t.updatedAt || t.createdAt || t.date || '');
      if (s > latest) latest = s;
    });
    return { count: tx.length, ids: ids, latest: latest, accounts: ((d && d.accounts) || []).length };
  }
  function onlyIn(a, b) {
    var out = [];
    ((a && a.transactions) || []).forEach(function (t) {
      if (t && t.id && !b.ids[t.id]) out.push(t);
    });
    return out;
  }
  function newerSide(ls, rs) {
    if (ls.latest === rs.latest) return '两边数据一样新';
    return ls.latest > rs.latest ? '手机端数据更新' : '电脑端数据更新';
  }
  function richerSide(ls, rs) {
    if (ls.count === rs.count) return '两边条数相同';
    return ls.count > rs.count ? '手机端数据更多' : '电脑端数据更多';
  }
  function askConfirm(mask, lines, okText, onOk) {
    var status = mask.querySelector('#lpSyncStatus');
    status.innerHTML = lines.map(function (l) { return '<div>' + l + '</div>'; }).join('') +
      '<div class="row"><button class="ghost" id="lpConfirmNo">取消</button><button class="primary" id="lpConfirmYes">' + (okText || '确认同步') + '</button></div>';
    status.querySelector('#lpConfirmNo').addEventListener('click', function () {
      setStatus(mask, '已取消，两边数据都没有改动');
    });
    status.querySelector('#lpConfirmYes').addEventListener('click', function () {
      status.innerHTML = '正在同步，请稍候…';
      onOk();
    });
  }

  /* 拉取电脑账本并按 id 合并；同一 id 取更新时间较新的版本 */
  async function pullAndMerge(mask) {
    var f = fields(mask);
    var r = await call('lanPull', [f.host, f.token]);
    if (!r || !r.ok) return { ok: false, error: (r && r.error) || '拉取失败' };
    var remote;
    try { remote = JSON.parse(r.data || '{}'); } catch (e) { return { ok: false, error: '电脑账本解析失败' }; }
    var local = readData();
    var ext = (remote.appSettings && remote.appSettings.lpExt) || {};
    var merged;
    if (ext.replaceAll) {
      // 电脑点过「电脑覆盖手机」：以电脑整本为准，手机多出来的记录会被清掉
      merged = remote;
      if (local.privacyPasswordHash && !merged.privacyPasswordHash) merged.privacyPasswordHash = local.privacyPasswordHash;
      if (local.loginPassword && !merged.loginPassword) merged.loginPassword = local.loginPassword;
      if (local.passwordHint && !merged.passwordHint) merged.passwordHint = local.passwordHint;
      if (window.__lpTomb) window.__lpTomb.clear();
    } else {
      merged = mergeLedgers(local, remote);
      // 电脑那边删掉的流水：先认下删除标记，再过滤，避免被手机旧数据并回来
      if (window.__lpTomb && ext.deletedTx) {
        try { window.__lpTomb.add(Object.keys(ext.deletedTx)); } catch (e) { /* 忽略 */ }
      }
      // 删除墓碑：本机删掉的流水不再被电脑旧数据并回来
      var drop = 0;
      if (window.__lpTomb) {
        var tf = window.__lpTomb.filter(merged.transactions || []);
        merged.transactions = tf.list;
        drop = tf.dropped;
      }
      if (!writeData(merged)) return { ok: false, error: '本机空间不足，写入失败' };
      uploadFull(f.host, f.token);
      return { ok: true, remote: remote, local: local, merged: merged, dropped: drop, replaced: false };
    }
    if (!writeData(merged)) return { ok: false, error: '本机空间不足，写入失败' };
    uploadFull(f.host, f.token);
    return { ok: true, remote: remote, local: local, merged: merged, dropped: 0, replaced: true };
  }

  // 把手机整本账本传给电脑，电脑端「以手机为准恢复电脑」时用得上
  function uploadFull(host, token) {
    if (!host || !token) return;
    try {
      var data = localStorage.getItem(DATA_KEY);
      if (!data || data.length < 2) return;
      call('lanUpload', [host, token, data]).catch(function () { /* 忽略 */ });
    } catch (e) { /* 忽略 */ }
  }

  // 合并完不必整页重载：交给应用自己导入（界面立刻刷新，不闪白）；失败才回退重载
  function applyChanges(merged) {
    var applied = merged && window.__lpApplyData ? window.__lpApplyData(merged) : false;
    if (applied) return true;
    setTimeout(function () { if (typeof window.__lpReload === 'function') window.__lpReload(0); else location.reload(); }, 400);
    return false;
  }

  function bindSyncButtons(mask) {
    mask.querySelector('#lpSyncTest').addEventListener('click', async function () {
      var f = fields(mask);
      setStatus(mask, '正在连接 ' + f.host + ' …');
      var r = await call('lanTest', [f.host, f.token]);
      if (!r || !r.ok) { setStatus(mask, '❌ ' + ((r && r.error) || '连接失败')); return; }
      savePeer(f.host, f.token);
      uploadFull(f.host, f.token);
      var ls = ledgerStats(readData());
      setStatus(mask, '✅ 已连接<br>手机端 ' + ls.count + ' 笔流水／' + ls.accounts + ' 个账户，最新 ' + (ls.latest || '—') +
        '<br>电脑端 ' + r.transactions + ' 笔，数据时间 ' + fmtDate(r.updatedAt) +
        '<br>电脑待导入手机记录 ' + r.pendingCount + ' 笔');
    });

    /* 智能同步：先比对两边条数与新旧，只同步新增记录，确认后才写入 */
    mask.querySelector('#lpSyncSmart').addEventListener('click', async function () {
      var f = fields(mask);
      setStatus(mask, '正在比对两边数据…');
      var test = await call('lanTest', [f.host, f.token]);
      if (!test || !test.ok) { setStatus(mask, '❌ ' + ((test && test.error) || '连接失败')); return; }
      var r = await call('lanPull', [f.host, f.token]);
      if (!r || !r.ok) { setStatus(mask, '❌ ' + ((r && r.error) || '拉取电脑账本失败')); return; }
      savePeer(f.host, f.token);
      var remote; try { remote = JSON.parse(r.data || '{}'); } catch (e) { setStatus(mask, '❌ 电脑账本解析失败'); return; }
      var local = readData();
      var ls = ledgerStats(local), rs = ledgerStats(remote);
      var up = onlyIn(local, rs);      // 手机新增
      var down = onlyIn(remote, ls);   // 电脑新增
      var lines = [
        '<b>比对结果</b>',
        '手机端 ' + ls.count + ' 笔（最新 ' + (ls.latest || '—') + '）｜电脑端 ' + rs.count + ' 笔（最新 ' + (rs.latest || '—') + '）',
        richerSide(ls, rs) + '，' + newerSide(ls, rs) + '，同步时以较新且较多的数据为准。',
        up.length ? '本次手机端新增 <b>' + up.length + '</b> 条数据，是否将新数据导入电脑？' : '手机端没有新增数据。',
        down.length ? '本次电脑端新增 <b>' + down.length + '</b> 条数据，确认后一并导入手机。' : '电脑端没有新增数据。'
      ];
      if (!up.length && !down.length) { setStatus(mask, '✅ 两边数据一致（' + ls.count + ' 笔），无需同步'); return; }
      askConfirm(mask, lines, '确认同步', async function () {
        var pushed = 0;
        if (up.length) {
          var pr = await call('lanPush', [f.host, f.token, JSON.stringify(up)]);
          if (!pr || !pr.ok) { setStatus(mask, '❌ 上传新增记录失败：' + ((pr && pr.error) || '未知错误')); return; }
          pushed = pr.added || up.length;
        }
        var res = await pullAndMerge(mask);
        if (!res.ok) { setStatus(mask, '❌ ' + res.error); return; }
        var doneText = '✅ 同步完成：手机向电脑新增 ' + pushed + ' 条，电脑向手机新增 ' + down.length + ' 条' + (res.dropped ? '，按删除记录清理 ' + res.dropped + ' 条' : '');
        setStatus(mask, doneText);
        applyChanges(res.merged);
      });
    });

    /* 只上传手机新增：不动电脑已有记录 */
    mask.querySelector('#lpSyncPush').addEventListener('click', async function () {
      var f = fields(mask);
      setStatus(mask, '正在比对手机新增…');
      var r = await call('lanPull', [f.host, f.token]);
      if (!r || !r.ok) { setStatus(mask, '❌ ' + ((r && r.error) || '拉取电脑账本失败')); return; }
      var remote; try { remote = JSON.parse(r.data || '{}'); } catch (e) { setStatus(mask, '❌ 电脑账本解析失败'); return; }
      var ls = ledgerStats(readData()), rs = ledgerStats(remote);
      var up = onlyIn(readData(), rs);
      if (!up.length) { setStatus(mask, '手机端没有新增记录（手机 ' + ls.count + ' 笔／电脑 ' + rs.count + ' 笔）'); return; }
      askConfirm(mask, [
        '手机端 ' + ls.count + ' 笔｜电脑端 ' + rs.count + ' 笔，' + newerSide(ls, rs),
        '本次手机端新增 <b>' + up.length + '</b> 条数据，是否将新数据导入电脑？'
      ], '导入电脑', async function () {
        var pr = await call('lanPush', [f.host, f.token, JSON.stringify(up)]);
        if (!pr || !pr.ok) { setStatus(mask, '❌ 上传失败：' + ((pr && pr.error) || '未知错误')); return; }
        savePeer(f.host, f.token);
        setStatus(mask, '✅ 已导入电脑 ' + (pr.added || up.length) + ' 笔新增记录（电脑原有数据未改动）<br>到电脑上点「同步手机记录」即可合入账本。');
      });
    });

    /* 只导入电脑新增：本机已有记录保留 */
    mask.querySelector('#lpSyncMerge').addEventListener('click', async function () {
      var f = fields(mask);
      setStatus(mask, '正在比对电脑新增…');
      var r = await call('lanPull', [f.host, f.token]);
      if (!r || !r.ok) { setStatus(mask, '❌ ' + ((r && r.error) || '拉取失败')); return; }
      var remote; try { remote = JSON.parse(r.data || '{}'); } catch (e) { setStatus(mask, '❌ 电脑账本解析失败'); return; }
      var local = readData();
      var ls = ledgerStats(local), rs = ledgerStats(remote);
      var down = onlyIn(remote, ls);
      if (!down.length) { setStatus(mask, '电脑端没有新增记录（手机 ' + ls.count + ' 笔／电脑 ' + rs.count + ' 笔）'); return; }
      askConfirm(mask, [
        '手机端 ' + ls.count + ' 笔｜电脑端 ' + rs.count + ' 笔，' + newerSide(ls, rs),
        '本次电脑端新增 <b>' + down.length + '</b> 条数据，是否将新数据导入手机？'
      ], '导入手机', async function () {
        var res = await pullAndMerge(mask);
        if (!res.ok) { setStatus(mask, '❌ ' + res.error); return; }
        savePeer(f.host, f.token);
        setStatus(mask, '✅ 已导入电脑新增 ' + down.length + ' 笔，手机原有记录保留' + (res.dropped ? '，按删除记录清理 ' + res.dropped + ' 条' : ''));
        applyChanges(res.merged);
      });
    });

    mask.querySelector('#lpSyncOver').addEventListener('click', async function () {
      var btn = mask.querySelector('#lpSyncOver');
      if (!btn.dataset.armed) {
        btn.dataset.armed = '1';
        btn.textContent = '再点一次确认覆盖';
        setTimeout(function () { btn.dataset.armed = ''; btn.textContent = '覆盖本机（慎用）'; }, 4000);
        return;
      }
      btn.dataset.armed = '';
      btn.textContent = '覆盖本机（慎用）';
      var f = fields(mask);
      setStatus(mask, '正在拉取电脑账本…');
      var r = await call('lanPull', [f.host, f.token]);
      if (!r || !r.ok) { setStatus(mask, '❌ ' + ((r && r.error) || '拉取失败')); return; }
      savePeer(f.host, f.token);
      var overData;
      try { overData = JSON.parse(r.data || '{}'); } catch (e) { setStatus(mask, '❌ 电脑账本解析失败'); return; }
      var overApplied = window.__lpApplyData ? window.__lpApplyData(overData) : false;
      if (!overApplied && !writeData(overData)) { setStatus(mask, '❌ 写入失败'); return; }
      setStatus(mask, '✅ 已用电脑账本覆盖本机');
      if (!overApplied) applyChanges(null);
    });
  }

  function mergeLedgers(local, remote) {
    var out = JSON.parse(JSON.stringify(remote || {}));
    function stamp(x) {
      if (!x) return '';
      return String(x.updatedAt || x.modifiedAt || x.createdAt || x.date || '');
    }
    function mergeList(key) {
      var remoteList = out[key] || [];
      var idx = {};
      remoteList.forEach(function (r, i) { if (r && r.id) idx[r.id] = i; });
      (local[key] || []).forEach(function (l) {
        if (!l || !l.id) return;
        var at = idx[l.id];
        if (at === undefined) {
          remoteList.push(l);
          idx[l.id] = remoteList.length - 1;
          return;
        }
        var r = remoteList[at];
        if (!r || stamp(l) > stamp(r)) remoteList[at] = l;
      });
      out[key] = remoteList;
    }
    mergeList('transactions');
    mergeList('accounts');
    mergeList('categories');
    ['budgets', 'about', 'settings'].forEach(function (k) {
      if (out[k] == null && local[k] != null) out[k] = local[k];
    });
    out.updatedAt = out.updatedAt || local.updatedAt;
    return out;
  }

  // ---------- 手机端入口：隐藏桌面浮动工具条，改在右下角放一个「同步」小圆钮 ----------
  function patchDock() {
    if (!document.body) return;
    var dock = document.querySelector('.lp-dock');
    if (dock && dock.style.display !== 'none') dock.style.display = 'none';
    if (document.getElementById('lpSyncFab')) return;
    var fab = document.createElement('div');
    fab.id = 'lpSyncFab';
    fab.title = '局域网同步';
    fab.innerHTML = '⇄';
    fab.addEventListener('click', openSync);
    document.body.appendChild(fab);
  }
  window.__lpOpenSync = openSync;
  setInterval(patchDock, 1200);
  patchDock();
})();

/* 同步圆钮兜底：即使原生桥初始化顺序变化，也保证按钮始终在右下角 */
(function () {
  function ensureSyncFab() {
    if (!document.body) return;
    var dock = document.querySelector('.lp-dock');
    if (dock) dock.style.display = 'none';
    if (document.getElementById('lpSyncFab')) return;
    var fab = document.createElement('div');
    fab.id = 'lpSyncFab';
    fab.title = '局域网同步';
    fab.innerHTML = '⇄';
    fab.addEventListener('click', function () {
      if (typeof window.__lpOpenSync === 'function') window.__lpOpenSync();
      else if (window.ledgerPro && typeof window.ledgerPro.lanOnline === 'function') window.ledgerPro.lanOnline();
    });
    document.body.appendChild(fab);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ensureSyncFab);
  ensureSyncFab();
  setInterval(ensureSyncFab, 1500);
})();
