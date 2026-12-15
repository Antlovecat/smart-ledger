/* 手机端细节：同步球可拖动吸附、锁屏页隐藏同步球、筛选后「查看全部流水」按钮 */
(function () {
  'use strict';
  if (window.__lpShellReady) return;
  window.__lpShellReady = true;

  var POS_KEY = 'ledgerpro:syncfab-pos-v1';

  function isMobile() { return window.innerWidth <= 820; }

  /* ---------------- 样式 ---------------- */
  function ensureCss() {
    if (document.getElementById('lp-shell-css')) return;
    var s = document.createElement('style');
    s.id = 'lp-shell-css';
    s.textContent = [
      /* 锁屏/进入页：同步球先藏起来，解锁后由脚本放出来 */
      'html.lp-locked #lpSyncFab{display:none!important;}',
      '#lpSyncFab{touch-action:none;-webkit-user-select:none;user-select:none;transition:width .18s ease,height .18s ease,border-radius .18s ease,right .18s ease,left .18s ease,opacity .18s ease;}',
      '#lpSyncFab.lp-fab-dragging{transition:none!important;opacity:.88;}',
      /* 吸附边缘后的侧边条 */
      '#lpSyncFab.lp-fab-strip{width:9px!important;height:46px!important;border-radius:6px!important;font-size:0!important;box-shadow:0 4px 12px rgba(15,118,110,.28)!important;opacity:.92;}',
      '#lpSyncFab.lp-fab-strip::after{content:"";display:block;width:3px;height:18px;border-radius:2px;background:rgba(255,255,255,.85);}',
      '#lpSyncFab.lp-fab-strip.lp-side-right{right:0!important;}',
      '#lpSyncFab.lp-fab-strip.lp-side-left{right:auto!important;left:0!important;}',

      /* 筛选后的「查看全部流水」 */
      '.lp-tx-all-row{display:flex;justify-content:flex-end;margin:0 0 8px;}',
      '.lp-tx-all-btn{display:inline-flex;align-items:center;gap:5px;height:30px;padding:0 12px;border-radius:9px;border:1px solid var(--primary);background:var(--primary);color:var(--primary-foreground);font-size:12px;font-weight:700;cursor:pointer;box-shadow:0 2px 8px rgba(15,118,110,.18);}',
      '.lp-tx-all-btn:active{opacity:.86;}',
      '@media(max-width:640px){.lp-tx-all-btn{width:100%;justify-content:center;}}'
    ].join('\n');
    document.head.appendChild(s);
  }

  /* ---------------- 锁屏判定 ---------------- */
  function isLocked() {
    try {
      var pw = document.querySelector('#app-lock-password, input[type="password"]');
      if (pw && pw.getClientRects().length && getComputedStyle(pw).visibility !== 'hidden') return true;
      var root = document.getElementById('root');
      if (root && !root.children.length) return true;
      var nav = document.querySelector('a[href="/settings"],a[href="/accounts"]');
      if (!nav && pw) return true;
    } catch (e) { }
    return false;
  }

  function syncLockClass() {
    var locked = isLocked();
    document.documentElement.classList.toggle('lp-locked', locked);
    return locked;
  }

  /* ---------------- 同步球：拖动 + 吸附 ---------------- */
  function readPos() {
    try {
      var s = JSON.parse(localStorage.getItem(POS_KEY) || 'null');
      if (s && typeof s === 'object') {
        return { side: s.side === 'left' ? 'left' : 'right', y: Number(s.y) || 0, strip: !!s.strip };
      }
    } catch (e) { }
    return { side: 'right', y: 0, strip: false };
  }
  function savePos(p) {
    try { localStorage.setItem(POS_KEY, JSON.stringify(p)); } catch (e) { }
  }

  var fabState = readPos();

  function applyPos(fab) {
    if (!fab || !isMobile()) return;
    var vh = window.innerHeight || 800;
    var strip = fabState.strip;
    var h = strip ? 46 : 52;
    var y = Math.max(8, Math.min(vh - h - 8, fabState.y || (vh * 0.72)));
    fab.style.top = Math.round(y) + 'px';
    fab.style.bottom = 'auto';
    fab.style.position = 'fixed';
    if (fabState.side === 'left') {
      fab.style.left = strip ? '0px' : '14px';
      fab.style.right = 'auto';
    } else {
      fab.style.right = strip ? '0px' : '14px';
      fab.style.left = 'auto';
    }
    fab.classList.toggle('lp-fab-strip', strip);
    fab.classList.toggle('lp-side-left', fabState.side === 'left');
    fab.classList.toggle('lp-side-right', fabState.side === 'right');
  }

  function enhanceFab() {
    var fab = document.getElementById('lpSyncFab');
    if (!fab || !isMobile()) return;
    syncLockClass();
    if (fab.dataset.lpDrag === '1') { applyPos(fab); return; }
    fab.dataset.lpDrag = '1';

    var dragging = false, moved = false, startX = 0, startY = 0, originTop = 0, originLeft = 0, justDragged = false;

    /* 侧边条状态下点一下只还原成小球，不直接打开同步面板；刚拖完的那一下也不要当成点击 */
    fab.addEventListener('click', function (e) {
      if (justDragged) {
        justDragged = false;
        e.stopImmediatePropagation();
        e.preventDefault();
        return;
      }
      if (fabState.strip) {
        e.stopImmediatePropagation();
        e.preventDefault();
        fabState.strip = false;
        savePos(fabState);
        applyPos(fab);
      }
    }, true);

    fab.addEventListener('pointerdown', function (e) {
      if (!isMobile()) return;
      dragging = true; moved = false;
      startX = e.clientX; startY = e.clientY;
      var r = fab.getBoundingClientRect();
      originTop = r.top; originLeft = r.left;
      fab.classList.add('lp-fab-dragging');
      fab.style.right = 'auto'; fab.style.bottom = 'auto';
      fab.style.left = Math.round(originLeft) + 'px';
      fab.style.top = Math.round(originTop) + 'px';
      try { fab.setPointerCapture(e.pointerId); } catch (err) { }
    });

    fab.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      var dx = e.clientX - startX, dy = e.clientY - startY;
      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) moved = true;
      if (!moved) return;
      var w = fab.offsetWidth, h = fab.offsetHeight;
      var nx = Math.max(0, Math.min(window.innerWidth - w, originLeft + dx));
      var ny = Math.max(8, Math.min(window.innerHeight - h - 8, originTop + dy));
      fab.style.left = Math.round(nx) + 'px';
      fab.style.top = Math.round(ny) + 'px';
    });

    function end(e) {
      if (!dragging) return;
      dragging = false;
      fab.classList.remove('lp-fab-dragging');
      if (!moved) { applyPos(fab); return; }
      justDragged = true;
      setTimeout(function () { justDragged = false; }, 400);
      var r = fab.getBoundingClientRect();
      var centerX = r.left + r.width / 2;
      var ratio = centerX / Math.max(1, window.innerWidth);
      if (ratio < 0.5) fabState.side = 'left';
      else fabState.side = 'right';
      fabState.y = r.top;
      fabState.strip = true;   // 拖完自动吸附成侧边条
      savePos(fabState);
      applyPos(fab);
    }
    fab.addEventListener('pointerup', end);
    fab.addEventListener('pointercancel', end);

    applyPos(fab);
  }

  window.addEventListener('resize', function () {
    var fab = document.getElementById('lpSyncFab');
    if (fab) applyPos(fab);
  });

  /* ---------------- 筛选后「查看全部流水」 ---------------- */
  function filterActive(card) {
    if (!card) return false;
    var inputs = card.querySelectorAll('input');
    for (var i = 0; i < inputs.length; i++) {
      var v = String(inputs[i].value || '').trim();
      if (v) return true;
    }
    var combos = card.querySelectorAll('button[role="combobox"]');
    for (var j = 0; j < combos.length; j++) {
      var t = String(combos[j].textContent || '').trim();
      if (t && t !== '全部账户' && t !== '全部分类' && t !== '全部类型' && t !== '全部') return true;
    }
    return false;
  }

  /* 就地清空筛选，不再整页刷新（避免闪回登录页） */
  var DEFAULTS = { '全部账户': 1, '全部分类': 1, '全部类型': 1, '全部': 1 };

  function pev(el, type) {
    try {
      el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerType: 'mouse', isPrimary: true, button: 0 }));
    } catch (e) { }
  }

  function wait(ms) {
    return new Promise(function (r) { setTimeout(r, ms); });
  }

  function pickDefault(trigger) {
    return new Promise(function (resolve) {
      pev(trigger, 'pointerdown');
      pev(trigger, 'pointerup');
      try { trigger.click(); } catch (e) { }
      wait(260).then(function () {
        var opts = document.querySelectorAll('[role="option"]');
        var def = null;
        for (var i = 0; i < opts.length; i++) {
          if (DEFAULTS[String(opts[i].textContent || '').trim()]) { def = opts[i]; break; }
        }
        if (!def) {
          try { document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); } catch (e) { }
          resolve(false);
          return;
        }
        pev(def, 'pointerdown');
        pev(def, 'pointerup');
        try { def.click(); } catch (e) { }
        wait(280).then(function () { resolve(true); });
      });
    });
  }

  function resetFilters(card) {
    var setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    var ins = card.querySelectorAll('input');
    for (var i = 0; i < ins.length; i++) {
      if (!String(ins[i].value || '').trim()) continue;
      try {
        setter.call(ins[i], '');
        ins[i].dispatchEvent(new Event('input', { bubbles: true }));
        ins[i].dispatchEvent(new Event('change', { bubbles: true }));
      } catch (e) { }
    }
    var combos = card.querySelectorAll('button[role="combobox"]');
    var list = [];
    for (var j = 0; j < combos.length; j++) {
      var t = String(combos[j].textContent || '').trim();
      if (!DEFAULTS[t]) list.push(combos[j]);
    }
    if (!list.length) return;
    (function step(k) {
      if (k >= list.length) return;
      var el = card.querySelectorAll('button[role="combobox"]');
      // 重新按位置取当前节点，避免 React 重渲染后拿到旧引用
      var target = null;
      for (var m = 0; m < el.length; m++) {
        var txt = String(el[m].textContent || '').trim();
        if (!DEFAULTS[txt]) { target = el[m]; break; }
      }
      if (!target) { step(k + 1); return; }
      pickDefault(target).then(function () { step(k + 1); });
    })(0);
  }

  function addSeeAll() {
    if (location.pathname !== '/transactions') return;
    var cat = document.getElementById('category-filter');
    if (!cat) return;
    var card = cat.closest('.rounded-xl');
    if (!card) return;
    var row = card.querySelector('.lp-tx-all-row');
    if (!filterActive(card)) {
      if (row) row.style.display = 'none';
      return;
    }
    if (!row) {
      row = document.createElement('div');
      row.className = 'lp-tx-all-row';
      row.innerHTML = '<button type="button" class="lp-tx-all-btn">查看全部流水</button>';
      row.querySelector('button').addEventListener('click', function () {
        resetFilters(card);
      });
      card.insertBefore(row, card.firstElementChild);
    }
    row.style.display = 'flex';
  }

  /* ---------------- 主循环 ---------------- */
  function tick() {
    ensureCss();
    var locked = syncLockClass();
    if (!locked) enhanceFab();
    addSeeAll();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', tick);
  else tick();
  setInterval(tick, 900);
})();