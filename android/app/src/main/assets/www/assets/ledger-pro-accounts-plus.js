/* 账户管理 1.2.3：储值卡独立一级分类 + 长按编辑（拖动排序 / 隐藏 / 折叠 / 编辑 / 归档 / 删除） */
(function () {
  if (window.__lpAccPlusReady) return;
  window.__lpAccPlusReady = true;

  var META_KEY = 'ledgerpro:sv-meta-v1';
  var ORDER_KEY = 'ledgerpro:sv-order-v1';
  var FOLD_KEY = 'ledgerpro:sv-fold-v1';

  function ctx() { return (window.__lpOps && window.__lpOps.ctx()) || null; }
  function toast(m, k) { if (window.__lpOps) window.__lpOps.toast(m, k); }
  function confirmDlg(o) { return window.__lpOps ? window.__lpOps.confirm(o) : Promise.resolve(false); }
  function money(n) { return window.__lpOps ? window.__lpOps.money(n) : '¥' + Number(n || 0).toFixed(2); }
  function esc(s) { return window.__lpOps ? window.__lpOps.esc(s) : String(s); }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }

  function readMeta() { try { return JSON.parse(localStorage.getItem(META_KEY) || '{}') || {}; } catch (e) { return {}; } }
  function writeMeta(o) { try { localStorage.setItem(META_KEY, JSON.stringify(o)); } catch (e) { } }
  function readOrder() { try { var a = JSON.parse(localStorage.getItem(ORDER_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function writeOrder(a) { try { localStorage.setItem(ORDER_KEY, JSON.stringify(a)); } catch (e) { } }
  function readFold() { try { return localStorage.getItem(FOLD_KEY) === '1'; } catch (e) { return false; } }
  function writeFold(v) { try { localStorage.setItem(FOLD_KEY, v ? '1' : '0'); } catch (e) { } }

  /* 单卡金额显隐（本地记住，和原生卡片右上角「隐藏 / 显示」同一套体验） */
  var MASK_KEY = 'ledgerpro:sv-mask-v1';
  var CARD_FOLD_KEY = 'ledgerpro:sv-card-fold-v1';
  function readMap(key) {
    try { var o = JSON.parse(localStorage.getItem(key) || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; }
  }
  function writeMap(key, o) { try { localStorage.setItem(key, JSON.stringify(o)); } catch (e) { } }
  function isMasked(id) { return !!readMap(MASK_KEY)[id]; }
  function isCardFolded(id) { return !!readMap(CARD_FOLD_KEY)[id]; }
  function setMasked(id, v) { var m = readMap(MASK_KEY); if (v) m[id] = 1; else delete m[id]; writeMap(MASK_KEY, m); }
  function setCardFolded(id, v) { var m = readMap(CARD_FOLD_KEY); if (v) m[id] = 1; else delete m[id]; writeMap(CARD_FOLD_KEY, m); }

  /* 旧版本把「隐私密码锁定的账户」也当成隐藏，点眼睛只改了脱敏标记却始终显示星号，
     于是残留了一堆「本来就是星号」的脱敏记录。升级后清一次，让金额回到默认可见。 */
  (function migrateMask() {
    try {
      if (localStorage.getItem('ledgerpro:sv-mask-fix-v1') === '1') return;
      localStorage.removeItem(MASK_KEY);
      localStorage.setItem('ledgerpro:sv-mask-fix-v1', '1');
    } catch (e) { }
  })();

  function daysLeft(d) {
    if (!d) return null;
    var t = new Date(d + 'T23:59:59').getTime();
    if (isNaN(t)) return null;
    return Math.ceil((t - Date.now()) / 86400000);
  }

  /* ---------------- 账户卡片工具 ---------------- */
  function isAccountsPage() {
    return /^\/accounts/.test(location.pathname);
  }
  function nameOfCard(card) {
    var n = card.querySelector('.font-semibold');
    return n ? (n.textContent || '').trim() : '';
  }
  function nativeCards() { return [].slice.call(document.querySelectorAll('.lp-account-card')); }
  function nativeCardByName(name) {
    return nativeCards().filter(function (c) { return nameOfCard(c) === name; })[0] || null;
  }
  function clickNative(card, text) {
    if (!card) return false;
    var b = [].slice.call(card.querySelectorAll('button')).filter(function (x) { return (x.textContent || '').trim() === text; })[0];
    if (b) { b.click(); return true; }
    return false;
  }
  function clickNativeTitle(card, titles) {
    if (!card) return false;
    for (var i = 0; i < titles.length; i++) {
      var b = card.querySelector('button[title="' + titles[i] + '"]');
      if (b) { b.click(); return true; }
    }
    return false;
  }

  /* ---------------- 储值卡数据 ---------------- */
  /* 账户数据优先读本地持久化：归档/改名后能立即反映，不必等 React 上下文刷新 */
  function dataAccounts() {
    try {
      var d = JSON.parse(localStorage.getItem('__miaoda___global____:__app_pac_all_data_v1') || '{}');
      if (Array.isArray(d.accounts) && d.accounts.length) return d.accounts;
    } catch (e) { }
    var c = ctx();
    return (c && c.accounts) || [];
  }

  function svList() {
    var meta = readMeta(), order = readOrder();
    var list = dataAccounts().filter(function (a) { return a && meta[a.id] && !a.archived; });
    list.sort(function (a, b) {
      var ia = order.indexOf(a.id), ib = order.indexOf(b.id);
      if (ia < 0) ia = 999;
      if (ib < 0) ib = 999;
      if (ia !== ib) return ia - ib;
      return (a.sortIndex || 0) - (b.sortIndex || 0);
    });
    return list;
  }
  function isLocked(id) {
    var c = ctx();
    if (!c || !c.hasPrivacyPassword) return false;
    try { return !c.isAccountUnlocked(id); } catch (e) { return false; }
  }

  /* ---------------- 样式 ---------------- */
  var CSS = [
    '.lp-on-sv{display:none!important;}',
    '.lp-sv-panel{display:none!important;}',
    '.lp-svg{margin-top:2px;}',
    '.lp-svg-head{display:flex;align-items:center;justify-content:space-between;width:100%;margin:0 0 10px;padding:6px 8px;border:0;background:transparent;text-align:left;cursor:pointer;border-radius:8px;}',
    '.lp-svg-head:hover{background:rgba(15,23,42,.04);}',
    '.lp-svg-head .ttl{display:flex;align-items:center;gap:8px;}',
    '.lp-svg-head .arw{width:16px;height:16px;color:#64748b;transition:transform .2s;}',
    '.lp-svg-closed .lp-svg-head .arw{transform:rotate(-90deg);}',
    '.lp-svg-head h2{margin:0;font-size:16px;font-weight:600;color:#0f172a;}',
    '.lp-svg-head .cnt{margin:1px 0 0;font-size:11px;color:#64748b;}',
    '.lp-svg-head .sum{font-size:14px;font-weight:600;color:#0f172a;font-variant-numeric:tabular-nums;}',
    '.lp-svg-grid{display:grid;grid-template-columns:repeat(1,minmax(0,1fr));gap:12px;overflow:hidden;transition:max-height .3s ease;}',
    '@media(min-width:768px){.lp-svg-grid{grid-template-columns:repeat(2,minmax(0,1fr));}}',
    '@media(min-width:1100px){.lp-svg-grid{grid-template-columns:repeat(3,minmax(0,1fr));}}',
    '.lp-svg-closed .lp-svg-grid{display:none;}',
    '.lp-svg-card{position:relative;border:1px solid #e2e8f0;border-radius:14px;background:#fff;padding:13px 14px 11px;box-shadow:0 1px 2px rgba(15,23,42,.04);touch-action:pan-y;}',
    /* 编辑态下禁止页面滚动接管手势，否则手机端拖动会被 pointercancel 中断 */
    'body.lp-acct-edit .lp-svg-card,body.lp-acct-edit .lp-account-card{touch-action:none;}',
    '.lp-acct-dragging{opacity:.9;box-shadow:0 12px 24px rgba(15,23,42,.18);z-index:5;}',
    '.lp-svg-card .top{display:flex;align-items:flex-start;gap:10px;}',
    '.lp-svg-main{min-width:0;flex:1 1 auto;}',
    '.lp-svg-side{margin-left:auto;display:flex;flex-direction:column;align-items:flex-end;gap:6px;flex:0 0 auto;}',
    '.lp-svg-tools{display:flex;align-items:center;gap:2px;}',
    '.lp-svg-tool{width:26px;height:26px;display:inline-flex;align-items:center;justify-content:center;padding:0;border:0;border-radius:7px;background:transparent;color:#7c8899;cursor:pointer;-webkit-tap-highlight-color:transparent;}',
    '.lp-svg-tool svg{width:15px;height:15px;display:block;transition:transform .2s;}',
    '.lp-svg-tool:hover{background:rgba(15,23,42,.06);color:#334155;}',
    '.lp-svg-tool:active{background:rgba(15,23,42,.1);}',
    '.lp-svg-tool.danger:hover{background:rgba(220,38,38,.08);color:#dc2626;}',
    '.lp-svg-card-closed .lp-svg-tool[data-act="fold"] svg{transform:rotate(-90deg);}',
    '.lp-svg-card-closed .lp-svg-body{display:none;}',
    '.lp-svg-ico{width:36px;height:36px;flex:0 0 auto;border-radius:10px;background:linear-gradient(135deg,#0d9488,#14b8a6);color:#fff;display:flex;align-items:center;justify-content:center;font-size:18px;}',
    '.lp-svg-nm{font-size:14px;font-weight:700;color:#0f172a;line-height:19px;}',
    '.lp-svg-tag{display:inline-block;margin-top:2px;font-size:10px;font-weight:600;color:#0d9488;background:rgba(13,148,136,.1);border-radius:5px;padding:1px 5px;}',
    '.lp-svg-tag.warn{color:#b45309;background:#fef3c7;}',
    '.lp-svg-amt{margin-left:auto;text-align:right;font-size:15px;font-weight:700;color:#0f766e;font-variant-numeric:tabular-nums;white-space:nowrap;}',
    '.lp-svg-meta{margin-top:8px;font-size:11px;line-height:18px;color:#64748b;}',
    '.lp-svg-bar{height:5px;border-radius:99px;background:#eef2f7;margin-top:8px;overflow:hidden;}',
    '.lp-svg-bar i{display:block;height:100%;background:#0d9488;border-radius:99px;}',
    '.lp-svg-acts{display:none;flex-wrap:wrap;gap:6px;margin-top:10px;padding-top:9px;border-top:1px solid #eef2f7;}',
    '.lp-svg-card .acts-main{display:flex;gap:6px;margin-top:9px;}',
    '.lp-svg-btn{height:28px;padding:0 10px;border-radius:8px;border:1px solid #dbe4f0;background:#fff;color:#334155;font-size:12px;cursor:pointer;}',
    '.lp-svg-btn.primary{background:#0d9488;border-color:#0d9488;color:#fff;font-weight:600;}',
    '.lp-svg-btn.danger{color:#dc2626;border-color:#fecaca;background:#fff;}',
    'body.lp-acct-edit .lp-svg-acts{display:flex;}',
    'body.lp-acct-edit .lp-account-card .lp-acct-footer{display:flex!important;}',
    'body.lp-acct-edit .lp-account-card{outline:2px dashed rgba(13,148,136,.35);outline-offset:2px;}',
    'body.lp-acct-edit .lp-svg-card{outline:2px dashed rgba(13,148,136,.35);outline-offset:2px;}',
    '.lp-acct-editbar{position:fixed;left:50%;transform:translateX(-50%);bottom:84px;z-index:9992;display:none;align-items:center;gap:12px;padding:9px 14px;border-radius:999px;background:rgba(15,23,42,.94);color:#fff;font-size:12px;box-shadow:0 10px 30px rgba(15,23,42,.3);white-space:nowrap;max-width:calc(100vw - 24px);}',
    'body.lp-acct-edit .lp-acct-editbar{display:flex;}',
    '@media(min-width:769px){.lp-acct-editbar{bottom:26px;}}',
    '.lp-acct-manage{height:32px;padding:0 12px;margin-right:8px;border-radius:8px;border:1px solid rgba(13,148,136,.35);background:#fff;color:#0f766e;font-size:12px;font-weight:600;cursor:pointer;white-space:nowrap;}',
    '.lp-acct-manage:hover{background:rgba(13,148,136,.08);}',
    'body.lp-acct-edit .lp-acct-manage{display:none!important;}',
    'body.lp-acct-edit .lp-account-card,body.lp-acct-edit .lp-svg-card{cursor:grab;}',
    'body.lp-acct-edit .lp-acct-dragging{cursor:grabbing;}',
    '.lp-acct-editbar b{font-weight:700;}',
    '.lp-acct-editbar button{height:28px;padding:0 12px;border-radius:999px;border:0;background:#0d9488;color:#fff;font-size:12px;font-weight:700;}',
    '.lp-acct-dragging{opacity:.92;transform:scale(1.02);box-shadow:0 14px 34px rgba(15,23,42,.2);z-index:20;}',
    // 手机端账户卡：加大右上角 ×，避免点不到
    '@media(max-width:768px){.lp-winctl-btn{width:24px!important;height:24px!important;font-size:15px!important;}',
    '.lp-account-card .lp-acct-actions button{height:24px!important;font-size:11px!important;padding:0 7px!important;}',
    '.lp-svg-card .top{flex-wrap:nowrap;}',
    '.lp-svg-amt{font-size:14px;}',
    '}',
    // 储值卡编辑弹层
    '.lp-svedit-mask{position:fixed;inset:0;z-index:100000;background:rgba(15,23,42,.42);display:flex;align-items:flex-end;justify-content:center;}',
    '@media(min-width:769px){.lp-svedit-mask{align-items:center;padding:20px;}}',
    '.lp-svedit{width:100%;max-width:420px;max-height:86vh;overflow:auto;background:#fff;border-radius:18px 18px 0 0;padding:16px 16px 18px;}',
    '@media(min-width:769px){.lp-svedit{border-radius:16px;}}',
    '.lp-svedit h3{margin:0 0 12px;font-size:16px;font-weight:700;color:#0f172a;}',
    '.lp-svedit label{display:block;font-size:11px;font-weight:600;color:#475569;margin:9px 0 4px;}',
    '.lp-svedit input{width:100%;box-sizing:border-box;height:38px;border:1px solid #d8e1ec;border-radius:9px;padding:0 10px;font-size:14px;background:#fff;}',
    '.lp-svedit .two{display:flex;gap:8px;}.lp-svedit .two>div{flex:1 1 0;min-width:0;}',
    '.lp-svedit .ck{display:flex;align-items:center;gap:7px;margin-top:12px;font-size:12px;color:#475569;}',
    '.lp-svedit-b{display:flex;gap:8px;margin-top:16px;}',
    '.lp-svedit-b button{flex:1;height:42px;border-radius:10px;border:1px solid #e2e8f0;background:#fff;font-size:14px;font-weight:600;color:#334155;}',
    '.lp-svedit-b button.ok{background:#0d9488;border-color:#0d9488;color:#fff;}'
  ].join('\n');

  function ensureCss() {
    if (document.getElementById('lp-accplus-style')) return;
    var s = document.createElement('style');
    s.id = 'lp-accplus-style';
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  /* ---------------- 储值卡分组渲染 ---------------- */
  var lastSig = '';
  function sectionHost() {
    var main = document.querySelector('main');
    if (!main) return null;
    var wrap = main.querySelector('.max-w-7xl') || main.firstElementChild;
    if (!wrap) return null;
    // 账户分组容器：包含「新增账户」之后的一系列 group 块
    var groups = wrap.querySelector('.space-y-6');
    return groups || wrap;
  }

  function svSignature(list, meta) {
    return list.map(function (a) {
      var m = meta[a.id] || {};
      return [a.id, a.name, a.balance, m.times, m.used, m.expire, m.totalAmount, m.phone, m.autoTodo, isMasked(a.id) ? 1 : 0, isCardFolded(a.id) ? 1 : 0].join('~');
    }).join('|');
  }

  function cardHtml(a, meta) {
    var m = meta[a.id] || {};
    var masked = isMasked(a.id);
    var folded = isCardFolded(a.id);
    var times = Number(m.times || 0), used = Number(m.used || 0);
    var left = Math.max(0, times - used);
    var unit = times > 0 && m.totalAmount ? Number(m.totalAmount) / times : 0;
    var dl = daysLeft(m.expire);
    var pct = times > 0 ? Math.min(100, Math.round(used / times * 100)) : 0;
    var tag = '<span class="lp-svg-tag">储值卡</span>';
    if (dl !== null && dl >= 0 && dl <= 7) tag = '<span class="lp-svg-tag warn">' + (dl === 0 ? '今天到期' : dl + ' 天后到期') + '</span>';
    var metaLine = [];
    if (times > 0) metaLine.push('剩余 ' + left + ' / ' + times + ' 次');
    if (unit > 0) metaLine.push('单次折合 ' + money(unit));
    if (m.expire) metaLine.push('有效期至 ' + m.expire);
    if (!metaLine.length) metaLine.push('未设置次数与有效期，可在「编辑」里补充');
    var eyeSvg = masked
      ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-7 10-7c1.6 0 3 .4 4.3 1.1"/><path d="M22 12s-3.6 7-10 7c-1.6 0-3-.4-4.3-1.1"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/><path d="M3 3l18 18"/></svg>'
      : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg>';
    return '<div class="lp-svg-card' + (folded ? ' lp-svg-card-closed' : '') + '" data-id="' + a.id + '" data-name="' + esc(a.name) + '">' +
      '<div class="top"><div class="lp-svg-ico">💳</div>' +
      '<div class="lp-svg-main"><div class="lp-svg-nm">' + esc(a.name) + '</div>' + tag + '</div>' +
      '<div class="lp-svg-side"><div class="lp-svg-amt">' + (masked ? '****' : money(a.balance)) + '</div>' +
      '<div class="lp-svg-tools">' +
      '<button type="button" class="lp-svg-tool" data-act="fold" title="' + (folded ? '展开卡片' : '折叠卡片') + '" aria-label="折叠卡片">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg></button>' +
      '<button type="button" class="lp-svg-tool" data-act="money" title="' + (masked ? '显示金额' : '隐藏金额') + '" aria-label="' + (masked ? '显示金额' : '隐藏金额') + '">' + eyeSvg + '</button>' +
      '<button type="button" class="lp-svg-tool danger" data-act="del" title="删除储值卡" aria-label="删除储值卡">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16"/><path d="M9 7V5h6v2"/><path d="M6 7l1 13h10l1-13"/></svg></button>' +
      '</div></div></div>' +
      '<div class="lp-svg-body">' +
      '<div class="lp-svg-meta">' + esc(metaLine.join(' · ')) + '</div>' +
      (times > 0 ? '<div class="lp-svg-bar"><i style="width:' + pct + '%"></i></div>' : '') +
      '<div class="acts-main"><button type="button" class="lp-svg-btn primary" data-act="use">记一笔消费</button>' +
      '<button type="button" class="lp-svg-btn" data-act="detail">详情</button></div>' +
      '<div class="lp-svg-acts"><button type="button" class="lp-svg-btn" data-act="edit">编辑</button>' +
      '<button type="button" class="lp-svg-btn" data-act="archive">归档</button></div>' +
      '</div></div>';
  }

  function renderSection(force) {
    if (!isAccountsPage()) {
      var old = document.querySelector('.lp-svg');
      if (old) old.remove();
      return;
    }
    var c = ctx();
    var list = svList();
    var meta = readMeta();
    var sig = svSignature(list, meta) + '#' + list.length;
    var host = sectionHost();
    if (!host) return;
    markNativeCards();
    var sec = host.querySelector('.lp-svg');

    // 没有储值卡：整块不显示，原生卡全部恢复
    if (!list.length) {
      if (sec) sec.remove();
      nativeCards().forEach(function (card) { card.classList.remove('lp-on-sv'); });
      lastSig = '';
      return;
    }
    if (!sec) {
      sec = document.createElement('div');
      sec.className = 'lp-svg';
      // 紧跟在「储蓄账户」分类后面，保持与现金/储蓄/信用同级
      var anchor = null;
      [].slice.call(host.children).forEach(function (blk) {
        var h = blk.querySelector('h2');
        if (h && (h.textContent || '').trim() === '储蓄账户') anchor = blk;
      });
      if (anchor && anchor.parentElement === host) host.insertBefore(sec, anchor.nextSibling);
      else host.appendChild(sec);
    } else if (!force && sig === lastSig) {
      return;
    }
    lastSig = sig;

    var total = list.reduce(function (s, a) { return s + (Number(a.balance) || 0); }, 0);
    var lockedAny = list.some(function (a) { return isMasked(a.id); });
    var closed = readFold();
    sec.className = 'lp-svg' + (closed ? ' lp-svg-closed' : '');
    sec.innerHTML = '<button type="button" class="lp-svg-head">' +
      '<div class="ttl"><svg class="arw" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m6 9 6 6 6-6"/></svg>' +
      '<div><h2>储值卡账户</h2><p class="cnt">' + list.length + ' 个账户</p></div></div>' +
      '<div class="sum">' + (lockedAny ? '****' : money(total)) + '</div></button>' +
      '<div class="lp-svg-grid">' + list.map(function (a) { return cardHtml(a, meta); }).join('') + '</div>';

    // 隐藏原生同账户卡片，避免重复显示
    var names = list.map(function (a) { return a.name; });
    nativeCards().forEach(function (card) {
      var n = nameOfCard(card);
      if (names.indexOf(n) >= 0) card.classList.add('lp-on-sv');
      else card.classList.remove('lp-on-sv');
    });
    fixGroupHeaders();

    if (!sec.dataset.bound) {
      sec.dataset.bound = '1';
      sec.addEventListener('click', onSectionClick);
    }
  }

  /* 有些原生卡片没被别的侧车打上 .lp-account-card，这里按结构补齐，保证编辑/拖拽都能命中 */
  function markNativeCards() {
    var grids = [].slice.call(document.querySelectorAll('.space-y-6 .grid'));
    grids.forEach(function (grid) {
      if (grid.closest('.lp-svg')) return;
      [].slice.call(grid.children).forEach(function (c) {
        if (c.classList.contains('lp-account-card') || c.classList.contains('lp-svg-card')) return;
        var cn = ' ' + (c.className || '') + ' ';
        if (cn.indexOf(' rounded-xl ') >= 0 && cn.indexOf(' border ') >= 0) c.classList.add('lp-account-card');
      });
    });
  }

  /* 原生分组头部：把被移出的储值卡从「N 个账户 / 合计」里扣掉 */
  function fixGroupHeaders() {
    var grids = [].slice.call(document.querySelectorAll('.grid'));
    grids.forEach(function (grid) {
      if (!grid.querySelector('.lp-account-card')) return;
      if (grid.closest('.lp-svg')) return;
      var cards = [].slice.call(grid.querySelectorAll('.lp-account-card'));
      var hidden = cards.filter(function (c) { return c.classList.contains('lp-on-sv'); });
      var header = grid.parentElement && grid.parentElement.querySelector('button');
      if (!header) return;
      var p = header.querySelector('p');
      var sumEl = header.querySelector('.text-right .tabular-nums, .text-right div');
      var visible = cards.length - hidden.length;
      if (!hidden.length) {
        if (p && p.dataset.lpFixed) {
          p.textContent = visible + ' 个账户';
          p.dataset.lpFixed = '';
        }
        return;
      }
      if (p) {
        var want = visible + ' 个账户';
        if ((p.textContent || '').trim() !== want) p.textContent = want;
        p.dataset.lpFixed = '1';
      }
      if (sumEl) {
        var c = ctx();
        var names = cards.filter(function (x) { return !x.classList.contains('lp-on-sv'); }).map(nameOfCard);
        var locked = false;
        var total = 0;
        (c && c.accounts || []).forEach(function (a) {
          if (names.indexOf(a.name) < 0) return;
          if (isMasked(a.id)) locked = true;
          total += Number(a.balance) || 0;
        });
        var txt = locked ? '****' : money(total);
        if ((sumEl.textContent || '').trim() !== txt) sumEl.textContent = txt;
      }
    });
  }

  function onSectionClick(e) {    var head = e.target.closest('.lp-svg-head');
    if (head) {
      var sec = head.closest('.lp-svg');
      var closed = sec.classList.toggle('lp-svg-closed');
      writeFold(closed);
      return;
    }
    var card = e.target.closest('.lp-svg-card');
    if (!card) return;
    var btn = e.target.closest('button');
    if (!btn) return;
    var id = card.getAttribute('data-id');
    var name = card.getAttribute('data-name');
    var act = btn.getAttribute('data-act');
    var c = ctx();
    if (!c || !id) return;
    if (act === 'use') {
      if (window.__lpSvApi) window.__lpSvApi.openRecord(id);
      return;
    }
    if (act === 'detail') {
      if (window.__lpSvApi) window.__lpSvApi.openDetail(id);
      return;
    }
    if (act === 'edit') { openSvEdit(id); return; }
    if (act === 'fold') {
      // 单卡折叠/展开：只切 class，不重建 DOM，避免闪烁
      var folded = card.classList.toggle('lp-svg-card-closed');
      setCardFolded(id, folded);
      btn.setAttribute('title', folded ? '展开卡片' : '折叠卡片');
      return;
    }
    if (act === 'money') {
      var nowMasked = isMasked(id);
      setMasked(id, !nowMasked);
      renderSection(true);
      return;
    }
    if (act === 'archive') {
      confirmDlg({ title: '归档这张储值卡？', desc: '归档后不再出现在储值卡列表，可在账户页「已归档」里恢复。', okText: '归档' })
        .then(function (ok) {
          if (!ok) return;
          try { c.archiveAccount(id); toast('已归档「' + name + '」'); } catch (err) { toast('归档失败', 'error'); }
          setTimeout(function () { renderSection(true); }, 400);
        });
      return;
    }
    if (act === 'del') {
      deleteSv(id, name);
    }
  }

  function deleteSv(id, name) {
    var c = ctx();
    if (!c) return;
    var txCount = (c.transactions || []).filter(function (t) { return t.accountId === id; }).length;
    confirmDlg({
      title: '删除储值卡「' + name + '」？',
      desc: '该账户下有 ' + txCount + ' 条流水，删除账户会一并清除这些流水，余额统计也会同步更新。\n删除后可在右下角「撤销」里恢复。',
      danger: true,
      okText: '确认删除'
    }).then(function (ok) {
      if (!ok) return;
      try {
        if (window.__lpOps && window.__lpOps.beforeChange) window.__lpOps.beforeChange();
        c.deleteAccount(id);
        var m = readMeta(); delete m[id]; writeMeta(m);
        toast('已删除「' + name + '」，可撤销');
      } catch (err) { toast('删除失败：' + (err && err.message || err), 'error'); }
      setTimeout(function () { renderSection(true); }, 500);
    });
  }

  /* ---------------- 储值卡编辑 ---------------- */
  function openSvEdit(id) {
    var c = ctx();
    if (!c) return;
    var a = (c.accounts || []).filter(function (x) { return x.id === id; })[0];
    if (!a) return;
    var meta = readMeta()[id] || {};
    var mask = document.createElement('div');
    mask.className = 'lp-svedit-mask';
    mask.innerHTML = '<div class="lp-svedit"><h3>编辑储值卡</h3>' +
      '<label>账户名称</label><input data-f="name" type="text" value="' + esc(a.name) + '">' +
      '<div class="two"><div><label>当前余额</label><input data-f="balance" type="number" step="0.01" value="' + Number(a.balance || 0) + '"></div>' +
      '<div><label>储值总额</label><input data-f="total" type="number" step="0.01" value="' + (meta.totalAmount != null ? meta.totalAmount : '') + '"></div></div>' +
      '<div class="two"><div><label>总次数</label><input data-f="times" type="number" min="0" step="1" value="' + (meta.times != null ? meta.times : '') + '"></div>' +
      '<div><label>已用次数</label><input data-f="used" type="number" min="0" step="1" value="' + (meta.used != null ? meta.used : 0) + '"></div></div>' +
      '<div class="two"><div><label>有效期至</label><input data-f="expire" type="date" value="' + (meta.expire || '') + '"></div>' +
      '<div><label>联系方式</label><input data-f="phone" type="text" value="' + esc(meta.phone || '') + '"></div></div>' +
      '<label class="ck"><input data-f="autoTodo" type="checkbox"' + (meta.autoTodo ? ' checked' : '') + '>到期前生成待办提醒</label>' +
      '<div class="lp-svedit-b"><button type="button" data-r="0">取消</button><button type="button" class="ok" data-r="1">保存</button></div></div>';
    document.body.appendChild(mask);
    function close() { mask.remove(); }
    mask.addEventListener('click', function (e) {
      if (e.target === mask) return close();
      var b = e.target.closest('button');
      if (!b) return;
      if (b.getAttribute('data-r') === '0') return close();
      var g = function (k) {
        var n = mask.querySelector('[data-f="' + k + '"]');
        if (!n) return '';
        return n.type === 'checkbox' ? n.checked : n.value;
      };
      var name = String(g('name') || '').trim();
      if (!name) { toast('账户名称不能为空', 'error'); return; }
      var balance = Number(g('balance'));
      var total = Number(g('total'));
      var times = Number(g('times'));
      var used = Number(g('used'));
      var expire = String(g('expire') || '');
      var phone = String(g('phone') || '').trim();
      var autoTodo = !!g('autoTodo');
      if (isNaN(balance)) { toast('余额格式不正确', 'error'); return; }
      if (times < 0 || used < 0) { toast('次数不能为负数', 'error'); return; }
      if (times && used > times) { toast('已用次数不能大于总次数', 'error'); return; }
      try {
        if (name !== a.name) c.updateAccount(id, { name: name });
        if (Math.abs(balance - Number(a.balance || 0)) > 0.001) c.setAccountBalance(id, balance);
        var m = readMeta();
        m[id] = {
          times: times || 0,
          used: used || 0,
          expire: expire,
          phone: phone,
          totalAmount: isNaN(total) ? 0 : total,
          autoTodo: autoTodo
        };
        writeMeta(m);
        toast('已保存「' + name + '」');
        close();
        lastSig = '';
        setTimeout(function () { renderSection(true); }, 350);
      } catch (err) {
        toast('保存失败：' + (err && err.message || err), 'error');
      }
    });
  }

  /* ---------------- 长按进入编辑 + 拖动排序 ---------------- */
  var editMode = false;
  var lpTimer = null, startPt = null, dragCard = null, dragStartY = 0, dragMoved = false;

  function ensureBar() {
    var bar = document.querySelector('.lp-acct-editbar');
    if (!bar) {
      bar = document.createElement('div');
      bar.className = 'lp-acct-editbar';
      bar.innerHTML = '<span><b>编辑账户</b> · 拖动卡片调整顺序</span><button type="button">完成</button>';
      bar.addEventListener('click', function (e) {
        if (e.target.closest('button')) exitEdit();
      });
      document.body.appendChild(bar);
    }
    return bar;
  }
  function enterEdit() {
    if (editMode) return;
    editMode = true;
    document.body.classList.add('lp-acct-edit');
    ensureBar();
    try { if (navigator.vibrate) navigator.vibrate(12); } catch (e) { }
  }

  /* 桌面端没有长按习惯，给一个看得见的「编辑排序」入口 */
  function ensureManageBtn() {
    if (window.innerWidth < 769) return;
    var toggles = [].slice.call(document.querySelectorAll('button')).filter(function (b) {
      return /^(卡片模式|列表模式)$/.test((b.textContent || '').trim());
    });
    if (!toggles.length) return;
    var box = toggles[0].parentElement;
    if (!box || box.querySelector('.lp-acct-manage')) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'lp-acct-manage';
    btn.textContent = '编辑排序';
    btn.title = '进入编辑模式：拖动卡片调整顺序，可折叠 / 隐藏 / 编辑 / 归档 / 删除';
    btn.addEventListener('click', function (e) { e.stopPropagation(); enterEdit(); });
    box.insertBefore(btn, box.firstChild);
  }
  function exitEdit() {
    if (!editMode) return;
    editMode = false;
    document.body.classList.remove('lp-acct-edit');
    var d = document.querySelector('.lp-acct-dragging');
    if (d) d.classList.remove('lp-acct-dragging');
  }

  function cardOf(t) {
    return t && t.closest ? (t.closest('.lp-account-card') || t.closest('.lp-svg-card')) : null;
  }

  function onDown(e) {
    if (!isAccountsPage()) return;
    if (e.button !== undefined && e.button !== 0) return;
    if (dragCard) { dragCard.classList.remove('lp-acct-dragging'); dragCard.style.transform = ''; dragCard = null; }
    var card = cardOf(e.target);
    if (!card) return;
    if (e.target.closest('button')) return;
    if (editMode) {
      startDrag(card, e);
      return;
    }
    startPt = { x: e.clientX, y: e.clientY };
    clearTimeout(lpTimer);
    lpTimer = setTimeout(function () {
      lpTimer = null;
      enterEdit();
      startDrag(card, e);
    }, 520);
  }

  function onMove(e) {
    if (lpTimer) {
      if (startPt && (Math.abs(e.clientX - startPt.x) > 9 || Math.abs(e.clientY - startPt.y) > 9)) {
        clearTimeout(lpTimer);
        lpTimer = null;
      }
      return;
    }
    if (!dragCard) return;
    e.preventDefault();
    var dy = e.clientY - dragStartY;
    window.__lpDragMoves = (window.__lpDragMoves || 0) + 1;
    if (Math.abs(dy) > 4) dragMoved = true;
    dragCard.style.transform = 'translateY(' + dy + 'px) scale(1.02)';
    var parent = dragCard.parentElement;
    var sibs = [].slice.call(parent.children).filter(function (n) {
      return n !== dragCard && !n.classList.contains('lp-on-sv') && (n.classList.contains('lp-account-card') || n.classList.contains('lp-svg-card'));
    });
    for (var i = 0; i < sibs.length; i++) {
      var r = sibs[i].getBoundingClientRect();
      var mid = r.top + r.height / 2;
      if (e.clientY < mid && sibs[i].compareDocumentPosition(dragCard) & Node.DOCUMENT_POSITION_FOLLOWING) {
        parent.insertBefore(dragCard, sibs[i]);
        dragStartY = e.clientY;
        dragCard.style.transform = 'translateY(0) scale(1.02)';
        break;
      }
      if (e.clientY > mid && sibs[i].compareDocumentPosition(dragCard) & Node.DOCUMENT_POSITION_PRECEDING) {
        parent.insertBefore(dragCard, sibs[i].nextSibling);
        dragStartY = e.clientY;
        dragCard.style.transform = 'translateY(0) scale(1.02)';
        break;
      }
    }
  }

  function startDrag(card, e) {
    if (card.getAttribute('draggable') === 'true') card.setAttribute('draggable', 'false');
    dragCard = card;
    dragStartY = e.clientY;
    dragMoved = false;
    card.classList.add('lp-acct-dragging');
    try { card.setPointerCapture && card.setPointerCapture(e.pointerId); } catch (err) { }
  }

  function onUp() {
    if (lpTimer) { clearTimeout(lpTimer); lpTimer = null; }
    if (!dragCard) return;
    var card = dragCard;
    card.classList.remove('lp-acct-dragging');
    card.style.transform = '';
    dragCard = null;
    if (dragMoved) commitOrder(card);
    window.__lpDragLog = { moved: dragMoved, ids: window.__lpDragIds || null, moves: window.__lpDragMoves || 0 };
    dragMoved = false;
  }

  function accountByCard(card) {
    var c = ctx();
    if (!c) return null;
    var name = card.classList.contains('lp-svg-card') ? card.getAttribute('data-name') : nameOfCard(card);
    var hits = (c.accounts || []).filter(function (a) { return a.name === name; });
    return hits[0] || null;
  }

  function commitOrder(card) {
    var parent = card.parentElement;
    var cards = [].slice.call(parent.children).filter(function (n) {
      // 储值卡在原生分组里是被隐藏的副本，不能参与排序
      return (n.classList.contains('lp-account-card') || n.classList.contains('lp-svg-card')) && !n.classList.contains('lp-on-sv');
    });
    var meta = readMeta();
    var ids = cards.map(function (n) {
      var a = accountByCard(n);
      return a && !meta[a.id] ? a.id : null;
    }).filter(Boolean);
    if (ids.length < 2) return;
    window.__lpDragIds = ids;
    var c = ctx();
    if (!c) return;

    if (parent.closest('.lp-svg')) {
      // 储值卡：本地顺序即可
      writeOrder(ids);
      lastSig = '';
      toast('排序已保存');
      return;
    }
    // 原生分组：重排同类型账户的 sortIndex（储值卡排在末尾并沿用本地顺序）
    var first = (c.accounts || []).filter(function (a) { return a.id === ids[0]; })[0];
    if (!first) return;
    var norm = function (t) {
      return t === 'cash' ? 'cash' : ['debit_card', 'wechat', 'alipay', 'other'].indexOf(t) >= 0 ? 'savings' :
        t === 'credit_card' ? 'credit' : t === 'investment' ? 'investment' : 'other';
    };
    var kind = norm(first.type);
    var meta = readMeta();
    var same = (c.accounts || []).filter(function (a) {
      return norm(a.type) === kind && !!a.archived === !!first.archived && !meta[a.id];
    }).sort(function (a, b) { return (a.sortIndex || 0) - (b.sortIndex || 0); });
    var rest = same.filter(function (a) { return ids.indexOf(a.id) < 0; }).map(function (a) { return a.id; });
    var finalIds = ids.concat(rest);
    finalIds.forEach(function (id, i) {
      var acc = (c.accounts || []).filter(function (a) { return a.id === id; })[0];
      if (!acc) return;
      if (acc.sortIndex !== (i + 1) * 10) c.updateAccount(id, { sortIndex: (i + 1) * 10 });
    });
    toast('排序已保存');
  }

  document.addEventListener('pointerdown', onDown, true);
  document.addEventListener('pointermove', onMove, true);
  document.addEventListener('pointerup', onUp, true);
  document.addEventListener('pointercancel', onUp, true);
  /* 手机端：拖拽/长按待触发期间禁止页面滚动，否则手势会被浏览器接管 */
  document.addEventListener('touchmove', function (e) {
    if ((dragCard || lpTimer) && e.cancelable) e.preventDefault();
  }, { passive: false });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && editMode) exitEdit();
  }, true);
  window.__lpAccDebug = { enter: enterEdit, exit: exitEdit, state: function () { return { edit: editMode, drag: !!dragCard, timer: !!lpTimer }; } };

  /* 原生卡片的「删除」用我们自己的二次确认，避免在手机上点了没反应 */
  function deleteNative(name) {
    var c = ctx();
    if (!c) return;
    var a = (c.accounts || []).filter(function (x) { return x.name === name && !readMeta()[x.id]; })[0];
    if (!a) return;
    var txCount = (c.transactions || []).filter(function (t) { return t.accountId === a.id; }).length;
    confirmDlg({
      title: '删除账户「' + name + '」？',
      desc: (txCount ? '该账户下有 ' + txCount + ' 条流水，删除账户会一并清除这些流水。\n' : '该账户下暂无流水。\n') +
        '删除后余额与统计会同步更新，可在右下角「撤销」里恢复。',
      danger: true,
      okText: '确认删除'
    }).then(function (ok) {
      if (!ok) return;
      try { c.deleteAccount(a.id); toast('已删除「' + name + '」，可撤销'); }
      catch (err) { toast('删除失败：' + (err && err.message || err), 'error'); }
    });
  }

  document.addEventListener('click', function (e) {
    var btn = e.target.closest && e.target.closest('.lp-account-card button');
    if (!btn) return;
    if ((btn.textContent || '').trim() !== '删除') return;
    if (!btn.closest('.lp-acct-actions') && !btn.closest('.lp-acct-footer')) return;
    e.preventDefault();
    e.stopPropagation();
    var card = btn.closest('.lp-account-card');
    deleteNative(nameOfCard(card));
  }, true);

  /* 桌面端 hover 按钮与长按共存：单击时如果只是点了一下，不要进编辑 */
  document.addEventListener('click', function (e) {
    if (!editMode) return;
    if (e.target.closest('.lp-acct-editbar')) return;
    if (e.target.closest('button')) return;
    if (e.target.closest('.lp-account-card') || e.target.closest('.lp-svg-card')) { }
  }, true);

  /* 离开账户页自动退出编辑 */
  function tick() {
    window.__lpAccTicks = (window.__lpAccTicks || 0) + 1;
    try {
      ensureCss();
      if (!isAccountsPage()) {
        if (editMode) exitEdit();
        var sec = document.querySelector('.lp-svg');
        if (sec) sec.remove();
        return;
      }
      renderSection(false);
      ensureManageBtn();
    } catch (err) {
      window.__lpAccErr = (err && err.message || String(err)) + ' @ ' + (err && err.stack || '').split('\n')[1];
    }
  }
  setInterval(tick, 800);
  setTimeout(tick, 500);
  window.addEventListener('popstate', function () { setTimeout(tick, 300); });
})();
