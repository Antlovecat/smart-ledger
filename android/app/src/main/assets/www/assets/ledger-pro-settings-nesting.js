/* 设置页结构归位：把私有云/坚果云/指纹/水印/Logo 收进 App 原生卡片内 */
(function () {
  "use strict";
  if (window.__lpNestReady) return;
  window.__lpNestReady = true;

  var WM_KEY = "ledgerpro:watermark";
  var LOGO_KEY = "ledgerpro:logo";
  var BIO_KEY = "ledgerpro:bio-enabled";

  function isAndroid() { return !!(window.AndroidNative && typeof window.AndroidNative.invoke === "function"); }

  function toast(msg) {
    try {
      var t = document.createElement("div");
      t.textContent = msg;
      t.style.cssText = "position:fixed;left:50%;bottom:64px;transform:translateX(-50%);background:rgba(17,24,39,.92);color:#fff;padding:10px 16px;border-radius:10px;font-size:13px;z-index:2147483000;box-shadow:0 6px 20px rgba(0,0,0,.25)";
      document.body.appendChild(t);
      setTimeout(function () { t.style.transition = "opacity .3s"; t.style.opacity = "0"; setTimeout(function () { t.remove(); }, 320); }, 1800);
    } catch (e) {}
  }

  function cardByTitle(t) {
    return document.querySelector('.lp-acc-card[data-acc-id="' + t + '"]');
  }
  function bodyOf(card) {
    if (!card) return null;
    var kids = card.children;
    for (var i = kids.length - 1; i >= 1; i--) {
      var k = kids[i];
      if (k.classList && (k.classList.contains("p-6") || k.className.indexOf("p-6") > -1)) return k;
    }
    return kids.length > 1 ? kids[kids.length - 1] : null;
  }

  /* ---------- 样式 ---------- */
  function ensureCss() {
    if (document.getElementById("lp-nest-css")) return;
    var css = document.createElement("style");
    css.id = "lp-nest-css";
    css.textContent = [
      ".lp-nest{margin:0 0 14px;display:flex;flex-direction:column;gap:10px}",
      ".lp-nest-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:11px 12px;border:1px solid #e5e7eb;border-radius:10px;background:#fafafa;box-sizing:border-box}",
      ".lp-nest-main{min-width:0;flex:1}",
      ".lp-nest-t{font-size:13px;font-weight:600;color:#111827;line-height:1.45;margin:0}",
      ".lp-nest-s{font-size:11px;color:#6b7280;margin-top:3px;line-height:1.5;word-break:break-all}",
      ".lp-nest-btn{flex:none;font-size:12px;line-height:1.2;padding:6px 13px;border-radius:8px;border:1px solid #e5e7eb;background:#fff;color:#111827;cursor:pointer;white-space:nowrap}",
      ".lp-nest-btn.primary{background:#0d9488;border-color:#0d9488;color:#fff}",
      ".lp-nest-btn:active{opacity:.8}",
      ".lp-nest-hint{font-size:11px;line-height:1.65;color:#6b7280;padding:2px 2px 0}",
      ".lp-nest-input{width:100%;box-sizing:border-box;font-size:13px;line-height:1.4;padding:9px 11px;border-radius:8px;border:1px solid #d1d5db;background:#fff;color:#111827;outline:none}",
      ".lp-nest-input:focus{border-color:#0d9488}",
      ".lp-nest-chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:9px}",
      ".lp-nest-logo{width:46px;height:46px;border-radius:12px;object-fit:cover;background:#f3f4f6;flex:none;border:1px solid #e5e7eb}",
      ".lp-nest-sw{width:42px;height:24px;border-radius:999px;background:#d1d5db;position:relative;flex:none;cursor:pointer;transition:background .2s}",
      ".lp-nest-sw.on{background:#0d9488}",
      ".lp-nest-sw i{position:absolute;top:2px;left:2px;width:20px;height:20px;border-radius:50%;background:#fff;transition:left .2s;box-shadow:0 1px 3px rgba(0,0,0,.2)}",
      ".lp-nest-sw.on i{left:20px}"
    ].join("");
    document.head.appendChild(css);
  }

  function el(html) {
    var d = document.createElement("div");
    d.innerHTML = html.trim();
    return d.firstElementChild;
  }

  /* ---------- 数据备份与恢复：私有云 + 坚果云 ---------- */
  function bgRows() {
    var card = cardByTitle("数据备份与恢复");
    var body = bodyOf(card);
    if (!body) return;
    if (body.querySelector(".lp-nest-bg")) return;
    var block = el('<div class="lp-nest lp-nest-bg">' +
      '<div class="lp-nest-row" data-k="cloud"><div class="lp-nest-main"><div class="lp-nest-t">私有云同步</div><div class="lp-nest-s" data-v="cloud">未配置</div></div><button class="lp-nest-btn" data-a="cloud">配置</button></div>' +
      '<div class="lp-nest-row" data-k="nut"><div class="lp-nest-main"><div class="lp-nest-t">坚果云备份（WebDAV）</div><div class="lp-nest-s" data-v="nut">未配置</div></div><button class="lp-nest-btn" data-a="nut">配置</button></div>' +
      '</div>');
    body.insertBefore(block, body.firstChild);
    block.querySelector('[data-a="cloud"]').onclick = function () { if (window.ledgerProCloud && window.ledgerProCloud.open) window.ledgerProCloud.open(); else toast("请重启应用后再试"); };
    block.querySelector('[data-a="nut"]').onclick = function () { if (window.ledgerProNutstore && window.ledgerProNutstore.open) window.ledgerProNutstore.open(); else toast("请重启应用后再试"); };
    refreshBg();
  }
  function refreshBg() {
    var c = document.querySelector('.lp-nest-bg [data-v="cloud"]');
    if (c) {
      try {
        var cfg = window.ledgerProCloud && window.ledgerProCloud.config && window.ledgerProCloud.config();
        c.textContent = cfg && cfg.url ? ("已连接 · " + cfg.url) : "未配置，可自建服务或 Docker 部署";
      } catch (e) { c.textContent = "未配置"; }
    }
    var n = document.querySelector('.lp-nest-bg [data-v="nut"]');
    if (n) {
      try {
        var cfg2 = window.ledgerProNutstore && window.ledgerProNutstore.config && window.ledgerProNutstore.config();
        var last = localStorage.getItem("ledgerpro:nutstore-last");
        n.textContent = cfg2 && cfg2.user ? ("已连接 · " + cfg2.user + (last ? " · 上次备份 " + new Date(Number(last)).toLocaleString() : "")) : "未配置，支持坚果云 WebDAV";
      } catch (e) { n.textContent = "未配置"; }
    }
  }

  /* ---------- 登录密码 / 应用锁：指纹解锁 ---------- */
  function bioRows() {
    if (!isAndroid()) return;
    var card = cardByTitle("登录密码 / 应用锁") || cardByTitle("登录密码与应用锁");
    var body = bodyOf(card);
    if (!body) return;
    if (body.querySelector(".lp-nest-bio")) return;
    var on = localStorage.getItem(BIO_KEY) !== "0";
    var block = el('<div class="lp-nest lp-nest-bio">' +
      '<div class="lp-nest-row"><div class="lp-nest-main"><div class="lp-nest-t">指纹解锁</div><div class="lp-nest-s">锁屏页可用指纹快速进入</div></div>' +
      '<div class="lp-nest-sw' + (on ? " on" : "") + '"><i></i></div></div></div>');
    body.insertBefore(block, body.firstChild);
    var sw = block.querySelector(".lp-nest-sw");
    sw.onclick = function () {
      var next = !sw.classList.contains("on");
      sw.classList.toggle("on", next);
      if (window.ledgerProBio && window.ledgerProBio.setEnabled) window.ledgerProBio.setEnabled(next);
      else try { localStorage.setItem(BIO_KEY, next ? "1" : "0"); } catch (e) {}
      toast(next ? "已开启指纹解锁" : "已关闭指纹解锁");
    };
  }

  /* ---------- AI 识别接口 → 智能识别功能 ---------- */
  function renameAiCard() {
    var card = cardByTitle("AI 识别接口") || cardByTitle("智能识别功能");
    if (!card) return;
    if (card.getAttribute("data-acc-id") === "AI 识别接口") card.setAttribute("data-acc-id", "智能识别功能");
    var head = card.querySelector(".lp-acc-head");
    if (!head) return;
    var titleEl = head.children[0];
    if (titleEl) {
      var last = titleEl.lastChild;
      if (last && last.nodeType === 3 && last.textContent.indexOf("识别") > -1) {
        if (last.textContent.indexOf("AI") > -1) last.textContent = last.textContent.replace("AI 识别接口", "智能识别功能");
      }
    }
    var desc = head.querySelector(".text-sm");
    if (desc) {
      var dt = desc.textContent || "";
      if (dt.indexOf("AI") > -1 || dt.indexOf("接口") > -1) {
        desc.textContent = "通知监听自动记账、悬浮窗提示与自有 AI 接口，解析全部在本机完成";
      }
    }
  }

  function captureRows() {
    var card = cardByTitle("智能识别功能") || cardByTitle("AI 识别接口");
    var body = bodyOf(card);
    if (!body) return;
    if (body.querySelector(".lp-nest-cap")) return;
    var android = isAndroid();
    var block = el('<div class="lp-nest lp-nest-cap"></div>');
    if (android) {
      block.innerHTML =
        '<div class="lp-nest-row" data-k="notif"><div class="lp-nest-main"><div class="lp-nest-t">通知栏监听</div><div class="lp-nest-s" data-v="notif">读取中…</div></div><button class="lp-nest-btn primary" data-a="notif">去开启</button></div>' +
        '<div class="lp-nest-row" data-k="overlay"><div class="lp-nest-main"><div class="lp-nest-t">悬浮窗提示</div><div class="lp-nest-s" data-v="overlay">识别到支付时在桌面弹出记账提示</div></div><button class="lp-nest-btn" data-a="overlay">去开启</button></div>' +
        '<div class="lp-nest-hint">开启后，微信/支付宝的支付通知、银行扣款短信会被自动识别为一笔流水，可在「操作日志」里查看与撤销。所有解析均在本机完成。</div>';
    } else {
      block.innerHTML = '<div class="lp-nest-hint">通知栏监听与悬浮窗为手机版专属能力，请在安卓端「设置 → 智能识别功能」中开启。</div>';
    }
    body.insertBefore(block, body.firstChild);
    if (!android) return;
    block.querySelector('[data-a="notif"]').onclick = function () { callBridge("notifOpenSettings"); };
    block.querySelector('[data-a="overlay"]').onclick = function () { callBridge("overlayOpenSettings"); };
    refreshCap();
  }

  function callBridge(method) {
    try {
      if (window.ledgerProCapture && window.ledgerProCapture[method]) { window.ledgerProCapture[method](); return; }
      if (window.AndroidNative && window.AndroidNative.invoke) {
        window.AndroidNative.invoke("console", method, "[]");
      }
    } catch (e) {}
  }

  function refreshCap() {
    if (!isAndroid()) return;
    var st = window.__lpNotifStatus || null;
    var n = document.querySelector('.lp-nest-cap [data-v="notif"]');
    var b = document.querySelector('.lp-nest-cap [data-a="notif"]');
    if (n && b) {
      if (!st) { n.textContent = "读取中…"; }
      else if (st.listener) { n.textContent = "已开启，正在监听微信 / 支付宝 / 短信"; b.textContent = "已开启"; b.classList.remove("primary"); }
      else { n.textContent = "未开启，开启后可自动记账"; b.textContent = "去开启"; b.classList.add("primary"); }
    }
    var o = document.querySelector('.lp-nest-cap [data-v="overlay"]');
    var ob = document.querySelector('.lp-nest-cap [data-a="overlay"]');
    if (o && ob && st) {
      o.textContent = st.overlay ? "已开启，识别成功时弹出提示" : "未开启，识别成功时静默入账";
      ob.textContent = st.overlay ? "已开启" : "去开启";
    }
  }

  /* ---------- 背景皮肤：水印文字 + 自定义 Logo ---------- */
  function skinRows() {
    var card = cardByTitle("背景皮肤");
    var body = bodyOf(card);
    if (!body) return;
    if (body.querySelector(".lp-nest-skin")) return;
    var wm = localStorage.getItem(WM_KEY);
    var logo = localStorage.getItem(LOGO_KEY) || "";
    var block = el('<div class="lp-nest lp-nest-skin">' +
      '<div class="lp-nest-row" style="flex-direction:column;align-items:stretch;gap:8px">' +
      '<div class="lp-nest-main"><div class="lp-nest-t">水印文字</div><div class="lp-nest-s">显示在页面右下角，留空则不显示任何水印文字</div></div>' +
      '<input class="lp-nest-input" data-a="wm" maxlength="20" placeholder="默认：Ant爱上猫（留空则隐藏）" value="' + (wm === null ? "" : String(wm).replace(/"/g, "&quot;")) + '">' +
      '<div class="lp-nest-chips"><button class="lp-nest-btn primary" data-a="wm-save">保存</button><button class="lp-nest-btn" data-a="wm-reset">恢复默认</button></div>' +
      '</div>' +
      '<div class="lp-nest-row"><img class="lp-nest-logo" data-a="logo-preview" alt="logo"><div class="lp-nest-main" style="margin-left:10px"><div class="lp-nest-t">自定义图标</div><div class="lp-nest-s">替换首页与锁屏的默认图标，建议正方形图片</div></div>' +
      '<div class="lp-nest-chips" style="margin-top:0"><button class="lp-nest-btn" data-a="logo-upload">上传</button><button class="lp-nest-btn" data-a="logo-reset">清除</button></div></div>' +
      '</div>');
    body.insertBefore(block, body.firstChild);

    var prev = block.querySelector('[data-a="logo-preview"]');
    prev.style.display = logo ? "block" : "none";
    if (logo) prev.src = logo;

    block.querySelector('[data-a="wm-save"]').onclick = function () {
      var v = block.querySelector('[data-a="wm"]').value;
      if (v.trim() === "") { try { localStorage.setItem(WM_KEY, ""); } catch (e) {} }
      else { try { localStorage.setItem(WM_KEY, v.trim()); } catch (e) {} }
      applyWatermark();
      toast("水印已更新");
    };
    block.querySelector('[data-a="wm-reset"]').onclick = function () {
      try { localStorage.removeItem(WM_KEY); } catch (e) {}
      block.querySelector('[data-a="wm"]').value = "";
      applyWatermark();
      toast("已恢复默认水印");
    };

    var file = document.createElement("input");
    file.type = "file"; file.accept = "image/*"; file.style.display = "none";
    block.appendChild(file);
    block.querySelector('[data-a="logo-upload"]').onclick = function () { file.value = ""; file.click(); };
    file.onchange = function () {
      var f = file.files && file.files[0];
      if (!f) return;
      var reader = new FileReader();
      reader.onload = function () {
        var img = new Image();
        img.onload = function () {
          try {
            var size = 256, c = document.createElement("canvas");
            c.width = size; c.height = size;
            var ctx = c.getContext("2d");
            var s = Math.min(img.width, img.height);
            ctx.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, size, size);
            var data = c.toDataURL("image/png");
            localStorage.setItem(LOGO_KEY, data);
            prev.src = data; prev.style.display = "block";
            applyLogo();
            toast("图标已更新");
          } catch (e) { toast("图片处理失败，请换一张"); }
        };
        img.onerror = function () { toast("无法读取该图片"); };
        img.src = String(reader.result);
      };
      reader.readAsDataURL(f);
    };
    block.querySelector('[data-a="logo-reset"]').onclick = function () {
      try { localStorage.removeItem(LOGO_KEY); } catch (e) {}
      prev.style.display = "none"; prev.removeAttribute("src");
      applyLogo();
      toast("已恢复默认图标");
    };
  }

  /* ---------- 水印改写（穿透 shadow DOM + 自有浮层兜底） ---------- */
  var DEFAULT_WM = "Ant爱上猫";
  function ensureWmEl() {
    var el = document.getElementById("lp-wm-overlay");
    if (!el) {
      el = document.createElement("div");
      el.id = "lp-wm-overlay";
      el.style.cssText = "position:fixed;right:14px;bottom:12px;z-index:2147480000;pointer-events:none;opacity:.32;font-size:12px;letter-spacing:1px;user-select:none;line-height:1.4;white-space:nowrap;";
      document.body.appendChild(el);
    }
    return el;
  }
  function applyWatermark() {
    var v = localStorage.getItem(WM_KEY);
    // 兼容旧实现：若页面仍带 miaoda-watermark，继续改写其 shadow DOM
    var host = document.querySelector("miaoda-watermark");
    if (host && host.shadowRoot) {
      var sr = host.shadowRoot;
      var spans = sr.querySelectorAll("span");
      for (var i = 0; i < spans.length; i++) {
        var sp = spans[i];
        var txt = (sp.textContent || "").trim();
        if (txt === DEFAULT_WM || txt === "" || sp.getAttribute("data-lp-wm") === "1") {
          if (v === null) {
            if (sp.getAttribute("data-lp-wm") === "1") { sp.textContent = DEFAULT_WM; sp.removeAttribute("data-lp-wm"); }
            sp.style.display = "";
            continue;
          }
          sp.setAttribute("data-lp-wm", "1");
          var box = sp.parentElement;
          if (v === "") {
            sp.style.display = "none";
            if (box) { box.setAttribute("data-lp-wm-box", "1"); box.style.display = "none"; }
          } else {
            sp.style.display = ""; sp.textContent = v;
            if (box && box.getAttribute("data-lp-wm-box") === "1") { box.style.display = ""; box.removeAttribute("data-lp-wm-box"); }
          }
        }
      }
    }
    // 自有浮层：原应用的水印节点在当前构建里已不存在，这里自己渲染右下角水印
    if (!document.body) return;
    var el = ensureWmEl();
    var text = v === null ? DEFAULT_WM : v;
    if (!text || !String(text).trim()) { el.style.display = "none"; return; }
    el.style.display = "";
    el.textContent = String(text).trim();
    var dark = document.documentElement.classList.contains("lp-dark");
    el.style.color = dark ? "#e7eaf0" : "#334155";
  }

  /* ---------- 自定义图标 ---------- */
  /* 只替换真正的品牌标：头像（rounded-full）、无文字的浅色图标盘（bg-primary/10 且无文字）不替换 */
  function logoEligible(n, txt) {
    var cls = String(n.className || '');
    if (/rounded-full/.test(cls)) return false;
    if (/bg-primary\//.test(cls) && String(txt || '').length !== 1) return false;
    return true;
  }

  function clearLogo(n) {
    n.style.backgroundImage = ''; n.style.backgroundSize = ''; n.style.backgroundPosition = '';
    n.style.backgroundRepeat = ''; n.removeAttribute('data-lp-logo');
    var kids = n.querySelectorAll('svg');
    for (var s = 0; s < kids.length; s++) kids[s].style.display = '';
    n.style.color = ''; n.style.fontSize = '';
  }

  function applyLogo() {
    var data = localStorage.getItem(LOGO_KEY);
    var nodes = document.querySelectorAll("div[class*='bg-primary'], div[class*='bg-gradient']");
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      var txt = (n.textContent || "").trim();
      var eligible = logoEligible(n, txt);
      if (n.getAttribute("data-lp-logo") === "1") {
        if (!data || !eligible) clearLogo(n);
        continue;
      }
      if (!data || !eligible) continue;
      var w = n.clientWidth || 0;
      if (w < 22 || w > 130) continue;
      var svgs = n.querySelectorAll("svg");
      if (txt.length > 1) continue;
      if (!svgs.length && txt.length !== 1) continue;
      n.setAttribute("data-lp-logo", "1");
      n.style.backgroundImage = 'url("' + data + '")';
      n.style.backgroundSize = "cover";
      n.style.backgroundPosition = "center";
      n.style.backgroundRepeat = "no-repeat";
      if (svgs.length) { for (var k = 0; k < svgs.length; k++) svgs[k].style.display = "none"; }
      if (txt) { n.style.color = "transparent"; }
    }
  }

  /* ---------- 导出账单：并入「数据概况」，支持 Excel / CSV ---------- */
  var DATA_KEY = "__miaoda___global____:__app_pac_all_data_v1";

  function readData() {
    try { return JSON.parse(localStorage.getItem(DATA_KEY) || "{}") || {}; } catch (e) { return {}; }
  }

  function csvCell(v) {
    var s = v === null || v === undefined ? "" : String(v);
    if (/[",\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
    return s;
  }

  function downloadBlob(name, blob) {
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }

  function exportCsv() {
    var d = readData();
    var tx = d.transactions || [];
    var accounts = d.accounts || [];
    var accName = {};
    accounts.forEach(function (a) { accName[a.id] = a.name; });
    var lines = [];
    lines.push(["日期", "时间", "类型", "分类", "金额", "账户", "商家", "备注", "来源", "创建时间"].map(csvCell).join(","));
    tx.slice().sort(function (a, b) { return String(a.date + (a.time || "")).localeCompare(String(b.date + (b.time || ""))); }).forEach(function (t) {
      lines.push([
        t.date || "", t.time || "", t.type === "income" || t.type === "transfer_in" ? "收入" : (t.type === "transfer_out" ? "转出" : "支出"),
        t.category || "", Number(t.amount || 0).toFixed(2), accName[t.accountId] || t.accountId || "",
        t.merchant || "", t.item || "", t.source || "", t.createdAt ? new Date(t.createdAt).toLocaleString() : ""
      ].map(csvCell).join(","));
    });
    lines.push("");
    lines.push(["账户", "类型", "余额", "初始余额", "备注"].map(csvCell).join(","));
    accounts.forEach(function (a) {
      lines.push([a.name || "", a.type || "", Number(a.balance || 0).toFixed(2), Number(a.initialBalance || 0).toFixed(2), a.note || ""].map(csvCell).join(","));
    });
    var stamp = new Date().toISOString().slice(0, 10);
    downloadBlob("记账数据-" + stamp + ".csv", new Blob(["\ufeff" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" }));
  }

  function exportExcel() {
    var card = cardByTitle("导出 Excel") || cardByTitle("导出账单");
    if (card) {
      if (card.classList.contains("lp-acc-closed")) {
        var h = card.querySelector(".lp-acc-head");
        if (h) h.click();
      }
      setTimeout(function () {
        var btn = [].slice.call(card.querySelectorAll("button")).filter(function (b) {
          return (b.textContent || "").indexOf("导出") > -1 && !b.classList.contains("lp-settings-drag");
        })[0];
        if (btn) btn.click();
        else toast("未找到导出按钮，可改用 CSV 导出");
      }, 260);
    } else {
      toast("请先升级到最新版本");
    }
  }

  function exportRows() {
    var card = cardByTitle("数据概况");
    var body = bodyOf(card);
    if (!body) return;
    if (body.querySelector(".lp-nest-export")) return;
    var block = el('<div class="lp-nest lp-nest-export">' +
      '<div class="lp-nest-row" style="flex-direction:column;align-items:stretch;gap:8px">' +
      '<div class="lp-nest-main"><div class="lp-nest-t">导出账单</div><div class="lp-nest-s">流水明细 + 账户列表，可选 Excel 或 CSV</div></div>' +
      '<div class="lp-nest-chips"><button class="lp-nest-btn primary" data-a="xls">导出 Excel</button><button class="lp-nest-btn" data-a="csv">导出 CSV</button></div>' +
      '</div></div>');
    body.insertBefore(block, body.firstChild);
    block.querySelector('[data-a="xls"]').onclick = exportExcel;
    block.querySelector('[data-a="csv"]').onclick = exportCsv;
  }

  function hideExportCard() {
    var card = cardByTitle("导出 Excel");
    if (!card) return;
    card.setAttribute("data-acc-id", "导出账单");
    card.setAttribute("hidden", "hidden");
    card.style.display = "none";
  }

  /* ---------- 主循环 ---------- */
  var lastPath = "";
  var lastStatusAt = 0;
  function pullStatus() {
    if (!isAndroid()) return;
    var now = Date.now();
    if (now - lastStatusAt < 3000) return;
    lastStatusAt = now;
    try {
      if (window.ledgerProCapture && window.ledgerProCapture.status) {
        window.ledgerProCapture.status().then(function (st) {
          if (st) { window.__lpNotifStatus = st; refreshCap(); }
        });
      }
    } catch (e) {}
  }

  function tick() {
    if (!document.body) return;
    var path = location.hash || location.pathname;
    if (path.indexOf("settings") === -1) { lastPath = path; return; }
    ensureCss();
    renameAiCard();
    hideExportCard();
    exportRows();
    bgRows();
    bioRows();
    captureRows();
    skinRows();
    refreshBg();
    refreshCap();
    pullStatus();
    applyWatermark();
    applyLogo();
  }

  function boot() {
    setInterval(tick, 800);
    setInterval(function () { applyWatermark(); applyLogo(); }, 2500);
    setTimeout(tick, 500);
    tick();
  }

  if (document.readyState === "complete" || document.readyState === "interactive") setTimeout(boot, 400);
  else document.addEventListener("DOMContentLoaded", function () { setTimeout(boot, 400); });

  window.ledgerProNest = { tick: tick, applyWatermark: applyWatermark, applyLogo: applyLogo };
})();
