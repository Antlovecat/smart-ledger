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
      /* 用属性选择器隐藏 React 自己的数字：!important 不会因重渲染被清掉 */
      '[data-lp-nw="1"]{font-size:0!important;color:transparent!important;line-height:0!important;}',
      '[data-lp-nw="1"] .lp-nw-val{font-size:24px!important;line-height:1.2!important;font-weight:700!important;letter-spacing:-.01em;}',
      '[data-lp-nw="1"] .lp-nw-sub{font-size:12px!important;line-height:1.7!important;font-weight:400!important;}',
      '@media(min-width:768px){[data-lp-nw="1"] .lp-nw-val{font-size:30px!important;}}',
      '.lp-nw-val{color:var(--foreground);display:inline-block;}',
      '.lp-nw-val.lp-nw-neg{color:var(--destructive);}',
      '.lp-nw-sub{color:var(--muted-foreground);display:inline-block;}',
      '.lp-nw-sub b{color:var(--foreground);font-weight:600;}'
    ].join('\n');
    document.head.appendChild(s);
  }

  /* 在 React 管理的文字节点旁追加自己的数字，React 重渲染后会自动补回 */
  function paint(node, text, cls, neg) {
    if (!node) return;
    var wanted = '1';
    if (node.getAttribute('data-lp-nw') !== wanted) node.setAttribute('data-lp-nw', wanted);
    var span = node.querySelector('.' + cls);
    if (!span) {
      span = document.createElement('span');
      span.className = cls;
      node.appendChild(span);
    }
    if (span.textContent !== text) span.textContent = text;
    if (cls === 'lp-nw-val') span.classList.toggle('lp-nw-neg', !!neg);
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
    if (location.pathname !== '/') return;
    var acc = accountsTotals();
    var inv = investValue();
    var totalAssets = acc.assets + inv.value;
    var net = totalAssets - acc.liab;

    var netCard = cardOf('净资产');
    if (netCard) {
      var val = netCard.querySelector('.tabular-nums');
      paint(val, fmt(net), 'lp-nw-val', net < 0);
      var subs = netCard.querySelectorAll('div');
      var assetLine = null;
      for (var i = 0; i < subs.length; i++) {
        var tx = (subs[i].textContent || '').trim();
        if (/^资产\s/.test(tx) && !subs[i].querySelector('.lp-nw-sub')) { assetLine = subs[i]; break; }
      }
      if (assetLine) {
        paint(assetLine, '资产 ' + fmt(totalAssets) + '（含投资 ' + fmt(inv.value) + '）', 'lp-nw-sub');
      }
    }
    var liabCard = cardOf('负债');
    if (liabCard) {
      var lv = liabCard.querySelector('.tabular-nums');
      paint(lv, fmt(acc.liab), 'lp-nw-val');
    }
  }

  function tick() {
    ensureCss();
    patchDashboard();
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