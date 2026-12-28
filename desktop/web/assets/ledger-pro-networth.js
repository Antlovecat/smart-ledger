/* 总资产 / 总负债口径：总资产＝账户资产＋投资持仓市值；总负债＝信用卡＋贷款
   隐藏金额时：顶部三项汇总一律 ****（与账户卡同口径），且用 CSS 伪元素绘制，
   不插入 DOM 子节点 —— React 每次重渲染会 textContent 赋值清掉子节点，
   旧做法（追加 span）就会让星号在「有/无」之间抖动，看起来就是闪烁。 */
(function () {
  'use strict';
  if (window.__lpNetWorthReady) return;
  window.__lpNetWorthReady = true;

  var KEY = '__miaoda___global____:__app_pac_all_data_v1';

  function num(v) { var n = Number(v); return isFinite(n) ? n : 0; }
  function readData() {
    try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; }
  }
  function fmt(n) {
    var v = Math.round(num(n) * 100) / 100;
    var neg = v < 0;
    v = Math.abs(v);
    var s = v.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return (neg ? '-¥' : '¥') + s;
  }

  function isLiability(a) {
    if (!a) return false;
    if (a.type === 'credit_card' || a.type === 'loan') return true;
    if (a.type === 'borrow' && a.borrow && a.borrow.direction === 'in') return true;
    return false;
  }

  function accountsTotals() {
    var d = readData();
    var assets = 0, liab = 0;
    (d.accounts || []).forEach(function (a) {
      if (!a || a.archived) return;
      if (a.type === 'credit_card') {
        var used = num(a.creditCard && a.creditCard.usedAmount);
        liab += used > 0 ? used : Math.abs(Math.min(0, num(a.balance)));
        return;
      }
      if (isLiability(a)) {
        liab += Math.abs(Math.min(0, num(a.balance)));
        return;
      }
      assets += Math.max(0, num(a.balance));
    });
    return { assets: assets, liab: liab };
  }

  /* 投资持仓市值：优先用投资模块的口径（基金/存单 + 贵金属/期货 + 定期理财） */
  function investValue() {
    try {
      if (typeof window.__lpInvestTotals === 'function') {
        var t = window.__lpInvestTotals();
        if (t && isFinite(Number(t.value))) return { value: num(t.value), from: 'module' };
      }
    } catch (e) { }
    var d = readData(), v = 0;
    (d.investments || []).forEach(function (x) {
      var q = num(x && x.quantity), p = num(x && x.currentPrice);
      v += (q > 0 && p > 0) ? q * p : num(x && x.totalCost);
    });
    return { value: v, from: 'fallback' };
  }

  /* 数据层是否处于隐藏金额状态（不碰 DOM，可在首帧前判断）
     账户卡右上角眼睛按钮写的是 ledgerpro:sv-mask-v1（id→1）。
     注意：只认「账户还在」的遮码记录。账户被删掉后键会残留，
     若不校验就会永久把顶部锁成星号（用户看到的就是「都没隐藏却还是 ****」）。 */
  var MASK_KEY = 'ledgerpro:sv-mask-v1';
  /* 账户「解锁查看」是 App 内的解锁：React 把它记在内存里的已解锁集合。
     侧车脚本读不到 React 内存，所以由 ledger-pro-account-eye.js 观察卡片按钮
     （重新加锁 = 已解锁）写一份解锁表，这里据此判断「这个隐藏账户此刻是否露着金额」。
     解锁表已改为 localStorage 持久化：关闭时的显示/隐藏状态决定下次打开的状态。 */
  var UNLOCK_KEY = 'ledgerpro:unlock-v1';
  var VISIBLE_KEY = 'ledgerpro:acct-visible-v1';
  function unlockMap() {
    try {
      var raw = localStorage.getItem(VISIBLE_KEY);
      if (raw === null) raw = sessionStorage.getItem(UNLOCK_KEY) || '{}';
      var u = JSON.parse(raw || '{}');
      return (u && typeof u === 'object') ? u : {};
    } catch (e) { return {}; }
  }
  function maskMap() {
    try {
      var m = JSON.parse(localStorage.getItem(MASK_KEY) || '{}');
      return (m && typeof m === 'object') ? m : {};
    } catch (e) { return {}; }
  }
  function aliveAccounts() {
    var list = [], map = {};
    (readData().accounts || []).forEach(function (a) {
      if (!a || !a.id) return;
      /* 已销户（archived）的账户不在任何列表里显示，但它们身上常带着 isHidden=true
         （销户时顺手写上的）。把它们算进「是否隐藏」，就会出现
         「账户页每张卡都露着真金额，首页却永远一片星号、输密码解锁也没用」——
         归档账户永远不会被解锁，判断永远成立。所以这里彻底排除。 */
      if (a.archived === true) return;
      list.push(a);
      map[a.id] = a;
    });
    return { list: list, map: map };
  }
  function lockedByData() {
    var alive = aliveAccounts();
    var m = maskMap();
    var ghost = [];
    for (var k in m) {
      if (!Object.prototype.hasOwnProperty.call(m, k) || !m[k]) continue;
      if (alive.map[k]) return true;
      ghost.push(k);
    }
    /* 顺手清掉已删账户留下的遮码键，避免以后又莫名锁上 */
    if (ghost.length) {
      try {
        var clean = {};
        for (var kk in m) {
          if (!Object.prototype.hasOwnProperty.call(m, kk) || !m[kk]) continue;
          if (alive.map[kk]) clean[kk] = 1;
        }
        localStorage.setItem(MASK_KEY, JSON.stringify(clean));
      } catch (e3) { }
    }
    /* 原生账户卡右上角「隐藏账户」按钮写的是 accounts[].isHidden。
       它和眼睛按钮（ledgerpro:sv-mask-v1）是两套入口，用户用哪个都得认。
       但 isHidden 只表示「加过锁」，不代表此刻还遮着：用户点了「解锁查看」
       之后卡片已经露金额，若还按 isHidden 一直遮，就会「卡片有金额、
       看板顶部永远星号」。解锁表（UNLOCK_KEY，会话级）里有的账户算已解锁。 */
    var um = unlockMap();
    for (var i = 0; i < alive.list.length; i++) {
      var a = alive.list[i];
      if (a.isHidden === true && !um[a.id]) return true;
      if (a.amountMasked === true || a.masked === true) return true;
    }
    return false;
  }

  /* ---------------- 样式 ---------------- */
  function ensureCss() {
    if (document.getElementById('lp-nw-css')) return;
    if (!document.head) return;
    var s = document.createElement('style');
    s.id = 'lp-nw-css';
    s.textContent = [
      /* 原生文本压透明，数字改用伪元素画：伪元素不占 React 的子节点，
         重渲染也不会被清掉，星号就不会一闪一没。 */
      '[data-lp-nw]{color:transparent!important;position:relative;}',
      '[data-lp-nw]::after{content:attr(data-lp-txt);position:absolute;left:0;top:0;right:0;bottom:0;display:flex;align-items:center;font-size:var(--lp-fs,inherit);line-height:inherit!important;white-space:nowrap;overflow:hidden;color:var(--foreground)!important;}',
      '[data-lp-nw="1"]::after{font-weight:700!important;letter-spacing:-.01em;}',
      '[data-lp-nw="2"]::after{font-weight:400!important;color:var(--muted-foreground)!important;}',
      '[data-lp-nw][data-lp-neg="1"]::after{color:var(--destructive)!important;}',
      /* 隐藏金额态的兜底：React 刚渲染出真值、还没被标记的那几帧也一律透明 */
      'html.lp-nw-lock .lp-metric-grid .tabular-nums{color:transparent!important;}',
      'html.lp-nw-lock .lp-metric-grid .tabular-nums:not([data-lp-nw]){position:relative;}',
      'html.lp-nw-lock .lp-metric-grid .tabular-nums:not([data-lp-nw])::after{content:"****";position:absolute;left:0;top:0;right:0;bottom:0;display:flex;align-items:center;font-weight:700!important;font-size:inherit;line-height:inherit!important;color:var(--foreground)!important;}'
    ].join('\n');
    document.head.appendChild(s);
  }

  /* 把要显示的文字写到属性上，由 CSS 伪元素渲染 */
  function paint(node, text, cls, neg) {
    if (!node) return;
    var mode = (cls === 'lp-nw-sub') ? '2' : '1';
    if (node.getAttribute('data-lp-nw') !== mode) node.setAttribute('data-lp-nw', mode);
    if (node.getAttribute('data-lp-txt') !== text) node.setAttribute('data-lp-txt', text);
    if (neg) node.setAttribute('data-lp-neg', '1');
    else if (node.getAttribute('data-lp-neg')) node.removeAttribute('data-lp-neg');
    /* 长金额按长度降字号，避免数字冲出卡片 */
    var len = String(text).length;
    var fs = len > 14 ? '0.66em' : (len > 11 ? '0.82em' : '');
    if (fs) node.style.setProperty('--lp-fs', fs);
    else node.style.removeProperty('--lp-fs');
  }

  /* 兜底：属性还在但没有任何显示文本的节点，撤掉属性让原生数字恢复 */
  function sweep() {
    var nodes = document.querySelectorAll('[data-lp-nw]');
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      var t = n.getAttribute('data-lp-txt');
      if (t == null || t === '') n.removeAttribute('data-lp-nw');
    }
  }

  function cardOf(labelText) {
    var all = document.querySelectorAll('div');
    for (var i = 0; i < all.length; i++) {
      var el = all[i];
      if (!el.firstElementChild) continue;
      var t = (el.textContent || '').replace(/\s+/g, '');
      if (t.indexOf(labelText) !== 0) continue;
      var cls = String(el.className || '');
      if (cls.indexOf('rounded') < 0 && cls.indexOf('border') < 0) continue;
      return el;
    }
    return null;
  }

  /* 是否处于「隐藏金额」状态。
     账户页一旦有账户卡渲染出来，就完全以卡片金额为准（用户眼睛看到什么就是什么）；
     卡片还没出来（首帧、分组全折叠）或首页没有卡片时，才回落到数据层的遮码记录。
     绝不能拿整段 textContent 去 indexOf('****') —— 顶部汇总本身就被打成 ****，
     一旦把顶部/表格行算进来，就会「自己看到自己的星号」从而永久锁死，
     表现就是所有账户都没隐藏、上面却一直是星号。 */
  /* 看板上唯一可信的真相是「React 自己怎么渲染顶部指标」：
     它隐藏时写 '****'，解锁后写真金额。侧车脚本的星号画在伪元素上，textContent 始终是 React 原值，
     所以在这里读到的就是 React 的判断，不会自己看到自己。
     之前只看数据层的 isHidden + 解锁表：用户在看板/别处解锁（React 只把 id 记在内存里）时解锁表是空的，
     于是卡片已经露出金额、看板仍被我们强行打码 —— 就是「解锁了首页还是星号」这个反复出现的毛病。
     返回 true=已隐藏、false=已解锁、null=顶部指标还没渲染出来。 */
  var TOP_LABELS = ['净资产', '总资产', '总负债', '负债'];
  function reactDashboardLocked() {
    var sawMoney = false, sawStar = false;
    for (var i = 0; i < TOP_LABELS.length; i++) {
      var card = cardOf(TOP_LABELS[i]);
      if (!card) continue;
      var v = card.querySelector('.tabular-nums');
      if (!v) continue;
      var t = (v.textContent || '').trim();
      if (!t) continue;
      if (t.indexOf('****') >= 0) sawStar = true;
      else if (MONEY_RE.test(t)) sawMoney = true;
    }
    if (sawMoney) return false;
    if (sawStar) return true;
    return null;
  }

  function pageLocked() {
    /* 首页：App 已经显示真金额（reactDashboardLocked 返回 false）就立刻解除打码；
       App 显示星号时，还要再看数据层 —— 因为 App 会把「已销户」账户的隐藏标记也算进去，
       那种情况下账户页其实全都露着金额，不该跟着打码。只有真正在用、且没被解锁的账户
       处于隐藏态时，首页才跟着打码。 */
    if (location.pathname === '/') {
      var rr = reactDashboardLocked();
      if (rr === false) return false;
      return lockedByData();
    }
    if (location.pathname === '/accounts') {
      try {
        var cards = document.querySelectorAll('.lp-account-card, .lp-svg-card');
        if (cards.length) {
          for (var i = 0; i < cards.length; i++) {
            var val = cards[i].querySelector('.lp-svc-amt, .text-right > .text-lg, .text-lg.font-bold');
            if (!val) continue;
            if ((val.textContent || '').indexOf('****') >= 0) return true;
          }
          return false;
        }
      } catch (e) { /* 忽略 */ }
    }
    if (lockedByData()) return true;
    /* 兜底：看板里已经有别的模块打出真星号（投资概览、本月收支等都各自有隐藏联动），
       说明用户此刻确实处在隐藏态，只是入口不是我们能读到的那两套记录 ——
       这时也得跟着打码，否则就会出现「账户页、流水页都打码了，看板还在露真数」。
       注意：本脚本自己画的星号在伪元素里，textContent 仍是真值，不会把自己算进来。 */
    if (location.pathname === '/') {
      try {
        var boxes = document.querySelectorAll('div.rounded-xl');
        for (var j = 0; j < boxes.length; j++) {
          if ((boxes[j].textContent || '').indexOf('****') >= 0) return true;
        }
      } catch (e2) { }
    }
    return false;
  }

  /* 隐藏金额状态：顶部三项汇总统一显示 ****（与账户卡保持同一口径） */
  function hideTotals() {
    try { document.documentElement.classList.add('lp-nw-lock'); } catch (e0) { }
    var assetCard = cardOf('总资产');
    if (assetCard) paint(assetCard.querySelector('.tabular-nums'), '****', 'lp-nw-val', false);

    var netCard = cardOf('净资产');
    if (netCard) {
      paint(netCard.querySelector('.tabular-nums'), '****', 'lp-nw-val', false);
      var lines = netCard.querySelectorAll('div');
      for (var i = 0; i < lines.length; i++) {
        if (/^资产\s/.test((lines[i].textContent || '').trim())) { paint(lines[i], '****', 'lp-nw-sub', false); break; }
      }
    }

    var liabCard = cardOf('总负债') || cardOf('负债');
    if (liabCard) paint(liabCard.querySelector('.tabular-nums'), '****', 'lp-nw-val', false);

    /* 顶部指标区里其它没识别到的数字也一并打码，避免漏一两个真数 */
    var grid = document.querySelector('.lp-metric-grid');
    if (grid) {
      var nums = grid.querySelectorAll('.tabular-nums');
      for (var k = 0; k < nums.length; k++) {
        var el = nums[k];
        var cur = el.getAttribute('data-lp-txt');
        if (cur == null || cur === '') paint(el, '****', 'lp-nw-val', false);
      }
    }
  }

  /* 首页「账户概览」卡：锁定时逐账户余额也要打码。
     否则被隐藏的那个账户余额还明摆着，拿它一加就能反推出总资产。 */
  function overviewCard() {
    var cards = document.querySelectorAll('div.rounded-xl');
    for (var i = cards.length - 1; i >= 0; i--) {
      var t = (cards[i].textContent || '').replace(/\s+/g, '');
      if (t.indexOf('账户概览') === 0) return cards[i];
    }
    return null;
  }

  function maskOverview() {
    var card = overviewCard();
    if (!card) return;
    var spans = card.querySelectorAll('span.tabular-nums');
    for (var i = 0; i < spans.length; i++) {
      var sp = spans[i];
      if ((sp.textContent || '').indexOf('¥') < 0) continue;
      if (sp.getAttribute('data-lp-txt') !== '****') {
        paint(sp, '****', 'lp-nw-val', false);
        sp.setAttribute('data-lp-mask', '1');   /* 标记：只回收自己加的星号 */
      }
    }
  }

  function unmaskOverview() {
    var vs = document.querySelectorAll('[data-lp-mask]');
    for (var i = 0; i < vs.length; i++) {
      var v = vs[i];
      v.removeAttribute('data-lp-mask');
      v.removeAttribute('data-lp-nw');
      v.removeAttribute('data-lp-txt');
      v.removeAttribute('data-lp-neg');
      try { v.style.removeProperty('--lp-fs'); } catch (e) { }
    }
  }

  /* 看板上凡是纯金额的叶子节点（¥12,345.67 / +¥1.00 / -¥2.00）一律打码。
     首页不只有净资产/负债两卡：本月收支、投资概览（持仓市值/累计投入/累计收益）、
     收支日历结余、近期流水金额…… 漏一个就能把被隐藏的账户余额反推出来。 */
  var MONEY_RE = /^[+\-−]?\s*¥\s*[\d,]+(\.\d+)?$/;
  var PCT_RE = /^[+\-−]?\s*\d+(\.\d+)?\s*%$/;
  /* 「结余 ¥0.00」这类短前缀 + 金额的混合文本：保留前缀，金额抹成星号 */
  var MIX_RE = /^([^\d¥]{1,6})\s*¥\s*[\d,]+(\.\d+)?$/;

  function maskMoneyNodes() {
    var nodes = document.querySelectorAll('span,div,p,b,strong,td,em');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (el.children.length) continue;
      var t = (el.textContent || '').trim();
      if (!t) continue;
      var text = '';
      if (MONEY_RE.test(t)) text = '****';
      else {
        var mm = t.match(MIX_RE);
        if (mm) text = mm[1].trim() + ' ****';
      }
      if (!text && PCT_RE.test(t)) {
        /* 收益率只打投资概览卡里的，图表刻度/预算进度里的百分比不动 */
        var host = el.closest ? el.closest('div.rounded-xl') : null;
        if (host && (host.textContent || '').indexOf('投资概览') >= 0) text = '****';
      }
      if (!text) continue;
      paint(el, text, 'lp-nw-val', false);
      el.setAttribute('data-lp-mask', '1');
    }
  }

  function maskOverview() {
    maskMoneyNodes();
  }

  function patchDashboard() {
    var path = location.pathname;
    /* 数据看板与账户管理都用同一套口径：总资产＝账户资产＋投资市值，净资产＝总资产−负债 */
    if (path !== '/' && path !== '/accounts') return;
    var locked = pageLocked();
    if (locked) {
      hideTotals();
      if (path === '/') maskOverview();
      return;
    }
    if (path === '/') unmaskOverview();
    try { document.documentElement.classList.remove('lp-nw-lock'); } catch (e1) { }
    var acc = accountsTotals();
    var inv = investValue();
    var totalAssets = acc.assets + inv.value;
    var net = totalAssets - acc.liab;

    var assetCard = cardOf('总资产');
    if (assetCard) {
      paint(assetCard.querySelector('.tabular-nums'), fmt(totalAssets), 'lp-nw-val', totalAssets < 0);
      var asub = assetCard.querySelector('[data-lp-nw="2"]');
      if (asub) asub.setAttribute('data-lp-txt', '含投资 ' + fmt(inv.value));
    }

    var netCard = cardOf('净资产');
    if (netCard) {
      paint(netCard.querySelector('.tabular-nums'), fmt(net), 'lp-nw-val', net < 0);
      var subs = netCard.querySelectorAll('div');
      var assetLine = null;
      for (var i = 0; i < subs.length; i++) {
        var tx = (subs[i].textContent || '').trim();
        if (/^资产\s/.test(tx)) { assetLine = subs[i]; break; }
      }
      if (assetLine) {
        paint(assetLine, '资产 ' + fmt(totalAssets) + '（含投资 ' + fmt(inv.value) + '）', 'lp-nw-sub');
      }
    }

    var liabCard = cardOf('总负债') || cardOf('负债');
    if (liabCard) {
      paint(liabCard.querySelector('.tabular-nums'), fmt(acc.liab), 'lp-nw-val');
    }
  }

  function tick() {
    ensureCss();
    patchDashboard();
    sweep();
  }

  /* React 重渲染会改文本，但我们的属性还在、伪元素仍在，只需在值变化时补属性 */
  var mo = null, moTimer = null;
  function watch() {
    if (mo || !document.body) return;
    mo = new MutationObserver(function () {
      /* 连续变化时不断顺延而不是直接丢弃，保证最后一次渲染后立刻补打码 */
      if (moTimer) clearTimeout(moTimer);
      moTimer = setTimeout(function () {
        moTimer = null;
        try { mo.disconnect(); } catch (e) { }
        try { patchDashboard(); } catch (e2) { }
        try { mo.observe(document.body, { childList: true, subtree: true, characterData: true }); } catch (e3) { }
      }, 16);
    });
    try { mo.observe(document.body, { childList: true, subtree: true, characterData: true }); } catch (e) { }
  }

  function boot() {
    ensureCss();
    patchDashboard();
    watch();
  }

  /* 先按数据层把锁挂上，React 第一帧渲染真值时就已经是透明的 */
  try {
    ensureCss();
    if (lockedByData()) document.documentElement.classList.add('lp-nw-lock');
  } catch (e) { }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  /* 300ms 兜底：页面切换瞬间观察者可能被打断，缩短空档避免真实金额闪一下 */
  setInterval(tick, 300);
})();
