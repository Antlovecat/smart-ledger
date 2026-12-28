/* 已销户账户收纳到「设置 → 数据概况」

   以前销户账户会以卡片形式挂在账户管理页底部，既占地方又容易看花眼。
   现在：
   1）账户管理页不再显示销户账户卡片（只加 class 用 CSS 隐藏，不动 React 的节点结构）；
   2）设置页数据概况里多一张「已销户账户」卡片，显示数量与清单，可逐个删除；
   3）删除只摘掉账户本身，历史流水照旧保留（流水记的是 accountId，不再参与资产/负债/筛选口径）。 */
(function () {
  var DATA_KEY = '__miaoda___global____:__app_pac_all_data_v1';
  var DATA_SUFFIX = '__app_pac_all_data_v1';
  var COLLAPSED_KEY = '__miaoda___global____:__pac_collapsed_accounts_v1';
  var FLAG_KEY = 'ledgerpro:arch-just-deleted';

  function appDataKey() {
    try {
      if (localStorage.getItem(DATA_KEY) !== null) return DATA_KEY;
      var keys = Object.keys(localStorage);
      for (var i = 0; i < keys.length; i++) if (keys[i].slice(-DATA_SUFFIX.length) === DATA_SUFFIX) return keys[i];
    } catch (e) { }
    return DATA_KEY;
  }
  function readAppData() {
    try { return JSON.parse(localStorage.getItem(appDataKey()) || '{}') || {}; } catch (e) { return {}; }
  }
  function writeAppData(d) {
    try { localStorage.setItem(appDataKey(), JSON.stringify(d)); return true; } catch (e) { return false; }
  }
  function archivedAccounts() {
    var list = (readAppData().accounts || []).filter(function (a) { return a && a.id && a.archived === true; });
    list.sort(function (a, b) { return (a.sortIndex || 0) - (b.sortIndex || 0); });
    return list;
  }

  function typeLabel(t) {
    var map = {
      cash: '现金', debit_card: '储蓄卡', credit_card: '信用卡', wechat: '微信',
      alipay: '支付宝', other: '其他', investment: '投资', loan: '贷款', borrow: '借入'
    };
    return map[t] || '账户';
  }
  function money(n) {
    var v = Number(n) || 0;
    var s = Math.abs(v).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return (v < 0 ? '-¥' : '¥') + s;
  }

  /* ---------- 一、账户管理页隐藏销户卡片 ---------- */
  function ensureStyle() {
    if (document.getElementById('lp-arch-style')) return;
    var st = document.createElement('style');
    st.id = 'lp-arch-style';
    st.textContent = [
      '.lp-arch-card-gone{display:none !important;}',
      '.lp-arch-group-gone{display:none !important;}',
      '.lp-arch-panel{margin-top:12px;}',
      '.lp-arch-row{display:flex;align-items:center;gap:10px;padding:10px 0;border-top:1px solid rgba(125,125,125,.18);}',
      '.lp-arch-row:first-of-type{border-top:none;}',
      '.lp-arch-main{min-width:0;flex:1;}',
      '.lp-arch-name{font-size:13px;font-weight:600;line-height:1.35;word-break:break-all;}',
      '.lp-arch-sub{font-size:11px;opacity:.62;margin-top:2px;}',
      '.lp-arch-amt{font-size:13px;font-variant-numeric:tabular-nums;margin-right:4px;}',
      '.lp-arch-del{border:1px solid rgba(220,80,80,.55);color:#d84a4a;background:transparent;border-radius:999px;font-size:11px;padding:3px 10px;cursor:pointer;line-height:1.4;}',
      '.lp-arch-del:hover{background:rgba(220,80,80,.1);}',
      '.lp-arch-del.armed{background:#d84a4a;border-color:#d84a4a;color:#fff;}',
      '.lp-arch-empty{font-size:12px;opacity:.6;padding:6px 0;}',
      '.lp-arch-toast{position:fixed;left:50%;transform:translateX(-50%);bottom:88px;background:rgba(30,30,30,.9);color:#fff;font-size:12px;padding:8px 14px;border-radius:999px;z-index:9999;}'
    ].join('\n');
    (document.head || document.documentElement).appendChild(st);
  }

  /* 归档账户那一组只剩「已归档」标题挂在页面底部，也一起收掉 */
  function hideArchivedGroup() {
    if (!document.querySelector('.lp-arch-card-gone')) return;
    var nodes = document.querySelectorAll('div,span,h2,h3,p');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (el.children.length > 1 || !el.offsetParent) continue;
      var t = (el.textContent || '').replace(/\s+/g, '');
      if (t !== '已归档' && t !== '已销户账户' && t !== '已销户') continue;
      if (el.closest('.lp-arch-card-gone')) continue;
      var row = el.parentElement || el;
      var section = row.parentElement;
      if (section && section !== document.body) {
        var cards = section.querySelectorAll('.rounded-xl');
        var gone = section.querySelectorAll('.lp-arch-card-gone');
        if (cards.length && cards.length === gone.length) {
          section.classList.add('lp-arch-group-gone');
          continue;
        }
      }
      row.classList.add('lp-arch-group-gone');
    }
  }

  function hideArchivedCards() {
    var list = archivedAccounts();
    if (!list.length) return;
    var marks = {};
    list.forEach(function (a) { marks[a.id] = 1; if (a.name) marks[a.name] = 1; });
    /* 只认卡片本身：账户页卡片是 rounded-xl，文字很短（名称+类型+金额+两个按钮）。
       绝不能往上爬祖先，否则会把整个分组甚至整页一起藏掉。 */
    var nodes = document.querySelectorAll('.rounded-xl');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      var t = (el.textContent || '').replace(/\s+/g, '');
      if (!t || t.length > 120) continue;
      var hit = false;
      for (var k in marks) { if (t.indexOf(k) >= 0) { hit = true; break; } }
      if (!hit) continue;
      el.classList.add('lp-arch-card-gone');
    }
  }

  /* ---------- 二、设置页数据概况里加「已销户账户」卡片 ---------- */
  /* 设置页的分组被 ledger-pro-settings-nesting.js 改成了折叠块：
     每个分组是一个 .lp-acc-head 容器，标题和内容都在这块里面。
     我们这张卡要挂在「数据概况」那一块的末尾，跟着它一起展开/收起。 */
  function profileSection() {
    var heads = document.querySelectorAll('.lp-acc-head');
    for (var i = 0; i < heads.length; i++) {
      if ((heads[i].textContent || '').indexOf('数据概况') >= 0) return heads[i];
    }
    return null;
  }

  function buildPanel(list) {
    var panel = document.createElement('div');
    panel.id = 'lp-arch-panel';
    panel.className = 'lp-arch-panel';
    var wrap = document.createElement('div');
    wrap.className = 'rounded-xl border border-border bg-card';
    wrap.style.cssText = 'padding:14px 16px;';
    panel.appendChild(wrap);

    var head = document.createElement('div');
    head.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;';
    var h = document.createElement('div');
    h.innerHTML = '<div style="font-size:14px;font-weight:700;">已销户账户</div>' +
      '<div style="font-size:11px;opacity:.62;margin-top:3px;">销户后账户不再计入资产、负债与账户列表，但历史流水照旧保留。删除账户只摘掉这个账户本身，不删它的流水。</div>';
    var badge = document.createElement('div');
    badge.style.cssText = 'font-size:12px;font-weight:700;padding:3px 10px;border-radius:999px;background:rgba(125,125,125,.16);white-space:nowrap;';
    badge.textContent = '共 ' + list.length + ' 个';
    head.appendChild(h);
    head.appendChild(badge);
    wrap.appendChild(head);

    if (!list.length) {
      var empty = document.createElement('div');
      empty.className = 'lp-arch-empty';
      empty.textContent = '暂无已销户账户。';
      wrap.appendChild(empty);
      return panel;
    }

    var rows = document.createElement('div');
    rows.style.marginTop = '10px';
    list.forEach(function (a) {
      var row = document.createElement('div');
      row.className = 'lp-arch-row';

      var main = document.createElement('div');
      main.className = 'lp-arch-main';
      var nm = document.createElement('div');
      nm.className = 'lp-arch-name';
      nm.textContent = a.name || '已销户账户';
      var sub = document.createElement('div');
      sub.className = 'lp-arch-sub';
      sub.textContent = typeLabel(a.type) + (a.archivedAt ? (' · 销户于 ' + String(a.archivedAt).slice(0, 10)) : '');
      main.appendChild(nm);
      main.appendChild(sub);

      var amt = document.createElement('div');
      amt.className = 'lp-arch-amt';
      amt.textContent = money(a.balance);
      if (Number(a.balance) < 0) amt.style.color = '#d84a4a';

      var del = document.createElement('button');
      del.className = 'lp-arch-del';
      del.type = 'button';
      del.textContent = '删除';
      del.setAttribute('data-lp-arch-del', a.id);
      del.addEventListener('click', function (ev) {
        ev.stopPropagation();
        if (!del.classList.contains('armed')) {
          del.classList.add('armed');
          del.textContent = '确认删除';
          setTimeout(function () {
            if (!del.isConnected) return;
            del.classList.remove('armed');
            del.textContent = '删除';
          }, 5000);
          return;
        }
        deleteAccount(a.id, a.name || '已销户账户');
      });

      row.appendChild(main);
      row.appendChild(amt);
      row.appendChild(del);
      rows.appendChild(row);
    });
    wrap.appendChild(rows);
    return panel;
  }

  function deleteAccount(id, name) {
    var d = readAppData();
    var before = (d.accounts || []).length;
    d.accounts = (d.accounts || []).filter(function (a) { return !a || a.id !== id; });
    if ((d.accounts || []).length === before) return;
    writeAppData(d);
    /* 顺手清掉这个账户残留的遮码 / 折叠记录，避免别的页面再读到幽灵 id */
    try {
      var m = JSON.parse(localStorage.getItem('ledgerpro:sv-mask-v1') || '{}');
      if (m && m[id]) { delete m[id]; localStorage.setItem('ledgerpro:sv-mask-v1', JSON.stringify(m)); }
    } catch (e1) { }
    try {
      var c = JSON.parse(localStorage.getItem(COLLAPSED_KEY) || '{}');
      if (c && c[id]) { delete c[id]; localStorage.setItem(COLLAPSED_KEY, JSON.stringify(c)); }
    } catch (e2) { }
    try {
      var u = JSON.parse(sessionStorage.getItem('ledgerpro:unlock-v1') || '{}');
      if (u && u[id]) { delete u[id]; sessionStorage.setItem('ledgerpro:unlock-v1', JSON.stringify(u)); }
    } catch (e3) { }
    try {
      sessionStorage.setItem(FLAG_KEY, JSON.stringify({ id: id, name: name, at: Date.now() }));
    } catch (e4) { }
    /* 应用的账本状态在 React 内存里，改完数据重载一次让所有页面按新账户表重算 */
    location.reload();
  }

  function toast(msg) {
    var t = document.createElement('div');
    t.className = 'lp-arch-toast';
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(function () { try { t.remove(); } catch (e) { } }, 3200);
  }

  function openProfileGroup() {
    var section = profileSection();
    if (!section) return false;
    /* 已经展开就不用再点（点击会把它收起来） */
    var panel = document.getElementById('lp-arch-panel');
    if (panel && panel.offsetParent) return true;
    try { section.click(); } catch (e) { }
    return true;
  }

  function mountSettings() {
    if (location.pathname !== '/settings') return;
    var section = profileSection();
    if (!section) return;
    var list = archivedAccounts();
    var exist = document.getElementById('lp-arch-panel');
    var sig = list.map(function (a) { return a.id + a.name + a.balance; }).join('|');
    if (exist && exist.getAttribute('data-lp-sig') === sig && exist.parentElement === section) return;
    var panel = buildPanel(list);
    panel.setAttribute('data-lp-sig', sig);
    if (exist && exist.isConnected) exist.remove();
    /* 挂在「数据概况」这一块的末尾，跟着分组一起展开 */
    section.appendChild(panel);
  }

  function consumeFlag() {
    var raw = null;
    try { raw = sessionStorage.getItem(FLAG_KEY); } catch (e) { return; }
    if (!raw) return;
    try { sessionStorage.removeItem(FLAG_KEY); } catch (e2) { }
    var info = {};
    try { info = JSON.parse(raw) || {}; } catch (e3) { }
    if (!info || !info.at || Date.now() - info.at > 20000) return;
    var tries = 0;
    var iv = setInterval(function () {
      tries++;
      if (tries > 16) { clearInterval(iv); return; }
      if (location.pathname !== '/settings') { clearInterval(iv); return; }
      if (openProfileGroup()) {
        clearInterval(iv);
        setTimeout(function () {
          toast('已删除账户「' + (info.name || '') + '」，它的历史流水已保留');
          setTimeout(mountSettings, 500);
        }, 600);
      }
    }, 400);
  }

  function tick() {
    ensureStyle();
    if (location.pathname === '/accounts') { hideArchivedCards(); hideArchivedGroup(); }
    else if (location.pathname === '/settings') mountSettings();
  }

  var pending = false;
  function schedule() {
    if (pending) return;
    pending = true;
    var run = function () { pending = false; tick(); };
    if (typeof queueMicrotask === 'function') queueMicrotask(run);
    else setTimeout(run, 0);
  }
  try {
    new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
  } catch (e) { }
  window.addEventListener('popstate', function () { setTimeout(tick, 60); setTimeout(tick, 400); });
  window.__lpArchivedPanel = mountSettings;
  setInterval(tick, 700);
  setTimeout(consumeFlag, 300);
  setTimeout(tick, 200);
})();
