/* 总资产 / 总负债口径：总资产＝账户资产＋投资持仓市值；总负债＝信用卡＋贷款 */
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
      if (a.type === 'loan' || (a.type === 'borrow' && a.borrow && a.borrow.direction === 'in')) {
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

  /* ---------------- 样式 ---------------- */
  function ensureCss() {
    if (document.getElementById('lp-nw-css')) return;
    var s = document.createElement('style');
    s.id = 'lp-nw-css';
    s.textContent = [
      /* 原生数字只做「透明」，不改变行高/字号，保证多张卡片数值仍在同一水平线 */
      '[data-lp-nw="1"]{color:transparent!important;position:relative;}',
      /* 自己的数字绝对定位覆盖在同一位置，字号继承原生那一行（30px/12px 各随其位） */
      '[data-lp-nw="1"] .lp-nw-val{position:absolute;left:0;top:0;right:0;bottom:0;display:flex;align-items:center;font-size:inherit;line-height:inherit!important;font-weight:700!important;letter-spacing:-.01em;white-space:nowrap;color:var(--foreground)!important;}',
      '[data-lp-nw="1"] .lp-nw-sub{position:absolute;left:0;top:0;right:0;bottom:0;display:flex;align-items:center;font-size:inherit;line-height:inherit!important;font-weight:400!important;white-space:nowrap;overflow:hidden;color:var(--muted-foreground)!important;}',
      '.lp-nw-val.lp-nw-neg{color:var(--destructive)!important;}',
      '.lp-nw-sub b{color:var(--foreground);font-weight:600;}'
    ].join('\n');
    document.head.appendChild(s);
  }

  /* 在 React 管理的文字节点旁追加自己的数字，React 重渲染后会自动补回 */
  function paint(node, text, cls, neg) {
    if (!node) return;
    var span = node.querySelector('.' + cls);
    if (!span) {
      span = document.createElement('span');
      span.className = cls;
      node.appendChild(span);
    }
    /* 先有自己追加的节点，再加隐藏属性，避免出现「原数字被隐藏、新数字没插入」的空白 */
    if (node.getAttribute('data-lp-nw') !== '1') node.setAttribute('data-lp-nw', '1');
    if (span.textContent !== text) span.textContent = text;
    if (cls === 'lp-nw-val') span.classList.toggle('lp-nw-neg', !!neg);
    fit(span, node);
  }

  /* 金额位数多时按容器宽度自动缩字号，避免数字冲出卡片 */
  function fit(span, node) {
    try {
      span.style.fontSize = '';
      var max = node.clientWidth || 0;
      if (!max) return;
      var size = parseFloat(getComputedStyle(span).fontSize) || 24;
      var guard = 0;
      while (span.scrollWidth > max + 1 && size > 12 && guard < 24) {
        size -= 1;
        span.style.fontSize = size + 'px';
        guard++;
      }
    } catch (e) { /* 忽略 */ }
  }

  /* 兜底：属性还在但没有我们的节点（React 重建过），就撤掉属性让原生数字重新可见 */
  function sweep() {
    var nodes = document.querySelectorAll('[data-lp-nw="1"]');
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (!n.querySelector('.lp-nw-val') && !n.querySelector('.lp-nw-sub')) n.removeAttribute('data-lp-nw');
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

  function patchDashboard() {
    var path = location.pathname;
    /* 数据看板与账户管理都用同一套口径：总资产＝账户资产＋投资市值，净资产＝总资产−负债 */
    if (path !== '/' && path !== '/accounts') return;
    var acc = accountsTotals();
    var inv = investValue();
    var totalAssets = acc.assets + inv.value;
    var net = totalAssets - acc.liab;

    var assetCard = cardOf('总资产');
    if (assetCard) {
      var av = assetCard.querySelector('.tabular-nums');
      paint(av, fmt(totalAssets), 'lp-nw-val', totalAssets < 0);
      var asub = assetCard.querySelector('.lp-nw-sub');
      if (asub) asub.textContent = '含投资 ' + fmt(inv.value);
    }

    var netCard = cardOf('净资产');
    if (netCard) {
      var val = netCard.querySelector('.tabular-nums');
      paint(val, fmt(net), 'lp-nw-val', net < 0);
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
      var lv = liabCard.querySelector('.tabular-nums');
      paint(lv, fmt(acc.liab), 'lp-nw-val');
    }
  }

  function tick() {
    ensureCss();
    patchDashboard();
    sweep();
  }

  /* React 重渲染会清掉我们追加的节点，用观察者尽快补回（自身写入时先断开，避免自激） */
  var mo = null, moTimer = null;
  function watch() {
    if (mo || !document.body) return;
    mo = new MutationObserver(function () {
      if (moTimer) return;
      moTimer = setTimeout(function () {
        moTimer = null;
        try { mo.disconnect(); } catch (e) { }
        try { patchDashboard(); } catch (e2) { }
        try { mo.observe(document.body, { childList: true, subtree: true }); } catch (e3) { }
      }, 80);
    });
    try { mo.observe(document.body, { childList: true, subtree: true }); } catch (e) { }
  }

  function boot() {
    ensureCss();
    patchDashboard();
    watch();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  setInterval(tick, 1200);
})();