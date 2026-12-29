/* 账户管理 1.1.9：指标卡一行显隐、账户卡紧凑三按钮、折叠三角归组尾 */
(function () {
  var EYE_OFF = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3l18 18"/><path d="M10.6 5.2A10.7 10.7 0 0 1 12 5c6.5 0 10 7 10 7a18.4 18.4 0 0 1-3.2 4.2"/><path d="M6.1 6.1C3.2 8 2 12 2 12s3.5 7 10 7a10 10 0 0 0 4.1-.9"/><circle cx="12" cy="12" r="2.6"/></svg>';
  var EYE_ON = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="2.6"/></svg>';
  var METRIC_KEY = 'ledgerpro:metric-hidden-v1';
  var APP_DATA_KEY = '__miaoda___global____:__app_pac_all_data_v1';
  var APP_DATA_SUFFIX = '__app_pac_all_data_v1';
  var METRICS = [
    { key: 'assets', label: '总资产' },
    { key: 'liabilities', label: '总负债' },
    { key: 'net', label: '净资产' },
    { key: 'todo', label: '待办提醒' }
  ];
  var CSS = [
    /* 顶部四个指标卡一行 */
    '.lp-metric-grid{display:flex!important;gap:10px!important;align-items:stretch!important;}',
    '.lp-metric-grid>.lp-metric-cell{flex:1 1 0!important;min-width:0!important;grid-column:auto!important;}',
    '.lp-metric-cell>.rounded-xl{height:100%!important;}',
    '.lp-metric-cell .absolute.top-2.right-2{display:none!important;}',
    '.lp-metric-cell .p-6{padding:10px 14px!important;}',
    '.lp-metric-cell .pb-3{padding-bottom:0!important;}',
    '.lp-metric-cell .pt-0{padding-top:0!important;padding-bottom:8px!important;}',
    '.lp-metric-cell .text-sm{font-size:12px!important;}',
    '.lp-metric-cell .text-3xl,.lp-metric-cell .text-2xl{font-size:21px!important;line-height:26px!important;}',
    '.lp-metric-cell-hidden{display:none!important;}',
    '.lp-metric-todo .py-6{padding:0!important;}',
    '.lp-metric-todo svg.lucide-calendar{display:none!important;}',
    '.lp-metric-eye{position:absolute;top:6px;right:6px;z-index:5;display:flex;align-items:center;justify-content:center;gap:3px;min-width:22px;height:20px;padding:0 5px;border:1px solid rgba(148,163,184,.28);border-radius:10px;background:rgba(255,255,255,.94);color:#7b8798;font-size:10px;line-height:18px;white-space:nowrap;cursor:pointer;box-shadow:0 1px 2px rgba(15,23,42,.05);-webkit-tap-highlight-color:transparent;}',
    '.lp-metric-eye span{font-size:10px;}',
    '.lp-metric-eye:hover{background:#eef4ff;color:#2563eb;border-color:rgba(37,99,235,.3);}',
    '.lp-metric-restore{display:inline-flex;align-items:center;gap:4px;height:28px;padding:0 9px;border:1px solid rgba(148,163,184,.35);border-radius:999px;background:rgba(255,255,255,.82);color:#64748b;font-size:12px;cursor:pointer;}',
    '.lp-metric-restore:hover{background:#eef4ff;color:#2563eb;}',
    /* 账户卡片可见高度压到约一半，4 列排布 */
    // 结构选择器兜底：React 重渲染出新的 grid 节点、JS 加的类还没补上时，
    // 也能直接锁定 4 列，避免卡片先变宽再变回来
    '.lp-account-grid{grid-template-columns:repeat(4,minmax(0,1fr))!important;gap:8px!important;}',
    '.grid:has(>.lp-account-card){grid-template-columns:repeat(4,minmax(0,1fr))!important;gap:8px!important;}',
    '.lp-account-grid.max-h-0{display:none!important;}',
    '.lp-account-card{position:relative!important;padding:0!important;border-radius:10px!important;}',
    '.lp-account-card>.p-6{padding:9px 11px!important;}',
    '.lp-account-card .flex.items-start.justify-between{padding-right:64px!important;min-height:38px!important;align-items:center!important;}',
    '.lp-account-card .rounded-lg.shrink-0{width:31px!important;height:31px!important;}',
    '.lp-account-card .rounded-lg.shrink-0 svg{width:18px!important;height:18px!important;}',
    '.lp-account-card .text-sm.font-semibold{font-size:12px!important;line-height:16px!important;}',
    '.lp-account-card .text-lg{font-size:15px!important;line-height:18px!important;}',
    '.lp-account-card .text-xs{font-size:10px!important;line-height:13px!important;}',
    '.lp-account-card .text-right>.text-xs{display:none!important;}',
    '.lp-account-card .lp-acct-meta{display:none!important;}',
    '.lp-account-card .lp-acct-footer{margin-top:5px!important;padding-top:2px!important;border-top:0!important;min-height:20px!important;}',
    '.lp-account-card .lp-acct-actions{gap:1px!important;flex-wrap:nowrap!important;}',
    '.lp-account-card .lp-acct-actions button{height:20px!important;padding:0 5px!important;font-size:10px!important;}',
    '.lp-original-action{display:none!important;}',
    '.lp-winctl{position:absolute;top:5px;right:5px;z-index:6;display:flex;align-items:center;gap:2px;padding:1px;border-radius:8px;background:rgba(255,255,255,.72);}',
    '.lp-winctl-btn{display:flex;align-items:center;justify-content:center;width:20px;height:20px;padding:0;border:0;border-radius:5px;background:transparent;color:#8a94a3;font-family:Segoe UI,Arial,sans-serif;font-size:13px;line-height:1;cursor:pointer;}',
    '.lp-winctl-btn:hover{background:#eef2f7;color:#334155;}',
    '.lp-winctl-btn.lp-win-del:hover{background:#fee2e2;color:#dc2626;}',
    '.lp-winctl-btn svg{width:12px!important;height:12px!important;}',
    '.lp-collapsed-card{display:none!important;}',
    '.lp-account-card[data-lp-folded="1"]{display:none!important;}',
    '.lp-own-fold-strip{display:flex;align-items:center;gap:8px;width:100%;grid-column:1/-1!important;order:-1!important;height:36px;padding:0 12px;border:1px dashed rgba(100,125,135,.55);border-radius:8px;background:rgba(255,255,255,.62);color:#52676f;text-align:left;cursor:pointer;font-size:12px;line-height:34px;}',
    '.lp-own-fold-strip b{font-weight:700;color:#2563eb;}',
    '.lp-own-fold-strip .lp-ofs-expand{margin-left:auto;flex:0 0 auto;font-size:11px;font-weight:600;color:#2563eb;}',
    '.lp-fold-item-hidden{display:none!important;}',
    '.lp-fold-strip-card{grid-column:1/-1!important;order:-1!important;justify-self:stretch!important;width:100%!important;margin:0 0 4px!important;}',
    '.lp-fold-strip-row td{padding:0!important;border:0!important;background:transparent!important;}',
    '.lp-fold-strip{display:flex;align-items:center;gap:8px;width:100%;height:38px;padding:0 12px;border:1px dashed rgba(100,125,135,.55);border-radius:8px;background:rgba(255,255,255,.6);color:#52676f;text-align:left;cursor:pointer;box-shadow:none;}',
    '.lp-fold-strip:hover{background:rgba(255,255,255,.82);border-color:rgba(37,99,235,.42);}',
    '.lp-group-fold{display:flex;align-items:center;gap:8px;width:100%;height:38px;margin:2px 0 4px;padding:0 12px;border:1px dashed rgba(100,125,135,.55);border-radius:8px;background:rgba(255,255,255,.6);color:#52676f;text-align:left;cursor:pointer;box-shadow:none;font-size:12px;}',
    '.lp-group-fold:hover{background:rgba(255,255,255,.82);border-color:rgba(37,99,235,.42);}',
    '.lp-group-fold-name{flex:0 0 auto;font-weight:700;color:#40555e;}',
    '.lp-group-fold-names{flex:1 1 auto;min-width:0;font-size:11px;color:#64748b;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
    '.lp-group-fold-action{flex:0 0 auto;font-size:11px;font-weight:600;color:#2563eb;}',
    '.lp-fold-strip-icon{display:flex;align-items:center;justify-content:center;flex:0 0 auto;width:22px;height:22px;border-radius:50%;border:1px solid rgba(148,163,184,.48);background:rgba(255,255,255,.9);color:#475569;font-size:12px;line-height:1;}',
    '.lp-fold-strip-title{flex:0 0 auto;font-size:12px;font-weight:700;color:#40555e;line-height:16px;white-space:nowrap;}',
    '.lp-fold-strip-count{color:#2563eb;}',
    '.lp-fold-strip-names{flex:1 1 auto;min-width:0;font-size:11px;color:#64748b;line-height:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
    '.lp-fold-strip-action{flex:0 0 auto;font-size:11px;font-weight:600;color:#475569;white-space:nowrap;}',
    '.lp-fold-chip{display:inline-flex;align-items:center;justify-content:center;flex:0 0 auto;height:20px;margin-left:2px;padding:0 7px;border:1px solid rgba(37,99,235,.16);border-radius:999px;background:rgba(37,99,235,.08);color:#2563eb;font-size:10px;font-weight:600;line-height:18px;white-space:nowrap;cursor:pointer;vertical-align:middle;}',
    '.lp-fold-chip b{font-weight:700;margin-left:1px;}',
    '.lp-fold-chip:hover{background:rgba(37,99,235,.14);border-color:rgba(37,99,235,.28);}',
    '.lp-account-mobile .lp-account-card .flex.items-start.justify-between{flex-wrap:wrap!important;padding-right:0!important;align-items:flex-start!important;}',
    '.lp-account-mobile .lp-account-card .flex.items-start.justify-between>.flex.items-center{flex:1 1 100%!important;min-width:0!important;padding-right:64px!important;}',
    '.lp-account-mobile .lp-account-card .flex.items-start.justify-between>.text-right{flex:0 0 100%!important;width:100%!important;text-align:left!important;margin-top:2px!important;}',
    '.lp-account-mobile table.lp-account-list{table-layout:auto!important;min-width:0!important;}',
    '.lp-account-mobile table.lp-account-list th:nth-child(4),.lp-account-mobile table.lp-account-list td:nth-child(4),.lp-account-mobile table.lp-account-list th:nth-child(5),.lp-account-mobile table.lp-account-list td:nth-child(5){display:none!important;}',
    '.lp-account-mobile table.lp-account-list th:last-child,.lp-account-mobile table.lp-account-list td:last-child:not([colspan]){position:static!important;width:100px!important;min-width:96px!important;max-width:100px!important;white-space:normal!important;padding:5px!important;background:transparent!important;box-shadow:none!important;}',
    '.lp-account-mobile table.lp-account-list td:last-child:not([colspan])>div{display:flex!important;flex-wrap:wrap!important;justify-content:flex-end!important;gap:2px!important;}',
    '.lp-account-mobile table.lp-account-list td:last-child:not([colspan]) button{width:22px!important;height:22px!important;min-width:22px!important;padding:0!important;}',
    '.lp-account-mobile table.lp-account-list td:last-child:not([colspan]) button svg{width:12px!important;height:12px!important;}',
    '.lp-amount-toggle{position:absolute;top:28px;right:7px;z-index:7;display:flex;align-items:center;justify-content:center;height:16px;padding:0 5px;border:1px solid rgba(37,99,235,.3);border-radius:4px;background:rgba(255,255,255,.95);color:#2563eb;font-size:10px;line-height:14px;cursor:pointer;}',
    '.lp-amount-toggle:hover{background:#eef4ff;}',
    '@media(max-width:1100px){.lp-account-grid{grid-template-columns:repeat(3,minmax(0,1fr))!important;}}',
    '@media(max-width:1100px){.grid:has(>.lp-account-card){grid-template-columns:repeat(3,minmax(0,1fr))!important;}}',
    '@media(max-width:760px){.lp-metric-grid{display:grid!important;grid-template-columns:1fr 1fr!important;}.lp-account-grid{grid-template-columns:repeat(2,minmax(0,1fr))!important;}.grid:has(>.lp-account-card){grid-template-columns:repeat(2,minmax(0,1fr))!important;}}',
    '@media(max-width:640px){.lp-account-grid{grid-template-columns:1fr!important;}}',
    '@media(max-width:640px){.grid:has(>.lp-account-card){grid-template-columns:1fr!important;}}'
  ].join('\n');

  function ensureStyle() {
    if (document.getElementById('lp-account-ui-style')) return;
    var s = document.createElement('style');
    s.id = 'lp-account-ui-style';
    s.textContent = CSS;
    document.head.appendChild(s);
  }
  function readHidden() {
    try { var a = JSON.parse(localStorage.getItem(METRIC_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; }
  }
  function writeHidden(a) {
    try { localStorage.setItem(METRIC_KEY, JSON.stringify(a)); } catch (e) {}
  }
  function appDataKey() {
    try {
      if (localStorage.getItem(APP_DATA_KEY) !== null) return APP_DATA_KEY;
      var keys = Object.keys(localStorage);
      for (var i = 0; i < keys.length; i++) if (keys[i].slice(-APP_DATA_SUFFIX.length) === APP_DATA_SUFFIX) return keys[i];
    } catch (e) {}
    return APP_DATA_KEY;
  }
  function readAppData() {
    try { return JSON.parse(localStorage.getItem(appDataKey()) || '{}') || {}; } catch (e) { return {}; }
  }
  function writeAppData(d) {
    try { localStorage.setItem(appDataKey(), JSON.stringify(d)); return true; } catch (e) { return false; }
  }
  function cardAccountName(card) {
    var n = card.querySelector('.font-semibold.text-foreground.truncate,.font-semibold.truncate,.min-w-0 .font-semibold');
    return n ? (n.innerText || '').trim() : '';
  }
  function cardAmountMasked(card) {
    var val = card.querySelector('.text-right > .text-lg,.text-lg.font-bold');
    if (val) return (val.innerText || '').replace(/\s+/g, '').indexOf('****') >= 0;
    return (card.innerText || '').indexOf('****') >= 0;
  }
  // 「解锁查看」在 App 里是会话级解锁：React 把 id 记在内存里的已解锁集合，
  // 数据层 accounts[].isHidden 表示「加过锁」。
  // 侧车脚本读不到 React 内存，所以按卡片按钮标题（重新加锁＝已解锁、
  // 解锁查看＝仍遮着）维护一张解锁表，给 ledger-pro-networth.js 判看板顶部打不打码。
  // 用 localStorage 持久化：关闭软件时的状态决定下次打开的状态（用户明确要求）。
  var UNLOCK_KEY = 'ledgerpro:unlock-v1';
  var VISIBLE_KEY = 'ledgerpro:acct-visible-v1';
  function readUnlock() {
    try {
      var raw = localStorage.getItem(VISIBLE_KEY);
      if (raw === null) {
        raw = sessionStorage.getItem(UNLOCK_KEY) || '{}';
        try { localStorage.setItem(VISIBLE_KEY, raw); } catch (e0) {}
      }
      var o = JSON.parse(raw || '{}');
      return (o && typeof o === 'object') ? o : {};
    } catch (e) { return {}; }
  }
  function writeUnlock(o) {
    try { localStorage.setItem(VISIBLE_KEY, JSON.stringify(o)); } catch (e) {}
  }
  function accountIdByName(name) {
    var d = readAppData();
    var list = (d && d.accounts) || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i] && (list[i].name || '').trim() === name) return list[i].id;
    }
    return '';
  }
  function hostName(host) {
    if (!host) return '';
    var n = cardAccountName(host);
    if (n) return n;
    n = host.querySelector('.font-semibold.truncate,.font-medium.truncate,.font-semibold,.font-medium,.truncate');
    return n ? (n.innerText || '').trim() : '';
  }
  function syncUnlockState() {
    if (location.pathname !== '/accounts') return;
    var btns = [].slice.call(document.querySelectorAll('button[title="解锁查看"],button[title="重新加锁"],button[title="隐藏账户"]'));
    if (!btns.length) return;
    var map = readUnlock(), changed = false;
    btns.forEach(function (b) {
      /* 只认 App 自己的那颗操作按钮。我们自己注入的
         「显示账户 / 隐藏账户」小按钮标题也叫隐藏账户，误算进去会把解锁表删掉。 */
      if (b.classList && (b.classList.contains('lp-winctl-btn') || b.classList.contains('lp-amount-toggle'))) return;
      if (b.closest && b.closest('.lp-winctl')) return;
      var host = b.closest ? (b.closest('.lp-account-card') || b.closest('tr') || b.closest('li')) : null;
      if (!host) return;
      var name = hostName(host);
      if (!name) return;
      var id = accountIdByName(name);
      if (!id) return;
      if (b.title === '重新加锁') { if (!map[id]) { map[id] = 1; changed = true; } }
      /* 只增不减：解锁表记录的是「用户亲手解开的账户」，何时删由点击
         「重新加锁 / 隐藏账户」决定。这里若按按钮标题反删，刚解锁的账户会因为
         卡片还停在 ****（React 要下一次渲染才露金额）被立刻删掉，等于白记。 */
    });
    if (changed) writeUnlock(map);
  }
  // 旧版这里会把「卡片露着金额」反推写成 accounts[].isHidden=false 落盘。
  // 那个写入会和 React 的内存状态来回打架（存了又被打回 true），
  // 表现就是卡片金额/「隐藏金额」小标签一直闪。改成只维护会话解锁表，
  // 真正的「开机还原」交给同步脚本 ledger-pro-account-boot.js（在 App 读数据之前改数据层）。
  function syncAccountVisibility() { syncUnlockState(); }
  function metricGrid() {
    var leaf = [].slice.call(document.querySelectorAll('*')).find(function (e) { return e.children.length === 0 && e.textContent.trim() === '总资产'; });
    return leaf ? leaf.closest('.grid.grid-cols-12') : null;
  }
  function metricCardKey(cell) {
    var t = (cell.innerText || '').trim();
    var m = METRICS.find(function (x) { return t.indexOf(x.label) === 0; });
    return m ? m.key : '';
  }
  // 与数据看板保持一致：只要有一个账户处于「隐藏金额/未解锁」状态，
  // 账户页顶部三项汇总也显示 ****，避免同一页面上下金额口径矛盾。
  function accountAmountLocked() {
    var nodes = document.querySelectorAll('.lp-account-card,button[title="点击展开"],button[title="展开账户"],tr');
    for (var i = 0; i < nodes.length; i++) {
      if ((nodes[i].textContent || '').indexOf('****') >= 0) return true;
    }
    return false;
  }
  /* 顶部三项汇总（总资产/总负债/净资产）的星号完全交给 ledger-pro-networth.js：
     它用「属性 + CSS 伪元素」绘制，React 重渲染不会把星号清掉。
     这里如果也去写 textContent，两边会互相覆盖 —— 星号与真值交替（闪烁），
     更严重的是本函数写出的 **** 又被 networth 读成「用户在隐藏」，
     于是账户全部显示金额、顶部却永远锁成星号。所以这里不再动文字。 */
  function maskMetricValue(cell, locked) { }
  function refreshMetricCells() {
    var grid = metricGrid();
    if (!grid) return;
    var hidden = readHidden();
    var locked = accountAmountLocked();
    var cells = [].slice.call(grid.children);
    var found = 0;
    cells.forEach(function (cell) {
      var key = metricCardKey(cell);
      if (!key) return;
      found++;
      cell.classList.add('lp-metric-cell', 'lp-metric-' + key);
      cell.classList.toggle('lp-metric-cell-hidden', hidden.indexOf(key) >= 0);
      if (key === 'assets' || key === 'liabilities' || key === 'net') maskMetricValue(cell, locked);
      var card = cell.firstElementChild;
      if (card && !card.querySelector('.lp-metric-eye')) {
        var eye = document.createElement('button');
        eye.type = 'button';
        eye.className = 'lp-metric-eye';
        eye.title = '隐藏指标卡';
        eye.setAttribute('aria-label', eye.title);
        eye.innerHTML = EYE_OFF + '<span>隐藏</span>';
        eye.addEventListener('mousedown', function (e) { e.stopPropagation(); });
        eye.addEventListener('click', function (e) {
          e.preventDefault(); e.stopPropagation();
          var arr = readHidden();
          if (arr.indexOf(key) < 0) arr.push(key);
          writeHidden(arr);
          refreshMetricCells();
        });
        card.appendChild(eye);
      }
    });
    if (found) grid.classList.add('lp-metric-grid');
    var restore = document.querySelector('.lp-metric-restore');
    if (!restore) {
      var h1 = [].slice.call(document.querySelectorAll('h1')).find(function (h) { return h.textContent.trim() === '账户管理'; });
      var header = h1 && h1.parentElement && h1.parentElement.parentElement;
      var actions = header && header.lastElementChild;
      if (actions) {
        restore = document.createElement('button');
        restore.type = 'button';
        restore.className = 'lp-metric-restore';
        restore.innerHTML = EYE_ON + '<span></span>';
        restore.addEventListener('click', function () {
          writeHidden([]);
          refreshMetricCells();
        });
        actions.insertBefore(restore, actions.firstChild);
      }
    }
    if (restore) {
      var n = hidden.filter(function (k) { return METRICS.some(function (m) { return m.key === k; }); }).length;
      restore.style.display = n ? 'inline-flex' : 'none';
      restore.lastElementChild.textContent = '显示已隐藏指标 ' + n;
    }
  }
  function mark(node, cls) { if (node) node.classList.add(cls); }
  /* 判是不是我们自己往卡片上加的按钮（右上角 −/眼睛/× 或「显示金额」小标签） */
  function isOwnControl(node) {
    if (!node || !node.classList) return false;
    if (node.classList.contains('lp-winctl-btn') || node.classList.contains('lp-amount-toggle')) return true;
    return !!(node.closest && (node.closest('.lp-winctl') || node.closest('.lp-amount-toggle')));
  }
  function findDelete(card) {
    return [].slice.call(card.querySelectorAll('button')).find(function (b) { return b.textContent.trim() === '删除'; });
  }
  function liveHideSource(card) {
    var list = [].slice.call(card.querySelectorAll('button[title="解锁查看"],button[title="重新加锁"],button[title="隐藏账户"]'));
    return list.filter(function (b) { return !isOwnControl(b); })[0] || null;
  }
  /* 小标签「显示金额 / 隐藏金额」：必须复用同一个节点。
     以前每次 mount（500ms 一次）都 remove + 新建，节点被反复替换，
     用户看到的就是这个标签一直在闪。现在只改文案。 */
  function ensureAmountToggle(card) {
    var lockSrc = card.querySelector('button[title="解锁查看"]');
    var relockSrc = card.querySelector('button[title="重新加锁"]');
    var old = card.querySelector('.lp-amount-toggle');
    if (!lockSrc && !relockSrc) {
      if (old) old.remove();
      return;
    }
    var label = lockSrc ? '显示金额' : '隐藏金额';
    if (old) {
      if (old.textContent !== label) old.textContent = label;
      if (old.title !== label) old.title = label;
      if (old.parentNode !== card) card.appendChild(old);
      return;
    }
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'lp-amount-toggle';
    btn.textContent = label;
    btn.title = label;
    btn.addEventListener('mousedown', function (e) { e.stopPropagation(); });
    btn.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      // 每次点击都重新取当前那颗按钮：解锁后标题会从「解锁查看」变成「重新加锁」
      var src = card.querySelector('button[title="解锁查看"]') || card.querySelector('button[title="重新加锁"]');
      if (src) src.click();
      setTimeout(mount, 250);
      setTimeout(syncAccountVisibility, 1200);
    });
    card.appendChild(btn);
  }
  function ensureWindowControls(card) {
    var foldSrc = [].slice.call(card.querySelectorAll('button[title="折叠账户"]')).filter(function (b) { return !isOwnControl(b); })[0];
    if (!foldSrc) return;
    card.classList.add('lp-account-card');
    var grid = card.closest('.grid');
    if (grid) grid.classList.add('lp-account-grid');

    /* 只隐藏 React 自带的三颗按钮：必须跳过我们自己挂在卡片右上角的那排小按钮
       （它们的 title 同样是「折叠账户 / 隐藏账户」，1.2.40 就是被这里顺带打上
       lp-original-action 才一起藏掉的，结果卡上只剩「×」）。 */
    [].slice.call(card.querySelectorAll('button[title="折叠账户"],button[title="隐藏账户"],button[title="解锁查看"],button[title="重新加锁"]')).forEach(function (b) {
      if (!isOwnControl(b)) mark(b, 'lp-original-action');
    });
    [].slice.call(card.querySelectorAll('.lp-winctl-btn.lp-original-action,.lp-amount-toggle.lp-original-action')).forEach(function (b) {
      b.classList.remove('lp-original-action');
    });
    var delSrc = findDelete(card);
    mark(delSrc, 'lp-original-action');

    var footer = foldSrc.parentElement && foldSrc.parentElement.parentElement;
    if (footer && footer.querySelector('button')) {
      mark(footer, 'lp-acct-footer');
      var first = footer.firstElementChild;
      if (first && first !== footer.lastElementChild) mark(first, 'lp-acct-meta');
      if (footer.lastElementChild && footer.lastElementChild !== first) mark(footer.lastElementChild, 'lp-acct-actions');
    }

    ensureAmountToggle(card);

    /* 卡片右上角三个小按钮同样复用节点：原来每次 mount 都 win.innerHTML='' 重建，
       500ms 一次的重建会让图标/标题跟着闪。现在只在缺失时补建，其余只更新状态。 */
    var win = card.querySelector('.lp-winctl');
    if (!win) {
      win = document.createElement('div');
      win.className = 'lp-winctl';
      card.appendChild(win);
    }
    var lockSrc = card.querySelector('button[title="解锁查看"]');

    var bFold = win.querySelector('.lp-win-fold');
    if (!bFold) {
      bFold = document.createElement('button');
      bFold.type = 'button'; bFold.className = 'lp-winctl-btn lp-win-fold'; bFold.title = '折叠账户'; bFold.textContent = '−';
      bFold.addEventListener('mousedown', function (e) { e.stopPropagation(); });
      bFold.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        /* React 的折叠按钮点了无效（见 applyFold 段注释），改由侧车自己维护折叠 */
        toggleFold(card);
        setTimeout(mount, 60);
      });
    }

    var bHide = win.querySelector('.lp-win-hide');
    if (!bHide) {
      bHide = document.createElement('button');
      bHide.type = 'button'; bHide.className = 'lp-winctl-btn lp-win-hide';
      bHide.addEventListener('mousedown', function (e) { e.stopPropagation(); });
      bHide.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        var src = liveHideSource(card);
        if (src) src.click();
        setTimeout(mount, 220);
        setTimeout(syncAccountVisibility, 900);
      });
    }
    var hideTitle = lockSrc ? '显示账户' : '隐藏账户';
    if (bHide.title !== hideTitle) { bHide.title = hideTitle; bHide.setAttribute('aria-label', hideTitle); }
    var hideIcon = lockSrc ? EYE_ON : EYE_OFF;
    if (bHide.dataset.lpIcon !== (lockSrc ? 'on' : 'off')) {
      bHide.dataset.lpIcon = lockSrc ? 'on' : 'off';
      bHide.innerHTML = hideIcon;
    }

    var bDel = win.querySelector('.lp-win-del');
    if (!bDel) {
      bDel = document.createElement('button');
      bDel.type = 'button'; bDel.className = 'lp-winctl-btn lp-win-del'; bDel.title = '删除账户'; bDel.textContent = '×';
      bDel.addEventListener('mousedown', function (e) { e.stopPropagation(); });
      bDel.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        var src = findDelete(card);
        if (src) src.click();
        setTimeout(mount, 300);
      });
    }

    // 只在顺序不对时重排一次，避免每 500ms 动一次 DOM
    if (win.children.length !== 3 || win.children[0] !== bFold || win.children[1] !== bHide || win.children[2] !== bDel) {
      win.appendChild(bFold); win.appendChild(bHide); win.appendChild(bDel);
    }
    card.draggable = true;
  }
  function foldedName(item) {
    var node = item.querySelector('.min-w-0 .truncate') || item.querySelector('.min-w-0 .font-semibold') || item.querySelector('.font-semibold,.lp-collapsed-label');
    var text = node ? (node.innerText || '').trim() : '';
    if (!text) {
      var min = item.querySelector('.min-w-0');
      text = min ? (min.innerText || '').trim().split('\n').pop() : '';
    }
    if (!text) text = (item.innerText || '').trim().split('\n')[0];
    text = (text || '账户').replace(/\s+/g, ' ');
    if (item.dataset) item.dataset.accountName = text;
    return text;
  }
  function createFoldStrip(kind) {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'lp-fold-strip' + (kind === 'card' ? ' lp-fold-strip-card' : '');
    btn.dataset.kind = kind;
    btn.title = '展开本组已折叠账户';
    btn.innerHTML = '<span class="lp-fold-strip-icon">▾</span><span class="lp-fold-strip-title">已折叠 <span class="lp-fold-strip-count"></span> 个账户</span><span class="lp-fold-strip-names"></span><span class="lp-fold-strip-action">展开全部 ▾</span>';
    btn.addEventListener('mousedown', function (e) { e.stopPropagation(); });
    btn.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      var group = kind === 'list' ? btn.closest('tbody') : btn.closest('.lp-account-grid');
      if (!group) return;
      var targets = kind === 'list'
        ? [].slice.call(group.querySelectorAll('tr.lp-fold-item-hidden')).map(function (tr) { return tr.querySelector('.lp-collapsed-card'); }).filter(Boolean)
        : [].slice.call(group.children).filter(function (c) { return c.classList.contains('lp-fold-item-hidden'); });
      targets.forEach(function (t) { t.click(); });
      setTimeout(compactCollapsed, 220);
    });
    return btn;
  }
  function updateFoldStrip(btn, count, names) {
    var sig = String(count) + '|' + names.join('、');
    if (btn.dataset.signature === sig) return;
    btn.dataset.signature = sig;
    var c = btn.querySelector('.lp-fold-strip-count');
    var n = btn.querySelector('.lp-fold-strip-names');
    if (c) c.textContent = String(count);
    if (n) n.textContent = names.join('、');
  }
  function groupHeaderOf(group, kind) {
    var holder = kind === 'list' ? (group.closest('table') ? group.closest('table').parentElement : null) : group.parentElement;
    if (!holder) return null;
    var header = holder.querySelector('button');
    return header && header.querySelector('h2') ? header : null;
  }
  function createFoldChip(kind, group) {
    var chip = document.createElement('span');
    chip.className = 'lp-fold-chip';
    chip.dataset.kind = kind;
    chip.innerHTML = '已折叠 <b></b>';
    chip.addEventListener('mousedown', function (e) { e.stopPropagation(); });
    chip.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      var g = chip._lpGroup || group;
      var targets = kind === 'list'
        ? [].slice.call(g.querySelectorAll('tr.lp-fold-item-hidden')).map(function (tr) { return tr.querySelector('.lp-collapsed-card'); }).filter(Boolean)
        : [].slice.call(g.children).filter(function (c) { return c.classList.contains('lp-fold-item-hidden'); });
      targets.forEach(function (t) { t.click(); });
      setTimeout(compactCollapsed, 220);
    });
    return chip;
  }
  function ensureFoldChip(group, kind, header) {
    var chip = header.querySelector('.lp-fold-chip');
    if (!chip) {
      chip = createFoldChip(kind, group);
      var titleWrap = header.querySelector('h2').parentElement;
      var left = titleWrap && titleWrap.parentElement;
      if (left) left.insertBefore(chip, titleWrap.nextSibling);
    }
    chip.dataset.kind = kind;
    chip._lpGroup = group;
    return chip;
  }
  function updateFoldChip(chip, count, names) {
    var b = chip.querySelector('b');
    if (b) b.textContent = String(count);
    chip.title = '点击展开已折叠账户：' + names.join('、');
    chip.setAttribute('aria-label', chip.title);
  }
  function compactCollapsed() {
    [].slice.call(document.querySelectorAll('td.lp-account-grid')).forEach(function (td) { td.classList.remove('lp-account-grid'); });
    var groups = [];
    function groupOf(item, kind) {
      var group = kind === 'list' ? item.closest('tbody') : item.parentElement;
      if (!group) return null;
      if (kind === 'card' && !group.classList.contains('lp-account-grid')) return null;
      if (kind === 'card' && group.classList.contains('max-h-0')) return null;
      if (kind === 'list' && group.closest('.max-h-0')) return null;
      var g = groups.find(function (x) { return x.group === group && x.kind === kind; });
      if (!g) {
        g = { group: group, kind: kind, items: [] };
        groups.push(g);
      }
      if (g.items.indexOf(item) < 0) g.items.push(item);
      return g;
    }
    var active = [];
    [].slice.call(document.querySelectorAll('button[title="点击展开"],button[title="展开账户"]')).forEach(function (b) {
      b.classList.add('lp-collapsed-card');
      var tr = b.closest('tr');
      active.push(b);
      if (tr) {
        active.push(tr);
        groupOf(tr, 'list');
      } else {
        // 只有一个账户的现金分组，折叠后网格里只剩「点击展开」按钮，
        // 不会经过 ensureWindowControls，因此这里补上分组网格标记，
        // 才能生成「已折叠账户」条并恢复展开入口。
        var p = b.parentElement;
        if (p && p.classList.contains('grid')) p.classList.add('lp-account-grid');
        groupOf(b, 'card');
      }
    });
    [].slice.call(document.querySelectorAll('.lp-fold-item-hidden,.lp-collapsed-card')).forEach(function (el) {
      if (active.indexOf(el) < 0) {
        el.classList.remove('lp-fold-item-hidden');
        if (el.tagName === 'BUTTON') el.classList.remove('lp-collapsed-card');
      }
    });
    groups.forEach(function (g) {
      g.items.forEach(function (item) {
        item.classList.add('lp-fold-item-hidden');
        foldedName(item);
      });
      var names = g.items.map(foldedName).filter(function (v, i, a) { return v && a.indexOf(v) === i; });
      var count = g.items.length;
      var total = g.kind === 'card'
        ? g.group.querySelectorAll('.lp-account-card,button[title="点击展开"],button[title="展开账户"]').length
        : g.group.querySelectorAll('tr:not(.lp-fold-strip-row)').length;
      if (total <= 1) {
        var groupExpanded = g.kind === 'card'
          ? !g.group.classList.contains('max-h-0')
          : !(g.group.closest && g.group.closest('.max-h-0'));
        // 单账户分组不需要「账户级折叠」；分组展开时直接把唯一的
        // 账户卡片恢复出来，避免展开后只看到空白或一条“点击展开”。
        g.items.forEach(function (item) {
          var foldedBtn = item.tagName === 'BUTTON'
            ? item
            : (item.querySelector ? item.querySelector('button[title="点击展开"],button[title="展开账户"]') : null);
          if (groupExpanded && foldedBtn && !foldedBtn.dataset.lpAutoExpanded) {
            foldedBtn.dataset.lpAutoExpanded = '1';
            setTimeout(function () { foldedBtn.click(); }, 60);
          }
          item.classList.remove('lp-fold-item-hidden');
          item.classList.remove('lp-collapsed-card');
          if (foldedBtn) {
            foldedBtn.classList.remove('lp-fold-item-hidden');
            foldedBtn.classList.remove('lp-collapsed-card');
          }
        });
        var oneChip = groupHeaderOf(g.group, g.kind);
        if (oneChip) {
          var oldChip = oneChip.querySelector('.lp-fold-chip');
          if (oldChip) oldChip.remove();
        }
        [].slice.call(g.group.children).forEach(function (c) {
          if (c.classList.contains('lp-fold-strip-card') || c.classList.contains('lp-fold-strip-row')) c.remove();
        });
        return;
      }
      var header = groupHeaderOf(g.group, g.kind);
      if (header) {
        var chip = ensureFoldChip(g.group, g.kind, header);
        updateFoldChip(chip, count, names);
        [].slice.call(g.group.children).forEach(function (c) {
          if (c.classList.contains('lp-fold-strip-card') || c.classList.contains('lp-fold-strip-row')) c.remove();
        });
        return;
      }
      var strip = null;
      if (g.kind === 'card') {
        strip = [].slice.call(g.group.children).find(function (c) { return c.classList.contains('lp-fold-strip-card'); });
        if (!strip) {
          strip = createFoldStrip('card');
          g.group.appendChild(strip);
        }
        updateFoldStrip(strip, count, names);
      } else {
        strip = [].slice.call(g.group.children).find(function (c) { return c.classList.contains('lp-fold-strip-row'); });
        if (!strip) {
          strip = document.createElement('tr');
          strip.className = 'lp-fold-strip-row';
          var td = document.createElement('td');
          td.colSpan = 6;
          var stripBtn = createFoldStrip('list');
          td.appendChild(stripBtn);
          strip.appendChild(td);
          g.group.appendChild(strip);
        }
        if (g.group.lastElementChild !== strip) g.group.appendChild(strip);
        updateFoldStrip(strip.querySelector('.lp-fold-strip'), count, names);
      }
    });
    [].slice.call(document.querySelectorAll('.lp-fold-chip')).forEach(function (chip) {
      var g = chip._lpGroup;
      if (!g || !g.isConnected || !g.querySelector('.lp-fold-item-hidden')) chip.remove();
    });
    [].slice.call(document.querySelectorAll('.lp-fold-strip-card')).forEach(function (s) {
      var grid = s.parentElement;
      if (!grid || !grid.classList.contains('lp-account-grid') || !grid.querySelector('.lp-fold-item-hidden')) s.remove();
    });
    [].slice.call(document.querySelectorAll('.lp-fold-strip-row')).forEach(function (s) {
      var tb = s.parentElement;
      if (!tb || tb.tagName !== 'TBODY' || !tb.querySelector('.lp-fold-item-hidden')) s.remove();
    });
  }
  function compactGroupCollapsed() {
    [].slice.call(document.querySelectorAll('.lp-account-grid')).forEach(function (grid) {
      var holder = grid.parentElement;
      if (!holder) return;
      if (!grid.classList.contains('max-h-0') || !grid.classList.contains('opacity-0')) return;
      var accounts = [].slice.call(grid.children).filter(function (c) {
        return c.classList.contains('lp-account-card') || (c.tagName === 'BUTTON' && (c.title === '点击展开' || c.title === '展开账户'));
      });
      if (!accounts.length) return;
      // 整个分组折叠后，分类标题本身仍可点击展开；
      // 分类下方不再生成任何「已折叠 N 个账户」长条。
      [].slice.call(holder.querySelectorAll('.lp-group-fold')).forEach(function (s) { s.remove(); });
      return;
    });
    [].slice.call(document.querySelectorAll('.lp-group-fold')).forEach(function (s) {
      var grid = s.nextElementSibling;
      if (!grid || !grid.classList.contains('lp-account-grid') || !grid.classList.contains('max-h-0')) s.remove();
    });
  }
  function maskGroupTotals() {
    [].slice.call(document.querySelectorAll('.lp-account-grid')).forEach(function (grid) {
      var holder = grid.parentElement;
      if (!holder) return;
      var header = holder.querySelector('button');
      var total = header && header.querySelector('.text-right > div');
      if (!total) return;
      var locked = (grid.textContent || '').indexOf('****') >= 0;
      if (locked) {
        if (total.dataset.lpGroupOrig === undefined) total.dataset.lpGroupOrig = total.textContent;
        if (total.textContent !== '****') total.textContent = '****';
      } else if (total.dataset.lpGroupOrig !== undefined) {
        total.textContent = total.dataset.lpGroupOrig;
        delete total.dataset.lpGroupOrig;
      }
    });
  }
  /* ── 卡片折叠（自管一套，不再依赖 React 的折叠状态）────────────────
     React 那颗「折叠账户」按钮在当前版面点了没有任何反应（状态改了也不重绘、
     存储里始终是 []），所以由侧车自己维护：折叠状态按账户 id 存在
     ledgerpro:fold-v1，折叠的卡片打 data-lp-folded 隐藏，同组里补一条
     「已折叠 N 个账户 · 点击展开」的横条，点一下就整组展开。 */
  var FOLD_KEY = 'ledgerpro:fold-v1';
  function readFold() {
    try { var a = JSON.parse(localStorage.getItem(FOLD_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; }
  }
  function writeFold(list) {
    try { localStorage.setItem(FOLD_KEY, JSON.stringify(list)); } catch (e) { }
  }
  function cardIdMap() {
    var d = readAppData();
    var byName = {};
    (d.accounts || []).forEach(function (a) {
      if (!a || !a.id || a.archived === true) return;
      var n = String(a.name || '').replace(/\s+/g, '');
      if (!n) return;
      (byName[n] = byName[n] || []).push(a.id);
    });
    var cards = [].slice.call(document.querySelectorAll('.lp-account-card'));
    var out = [];
    cards.forEach(function (c) {
      var line = ((c.innerText || '').split('\n')[0] || '').replace(/\s+/g, '');
      var hit = null;
      var names = Object.keys(byName).filter(function (n) { return line.indexOf(n) === 0; })
        .sort(function (a, b) { return b.length - a.length; });
      for (var i = 0; i < names.length; i++) {
        var q = byName[names[i]];
        if (q && q.length) { hit = q.shift(); break; }
      }
      if (hit) c.dataset.lpAcct = hit; else if (c.dataset) delete c.dataset.lpAcct;
      out.push({ card: c, id: hit });
    });
    return out;
  }
  function applyFold() {
    var fold = readFold();
    var map = cardIdMap();
    var d = readAppData(), nameById = {};
    (d.accounts || []).forEach(function (a) { if (a && a.id) nameById[a.id] = String(a.name || ''); });
    map.forEach(function (m) {
      if (!m.id) return;
      if (fold.indexOf(m.id) >= 0) m.card.setAttribute('data-lp-folded', '1');
      else m.card.removeAttribute('data-lp-folded');
    });
    [].slice.call(document.querySelectorAll('.lp-account-grid')).forEach(function (grid) {
      var folded = [].slice.call(grid.querySelectorAll('.lp-account-card[data-lp-folded="1"]'));
      var strip = [].slice.call(grid.children).filter(function (x) { return x.classList.contains('lp-own-fold-strip'); })[0];
      if (!folded.length) { if (strip) strip.remove(); return; }
      var names = folded.map(function (c) { return nameById[c.dataset.lpAcct] || '账户'; });
      var ids = folded.map(function (c) { return c.dataset.lpAcct; }).filter(Boolean);
      if (!strip) {
        strip = document.createElement('button');
        strip.type = 'button';
        strip.className = 'lp-own-fold-strip';
        strip.addEventListener('click', function (e) {
          e.preventDefault(); e.stopPropagation();
          var gridNow = strip.parentElement;
          var drop = {};
          if (gridNow) {
            [].slice.call(gridNow.querySelectorAll('.lp-account-card[data-lp-folded="1"]')).forEach(function (c) {
              if (c.dataset.lpAcct) drop[c.dataset.lpAcct] = 1;
            });
          }
          writeFold(readFold().filter(function (id) { return !drop[id]; }));
          applyFold();
          mount();
        });
        grid.appendChild(strip);
      }
      var label = '已折叠 <b>' + names.length + '</b> 个账户：' + names.slice(0, 3).join('、') + (names.length > 3 ? ' 等' : '');
      var html = '<span class="lp-ofs-text">' + label + '</span><span class="lp-ofs-expand">点击展开</span>';
      if (strip.dataset.lpKey !== html) { strip.dataset.lpKey = html; strip.innerHTML = html; }
      strip.setAttribute('data-lp-ids', ids.join(','));
    });
  }
  function toggleFold(card) {
    var id = card.dataset && card.dataset.lpAcct;
    if (!id) {
      cardIdMap();
      id = card.dataset && card.dataset.lpAcct;
    }
    if (!id) return;
    var fold = readFold();
    var i = fold.indexOf(id);
    if (i >= 0) fold.splice(i, 1); else fold.push(id);
    writeFold(fold);
    applyFold();
  }
  function markListTable() {
    [].slice.call(document.querySelectorAll('table')).forEach(function (t) {
      var ths = t.querySelectorAll('thead th');
      if (!ths.length) return;
      var text = [].slice.call(ths).map(function (th) { return th.textContent.trim(); });
      if (text.indexOf('币种') >= 0 && text.indexOf('操作') >= 0) t.classList.add('lp-account-list');
    });
  }
  /* 上次关闭时是「显示金额」，这次打开就应该是「显示金额」。
     真正的还原发生在 ledger-pro-account-boot.js（App 读数据之前同步改数据层），
     运行期一律不改数据层的 isHidden —— 那会和 React 内存状态来回打架，
     卡片金额 /「隐藏金额」小标签就会闪。 */

  /* 解锁成功没有可靠事件可听：App 的「解锁查看」会弹隐私密码弹窗，
     输错就停在弹窗里，点「取消」什么也没发生。所以点完先挂一个「待确认」，
     只有卡片金额真的从 **** 变成真金额时，才认这次解锁成功、把账户 id 记进解锁表。
     绝不凭「点了解锁按钮」就写解锁表 —— 那会绕过隐私密码，并且在弹窗还开着时
     就把数据层的 isHidden 改掉，卡片反而闪。 */
  var pendingUnlock = null;
  function cardByName(name) {
    var cards = [].slice.call(document.querySelectorAll('.lp-account-card,tr'));
    for (var i = 0; i < cards.length; i++) {
      if (hostName(cards[i]) === name) return cards[i];
    }
    return null;
  }
  function watchPendingUnlock() {
    if (!pendingUnlock) return;
    if (Date.now() > pendingUnlock.until) { pendingUnlock = null; return; }
    var card = cardByName(pendingUnlock.name);
    if (!card) return;
    if (cardAmountMasked(card)) return;
    var map = readUnlock();
    if (!map[pendingUnlock.id]) {
      map[pendingUnlock.id] = 1;
      writeUnlock(map);
    }
    pendingUnlock = null;
  }
  /* 没设隐私密码时，App 的「解锁查看」照样弹一个密码框，但 unlockAccount 在
     没有密码哈希时永远返回 false —— 用户怎么输都是「密码错误」，根本解不开。
     这种情况下没有密码在保护这个账户，我们直接按「永久显示」处理：
     写解锁表 + 当场把数据层 isHidden 改成 false，再让页面重载一次让它生效。 */
  function hasPrivacyPassword() {
    var d = readAppData();
    return !!(d && d.privacyPasswordHash);
  }
  function revealAccountNow(id) {
    var map = readUnlock();
    if (!map[id]) { map[id] = 1; writeUnlock(map); }
    try {
      var d = readAppData();
      var list = (d && d.accounts) || [];
      var changed = false;
      for (var i = 0; i < list.length; i++) {
        var a = list[i];
        if (!a || a.id !== id || a.archived === true) continue;
        if (a.isHidden !== false) { a.isHidden = false; changed = true; }
      }
      if (changed) writeAppData(d);
    } catch (e) { }
    setTimeout(function () {
      var reloaded = false;
      try {
        if (window.appNative && typeof window.appNative.reloadApp === 'function') {
          reloaded = true;
          var p = window.appNative.reloadApp();
          if (p && typeof p.catch === 'function') p.catch(function () { try { location.reload(); } catch (e) { } });
        }
      } catch (e) { }
      /* 主进程没接住就自己刷一次：刷新后 boot 脚本已把数据层还原成「显示金额」 */
      if (!reloaded) { try { location.reload(); } catch (e) { } }
      setTimeout(function () { try { location.reload(); } catch (e) { } }, 700);
    }, 60);
  }

  function mount() {
    if (location.pathname !== '/accounts') return;
    ensureStyle();
    document.body.classList.toggle('lp-account-mobile', window.innerWidth <= 760);
    markListTable();
    refreshMetricCells();
    [].slice.call(document.querySelectorAll('[draggable="true"]')).forEach(function (card) {
      if (card.querySelector('button[title="折叠账户"]')) ensureWindowControls(card);
    });
    compactCollapsed();
    compactGroupCollapsed();
    maskGroupTotals();
    syncUnlockState();
    watchPendingUnlock();
    applyFold();
    scheduleVisibilitySync();
  }

  // 解锁后不等退出就落盘：手机端被系统杀掉进程时不会触发 pagehide
  var visibilityTimer = 0;
  function scheduleVisibilitySync() {
    if (visibilityTimer) return;
    visibilityTimer = setTimeout(function () {
      visibilityTimer = 0;
      syncAccountVisibility();
    }, 400);
  }
  /* 已销户账户不该带 isHidden：销户时 App 会写 archived:true + isHidden:true，
     而首页看板判断「要不要打码」会把它们算进去 —— 它们永远见不到、也解不了锁，
     结果就是账户页全露真金额、首页永远一片星号。启动时另有 ledger-pro-fix-archived.js 兜底；
     这里负责「用户当场把某个隐藏账户归档」的情况，顺手清掉，避免这份脏标记一直留在数据里。 */
  function normalizeArchived() {
    var d = readAppData();
    var changed = false, arch = {};
    (d.accounts || []).forEach(function (a) {
      if (!a || !a.id || a.archived !== true) return;
      arch[a.id] = 1;
      if (a.isHidden === true) { a.isHidden = false; changed = true; }
    });
    if (changed) writeAppData(d);
    try {
      var m = JSON.parse(localStorage.getItem('ledgerpro:sv-mask-v1') || '{}'), dirty = false, clean = {};
      for (var k in m) {
        if (!Object.prototype.hasOwnProperty.call(m, k) || !m[k]) continue;
        if (arch[k]) { dirty = true; continue; }
        clean[k] = 1;
      }
      if (dirty) localStorage.setItem('ledgerpro:sv-mask-v1', JSON.stringify(clean));
    } catch (e2) { }
  }
  window.__lpNormalizeArchived = normalizeArchived;
  setInterval(function () { try { normalizeArchived(); } catch (e) { } }, 2000);
  setInterval(mount, 500);
  // 折叠/展开时 React 会重建分组网格节点，及时补回 lp-account-grid，
  // 否则卡片会先按 3 列排布（变宽）再跳回 4 列
  var pendingMount = false;
  function scheduleMount() {
    if (pendingMount) return;
    pendingMount = true;
    var run = function () { pendingMount = false; mount(); };
    if (typeof queueMicrotask === 'function') queueMicrotask(run);
    else setTimeout(run, 0);
  }
  function looksLikeAccountGrid(node) {
    if (!node || node.nodeType !== 1) return false;
    if (node.classList && (node.classList.contains('grid') || node.classList.contains('lp-account-card'))) return true;
    if (node.querySelector && (node.querySelector('.grid') || node.querySelector('.lp-account-card'))) return true;
    return false;
  }
  try {
    new MutationObserver(function (records) {
      if (location.pathname !== '/accounts') return;
      for (var i = 0; i < records.length; i++) {
        var r = records[i];
        var nodes = [].slice.call(r.addedNodes).concat([].slice.call(r.removedNodes));
        for (var j = 0; j < nodes.length; j++) {
          if (looksLikeAccountGrid(nodes[j])) { scheduleMount(); return; }
        }
      }
    }).observe(document.body, { childList: true, subtree: true });
  } catch (e) { /* 忽略 */ }
  /* 用户点 App 的「解锁查看 / 重新加锁」：这两个按钮通常 hover 才出现、标题点完立刻变，
     500ms 定时扫描经常抓不到，所以改成捕获阶段记下点击时的账户。
     · 点「解锁查看」＝发起解锁 → 只挂待确认，等卡片真的露出金额（输对隐私密码）才记进解锁表；
     · 点「重新加锁」＝立刻从解锁表里删掉，下次打开就是隐藏状态。 */
  function bindUnlockClick() {
    document.addEventListener('click', function (e) {
      var btn = e.target && e.target.closest ? e.target.closest('button') : null;
      if (!btn) return;
      var title = btn.title || btn.getAttribute('aria-label') || '';
      if (title !== '解锁查看' && title !== '重新加锁' && title !== '隐藏账户') return;
      if (btn.classList && (btn.classList.contains('lp-winctl-btn') || btn.classList.contains('lp-amount-toggle'))) return;
      if (btn.closest('.lp-winctl')) return;
      var host = btn.closest('.lp-account-card') || btn.closest('tr') || btn.closest('li');
      if (!host) return;
      var name = hostName(host);
      var id = name ? accountIdByName(name) : '';
      if (!id) return;
      if (title === '隐藏账户') {
        /* 用户把账户重新藏起来：解锁表里去掉，下次打开就是隐藏状态 */
        pendingUnlock = null;
        var hm = readUnlock();
        if (hm[id]) { delete hm[id]; writeUnlock(hm); }
        return;
      }
      if (title === '解锁查看') {
        if (!hasPrivacyPassword()) {
          /* 没有隐私密码：拦下 App 那个必然报「密码错误」的弹窗，直接显示 */
          e.preventDefault();
          e.stopPropagation();
          revealAccountNow(id);
          return;
        }
        pendingUnlock = { id: id, name: name, until: Date.now() + 15000 };
        return;
      }
      pendingUnlock = null;
      var map = readUnlock();
      if (map[id]) { delete map[id]; writeUnlock(map); }
    }, true);
  }
  bindUnlockClick();
  window.__lpSyncAccountVisibility = syncAccountVisibility;
  window.addEventListener('beforeunload', syncAccountVisibility);
  window.addEventListener('pagehide', syncAccountVisibility);
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') syncAccountVisibility();
  });
  mount();
})();
