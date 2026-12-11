/* 同步后刷新会丢失窗口激活状态：页面能点、能开面板，但键盘打不进去、点输入框也不出光标。
   本补丁三件事：
   1) 刷新前主动释放焦点、用同色遮罩盖住白屏；
   2) 刷新后通知主进程重新聚焦（window/appNative.focusWindow）；
   3) 兜底：点击页面时若 document 没有焦点，立刻补一次聚焦。*/
(function () {
  "use strict";
  var SYNCED_KEY = "ledgerpro:just-synced";
  var BG = "#f9f8f6";

  // 页面底色提前铺上，重载瞬间不再是白屏
  try {
    var st = document.createElement("style");
    st.textContent = "html{background-color:" + BG + "}";
    (document.head || document.documentElement).appendChild(st);
  } catch (e) { /* 忽略 */ }

  function nativeFocus() {
    var p = null;
    try {
      if (window.appNative && typeof window.appNative.focusWindow === "function") {
        p = window.appNative.focusWindow();
      }
    } catch (e) { /* 忽略 */ }
    try { window.focus(); } catch (e) { /* 忽略 */ }
    return p;
  }

  function hasFocus() {
    try { return document.hasFocus(); } catch (e) { return true; }
  }

  // 补一次焦点：只在确实没焦点时做，避免打断正常输入。
  // 注意顺序：先请主进程激活窗口，激活成功后再把光标还回原来的输入框，否则点击不会出现光标。
  function wake(target, force) {
    if (hasFocus() && !force) return;
    var el = target || document.activeElement;
    var p = nativeFocus();
    var refocus = function () {
      try {
        if (!el || el === document.body || typeof el.focus !== "function") return;
        el.focus();
        try {
          if (typeof el.setSelectionRange === "function" && el.value != null) {
            var n = String(el.value).length;
            el.setSelectionRange(n, n);
          }
        } catch (e2) { /* number/date 类型不支持，忽略 */ }
      } catch (e3) { /* 忽略 */ }
    };
    if (p && typeof p.then === "function") p.then(refocus, refocus);
    else setTimeout(refocus, 30);
  }

  // 强制“释放激活 → 重新激活”：同步、原生 confirm 之后 document.hasFocus() 可能仍为 true，
  // 但键盘已经打不进字，这时只能请主进程真做一次窗口激活，再把光标放回输入框。
  window.__lpRefocus = function () {
    try {
      if (window.appNative && typeof window.appNative.refocus === "function") window.appNative.refocus();
    } catch (e) { /* 忽略 */ }
  };

  function forceFix(target) {
    window.__lpRefocus();
    setTimeout(function () {
      var el = target;
      if (!el || el === document.body || typeof el.focus !== "function") return;
      try {
        el.focus();
        if (typeof el.setSelectionRange === "function" && el.value != null) {
          var n = String(el.value).length;
          el.setSelectionRange(n, n);
        }
      } catch (e) { /* 忽略 */ }
    }, 180);
  }

  // 原生确认框/提示框关闭后，Windows 上窗口常常“看着在前台但激活丢了”，用完就补一次
  ["confirm", "alert", "prompt"].forEach(function (name) {
    var orig = window[name];
    if (typeof orig !== "function") return;
    window[name] = function () {
      var r = orig.apply(window, arguments);
      setTimeout(function () { window.__lpRefocus(); }, 60);
      return r;
    };
  });

  // 页面重载：盖同色遮罩 + 释放焦点，避免白屏闪烁与输入法状态残留
  window.__lpReload = function (delay) {
    try {
      sessionStorage.setItem(SYNCED_KEY, "1");
      // 刷新后直接进主界面，不再弹一次登录密码
      sessionStorage.setItem("ledgerpro:unlocked", "1");
    } catch (e) { /* 忽略 */ }
    try {
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    } catch (e) { /* 忽略 */ }
    try {
      var m = document.createElement("div");
      m.id = "lp-reload-mask";
      m.style.cssText =
        "position:fixed;inset:0;z-index:2147483647;background:" + BG + ";opacity:0;transition:opacity .18s";
      document.body.appendChild(m);
      requestAnimationFrame(function () { m.style.opacity = "1"; });
    } catch (e) { /* 忽略 */ }
    setTimeout(function () {
      // 桌面端交给主进程：先盖同色覆盖层再重载，重载瞬间不会露白
      try {
        var an = window.appNative;
        if (an && typeof an.reloadApp === "function") {
          var p = an.reloadApp();
          if (p && typeof p.then === "function") {
            p.then(function (ok) { if (!ok) { try { location.reload(); } catch (e) { /* 忽略 */ } } }, function () { try { location.reload(); } catch (e) { /* 忽略 */ } });
            return;
          }
          return;
        }
      } catch (e) { /* 走下面的兜底 */ }
      try { location.reload(); } catch (e) { /* 忽略 */ }
    }, typeof delay === "number" ? delay : 260);
  };

  // 刷新完成后：主进程聚焦 + 页面侧唤醒
  function afterLoad() {
    var need = false;
    try { need = sessionStorage.getItem(SYNCED_KEY) === "1"; } catch (e) { /* 忽略 */ }
    try { sessionStorage.removeItem(SYNCED_KEY); } catch (e) { /* 忽略 */ }
    // 只要是“重载”（不管是哪条同步路径触发的），就在加载后补几次焦点；没丢焦点时 wake 会自动跳过
    try {
      var nav = performance.getEntriesByType("navigation")[0];
      if (nav && nav.type === "reload") need = true;
    } catch (e) { /* 忽略 */ }
    if (!need) return;
    // 新界面真正渲染出来之后再让主进程撤掉遮罩，否则会露出半截空白
    (function releaseCover() {
      var call = null;
      try {
        if (window.appNative && typeof window.appNative.coverDone === "function") call = function () { window.appNative.coverDone(); };
        else if (window.AndroidNative && typeof window.AndroidNative.coverDone === "function") call = function () { window.AndroidNative.coverDone(); };
      } catch (e) { call = null; }
      if (!call) return;
      var tries = 0;
      var timer = setInterval(function () {
        tries++;
        var root = document.getElementById("root");
        var painted = !!(root && root.children && root.children.length);
        if (painted || tries >= 24) {
          clearInterval(timer);
          setTimeout(function () { try { call(); } catch (e) { /* 忽略 */ } }, 120);
        }
      }, 200);
    })();
    // 等界面挂载完成再补焦点
    [200, 900, 1800, 3000].forEach(function (t) { setTimeout(function () { wake(null, false); }, t); });
  }
  if (document.readyState === "complete" || document.readyState === "interactive") {
    setTimeout(afterLoad, 0);
  } else {
    document.addEventListener("DOMContentLoaded", afterLoad);
  }

  // 兜底：鼠标落在页面上时如果窗口没被激活，立刻补一次
  document.addEventListener("pointerdown", function (ev) { var t = ev.target; setTimeout(function () { wake(t, false); }, 0); }, true);
  document.addEventListener("mousedown", function (ev) { var t = ev.target; setTimeout(function () { wake(t, false); }, 0); }, true);
  // 点在输入框上却没拿到光标 = 窗口激活状态丢了（同步、弹框之后最常见），强制救一次
  document.addEventListener("click", function (ev) {
    var t = ev.target;
    if (!t || !t.tagName) return;
    if (!/^(INPUT|TEXTAREA)$/.test(t.tagName)) return;
    setTimeout(function () {
      if (document.activeElement !== t) forceFix(t);
    }, 120);
  }, true);
  document.addEventListener("focusin", function (ev) { var t = ev.target; setTimeout(function () { wake(t, false); }, 0); }, true);
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "visible") setTimeout(function () { wake(null, false); }, 50);
  });

  // 记账面板打开时若窗口未激活，强制补焦点（用户最常见的“打不进字”场景）
  try {
    new MutationObserver(function (records) {
      for (var i = 0; i < records.length; i++) {
        var nodes = records[i].addedNodes;
        for (var j = 0; j < nodes.length; j++) {
          var n = nodes[j];
          if (!n || n.nodeType !== 1) continue;
          if (n.querySelector && n.querySelector('input[placeholder="0.00"], [role="dialog"]')) {
            setTimeout(function () { if (!hasFocus()) wake(null, true); }, 120);
          }
        }
      }
    }).observe(document.body, { childList: true, subtree: true });
  } catch (e) { /* 忽略 */ }
})();

