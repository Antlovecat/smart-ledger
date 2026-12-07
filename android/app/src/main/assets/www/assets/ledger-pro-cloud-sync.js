/* 私有云同步（自建服务器 / NAS）
 * 协议：服务器地址 + 同步码
 *   GET  {url}/api/health          探活
 *   GET  {url}/api/ledger          取云端账本
 *   PUT  {url}/api/ledger          写云端账本（body: {data:{...}}）
 * 请求头：X-Sync-Token: <同步码>
 * 合并规则：流水/账户/投资/周期规则按 id 合并，updatedAt 较新者胜；分类按 id 取并集。
 */
(function () {
  "use strict";
  var KEY = "__miaoda___global____:__app_pac_all_data_v1";
  var CFG_KEY = "ledgerpro:cloud-config";
  var BK_KEY = "ledgerpro:cloud-backup";
  var LAST_KEY = "ledgerpro:cloud-last";

  function readData() {
    try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { return {}; }
  }
  function writeData(d) {
    try { localStorage.setItem(KEY, JSON.stringify(d)); return true; } catch (e) { return false; }
  }
  function today() {
    var d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  function fmtTime(d) {
    function p(n) { return String(n).padStart(2, "0"); }
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + " " + p(d.getHours()) + ":" + p(d.getMinutes());
  }
  var seed = 1730000000000;
  function stamp(o) {
    if (!o) return "";
    var t = o.updatedAt || o.createdAt || "";
    if (t) {
      if (typeof t === "number") return String(t);
      return String(t);
    }
    return String(o.date || "") + " " + String(o.time || "00:00:00");
  }

  function getCfg() {
    try { return JSON.parse(localStorage.getItem(CFG_KEY) || "{}") || {}; } catch (e) { return {}; }
  }
  function setCfg(c) {
    try { localStorage.setItem(CFG_KEY, JSON.stringify(c)); } catch (e) {}
  }
  function normUrl(u) {
    var s = String(u || "").trim();
    if (!s) return "";
    if (!/^https?:\/\//i.test(s)) s = "http://" + s;
    return s.replace(/\/+$/, "");
  }
  function toast(msg, ms) {
    var t = document.querySelector(".lp-toast");
    if (!t) { t = document.createElement("div"); t.className = "lp-toast"; document.body.appendChild(t); }
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(t._tm);
    t._tm = setTimeout(function () { t.classList.remove("show"); }, ms || 2600);
  }

  function api(cfg, path, opts) {
    var o = opts || {};
    var headers = { "X-Sync-Token": cfg.token || "" };
    if (o.body != null) headers["Content-Type"] = "application/json";
    return fetch(cfg.url + path, {
      method: o.method || "GET",
      headers: headers,
      body: o.body != null ? JSON.stringify(o.body) : undefined,
      cache: "no-store"
    }).then(function (res) {
      return res.text().then(function (txt) {
        var json = null;
        try { json = txt ? JSON.parse(txt) : null; } catch (e) {}
        if (!res.ok) {
          var msg = (json && (json.error || json.message)) || ("HTTP " + res.status);
          throw new Error(msg);
        }
        return json;
      });
    });
  }

  function mergeArrays(localArr, remoteArr) {
    var map = {};
    var order = [];
    (localArr || []).forEach(function (x) {
      if (!x) return;
      var k = x.id || x.name;
      if (!k) return;
      map[k] = x;
      order.push(k);
    });
    (remoteArr || []).forEach(function (x) {
      if (!x) return;
      var k = x.id || x.name;
      if (!k) return;
      var cur = map[k];
      if (!cur) { map[k] = x; order.push(k); return; }
      if (stamp(x) > stamp(cur)) map[k] = x;
    });
    return order.map(function (k) { return map[k]; });
  }

  function mergeData(local, remote) {
    var out = JSON.parse(JSON.stringify(local || {}));
    if (!remote) return out;
    ["transactions", "accounts", "investments", "recurringRules", "budgets", "categories"].forEach(function (k) {
      if (Array.isArray(remote[k]) || Array.isArray(out[k])) {
        out[k] = mergeArrays(out[k] || [], remote[k] || []);
      }
    });
    out.updatedAt = today();
    return out;
  }

  var syncing = false;
  function sameLedger(a, b) {
    var keys = ["transactions", "accounts", "investments", "recurringRules", "budgets", "categories"];
    for (var i = 0; i < keys.length; i++) {
      if (JSON.stringify((a && a[keys[i]]) || []) !== JSON.stringify((b && b[keys[i]]) || [])) return false;
    }
    return true;
  }
  function doSync(direction, silent) {
    var cfg = getCfg();
    if (!cfg.url || !cfg.token) {
      if (!silent) toast("先填写服务器地址和同步码");
      return Promise.resolve({ ok: false, reason: "nocfg" });
    }
    if (syncing) return Promise.resolve({ ok: false, reason: "busy" });
    syncing = true;
    var local = readData();
    return api(cfg, "/api/ledger").then(function (res) {
      var remote = res && res.data ? res.data : null;
      var merged = local;
      if (direction !== "up") {
        merged = mergeData(local, remote);
      }
      var needPush = direction === "up" || direction === "both" || !remote;
      var changed = remote ? !sameLedger(merged, local) : false;
      var chain = Promise.resolve(null);
      if (needPush) chain = api(cfg, "/api/ledger", { method: "PUT", body: { data: merged } });
      return chain.then(function () {
        syncing = false;
        try { localStorage.setItem(BK_KEY, JSON.stringify(local)); } catch (e) {}
        try { localStorage.setItem(LAST_KEY, String(Date.now())); } catch (e) {}
        if (changed && direction !== "up") {
          writeData(merged);
          if (!silent) toast("已合并云端数据，正在刷新…");
          setTimeout(function () {
            try { sessionStorage.setItem("ledgerpro:unlocked", "1"); } catch (e) {}
            location.reload();
          }, 500);
          return { ok: true, changed: true };
        }
        return { ok: true, changed: changed };
      });
    }).catch(function (err) {
      syncing = false;
      if (!silent) toast("同步失败：" + (err && err.message ? err.message : "无法连接服务器"), 3600);
      return { ok: false, error: String(err && err.message || err) };
    });
  }

  function ensureStyle() {
    if (document.getElementById("lp-cloud-style")) return;
    var s = document.createElement("style");
    s.id = "lp-cloud-style";
    s.textContent = [
      ".lp-cloud-form{display:flex;flex-direction:column;gap:10px;font-size:13px;color:#334155;}",
      ".lp-cloud-form label{display:flex;flex-direction:column;gap:4px;font-size:12px;color:#5b6b80;}",
      ".lp-cloud-form input{height:34px;padding:0 10px;border:1px solid #dbe4f0;border-radius:8px;font-size:13px;color:#1c2432;background:#fff;}",
      ".lp-cloud-form input:focus{outline:none;border-color:#2563eb;box-shadow:0 0 0 2px rgba(37,99,235,.12);}",
      ".lp-cloud-tip{font-size:11px;line-height:1.8;color:#8a94a6;}",
      ".lp-cloud-state{font-size:12px;color:#475569;}",
      ".lp-cloud-auto{display:flex;align-items:center;gap:6px;font-size:12px;color:#475569;}"
    ].join("\n");
    document.head.appendChild(s);
  }

  function openPanel() {
    ensureStyle();
    var cfg = getCfg();
    var mask = document.createElement("div");
    mask.className = "lp-modal-mask";
    mask.innerHTML =
      '<div class="lp-modal" style="width:min(560px,94vw)">' +
      '  <div class="lp-modal-head">' +
      '    <div><div class="t">私有云同步</div><div class="s">用自己的服务器 / NAS 走 HTTPS 或局域网地址做跨设备同步</div></div>' +
      '    <button class="lp-modal-close">关闭</button>' +
      '  </div>' +
      '  <div class="lp-modal-body">' +
      '    <div class="lp-cloud-form">' +
      '      <label>服务器地址<input class="lp-cloud-url" placeholder="http://192.168.1.10:8787" /></label>' +
      '      <label>同步码<input class="lp-cloud-token" placeholder="自己设的一串口令，服务器端填写同一个" /></label>' +
      '      <div class="lp-cloud-auto"><input type="checkbox" class="lp-cloud-autochk" id="lp-cloud-auto" /><label for="lp-cloud-auto" style="flex-direction:row;align-items:center;display:inline-flex;gap:4px;font-size:12px;color:#475569">打开软件/切回窗口时自动同步</label></div>' +
      '      <div class="lp-cloud-state">尚未检测</div>' +
      '      <div class="lp-cloud-tip">服务器端跑我给的单文件服务即可：<br/>node server.js（数据存本地 data 目录）<br/>同步码用来隔离不同账本，数据不会经过任何第三方。</div>' +
      '    </div>' +
      '  </div>' +
      '  <div class="lp-modal-foot">' +
      '    <span style="font-size:11px;color:#8a94a6" class="lp-cloud-last"></span>' +
      '    <div style="display:flex;gap:8px">' +
      '      <button class="lp-btn ghost lp-cloud-test">测试连接</button>' +
      '      <button class="lp-btn lp-cloud-sync">双向同步</button>' +
      '    </div>' +
      '  </div>' +
      '</div>';
    document.body.appendChild(mask);

    var urlEl = mask.querySelector(".lp-cloud-url");
    var tokEl = mask.querySelector(".lp-cloud-token");
    var autoEl = mask.querySelector(".lp-cloud-autochk");
    var stateEl = mask.querySelector(".lp-cloud-state");
    var lastEl = mask.querySelector(".lp-cloud-last");
    urlEl.value = cfg.url || "";
    tokEl.value = cfg.token || "";
    autoEl.checked = !!cfg.auto;
    var last = localStorage.getItem(LAST_KEY);
    lastEl.textContent = last ? "上次同步 " + fmtTime(new Date(Number(last))) : "还没同步过";

    function save() {
      var c = { url: normUrl(urlEl.value), token: String(tokEl.value || "").trim(), auto: !!autoEl.checked };
      setCfg(c);
      return c;
    }
    urlEl.addEventListener("change", save);
    tokEl.addEventListener("change", save);
    autoEl.addEventListener("change", save);

    mask.querySelector(".lp-modal-close").addEventListener("click", function () { save(); mask.remove(); });

    mask.querySelector(".lp-cloud-test").addEventListener("click", function () {
      var c = save();
      if (!c.url) { stateEl.textContent = "请先填写服务器地址"; return; }
      stateEl.textContent = "正在连接…";
      api(c, "/api/health").then(function (res) {
        stateEl.textContent = "连接成功" + (res && res.name ? "（" + res.name + "）" : "") + "，云端账本：" + (res && typeof res.records === "number" ? res.records + " 条流水" : "未知");
      }).catch(function (err) {
        stateEl.textContent = "连接失败：" + (err && err.message ? err.message : "无法访问");
      });
    });

    mask.querySelector(".lp-cloud-sync").addEventListener("click", function () {
      var c = save();
      if (!c.url || !c.token) { stateEl.textContent = "服务器地址和同步码都要填"; return; }
      stateEl.textContent = "正在同步…";
      doSync("both", true).then(function (r) {
        if (r.ok) {
          stateEl.textContent = r.changed ? "已同步并合并云端数据" : "已同步，两端数据一致";
          lastEl.textContent = "上次同步 " + fmtTime(new Date());
        } else {
          stateEl.textContent = r.reason === "busy" ? "正在同步中…" : "同步失败：" + (r.error || "请检查地址/同步码");
        }
      });
    });
  }

  function ensureDockButton() {
    var dock = document.querySelector(".lp-dock");
    if (!dock) return;
    if (dock.querySelector(".lp-cloud-btn")) return;
    var btn = document.createElement("div");
    btn.className = "lp-dock-btn lp-cloud-btn";
    btn.textContent = "☁️ 私有云同步";
    btn.addEventListener("click", openPanel);
    dock.appendChild(btn);
  }

  /* 设置页也放一张卡片（手机端底部坞是隐藏的，走设置页入口） */
  function ensureSettingsCard() {
    if (location.pathname !== "/settings") return;
    var card = document.getElementById("lp-cloud-card");
    var cfg = getCfg();
    var subText = cfg.url ? "已配置：" + cfg.url + (cfg.auto ? "（自动同步已开）" : "") : "未配置。可接自建服务器 / 家庭 NAS，数据不经过任何第三方。";
    if (card) {
      var sub0 = card.querySelector(".lp-cloud-sub");
      if (sub0 && sub0.textContent !== subText) sub0.textContent = subText;
      return;
    }
    var main = document.querySelector("main");
    var box = main && main.firstElementChild;
    if (!box) return;
    try {
      var key = "ledgerpro:settings-open";
      var list = JSON.parse(localStorage.getItem(key) || "[]");
      if (!Array.isArray(list)) list = [];
      if (list.indexOf("cloud-sync") < 0) { list.push("cloud-sync"); localStorage.setItem(key, JSON.stringify(list)); }
    } catch (e) {}
    card = document.createElement("div");
    card.id = "lp-cloud-card";
    card.className = "lp-about-card rounded-xl border border-border bg-card p-6";
    card.dataset.accId = "cloud-sync";
    card.innerHTML =
      '<div class="lp-about-head"><div class="lp-about-title">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="width:18px;height:18px"><path d="M17.5 19a4.5 4.5 0 0 0 .5-8.96A6 6 0 0 0 6.2 9.5 4.25 4.25 0 0 0 6.5 19h11Z"/></svg>' +
      '<span>私有云同步</span></div></div>' +
      '<div class="lp-about-row"><div class="lp-about-row-main">' +
      '<div class="lp-about-row-title">用自己的服务器 / NAS 跨设备同步</div>' +
      '<div class="lp-about-row-sub lp-cloud-sub">' + subText + '</div></div>' +
      '<button type="button" class="lp-about-check lp-cloud-open">配置</button></div>';
    card.querySelector(".lp-cloud-open").addEventListener("click", openPanel);
    box.appendChild(card);
  }

  function autoSync(reason) {
    var cfg = getCfg();
    if (!cfg.auto || !cfg.url || !cfg.token) return;
    var last = Number(localStorage.getItem(LAST_KEY) || 0);
    if (Date.now() - last < 3 * 60 * 1000) return;
    doSync("both", true).then(function (r) {
      if (r && r.ok && r.changed) toast("云端账本已更新，已合并");
    });
  }

  setInterval(ensureDockButton, 500);
  setInterval(ensureSettingsCard, 700);
  setTimeout(function () { autoSync("boot"); }, 6000);
  setInterval(function () { autoSync("timer"); }, 10 * 60 * 1000);
  window.addEventListener("focus", function () { autoSync("focus"); });
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "visible") autoSync("visible");
  });

  window.ledgerProCloud = { sync: doSync, open: openPanel, config: getCfg };
})();
