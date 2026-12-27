/* 顶部工具条 / 筛选条固定：账户、流水、人情、投资四页在窗口内滚动时，
   把页面顶部那几块（快捷操作、汇总额、筛选）吸附在导航栏下方，只让下方列表滚动。
   只加 class / style，不移动、不删除 React 节点。 */
(function () {
  'use strict';
  if (window.__lpStickyTopReady) return;
  window.__lpStickyTopReady = true;

  var STYLE_ID = 'lp-stk-css';
  var NAV_H = 65;      // 顶部导航条高度
  var GAP = 0;   // 块与块之间不留缝，滚动时内容不会从缝里穿过

  function ensureCss() {
    if (document.getElementById(STYLE_ID)) return;
    var s = document.createElement('style');
    s.id = STYLE_ID;
    s.textContent = [
      '.lp-stk{position:sticky!important;z-index:30;}',
      /* 透明区块（标题/快捷操作行）平时保持透明，只有吸附在导航下方时才浮出薄纱，
         这样不滚动时不会在自定义壁纸上留一条色带 */
      '.lp-stk-glass{transition:background-color .18s ease,backdrop-filter .18s ease,border-radius .18s ease;}',
      '.lp-stk.lp-stk-on{background:var(--background)!important;box-shadow:0 1px 0 rgba(0,0,0,.04);}'
    ].join('\n');
    document.head.appendChild(s);
  }

  function pageBox() {
    var main = document.querySelector('main');
    if (!main) return null;
    var divs = main.querySelectorAll('div');
    for (var i = 0; i < divs.length; i++) {
      if (String(divs[i].className || '').indexOf('max-w-7xl') >= 0) return divs[i];
    }
    return null;
  }

  function findBlock(box, re) {
    if (!box) return null;
    var kids = box.children;
    for (var i = 0; i < kids.length; i++) {
      var t = (kids[i].innerText || '').replace(/\s+/g, ' ');
      if (re.test(t)) return kids[i];
    }
    return null;
  }

  function targets() {
    var box = pageBox();
    if (!box) return [];
    var p = location.pathname.replace(/\/+$/, '') || '/';
    if (p === '/accounts') {
      return [findBlock(box, /新增账户/), findBlock(box, /总资产/), findBlock(box, /编辑排序/)];
    }
    if (p === '/transactions') {
      return [findBlock(box, /条记录/), findBlock(box, /收支方向/)];
    }
    if (p === '/renqing') {
      var rqHead = box.children[0];
      var rq = [];
      if (rqHead && (rqHead.getBoundingClientRect().height || 0) <= 100) rq.push(rqHead);
      rq.push(findBlock(box, /往来人数/), findBlock(box, /搜索往来对象/));
      return rq;
    }
    if (p === '/investments') {
      var ivHead = box.children[0];
      var iv = [];
      if (ivHead && (ivHead.getBoundingClientRect().height || 0) <= 100) iv.push(ivHead);
      iv.push(findBlock(box, /持仓市值|累计投入/));
      return iv;
    }
    return [];
  }

  function apply() {
    var list = targets();
    var keep = list.filter(Boolean);

    /* 其他页面残留清理 */
    var marked = document.querySelectorAll('.lp-stk');
    for (var i = 0; i < marked.length; i++) {
      if (keep.indexOf(marked[i]) < 0) {
        marked[i].classList.remove('lp-stk');
        marked[i].classList.remove('lp-stk-glass');
        marked[i].style.removeProperty('top');
      }
    }
    if (!keep.length) return;

    var top = NAV_H;   /* 首块紧贴导航，避免中间露一条滚动残影 */
    for (var j = 0; j < keep.length; j++) {
      var el = keep[j];
      /* 只有块里真的摆着大卡片（高 ≥120px）时才算卡片区，不加薄纱；
         标题行/快捷操作行里的按钮也是 rounded，不能因此误判 */
      var isCard = false;
      var cards = el.querySelectorAll('.rounded-xl, .rounded-lg');
      for (var k = 0; k < cards.length; k++) {
        if ((cards[k].getBoundingClientRect().height || 0) >= 120) { isCard = true; break; }
      }
      if (!isCard) {
        var own = String(el.className || '');
        if (own.indexOf('lp-metric-grid') >= 0 || own.indexOf('space-y-6') >= 0) isCard = true;
      }
      el.classList.add('lp-stk');
      if (isCard) el.classList.remove('lp-stk-glass');
      else el.classList.add('lp-stk-glass');
      el.style.setProperty('top', top + 'px', 'important');
      var h = el.getBoundingClientRect().height || el.offsetHeight || 0;
      top += Math.round(h) + GAP;
    }
    updateGlass();
  }

  /* 只有真正吸附住的时候才显示薄纱背景 */
  function updateGlass() {
    var els = document.querySelectorAll('.lp-stk');
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      var top = parseFloat(el.style.top) || 0;
      var rect = el.getBoundingClientRect();
      var stuck = rect.top <= top + 1.5 && rect.bottom > top + 8;
      if (stuck !== el.classList.contains('lp-stk-on')) el.classList.toggle('lp-stk-on', stuck);
    }
  }

  function boot() {
    ensureCss();
    apply();
    updateGlass();
    var timer = null;
    try {
      var mo = new MutationObserver(function () {
        if (timer) return;
        timer = setTimeout(function () {
          timer = null;
          try { apply(); } catch (e) { /* 忽略 */ }
        }, 120);
      });
      mo.observe(document.body, { childList: true, subtree: true });
    } catch (e) { /* 忽略 */ }
    setInterval(function () { apply(); updateGlass(); }, 1500);
    window.addEventListener('resize', apply);
    window.addEventListener('scroll', updateGlass, { passive: true });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
