/* 投资管理增强：基金买入信息 + 开放日提醒；定期理财（银行理财）产品登记、到期提醒与结算
   数据单独存放在本机 localStorage，不改动主程序账本结构。
   1) 基金新增/编辑对话框注入「买入日期 / 买入价 / 开放日期」，按基金代码记忆；
   2) 基金卡片展示买入信息与开放日倒计时，临近开放当天提示一次；
   3) 定期存款卡片标题显示为「定期理财」，卡内追加「银行理财」区块：
      产品名称/代码/封闭期/业绩基准/买入日/到期日/金额/份额，到期提醒 + 手动结算收益。 */
(function () {
  "use strict";

  var K_APP = "__miaoda___global____:__app_pac_all_data_v1";
  var K_FUND = "ledgerpro:fund-meta-v1";
  var K_WP = "ledgerpro:wealth-products-v1";
  var K_REMIND = "ledgerpro:invest-remind-day-v1";
  var REMIND_DAYS = 7;

  function $(s, root) { return (root || document).querySelector(s); }
  function $$(s, root) { return Array.prototype.slice.call((root || document).querySelectorAll(s)); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function num(v, d) { var n = Number(v); return isFinite(n) ? n : (d || 0); }
  function fmt(n, d) {
    var v = num(n);
    return v.toLocaleString("zh-CN", { minimumFractionDigits: d == null ? 2 : d, maximumFractionDigits: d == null ? 2 : d });
  }
  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  function todayStr() {
    var d = new Date();
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
  }
  function dayNo(s) {
    if (!s) return null;
    var m = String(s).match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return null;
    return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) / 86400000;
  }
  function dayDiff(a, b) {
    var x = dayNo(a), y = dayNo(b);
    if (x == null || y == null) return null;
    return y - x;
  }
  function addDays(s, n) {
    var x = dayNo(s);
    if (x == null) return "";
    var d = new Date((x + num(n)) * 86400000);
    return d.getUTCFullYear() + "-" + pad2(d.getUTCMonth() + 1) + "-" + pad2(d.getUTCDate());
  }
  function toast(msg) {
    var t = document.getElementById("lp-inv-toast");
    if (!t) {
      t = document.createElement("div");
      t.id = "lp-inv-toast";
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.className = "show";
    clearTimeout(t.__tm);
    t.__tm = setTimeout(function () { t.className = ""; }, 3000);
  }
  function readJson(k, def) {
    try { var v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? def : v; } catch (e) { return def; }
  }
  function writeJson(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; }
  }
  function readApp() {
    try { return JSON.parse(localStorage.getItem(K_APP) || "{}") || {}; } catch (e) { return {}; }
  }

  /* ---------------- 样式 ---------------- */
  var CSS = [
    "#lp-inv-toast{position:fixed;left:50%;bottom:44px;transform:translate(-50%,12px);z-index:2147483100;background:#16241f;color:#fff;font-size:13px;line-height:1.65;padding:10px 16px;border-radius:10px;opacity:0;pointer-events:none;transition:all .2s;max-width:80vw;}",
    "#lp-inv-toast.show{opacity:1;transform:translate(-50%,0);}",
    ".lp-dep-title{font-size:0!important;}",
    ".lp-dep-title > *{font-size:12px!important;}",
    ".lp-dep-title > .lp-dep-title-new{font-size:16px!important;font-weight:600;color:inherit;}",
    ".lp-fm-buyrow{margin-top:10px;padding-top:8px;border-top:1px dashed var(--border);display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px 10px;font-size:11px;}",
    ".lp-fm-buyrow .it{min-width:0;}",
    ".lp-fm-buyrow .k{font-size:10px;color:var(--muted-foreground);opacity:.8;}",
    ".lp-fm-buyrow .v{font-weight:600;color:var(--foreground);font-variant-numeric:tabular-nums;margin-top:1px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}",
    ".lp-fm-buyrow .miss{grid-column:1/-1;color:var(--muted-foreground);font-size:11px;}",
    ".lp-fm-tag{font-size:10px;padding:0 5px;border-radius:5px;background:var(--secondary);color:var(--secondary-foreground);}",
    ".lp-fm-note{font-size:10px;color:var(--muted-foreground);margin:8px 20px 0;line-height:1.55;}",
    ".lp-fm-fields{margin-top:14px;border:1px dashed #d7e3f4;background:#f8fbff;border-radius:10px;padding:10px 12px;}",
    ".lp-fm-fields .t{font-size:12px;font-weight:700;color:#0f766e;margin-bottom:6px;}",
    ".lp-fm-fields label{display:block;font-size:12px;color:#64748b;margin:0 0 4px!important;}",
    ".lp-fm-fields input{width:100%;height:34px;border:1px solid #dbe3ef;border-radius:8px;padding:0 8px;font-size:13px;box-sizing:border-box;background:#fff;}",
    ".lp-fm-fields .row{display:flex;gap:8px;}.lp-fm-fields .row>div{flex:1;min-width:0;}",
    ".lp-fm-fields .h{font-size:10.5px;color:#94a3b8;margin-top:6px;line-height:1.5;}",
    ".lp-wp-wrap{margin:8px 20px 16px;border-top:1px solid var(--border);padding-top:10px;}",
    ".lp-wp-head{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:4px;}",
    ".lp-wp-head b{font-size:12px;color:var(--foreground);}",
    ".lp-wp-head span{font-size:10.5px;color:var(--muted-foreground);}",
    ".lp-wp-add{height:24px;padding:0 9px;border-radius:7px;border:1px solid var(--border);background:var(--secondary);color:var(--secondary-foreground);font-size:11px;cursor:pointer;}",
    ".lp-wp-add:hover{filter:brightness(1.08);}",
    ".lp-wp-row{border:1px solid #eef2f8;border-radius:9px;padding:8px 10px;margin-top:7px;background:#fbfdff;}",
    ".lp-wp-row.due{border-color:#fed7aa;background:#fffcf5;}",
    ".lp-wp-row.done{opacity:.72;background:#fafafa;}",
    ".lp-wp-l1{display:flex;align-items:center;justify-content:space-between;gap:8px;}",
    ".lp-wp-name{font-size:12.5px;font-weight:700;color:#0f172a;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}",
    ".lp-wp-code{font-weight:400;color:#64748b;}",
    ".lp-wp-tag{font-size:10px;padding:1px 6px;border-radius:5px;background:#f1f5f9;color:#64748b;flex:none;}",
    ".lp-wp-tag.warn{background:rgba(180,83,9,.16);color:#d97706;border:1px solid rgba(180,83,9,.35);}",
    ".lp-wp-tag.ok{background:rgba(4,120,87,.16);color:#10b981;}",
    ".lp-wp-l2{display:flex;flex-wrap:wrap;gap:2px 12px;margin-top:5px;font-size:11px;color:#64748b;}",
    ".lp-wp-l2 b{color:#0f172a;font-variant-numeric:tabular-nums;}",
    ".lp-wp-l2 .up{color:#dc2626;}",
    ".lp-wp-acts{display:flex;gap:6px;margin-top:6px;}",
    ".lp-wp-btn{height:24px;padding:0 9px;border-radius:6px;border:1px solid #dbe3ef;background:#fff;color:#475569;font-size:11px;cursor:pointer;}",
    ".lp-wp-btn:hover{border-color:#0f766e;color:#0f766e;}",
    ".lp-wp-btn.main{border-color:#0f766e;background:#0f766e;color:#fff;}",
    ".lp-wp-btn.danger{color:#ef4444;border-color:rgba(239,68,68,.35);}",
    "html.lp-dark .lp-wp-row{border-color:var(--border);background:var(--muted);}",
    "html.lp-dark .lp-wp-row.done{background:var(--muted);}",
    "html.lp-dark .lp-wp-name{color:var(--foreground);}",
    "html.lp-dark .lp-wp-code{color:var(--muted-foreground);}",
    "html.lp-dark .lp-wp-tag{background:var(--secondary);color:var(--secondary-foreground);}",
    "html.lp-dark .lp-wp-l2{color:var(--muted-foreground);}",
    "html.lp-dark .lp-wp-l2 b{color:var(--foreground);}",
    "html.lp-dark .lp-wp-btn{border-color:var(--border);background:var(--card);color:var(--muted-foreground);}",
    "html.lp-dark .lp-wp-btn.main{border-color:var(--primary);background:var(--primary);color:var(--primary-foreground);}",
    ".lp-wp-empty{font-size:11.5px;color:var(--muted-foreground);padding:8px 0 2px;}",
    ".lp-wp-note{font-size:10px;color:var(--muted-foreground);margin-top:7px;line-height:1.55;}",
    ".lp-wp-mask{position:fixed;inset:0;background:rgba(12,20,18,.38);z-index:2147483200;display:flex;align-items:center;justify-content:center;padding:18px;}",
    ".lp-wp-modal{width:min(460px,94vw);max-height:92vh;overflow:auto;background:#fff;border-radius:14px;box-shadow:0 18px 48px rgba(0,0,0,.22);padding:18px 20px 14px;}",
    ".lp-wp-modal h3{font-size:16px;font-weight:700;color:#0f172a;margin:0 0 4px;}",
    ".lp-wp-modal .sub{font-size:11.5px;color:#94a3b8;margin-bottom:10px;}",
    ".lp-wp-modal label{display:block;font-size:12px;color:#64748b;margin:9px 0 4px!important;}",
    ".lp-wp-modal input,.lp-wp-modal select{width:100%;height:36px;border:1px solid #dbe3ef;border-radius:8px;padding:0 9px;font-size:13px;color:#0f172a;background:#fff;box-sizing:border-box;}",
    ".lp-wp-modal input:focus,.lp-wp-modal select:focus{outline:none;border-color:#5eead4;box-shadow:0 0 0 3px rgba(13,148,136,.12);}",
    ".lp-wp-modal .g2{display:flex;gap:10px;}.lp-wp-modal .g2>div{flex:1;min-width:0;}",
    ".lp-wp-modal .hint{font-size:10.5px;color:#94a3b8;margin-top:8px;line-height:1.55;}",
    ".lp-wp-modal .acts{display:flex;justify-content:flex-end;gap:8px;margin-top:16px;}",
    ".lp-wp-modal .acts button{height:34px;padding:0 16px;border-radius:8px;border:1px solid #dbe4f0;background:#fff;color:#41505f;font-size:13px;cursor:pointer;}",
    ".lp-wp-modal .acts .ok{background:#0f766e;border-color:#0f766e;color:#fff;}",
    "@media (max-width:640px){.lp-wp-l2{gap:2px 9px}.lp-fm-buyrow{grid-template-columns:repeat(2,minmax(0,1fr))}.lp-wp-modal{padding:16px}}"
  ].join("\n");

  function injectCss() {
    if (document.getElementById("lp-inv-style")) return;
    var s = document.createElement("style");
    s.id = "lp-inv-style";
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  /* ---------------- 基金买入信息 ---------------- */
  // 本机 localStorage 为主；同时镜像到账本 appSettings.lpExt，跟着局域网/云端同步走
  function readExt() {
    try { var d = readApp(); return (d.appSettings && d.appSettings.lpExt) || {}; } catch (e) { return {}; }
  }
  var mirrorTimer = 0;
  function mirrorExt() {
    clearTimeout(mirrorTimer);
    mirrorTimer = setTimeout(function () {
      try {
        var d = readApp();
        d.appSettings = d.appSettings || {};
        var ext = d.appSettings.lpExt || {};
        ext.fundMeta = readJson(K_FUND, {}) || {};
        ext.wealth = readJson(K_WP, null) || { items: [] };
        ext.at = new Date().toISOString();
        d.appSettings.lpExt = ext;
        if (window.__lpApplyData) window.__lpApplyData(d);
      } catch (e) { /* 忽略，镜像失败不影响本机 */ }
    }, 1800);
  }

  function readFundMeta() {
    var local = readJson(K_FUND, null);
    if (local && typeof local === "object") return local;
    var ext = readExt();
    if (ext.fundMeta && typeof ext.fundMeta === "object") {
      writeJson(K_FUND, ext.fundMeta);
      return ext.fundMeta;
    }
    return {};
  }
  function saveFundMeta(m) { writeJson(K_FUND, m); mirrorExt(); }
  function metaOf(code) { return readFundMeta()[String(code || "").trim()] || null; }

  function fundCard() {
    var cards = $$(".lp-lay-card");
    for (var i = 0; i < cards.length; i++) {
      if (/^基金/.test((cards[i].textContent || "").trim())) return cards[i];
    }
    return null;
  }
  function depositCard() {
    var cards = $$(".lp-lay-card");
    for (var i = 0; i < cards.length; i++) {
      if (/^定期/.test((cards[i].textContent || "").trim())) return cards[i];
    }
    return null;
  }
  function cardInner(card) {
    // React 的卡片根节点只是一个 flex 包装层，真正的白底卡片是里面的 .rounded-xl
    var inner = card.querySelector(":scope > div.rounded-xl");
    if (inner) {
      try {
        var bg = getComputedStyle(inner).backgroundColor;
        if (bg && bg !== "rgba(0, 0, 0, 0)" && bg !== "transparent") return inner;
      } catch (e) { return inner; }
      return inner;
    }
    return card;
  }
  function placeBefore(card, node) {
    var host = cardInner(card);
    host.appendChild(node);
  }

  function injectFundFields(dialog) {
    if (!dialog) return;
    var title = (dialog.innerText || "").split("\n")[0] || "";
    if (!/基金持仓/.test(title)) return;
    if (dialog.querySelector(".lp-fm-fields")) return;
    var content = dialog.querySelector(".space-y-4");
    if (!content) return;

    var codeInput = dialog.querySelector('input[placeholder*="110011"]');
    var code = codeInput ? String(codeInput.value || "").trim() : "";
    var m = metaOf(code) || {};

    var box = document.createElement("div");
    box.className = "lp-fm-fields";
    box.innerHTML =
      '<div class="t">买入信息（长期投资记录）</div>' +
      '<div class="row">' +
        '<div><label>买入日期</label><input type="date" class="lp-fm-buy" value="' + esc(m.buyDate || todayStr()) + '"></div>' +
        '<div><label>买入价（净值）</label><input type="number" step="0.0001" min="0" class="lp-fm-price" value="' + (m.buyPrice != null ? m.buyPrice : "") + '" placeholder="选填"></div>' +
      '</div>' +
      '<label>开放日期（选填）</label><input type="date" class="lp-fm-open" value="' + esc(m.openDate || "") + '">' +
      '<div class="h">定期开放、滚动投资、封闭式基金填开放赎回日；到期前 ' + REMIND_DAYS + ' 天会在基金卡片上提示。</div>';
    content.appendChild(box);

    if (codeInput) {
      codeInput.addEventListener("change", function () {
        var mm = metaOf(codeInput.value) || null;
        var buy = $(".lp-fm-buy", box), price = $(".lp-fm-price", box), open = $(".lp-fm-open", box);
        if (!mm) return;
        if (!buy.dataset.lpTouched) buy.value = mm.buyDate || "";
        if (!price.dataset.lpTouched) price.value = mm.buyPrice != null ? mm.buyPrice : "";
        if (!open.dataset.lpTouched) open.value = mm.openDate || "";
      });
    }

    if (!dialog.__lpFundHooked) {
      dialog.__lpFundHooked = "1";
      dialog.addEventListener("click", function (ev) {
        var btn = ev.target && ev.target.closest ? ev.target.closest("button") : null;
        if (!btn) return;
        var txt = (btn.textContent || "").trim();
        if (txt !== "添加" && txt !== "保存") return;
        var ci = dialog.querySelector('input[placeholder*="110011"]');
        var c = ci ? String(ci.value || "").trim() : "";
        var buyEl = dialog.querySelector(".lp-fm-buy");
        var priceEl = dialog.querySelector(".lp-fm-price");
        var openEl = dialog.querySelector(".lp-fm-open");
        if (!c || !buyEl) return;
        var payload = {
          buyDate: (buyEl.value || "").slice(0, 10),
          buyPrice: priceEl && priceEl.value !== "" ? num(priceEl.value) : null,
          openDate: (openEl && openEl.value ? String(openEl.value).slice(0, 10) : ""),
          at: new Date().toISOString()
        };
        setTimeout(function () {
          var d = readApp();
          var hit = (d.investments || []).some(function (it) { return it && String(it.code) === c && it.type === "fund"; });
          if (!hit) return;
          var all = readFundMeta();
          all[c] = payload;
          saveFundMeta(all);
          renderFundPanel();
        }, 700);
      }, true);
      // 标记用户手动改过的字段，避免切代码时被覆盖
      dialog.addEventListener("input", function (ev) {
        var t = ev.target;
        if (t && (t.classList.contains("lp-fm-buy") || t.classList.contains("lp-fm-price") || t.classList.contains("lp-fm-open"))) t.dataset.lpTouched = "1";
      }, true);
    }
  }

  function fundCodeOf(card) {
    var m = /\d{6}/.exec(card.textContent || "");
    return m ? m[0] : "";
  }

  function openDateOf(m) {
    if (!m.openDate) return "";
    var left = dayDiff(todayStr(), m.openDate);
    var badge = "";
    if (left != null && left >= 0 && left <= REMIND_DAYS) {
      badge = '<span class="lp-fm-tag">' + (left === 0 ? "今天开放" : left + " 天后") + "</span>";
    }
    return esc(m.openDate) + (badge ? " " + badge : "");
  }

  function buyRowHtml(m) {
    var hold = m.buyDate ? (dayDiff(m.buyDate, todayStr()) || 0) : null;
    var field = function (k, v) {
      return '<div class="it"><div class="k">' + k + '</div><div class="v">' + v + "</div></div>";
    };
    return '<div class="lp-fm-buyrow">' +
      field("买入时间", m.buyDate ? esc(m.buyDate) : "—") +
      field("买入价", m.buyPrice != null ? fmt(m.buyPrice, 4) : "—") +
      field("持有时间", hold != null ? hold + " 天" : "—") +
      field("到期日", openDateOf(m) || "—") +
      "</div>";
  }

  function renderFundPanel() {
    var card = fundCard();
    if (!card) return;
    var d = readApp();
    var funds = (d.investments || []).filter(function (it) { return it && it.type === "fund"; });
    var inner = cardInner(card);

    // 旧版：独立列在基金栏底部的「买入信息」面板，移除
    var oldPanel = inner.querySelector(".lp-fm-panel");
    if (oldPanel) oldPanel.remove();
    var oldNote = inner.querySelector(".lp-fm-note");
    if (oldNote) oldNote.remove();

    if (!funds.length) return;

    var meta = readFundMeta();
    var byCode = {};
    funds.forEach(function (f) { byCode[String(f.code || "").trim()] = f; });

    var prodCards = $$(".rounded-lg", inner).filter(function (c) { return c.querySelector(".grid-cols-3"); });
    prodCards.forEach(function (pc) {
      var code = fundCodeOf(pc);
      var m = meta[code] || null;
      var html = (!m || !m.buyDate)
        ? '<div class="lp-fm-buyrow"><span class="miss">未记录买入信息 · 点「编辑」补充买入时间 / 买入价 / 到期日</span></div>'
        : buyRowHtml(m);
      var sig = code + "|" + html;
      var oldRow = pc.querySelector(".lp-fm-buyrow");
      if (pc.dataset.lpFmSig === sig && oldRow) return; // 内容未变，跳过重建，避免暗色下文字反复刷新
      if (oldRow) oldRow.remove();
      var grid = pc.querySelector(".grid-cols-3");
      var row = document.createElement("div");
      row.innerHTML = html;
      var node = row.firstChild;
      if (grid && grid.nextSibling) pc.insertBefore(node, grid.nextSibling);
      else pc.appendChild(node);
      pc.dataset.lpFmSig = sig;
    });

    var note = document.createElement("div");
    note.className = "lp-fm-note";
    note.textContent = "买入信息只记在本机；到期日用于定期开放/滚动/封闭式基金到期赎回提醒。";
    inner.appendChild(note);
  }

  /* ---------------- 银行理财 ---------------- */
  function readWp() {
    var s = readJson(K_WP, null);
    if (s && Array.isArray(s.items)) return s;
    var ext = readExt();
    if (ext.wealth && Array.isArray(ext.wealth.items)) {
      writeJson(K_WP, ext.wealth);
      return ext.wealth;
    }
    return { items: [] };
  }
  function saveWp(s) {
    writeJson(K_WP, s);
    commitWpToApp(s);
    mirrorExt();
  }

  // 理财清单即时写入主库 appSettings.lpExt.wealth，纳入主程序的撤销历史与本地快照；
  // K_WP 仅作本机缓存，导入/撤销/云端同步后再以主库为准回灌。
  function commitWpToApp(s) {
    try {
      var d = readApp();
      d.appSettings = d.appSettings || {};
      var ext = d.appSettings.lpExt || {};
      ext.wealth = s;
      ext.at = new Date().toISOString();
      d.appSettings.lpExt = ext;
      if (window.__lpApplyData) window.__lpApplyData(d);
    } catch (e) { /* 忽略：主库写入失败不影响本机缓存 */ }
  }

  // 主库（撤销还原/同步）里的理财清单与本机缓存不一致时，以主库为准回灌本机
  function syncWpFromApp() {
    var ext = readExt();
    if (ext.wealth && Array.isArray(ext.wealth.items)) {
      var local = readJson(K_WP, null);
      if (JSON.stringify(local) !== JSON.stringify(ext.wealth)) writeJson(K_WP, ext.wealth);
    }
  }

  function estProfit(p) {
    var days = dayDiff(p.buyDate, p.maturityDate);
    if (days == null || days <= 0) days = num(p.termDays);
    if (!(num(p.amount) > 0) || !(num(p.benchmark) > 0) || !(days > 0)) return 0;
    return Math.round(num(p.amount) * num(p.benchmark) / 100 * days / 365 * 100) / 100;
  }
  /* 未到期理财按持有天数摊息：预计收益 × 已持有天数 ÷（买入日→到期日 总天数） */
  function accruedProfit(p) {
    var total = estProfit(p);
    var days = dayDiff(p.buyDate, p.maturityDate);
    if (days == null || days <= 0) days = num(p.termDays);
    if (!(days > 0)) return total;
    var h = dayDiff(p.buyDate, todayStr());
    if (h == null) h = 0;
    h = Math.max(0, Math.min(h, days));
    return Math.round(total * h / days * 100) / 100;
  }
  function marketValue(p) {
    if (num(p.shares) > 0 && num(p.nav) > 0) return Math.round(num(p.shares) * num(p.nav) * 100) / 100;
    return Math.round((num(p.amount) + accruedProfit(p)) * 100) / 100;
  }
  function wpTotals() {
    var s = readWp();
    var value = 0, cost = 0, pnl = 0, settledPnl = 0, invested = 0, expect = 0;
    s.items.forEach(function (p) {
      if (p.status === "settled") { settledPnl += num(p.profit); pnl += num(p.profit); return; }
      cost += num(p.amount); invested += num(p.amount);
      var v = marketValue(p);
      value += v; pnl += v - num(p.amount); expect += estProfit(p);
    });
    return { value: value, cost: cost, pnl: pnl, settled: settledPnl, invested: invested, expect: expect };
  }
  window.LedgerWealth = { totals: wpTotals };

  function wpRow(p) {
    var settled = p.status === "settled";
    var left = dayDiff(todayStr(), p.maturityDate);
    var tag = "";
    if (settled) tag = '<span class="lp-wp-tag ok">已结算 ' + (num(p.profit) >= 0 ? "+" : "") + "¥" + fmt(num(p.profit)) + '</span>';
    else if (left == null) tag = '<span class="lp-wp-tag">—</span>';
    else if (left < 0) tag = '<span class="lp-wp-tag warn">已到期 ' + (-left) + " 天</span>";
    else if (left <= REMIND_DAYS) tag = '<span class="lp-wp-tag warn">剩 ' + left + " 天到期</span>";
    else tag = '<span class="lp-wp-tag">剩 ' + left + " 天</span>";
    var profit = settled ? num(p.profit) : estProfit(p);
    var val = marketValue(p);
    return '<div class="lp-wp-row' + (settled ? " done" : (left != null && left <= REMIND_DAYS ? " due" : "")) + '" data-wp="' + esc(p.id) + '">' +
      '<div class="lp-wp-l1"><span class="lp-wp-name">' + esc(p.name || "未命名理财") + (p.code ? ' <span class="lp-wp-code">' + esc(p.code) + '</span>' : "") + '</span>' + tag + '</div>' +
      '<div class="lp-wp-l2">' +
        '<span>本金 <b>¥' + fmt(p.amount) + '</b></span>' +
        (num(p.benchmark) > 0 ? '<span>基准 <b>' + fmt(p.benchmark, 2) + '%</b></span>' : '') +
        (num(p.termDays) > 0 ? '<span>封闭 <b>' + num(p.termDays) + '</b> 天</span>' : '') +
        '<span>' + esc(p.buyDate || "—") + ' → ' + esc(p.maturityDate || "—") + '</span>' +
      '</div>' +
      '<div class="lp-wp-l2">' +
        '<span>' + (settled ? "实收" : "到期本息") + ' <b>¥' + fmt(settled ? num(p.finalAmount) : val) + '</b></span>' +
        '<span>' + (settled ? "收益" : "预计收益") + ' <b class="up">' + (profit >= 0 ? "+" : "") + "¥" + fmt(profit) + '</b></span>' +
        (num(p.shares) > 0 ? '<span>份额 <b>' + fmt(p.shares, 4) + '</b></span>' : '') +
        (num(p.nav) > 0 ? '<span>净值 <b>' + fmt(p.nav, 4) + '</b></span>' : '') +
      '</div>' +
      (settled
        ? '<div class="lp-wp-acts"><button type="button" class="lp-wp-btn" data-wp-edit="' + esc(p.id) + '">查看</button><button type="button" class="lp-wp-btn danger" data-wp-del="' + esc(p.id) + '">删除</button></div>'
        : '<div class="lp-wp-acts"><button type="button" class="lp-wp-btn main" data-wp-settle="' + esc(p.id) + '">到期结算</button><button type="button" class="lp-wp-btn" data-wp-edit="' + esc(p.id) + '">编辑</button><button type="button" class="lp-wp-btn danger" data-wp-del="' + esc(p.id) + '">删除</button></div>') +
      '</div>';
  }

  function renderWealth() {
    var card = depositCard();
    if (!card) return;
    var wrap = card.querySelector(".lp-wp-wrap");
    if (!wrap) {
      wrap = document.createElement("div");
      wrap.className = "lp-wp-wrap";
      placeBefore(card, wrap);
      wrap.addEventListener("click", function (e) {
        var add = e.target.closest("[data-wp-add]");
        var edit = e.target.closest("[data-wp-edit]");
        var del = e.target.closest("[data-wp-del]");
        var settle = e.target.closest("[data-wp-settle]");
        if (add) openWpModal(null);
        if (edit) openWpModal(edit.getAttribute("data-wp-edit"));
        if (del) delWp(del.getAttribute("data-wp-del"));
        if (settle) openSettleModal(settle.getAttribute("data-wp-settle"));
      });
    }
    var s = readWp();
    var t = wpTotals();
    var open = s.items.filter(function (p) { return p.status !== "settled"; });
    var done = s.items.filter(function (p) { return p.status === "settled"; });
    var head = '<div class="lp-wp-head"><b>银行理财</b><span>' +
      (open.length ? open.length + " 笔在投 · ¥" + fmt(t.invested) + " · 预计收益 +¥" + fmt(t.expect) : "暂无在投产品") +
      (done.length ? " · 已结算 +¥" + fmt(t.settled) : "") +
      '</span><button type="button" class="lp-wp-add" data-wp-add="1">＋ 添加理财</button></div>';
    var body = "";
    if (!s.items.length) {
      body = '<div class="lp-wp-empty">还没有银行理财。点「＋ 添加理财」记一笔定期开放/封闭式理财，到期前会提醒。</div>';
    } else {
      open.sort(function (a, b) { return String(a.maturityDate).localeCompare(String(b.maturityDate)); });
      done.sort(function (a, b) { return String(b.settledAt || "").localeCompare(String(a.settledAt || "")); });
      body = open.map(wpRow).join("") + done.map(wpRow).join("");
    }
    wrap.innerHTML = head + body +
      '<div class="lp-wp-note">银行理财没有公开净值接口，无法自动取当日净值/市值：按买入金额与业绩比较基准估算到期本息，到期后点「到期结算」填入实收金额，收益计入投资收益。留空的份额/净值仅作记录，手工填写后按份额×净值显示市值。</div>';
  }

  function wpById(id) {
    return readWp().items.filter(function (p) { return p.id === id; })[0] || null;
  }

  function openWpModal(id) {
    var p = id ? wpById(id) : null;
    var mask = document.createElement("div");
    mask.className = "lp-wp-mask";
    mask.innerHTML =
      '<div class="lp-wp-modal"><h3>' + (p ? (p.status === "settled" ? "已结算理财" : "编辑银行理财") : "添加银行理财") + '</h3>' +
      '<div class="sub">记录产品要素，到期前自动提醒；到期后手动结算收益。</div>' +
      '<label>产品名称 *</label><input class="m-name" placeholder="如：稳赢 90 天封闭式" value="' + esc(p ? p.name : "") + '">' +
      '<div class="g2"><div><label>产品代码</label><input class="m-code" placeholder="选填" value="' + esc(p ? p.code : "") + '"></div>' +
      '<div><label>发行机构</label><input class="m-org" placeholder="选填" value="' + esc(p ? p.org : "") + '"></div></div>' +
      '<div class="g2"><div><label>产品类型</label><select class="m-kind">' +
        ['封闭式', '定期开放', '滚动型', '现金管理类'].map(function (k) {
          return '<option value="' + k + '"' + (p && p.kind === k ? " selected" : "") + ">" + k + "</option>";
        }).join("") + '</select></div>' +
      '<div><label>封闭期（天）</label><input class="m-term" type="number" min="0" step="1" value="' + (p && num(p.termDays) ? num(p.termDays) : "") + '" placeholder="如 90"></div></div>' +
      '<div class="g2"><div><label>业绩比较基准（%）</label><input class="m-bench" type="number" min="0" step="0.01" value="' + (p && num(p.benchmark) ? p.benchmark : "") + '" placeholder="如 3.20"></div>' +
      '<div><label>买入日期 *</label><input class="m-buy" type="date" value="' + esc(p ? p.buyDate : todayStr()) + '"></div></div>' +
      '<div class="g2"><div><label>到期日期 *</label><input class="m-mat" type="date" value="' + esc(p ? p.maturityDate : "") + '"></div>' +
      '<div><label>买入金额 *</label><input class="m-amt" type="number" min="0" step="0.01" value="' + (p ? num(p.amount) : "") + '"></div></div>' +
      '<div class="g2"><div><label>买入份额</label><input class="m-shares" type="number" min="0" step="0.0001" value="' + (p && num(p.shares) ? p.shares : "") + '" placeholder="选填"></div>' +
      '<div><label>当前净值</label><input class="m-nav" type="number" min="0" step="0.0001" value="' + (p && num(p.nav) ? p.nav : "") + '" placeholder="选填，手工填"></div></div>' +
      '<label>备注</label><input class="m-note" placeholder="选填" value="' + esc(p ? p.note : "") + '">' +
      '<div class="hint">封闭期与买入日期填好后，到期日留空会自动推算。银行理财没有公开净值接口，净值/份额留空时按本金+业绩基准估算到期本息。</div>' +
      '<div class="acts"><button type="button" class="cancel">取消</button><button type="button" class="ok">保存</button></div></div>';
    document.body.appendChild(mask);
    var q = function (s) { return mask.querySelector(s); };
    function autoMat() {
      var mat = q(".m-mat");
      if (mat.value) return;
      var b = q(".m-buy").value, term = num(q(".m-term").value);
      if (b && term > 0) mat.value = addDays(b, term);
    }
    q(".m-term").addEventListener("change", autoMat);
    q(".m-buy").addEventListener("change", autoMat);
    q(".cancel").addEventListener("click", function () { mask.remove(); });
    mask.addEventListener("click", function (e) { if (e.target === mask) mask.remove(); });
    q(".ok").addEventListener("click", function () {
      var name = String(q(".m-name").value || "").trim();
      var buy = q(".m-buy").value, mat = q(".m-mat").value;
      var amt = num(q(".m-amt").value);
      if (!name) { toast("请填写产品名称"); return; }
      if (!buy) { toast("请填写买入日期"); return; }
      if (!mat) { toast("请填写到期日期（或用封闭期自动推算）"); return; }
      if (mat < buy) { toast("到期日期不能早于买入日期"); return; }
      if (!(amt > 0)) { toast("买入金额要大于 0"); return; }
      var s = readWp();
      var item = p || { id: "wp_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), status: "open", createdAt: new Date().toISOString() };
      item.name = name;
      item.code = String(q(".m-code").value || "").trim();
      item.org = String(q(".m-org").value || "").trim();
      item.kind = q(".m-kind").value;
      item.termDays = num(q(".m-term").value);
      item.benchmark = num(q(".m-bench").value);
      item.buyDate = buy;
      item.maturityDate = mat;
      item.amount = amt;
      item.shares = num(q(".m-shares").value);
      item.nav = num(q(".m-nav").value);
      item.note = String(q(".m-note").value || "").trim();
      item.updatedAt = new Date().toISOString();
      if (!p) s.items.push(item);
      saveWp(s);
      mask.remove();
      renderWealth();
      syncKpi();
      toast("已保存：" + name + "，到期 ¥" + fmt(amt) + " 本金，预计收益 +¥" + fmt(estProfit(item)));
    });
  }

  function delWp(id) {
    var p = wpById(id);
    if (!p) return;
    var mask = document.createElement("div");
    mask.className = "lp-wp-mask";
    mask.innerHTML = '<div class="lp-wp-modal"><h3>删除理财记录</h3>' +
      '<div class="sub">确认删除「' + esc(p.name) + '」？删除后无法找回，只影响本条理财登记，不动账户和流水。</div>' +
      '<div class="acts"><button type="button" class="cancel">取消</button><button type="button" class="ok">删除</button></div></div>';
    document.body.appendChild(mask);
    mask.querySelector(".cancel").addEventListener("click", function () { mask.remove(); });
    mask.addEventListener("click", function (e) { if (e.target === mask) mask.remove(); });
    mask.querySelector(".ok").addEventListener("click", function () {
      var s = readWp();
      s.items = s.items.filter(function (x) { return x.id !== id; });
      saveWp(s);
      mask.remove();
      renderWealth();
      syncKpi();
      toast("已删除：" + p.name);
    });
  }

  function openSettleModal(id) {
    var p = wpById(id);
    if (!p) return;
    var est = Math.round((num(p.amount) + estProfit(p)) * 100) / 100;
    var mask = document.createElement("div");
    mask.className = "lp-wp-mask";
    mask.innerHTML = '<div class="lp-wp-modal"><h3>到期结算</h3>' +
      '<div class="sub">' + esc(p.name) + ' · 本金 ¥' + fmt(p.amount) + ' · 到期 ' + esc(p.maturityDate) + '</div>' +
      '<div class="g2"><div><label>实收金额（本息合计）</label><input class="s-final" type="number" step="0.01" value="' + est + '"></div>' +
      '<div><label>结算日期</label><input class="s-date" type="date" value="' + todayStr() + '"></div></div>' +
      '<div class="hint">收益 = 实收 − 本金。结算后这笔收益会进入「累计收益」，产品移到已结算列表。</div>' +
      '<div class="acts"><button type="button" class="cancel">取消</button><button type="button" class="ok">确认结算</button></div></div>';
    document.body.appendChild(mask);
    mask.querySelector(".cancel").addEventListener("click", function () { mask.remove(); });
    mask.addEventListener("click", function (e) { if (e.target === mask) mask.remove(); });
    mask.querySelector(".ok").addEventListener("click", function () {
      var finalAmt = num(mask.querySelector(".s-final").value);
      if (!(finalAmt > 0)) { toast("请填写实收金额"); return; }
      var s = readWp();
      var it = s.items.filter(function (x) { return x.id === id; })[0];
      if (!it) { mask.remove(); return; }
      it.status = "settled";
      it.finalAmount = Math.round(finalAmt * 100) / 100;
      it.profit = Math.round((finalAmt - num(it.amount)) * 100) / 100;
      it.settledAt = mask.querySelector(".s-date").value || todayStr();
      it.updatedAt = new Date().toISOString();
      saveWp(s);
      mask.remove();
      renderWealth();
      syncKpi();
      toast("已结算：" + it.name + "，收益 " + (it.profit >= 0 ? "+" : "") + "¥" + fmt(it.profit));
    });
  }

  /* ---------------- 标题改名：定期存款 → 定期理财 ---------------- */
  function renameDepositTitle() {
    var card = depositCard();
    if (!card) return;
    var nodes = $$("div", card);
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (el.querySelector(".lp-dep-title-new")) return;
      if (el.className.indexOf("font-semibold") < 0) continue;
      var first = el.firstChild;
      if (!first || first.nodeType !== 3) continue;
      if (String(first.nodeValue).trim().indexOf("定期存款") !== 0) continue;
      el.classList.add("lp-dep-title");
      var sp = document.createElement("span");
      sp.className = "lp-dep-title-new";
      sp.textContent = "定期理财";
      el.insertBefore(sp, el.firstChild);
      return;
    }
  }

  /* ---------------- 提醒 ---------------- */
  function remindOnce(events) {
    if (!events.length) return;
    var today = todayStr();
    var r = readJson(K_REMIND, {}) || {};
    if (r.date === today && Array.isArray(r.sent)) {
      var rest = events.filter(function (e) { return r.sent.indexOf(e.key) < 0; });
      events = rest;
    }
    if (!events.length) return;
    var msg = events.slice(0, 3).map(function (e) { return e.text; }).join("；");
    if (events.length > 3) msg += " 等 " + events.length + " 项";
    setTimeout(function () { toast("提醒：" + msg); }, 1200);
    writeJson(K_REMIND, { date: today, sent: events.map(function (e) { return e.key; }) });
  }

  function collectReminders() {
    var out = [];
    var s = readWp();
    s.items.forEach(function (p) {
      if (p.status === "settled") return;
      var left = dayDiff(todayStr(), p.maturityDate);
      if (left == null) return;
      if (left <= REMIND_DAYS) {
        out.push({ key: "wp:" + p.id + ":" + todayStr(), text: "「" + p.name + "」" + (left < 0 ? "已到期 " + (-left) + " 天" : "还有 " + left + " 天到期") });
      }
    });
    var meta = readFundMeta();
    var d = readApp();
    (d.investments || []).forEach(function (f) {
      if (!f || f.type !== "fund") return;
      var m = meta[String(f.code)];
      if (!m || !m.openDate) return;
      var left = dayDiff(todayStr(), m.openDate);
      if (left != null && left >= 0 && left <= REMIND_DAYS) {
        out.push({ key: "fund:" + f.code + ":" + todayStr(), text: "「" + (f.name || f.code) + "」" + (left === 0 ? "今天" : left + " 天后") + "开放赎回" });
      }
    });
    return out;
  }

  /* ---------------- KPI 同步（把理财并入持仓/收益） ---------------- */
  function syncKpi() {
    try { window.dispatchEvent(new Event("ledger:alt-changed")); } catch (e) { /* 忽略 */ }
  }

  /* ---------------- 挂载 ---------------- */
  function currentDialog() {
    var l = document.querySelectorAll('[role="dialog"]');
    return l.length ? l[l.length - 1] : null;
  }

  function mount() {
    injectCss();
    syncWpFromApp();
    var dlg = currentDialog();
    if (dlg) injectFundFields(dlg);
    if (location.pathname !== "/investments") return;
    renameDepositTitle();
    renderFundPanel();
    renderWealth();
  }

  function boot() {
    // 撤销还原主库后，按快照里的理财清单回灌本机缓存并重绘；旧快照没有 lpExt 时保留本机，避免升级误清
    window.__lpRestoreHooks = window.__lpRestoreHooks || [];
    window.__lpRestoreHooks.push(function (snap) {
      var ext = snap && snap.appSettings && snap.appSettings.lpExt;
      if (ext && ext.wealth && Array.isArray(ext.wealth.items)) writeJson(K_WP, ext.wealth);
      else if (ext && Object.prototype.hasOwnProperty.call(ext, 'wealth')) writeJson(K_WP, { items: [] });
      if (location.pathname === "/investments") renderWealth();
    });
    var busy = false;
    function tick() {
      if (busy) return;
      busy = true;
      try { mount(); } catch (e) { /* 忽略 */ }
      busy = false;
    }
    var pending = 0;
    var mo = new MutationObserver(function () {
      if (pending) return;
      pending = setTimeout(function () { pending = 0; tick(); }, 300);
    });
    mo.observe(document.body, { childList: true, subtree: true });
    setInterval(tick, 1500);
    tick();
    setTimeout(function () {
      if (location.pathname === "/investments") remindOnce(collectReminders());
    }, 2500);
    setInterval(function () {
      if (location.pathname === "/investments" && document.visibilityState === "visible") remindOnce(collectReminders());
    }, 5 * 60 * 1000);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();