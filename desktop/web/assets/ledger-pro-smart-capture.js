/* 智能识别：通知栏监听自动记账（安卓）
 * 原生 NotifListener 把识别结果写入本地队列，这里定时取回并落成流水。
 * 开关状态：ledgerpro:notif-auto（1/0，默认开）、ledgerpro:notif-seen（已导入签名）
 */
(function () {
  "use strict";
  if (!window.AndroidNative) return;

  var KEY = "__miaoda___global____:__app_pac_all_data_v1";
  var AUTO_KEY = "ledgerpro:notif-auto";
  var SEEN_KEY = "ledgerpro:notif-seen";
  var busy = false;

  function lp() { return window.ledgerPro || {}; }
  function readData() {
    try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { return {}; }
  }
  function writeData(d) {
    try { localStorage.setItem(KEY, JSON.stringify(d)); return true; } catch (e) { return false; }
  }
  function seen() {
    try { return JSON.parse(localStorage.getItem(SEEN_KEY) || "[]") || []; } catch (e) { return []; }
  }
  function markSeen(sig) {
    var s = seen();
    if (s.indexOf(sig) > -1) return;
    s.push(sig);
    while (s.length > 300) s.shift();
    try { localStorage.setItem(SEEN_KEY, JSON.stringify(s)); } catch (e) {}
  }

  function categoryOf(data, name) {
    var cats = data.categories || [];
    var hit = null;
    for (var i = 0; i < cats.length; i++) {
      if (cats[i] && cats[i].name === name) { hit = cats[i]; break; }
    }
    if (!hit) {
      for (var j = 0; j < cats.length; j++) if (cats[j] && cats[j].name === "其他") { hit = cats[j]; break; }
    }
    return hit ? (hit.name || name) : (name || "其他");
  }

  function importItems(items) {
    if (!items || !items.length) return 0;
    var data = readData();
    data.transactions = data.transactions || [];
    data.accounts = data.accounts || [];
    var acc = data.accounts[0];
    var sn = seen();
    var added = 0;
    for (var i = 0; i < items.length; i++) {
      var it = items[i] || {};
      var sig = (it.raw || "") + "|" + (it.ts || "");
      if (sn.indexOf(sig) > -1) continue;
      var amount = Number(it.amount || 0);
      if (!(amount > 0)) continue;
      var id = "notif_" + (it.ts || Date.now()) + "_" + i;
      var exists = false;
      for (var k = 0; k < data.transactions.length; k++) {
        if (data.transactions[k] && data.transactions[k].id === id) { exists = true; break; }
      }
      if (exists) continue;
      data.transactions.unshift({
        id: id,
        date: it.date || new Date().toISOString().slice(0, 10),
        time: it.time || "",
        type: it.type === "收入" ? "收入" : "支出",
        category: categoryOf(data, it.category || "其他"),
        amount: amount,
        accountId: acc ? acc.id : "",
        merchant: it.merchant || it.label || "通知识别",
        item: it.item || it.label || "通知自动记账",
        source: "auto",
        createdAt: it.ts || Date.now(),
        updatedAt: it.ts || Date.now()
      });
      markSeen(sig);
      added++;
    }
    if (added > 0) {
      if (!writeData(data)) return 0;
      try { localStorage.setItem("ledgerpro:set-from", String(Date.now())); } catch (e) {}
    }
    return added;
  }

  function refreshStatus() {
    if (!lp().notifStatus) return Promise.resolve(null);
    return lp().notifStatus().then(function (st) {
      window.__lpNotifStatus = st || null;
      if (st && st.overlay && !st.overlayRunning && localStorage.getItem("ledgerpro:overlay-want") === "1") {
        try { lp().overlayStart(); } catch (e) {}
      }
      return st;
    });
  }

  function pull() {
    if (busy) return Promise.resolve(0);
    if (localStorage.getItem(AUTO_KEY) === "0") return Promise.resolve(0);
    if (!lp().notifPeek) return Promise.resolve(0);
    busy = true;
    return lp().notifPeek().then(function (r) {
      busy = false;
      var n = importItems(r && r.items);
      if (n > 0) {
        var toast = document.createElement("div");
        toast.textContent = "已自动记账 " + n + " 笔（来自通知）";
        toast.style.cssText = "position:fixed;left:50%;top:64px;transform:translateX(-50%);background:rgba(13,148,136,.96);color:#fff;padding:9px 16px;border-radius:10px;font-size:13px;z-index:2147483000";
        document.body.appendChild(toast);
        setTimeout(function () { toast.remove(); }, 2200);
        setTimeout(function () {
          try {
            sessionStorage.setItem("ledgerpro:auto-login", "1");
            sessionStorage.setItem("ledgerpro:unlocked", "1");
            if (typeof window.__lpReload === "function") window.__lpReload(0);
            else location.reload();
          } catch (e) {}
        }, 1200);
      }
      return n;
    }).catch(function () { busy = false; return 0; });
  }

  window.ledgerProCapture = {
    status: function () { return refreshStatus(); },
    notifOpenSettings: function () { if (lp().notifOpenSettings) lp().notifOpenSettings(); },
    overlayOpenSettings: function () { if (lp().overlayOpenSettings) lp().overlayOpenSettings(); },
    overlayStart: function () {
      try { localStorage.setItem("ledgerpro:overlay-want", "1"); } catch (e) {}
      if (lp().overlayStart) lp().overlayStart();
    },
    overlayStop: function () {
      try { localStorage.setItem("ledgerpro:overlay-want", "0"); } catch (e) {}
      if (lp().overlayStop) lp().overlayStop();
    },
    auto: function (v) {
      try { localStorage.setItem(AUTO_KEY, v ? "1" : "0"); } catch (e) {}
    },
    pull: pull
  };

  setTimeout(function () { refreshStatus(); pull(); }, 3000);
  setInterval(function () { refreshStatus(); }, 6000);
  setInterval(function () { pull(); }, 5000);
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "visible") { refreshStatus(); pull(); }
  });
})();
