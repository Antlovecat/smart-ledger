/* 信用卡销户 + 记一笔「付款账户 / 收款账户」联动
   1) 信用卡卡片增加「销户」：只把卡片移入已归档，历史流水原样保留（方便历史月份对账）；
      直接点原来的「删除」也会被接管成销户，避免误删流水。
   2) 记一笔选「支出 → 信用卡还款 / 账户转账」时，账户下面自动多一行「收款账户」，
      确认时按应用的转账规则写出一对流水（transfer_out + transfer_in），双边余额一起变。 */
(function () {
  "use strict";
  var DATA_KEY = "__miaoda___global____:__app_pac_all_data_v1";
  var CAT_KEY = "ledgerpro:close-transfer-v1";
  var TRANSFER_CATS = ["信用卡还款", "账户转账", "贷款还款"];

  // 数据 6MB，读一次要几十毫秒，DOM 变动频繁时必须缓存，否则主线程会被拖死
  var cache = { at: 0, data: null };
  function readData(force) {
    var now = Date.now();
    if (!force && cache.data && now - cache.at < 1500) return cache.data;
    try {
      cache.data = JSON.parse(localStorage.getItem(DATA_KEY) || "{}") || {};
    } catch (e) { cache.data = cache.data || {}; }
    cache.at = now;
    return cache.data;
  }
  function dropCache() { cache.data = null; cache.at = 0; }

  // 与主程序一致的余额算法：收入/转入加，其余减，早于初始余额日期的流水不计
  function balanceOf(acc, txs) {
    var n = Number(acc.initialBalance) || 0;
    for (var i = 0; i < txs.length; i++) {
      var t = txs[i];
      if (t.accountId !== acc.id) continue;
      if (t.date < acc.initialBalanceDate) continue;
      if (t.type === "income" || t.type === "transfer_in") n += Number(t.amount) || 0;
      else n -= Number(t.amount) || 0;
    }
    return Math.round(n * 100) / 100;
  }
  function recalc(data) {
    var txs = data.transactions || [];
    (data.accounts || []).forEach(function (a) {
      var v = balanceOf(a, txs);
      a.balance = v;
      if (a.type === "credit_card" && a.creditCard) a.creditCard.usedAmount = Math.abs(v);
    });
    return data;
  }
  function uid(p) { return (p || "") + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function toast(msg) {
    var t = document.getElementById("lp-ct-toast");
    if (!t) {
      t = document.createElement("div");
      t.id = "lp-ct-toast";
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.className = "show";
    clearTimeout(t.__timer);
    t.__timer = setTimeout(function () { t.className = ""; }, 2600);
  }

  function ensureStyle() {
    if (document.getElementById("lp-ct-style")) return;
    var s = document.createElement("style");
    s.id = "lp-ct-style";
    s.textContent = [
      "#lp-ct-toast{position:fixed;left:50%;bottom:44px;transform:translate(-50%,12px);z-index:2147483000;background:#16241f;color:#fff;font-size:13px;line-height:1.7;padding:10px 16px;border-radius:10px;opacity:0;pointer-events:none;transition:all .2s;}",
      "#lp-ct-toast.show{opacity:1;transform:translate(-50%,0);}",
      ".lp-ct-field{margin-top:12px;}",
      ".lp-ct-field > label{display:block;font-size:13px;font-weight:500;color:#334155;margin-bottom:6px;}",
      ".lp-ct-field select,.lp-ct-field input{width:100%;height:38px;border:1px solid #dbe4f0;border-radius:8px;background:#fff;font-size:13px;color:#1c2432;padding:0 8px; box-sizing:border-box;}",
      ".lp-ct-hint{font-size:11px;color:#8a94a6;margin-top:4px;line-height:1.6;}",
      ".lp-ct-badge{display:inline-block;margin-left:6px;font-size:11px;color:#0f766e;background:#e6f4f1;border-radius:6px;padding:1px 6px;vertical-align:middle;}",
      ".lp-ct-close{display:inline-flex;align-items:center;justify-content:center;height:26px;padding:0 8px;margin-left:6px;border:1px solid #f0c2c2;background:#fdecec;color:#c53030;border-radius:7px;font-size:12px;cursor:pointer;}",
      ".lp-ct-mask{position:fixed;inset:0;background:rgba(12,20,18,.38);z-index:2147483200;display:flex;align-items:center;justify-content:center;padding:20px;}",
      ".lp-ct-modal{width:min(420px,92vw);background:#fff;border-radius:14px;box-shadow:0 18px 48px rgba(0,0,0,.22);padding:18px 20px 14px;}",
      ".lp-ct-modal-title{font-size:15px;font-weight:600;color:#16241f;margin-bottom:8px;}",
      ".lp-ct-modal-body{font-size:13px;line-height:1.85;color:#41505f;white-space:pre-wrap;}",
      ".lp-ct-modal-actions{display:flex;justify-content:flex-end;gap:10px;margin-top:16px;}",
      ".lp-ct-btn-ghost{height:34px;padding:0 16px;border-radius:8px;border:1px solid #dbe4f0;background:#fff;color:#41505f;font-size:13px;cursor:pointer;}",
      ".lp-ct-btn-main{height:34px;padding:0 16px;border-radius:8px;border:1px solid #c53030;background:#c53030;color:#fff;font-size:13px;cursor:pointer;}",
      ".lp-ct-restore-entry{height:30px;padding:0 10px;margin-left:8px;border:1px solid #cbd5e1;background:#fff;color:#475569;border-radius:8px;font-size:12px;cursor:pointer;}",
      ".lp-ct-closed-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:8px 0;border-bottom:1px solid #eef2f7;font-size:13px;}",
      ".lp-ct-closed-row .lp-ct-row-acts{display:flex;gap:6px;flex:none;}",
      ".lp-ct-btn-danger{height:30px;padding:0 12px;border-radius:8px;border:1px solid #f0c2c2;background:#fff;color:#c53030;font-size:12px;cursor:pointer;}",
      ".lp-ct-warn{color:#b45309;}"
    ].join("\n");
    document.head.appendChild(s);
  }

  // 应用保存时会重写账户对象（白名单），所以销户状态单独存一份，避免被覆盖
  var CLOSED_KEY = "ledgerpro:closed-accounts-v1";
  function closedMap() {
    try { return JSON.parse(localStorage.getItem(CLOSED_KEY) || "{}") || {}; } catch (e) { return {}; }
  }
  function isClosed(acc) { return !!(acc && closedMap()[acc.id]); }
  function setClosed(acc, on) {
    var m = closedMap();
    if (on) m[acc.id] = { name: acc.name, at: new Date().toISOString() };
    else delete m[acc.id];
    try { localStorage.setItem(CLOSED_KEY, JSON.stringify(m)); } catch (e) { /* 忽略 */ }
    dropCache();
  }

  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  function nowTime() {
    var n = new Date();
    return pad2(n.getHours()) + ":" + pad2(n.getMinutes());
  }
  function normalizeTime(v) {
    var s = String(v || "").trim();
    if (/^\d{1,2}:\d{2}$/.test(s)) {
      var p = s.split(":");
      return pad2(Number(p[0])) + ":" + pad2(Number(p[1])) + ":00";
    }
    if (/^\d{1,2}:\d{2}:\d{2}$/.test(s)) {
      var q = s.split(":");
      return pad2(Number(q[0])) + ":" + pad2(Number(q[1])) + ":" + pad2(Number(q[2]));
    }
    return nowTime() + ":00";
  }

  /* ---------------- 分类补齐：支出里默认有「账户转账」 ---------------- */
  function ensureCategory() {
    var probe = readData();
    var has = (probe.categories || []).some(function (c) { return c && (c.name === "账户转账" || c.id === "cat_transfer"); });
    if (has) return;
    var d = readData(true);
    if (!d || !Array.isArray(d.categories)) return;
    if (d.categories.some(function (c) { return c && (c.name === "账户转账" || c.id === "cat_transfer"); })) return;
    d.categories.push({ id: "cat_transfer", name: "账户转账", type: "expense", icon: "repeat", isCustom: false, sort: 11 });
    var applied = window.__lpApplyData ? window.__lpApplyData(d) : false;
    if (!applied) { try { localStorage.setItem(DATA_KEY, JSON.stringify(d)); } catch (e) { /* 忽略 */ } }
    dropCache();
  }

  /* ---------------- 记一笔：付款账户 / 收款账户 ---------------- */
  function currentDialog() {
    var list = document.querySelectorAll('[role="dialog"]');
    return list.length ? list[list.length - 1] : null;
  }
  function fieldBox(dialog, labelText) {
    var labels = dialog.querySelectorAll("label");
    for (var i = 0; i < labels.length; i++) {
      var txt = (labels[i].textContent || "").replace(/[*＊\s]/g, "");
      if (txt.indexOf(labelText) === 0) return labels[i].parentElement;
    }
    return null;
  }
  function comboText(box) {
    var c = box && box.querySelector('[role="combobox"]');
    return c ? (c.textContent || "").trim() : "";
  }
  function accountNameOf(text) {
    return String(text || "").replace(/[（(]¥[\s\S]*$/, "").trim();
  }
  function accountOptions(excludeId, onlyCredit) {
    var d = readData();
    var cmap = closedMap();
    var list = (d.accounts || []).filter(function (a) {
      return a && !a.archived && !cmap[a.id] && a.id !== excludeId;
    });
    // 信用卡还款：只能选信用卡；账户转账：其余存活账户都能选
    if (onlyCredit) list = list.filter(function (a) { return a.type === "credit_card"; });
    return list;
  }

  function injectTransferField(dialog) {
    if (!dialog) return;
    var cat = comboText(fieldBox(dialog, "分类"));
    var want = TRANSFER_CATS.indexOf(cat) >= 0;
    var existing = dialog.querySelector(".lp-ct-field");
    if (!want) {
      if (existing) existing.remove();
      var tag = dialog.querySelector(".lp-ct-mark");
      if (tag) tag.remove();
      return;
    }
    // 账户上方补一个「付款账户」小标记（不动 React 的节点，只插自己的）
    var accBox = fieldBox(dialog, "账户");
    if (accBox && !accBox.querySelector(".lp-ct-mark")) {
      var mark = document.createElement("span");
      mark.className = "lp-ct-mark lp-ct-badge";
      mark.textContent = "付款账户";
      var lb = accBox.querySelector("label");
      if (lb) lb.appendChild(mark);
    }
    var onlyCredit = cat === "信用卡还款";
    var fromName = accountNameOf(comboText(accBox));
    var d = readData();
    var from = (d.accounts || []).find(function (a) { return a && a.name === fromName && !a.archived; });
    var opts = accountOptions(from ? from.id : null, onlyCredit);

    if (existing) {
      // 分类切换时重建候选（还款只留信用卡）
      if (existing.dataset.lpCat !== cat) {
        existing.dataset.lpCat = cat;
        var selOld = existing.querySelector("select");
        var keep = selOld ? selOld.value : "";
        existing.querySelector("label").textContent = onlyCredit ? "还款账户（信用卡）" : "收款账户";
        while (selOld.firstChild) selOld.removeChild(selOld.firstChild);
        opts.forEach(function (a) {
          var o = document.createElement("option");
          o.value = a.id;
          o.textContent = a.name + "（" + (a.type === "credit_card" ? "信用卡" : "账户") + "）";
          selOld.appendChild(o);
        });
        if (keep && opts.some(function (a) { return a.id === keep; })) selOld.value = keep;
      }
      return;
    }
    var box = document.createElement("div");
    box.className = "lp-ct-field";
    box.dataset.lpCat = cat;
    var label = document.createElement("label");
    label.textContent = onlyCredit ? "还款账户（信用卡）" : "收款账户";
    var sel = document.createElement("select");
    opts.forEach(function (a) {
      var o = document.createElement("option");
      o.value = a.id;
      o.textContent = a.name + "（" + (a.type === "credit_card" ? "信用卡" : "账户") + "）";
      sel.appendChild(o);
    });
    var hint = document.createElement("div");
    hint.className = "lp-ct-hint";
    hint.textContent = onlyCredit
      ? "上面选的是付款账户，这里只列还没销户的信用卡；保存后会同时生成还款与入账两条流水。"
      : "上面选的是付款账户；这里选转入账户，保存后同时生成转出与转入两条流水。";
    box.appendChild(label);
    box.appendChild(sel);
    box.appendChild(hint);
    if (accBox && accBox.parentElement) accBox.parentElement.insertBefore(box, accBox.nextSibling);
    else dialog.appendChild(box);
  }
  function submitTransfer(dialog) {
    var d = readData(true);
    var catBox = fieldBox(dialog, "分类");
    var accBox = fieldBox(dialog, "账户");
    var cat = comboText(catBox);
    var fromName = accountNameOf(comboText(accBox));
    var sel = dialog.querySelector(".lp-ct-field select");
    var toId = sel ? sel.value : "";
    var amountInput = dialog.querySelector('input[type="number"]');
    var amount = amountInput ? Number(amountInput.value) : 0;
    var dateInput = dialog.querySelector('input[type="date"]');
    var timeInput = dialog.querySelector('input[type="time"]');
    var merchantInput = dialog.querySelector('input[placeholder="如：星巴克、张三"]');
    var noteInput = dialog.querySelector('input[placeholder="交易说明"]');

    var from = (d.accounts || []).find(function (a) { return a && a.name === fromName && !a.archived; });
    var to = (d.accounts || []).find(function (a) { return a && a.id === toId; });
    if (!from) { toast("没识别到付款账户，请重新选择账户"); return false; }
    if (!to) { toast("请选择收款账户"); return false; }
    if (!(amount > 0)) { toast("金额要大于 0"); return false; }
    if (from.id === to.id) { toast("付款账户和收款账户不能是同一个"); return false; }

    var date = (dateInput && dateInput.value) || new Date().toISOString().slice(0, 10);
    var now = new Date().toISOString();
    var time = normalizeTime(timeInput && timeInput.value);
    var tid = "trf_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    var label = cat === "信用卡还款" ? "信用卡还款" : "账户转账";
    var outItem = cat === "信用卡还款" ? "信用卡还款" : "转出";
    var inItem = cat === "信用卡还款" ? "还款入账" : "转入";
    var outTx = {
      id: uid("lp"), date: date, time: time, type: "transfer_out", category: label, amount: amount,
      accountId: from.id, merchant: to.name, item: outItem, note: (noteInput && noteInput.value) || "",
      transferId: tid, source: "transfer", createdAt: now, updatedAt: now
    };
    var inTx = {
      id: uid("lp"), date: date, time: time, type: "transfer_in", category: label, amount: amount,
      accountId: to.id, merchant: to.name, item: inItem, note: (noteInput && noteInput.value) || "",
      transferId: tid, source: "transfer", createdAt: now, updatedAt: now
    };
    d.transactions = (d.transactions || []).concat([outTx, inTx]);
    d.updatedAt = new Date().toISOString().slice(0, 10);
    recalc(d);
    var applied = window.__lpApplyData ? window.__lpApplyData(d) : false;
    if (!applied) { try { localStorage.setItem(DATA_KEY, JSON.stringify(d)); } catch (e) { /* 忽略 */ } }
    toast(label + "已记录：从「" + from.name + "」到「" + to.name + "」¥" + amount.toFixed(2) + "，两边余额已更新");
    var cancel = [].slice.call(dialog.querySelectorAll("button")).find(function (b) { return /取消/.test(b.textContent || ""); });
    if (cancel) cancel.click();
    return true;
  }

  function patchDialog(dialog) {
    if (!dialog) return;
    if (fieldBox(dialog, "转出账户")) { patchRepayDialog(dialog); return; }
    ensureCategory();
    if (!dialog || dialog.__lpPatched === "1") {
      if (dialog) injectTransferField(dialog);
      return;
    }
    dialog.__lpPatched = "1";
    // 分类切换后实时增删「收款账户」
    var timer = 0;
    var mo = new MutationObserver(function () {
      clearTimeout(timer);
      timer = setTimeout(function () { injectTransferField(dialog); }, 180);
    });
    mo.observe(dialog, { childList: true, subtree: true, characterData: true });
    // 拦截确认记账：转账场景自己写一对流水
    dialog.addEventListener("click", function (ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest("button") : null;
      if (!btn) return;
      if (!/确认记账/.test(btn.textContent || "")) return;
      var field = dialog.querySelector(".lp-ct-field");
      if (!field) return;
      ev.preventDefault();
      ev.stopPropagation();
      ev.stopImmediatePropagation();
      submitTransfer(dialog);
    }, true);
    injectTransferField(dialog);
  }

  /* ---------------- 账户管理：转账 / 信用卡还款（补时间） ---------------- */
  function ensureRepayTimeField(dialog) {
    if (dialog.querySelector(".lp-ct-time")) return;
    var timeBox = document.createElement("div");
    timeBox.className = "lp-ct-field lp-ct-time";
    var lb = document.createElement("label");
    lb.textContent = "时间";
    var inp = document.createElement("input");
    inp.type = "time";
    inp.value = nowTime();
    timeBox.appendChild(lb);
    timeBox.appendChild(inp);
    var dateBox = fieldBox(dialog, "日期");
    if (dateBox && dateBox.parentElement) dateBox.parentElement.insertBefore(timeBox, dateBox.nextSibling);
    else dialog.appendChild(timeBox);
  }

  function patchRepayDialog(dialog) {
    ensureRepayTimeField(dialog);
    if (dialog.__lpRepayPatched === "1") return;
    dialog.__lpRepayPatched = "1";
    // 不拦截提交：让应用自己写转账对，写完后把时间补进新生成的两条流水
    dialog.addEventListener("click", function (ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest("button") : null;
      if (!btn) return;
      if (!/确认转账/.test(btn.textContent || "")) return;
      var before = (readData(true).transactions || []).map(function (t) { return t.id; });
      var timeInput = dialog.querySelector(".lp-ct-time input");
      var timeVal = normalizeTime(timeInput && timeInput.value);
      setTimeout(function () { stampNewTransferTimes(before, timeVal, 0); }, 350);
    }, true);
  }

  function stampNewTransferTimes(before, timeVal, attempt) {
    var d = readData(true);
    var seen = {};
    before.forEach(function (id) { seen[id] = 1; });
    var fresh = (d.transactions || []).filter(function (t) { return t && !seen[t.id]; });
    if (!fresh.length) {
      if (attempt < 3) setTimeout(function () { stampNewTransferTimes(before, timeVal, attempt + 1); }, 500);
      return;
    }
    var changed = false;
    fresh.forEach(function (t) {
      if (t.time !== timeVal) { t.time = timeVal; changed = true; }
    });
    if (!changed) return;
    d.updatedAt = new Date().toISOString().slice(0, 10);
    var applied = window.__lpApplyData ? window.__lpApplyData(d) : false;
    if (!applied) writeData(d);
    dropCache();
    toast("转账已记录，时间 " + timeVal.slice(0, 5));
  }
  /* ---------------- 信用卡销户 ---------------- */
  function isAccountsPage() { return /^\/accounts/.test(location.pathname); }
  function accountCards() { return [].slice.call(document.querySelectorAll(".lp-account-card")); }
  function cardName(card) {
    var n = card.querySelector(".truncate");
    return n ? (n.textContent || "").trim() : "";
  }
  function findAccount(name) {
    var d = readData();
    var list = (d.accounts || []).filter(function (a) { return a && a.name === name; });
    return list.length ? list[0] : null;
  }

  // 自绘确认框：原生 confirm 会让键盘焦点丢失（历史 bug），这里不用它
  function askConfirm(title, text, okText) {
    return new Promise(function (resolve) {
      var mask = document.createElement("div");
      mask.className = "lp-ct-mask";
      var box = document.createElement("div");
      box.className = "lp-ct-modal";
      var h = document.createElement("div");
      h.className = "lp-ct-modal-title";
      h.textContent = title;
      var body = document.createElement("div");
      body.className = "lp-ct-modal-body";
      body.textContent = text;
      var row = document.createElement("div");
      row.className = "lp-ct-modal-actions";
      var no = document.createElement("button");
      no.type = "button";
      no.className = "lp-ct-btn-ghost";
      no.textContent = "取消";
      var yes = document.createElement("button");
      yes.type = "button";
      yes.className = "lp-ct-btn-main";
      yes.textContent = okText || "确认销户";
      row.appendChild(no);
      row.appendChild(yes);
      box.appendChild(h);
      box.appendChild(body);
      box.appendChild(row);
      mask.appendChild(box);
      document.body.appendChild(mask);
      function done(v) {
        mask.remove();
        resolve(v);
      }
      no.addEventListener("click", function () { done(false); });
      yes.addEventListener("click", function () { done(true); });
      mask.addEventListener("click", function (e) { if (e.target === mask) done(false); });
    });
  }

  function closeAccount(acc) {
    var d = readData(true);
    var txs = d.transactions || [];
    var own = txs.filter(function (t) { return t && t.accountId === acc.id; }).length;
    var bal = Number(acc.balance) || 0;
    var tip = "信用卡销户\n\n账户：" + acc.name + "\n当前欠款：¥" + Math.abs(bal).toFixed(2) + "\n历史流水：" + own + " 笔\n\n" +
      "销户只移除这张卡片，历史流水全部保留，方便以后核对账单；需要时点账户页的「已销户」随时恢复。";
    if (Math.abs(bal) > 0.01) tip += "\n\n提示：当前还有 ¥" + Math.abs(bal).toFixed(2) + " 未结清，销户后这笔欠款不再计入总负债。";
    askConfirm("信用卡销户", tip).then(function (ok) {
      if (!ok) return;
      doClose(acc, own);
    });
  }

  function doClose(acc, own) {
    setClosed(acc, true);
    toast("已销户：" + acc.name + " 的卡片已收起，" + own + " 笔历史流水保留");
  }
  function writeData(d) { try { localStorage.setItem(DATA_KEY, JSON.stringify(d)); return true; } catch (e) { return false; } }

  function decorateCards() {
    if (!isAccountsPage()) return;
    var all = accountCards();
    if (!all.length) return;
    var snap = readData();
    var pmap = purgedMap();
    all.forEach(function (card) {
      var nm = cardName(card);
      var acc = (snap.accounts || []).find(function (a) { return a && a.name === nm; });
      // 销户 / 已彻底删除的卡：直接从列表里收起（占位记录只用来保住流水里的账户名）
      if (acc && (isClosed(acc) || pmap[acc.id])) { card.style.display = "none"; return; }
      if (card.style.display === "none") card.style.display = "";
      if (card.dataset.lpClosed === "1") return;
      if (!acc || acc.type !== "credit_card" || acc.archived) return;
      // 在「编辑 / 归档」那一排后面补一个销户按钮
      var editBtn = [].slice.call(card.querySelectorAll("button")).find(function (b) { return (b.textContent || "").trim() === "编辑"; });
      if (!editBtn) return;
      var row = editBtn.parentElement;
      if (!row || row.querySelector(".lp-ct-close")) { card.dataset.lpClosed = "1"; return; }
      card.dataset.lpClosed = "1";
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "lp-ct-close";
      btn.textContent = "销户";
      btn.addEventListener("click", function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        closeAccount(acc);
      });
      row.appendChild(btn);
      // 卡片上的「删除」接管成销户，防止把历史流水一起删掉
      card.addEventListener("click", function (ev) {
        var del = ev.target && ev.target.closest ? ev.target.closest("button") : null;
        if (!del) return;
        if ((del.textContent || "").trim() !== "删除") return;
        ev.preventDefault();
        ev.stopPropagation();
        ev.stopImmediatePropagation();
        closeAccount(acc);
      }, true);
    });
  }

  /* ---------------- 已销户入口与恢复 ---------------- */
  function closedAccounts() {
    var m = closedMap();
    var accs = readData().accounts || [];
    return Object.keys(m).map(function (id) {
      var a = accs.filter(function (x) { return x && x.id === id; })[0];
      return { id: id, name: (a && a.name) || m[id].name || "已删除账户", closedAt: m[id].at || "" };
    });
  }

  function ensureClosedEntry() {
    var addBtn = [].slice.call(document.querySelectorAll("button")).find(function (b) {
      return (b.textContent || "").trim() === "新增账户";
    });
    if (!addBtn) return;
    var list = closedAccounts();
    var old = document.querySelector(".lp-ct-restore-entry");
    if (!list.length) { if (old) old.remove(); return; }
    if (old) {
      if (old.textContent !== "已销户 " + list.length) old.textContent = "已销户 " + list.length;
      return;
    }
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "lp-ct-restore-entry";
    btn.textContent = "已销户 " + list.length;
    btn.addEventListener("click", function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      showClosedList();
    });
    addBtn.parentElement.insertBefore(btn, addBtn.nextSibling);
  }

  /* ---------------- 彻底删除（卡片信息清空，留一条隐藏的“历史账户”保住流水里的账户名） ---------------- */
  var PURGED_KEY = "ledgerpro:purged-accounts-v1";
  function purgedMap() {
    try { return JSON.parse(localStorage.getItem(PURGED_KEY) || "{}") || {}; } catch (e) { return {}; }
  }
  function markPurged(acc) {
    var m = purgedMap();
    m[acc.id] = { name: acc.name, at: new Date().toISOString() };
    try { localStorage.setItem(PURGED_KEY, JSON.stringify(m)); } catch (e) { /* 忽略 */ }
  }
  function daysSince(iso) {
    var t = Date.parse(iso || "");
    if (!t) return 0;
    return Math.max(0, Math.floor((Date.now() - t) / 86400000));
  }

  function purgeAccount(acc, own) {
    var tip = "账户：" + acc.name + "\n历史流水：" + own + " 笔（全部保留）\n\n" +
      "这一步会把这张卡片从账户数据里清掉：额度、余额、账单日等卡片信息一并删除，销户记录也会清除。\n" +
      "一经删除无法找回，只能靠云端备份或历史快照还原。\n\n" +
      "为了历史流水里还能看到账户名，会保留一条只含名称的隐藏记录——它不出现在账户列表、记一笔下拉和待办里。";
    askConfirm("彻底删除账户", tip, "继续").then(function (ok) {
      if (!ok) return;
      askConfirm("再次确认删除", "确认要从本机永久删除「" + acc.name + "」吗？\n\n此操作不可撤销，删除后无法恢复。", "永久删除").then(function (ok2) {
        if (!ok2) return;
        doPurge(acc);
      });
    });
  }

  function doPurge(acc) {
    var d = readData(true);
    var list = (d.accounts || []).filter(function (a) { return a && a.id !== acc.id; });
    if (list.length === (d.accounts || []).length) { toast("账户不存在，可能已被删除"); return; }
    markPurged(acc);
    // 账户对象整个删掉（列表、统计、下拉都不会再出现）；历史流水的账户名由本脚本从登记表补回去
    d.accounts = list;
    d.updatedAt = new Date().toISOString().slice(0, 10);
    var applied = window.__lpApplyData ? window.__lpApplyData(d) : false;
    if (!applied) { if (!writeData(d)) { toast("删除失败：写入本机存储被拒绝"); return; } }
    // 登记表里也清掉，否则下次销户列表还能读到这条“幽灵”记录
    setClosed({ id: acc.id, name: acc.name }, false);
    dropCache();
    toast("已彻底删除：" + acc.name + "，历史流水保留");
    closeMasks();
    setTimeout(function () { if (closedAccounts().length) showClosedList(); }, 60);
  }

  /* 账户删掉后，应用按 accountId 查名字会得到空字符串——流水里那一列就白了。
     这里在渲染后把空着的账户列补回名字（只追加自己的 span，不动 React 的节点）。 */
  function fillPurgedNames() {
    var map = purgedMap();
    var ids = Object.keys(map);
    if (!ids.length) return;
    var rows = document.querySelectorAll("tr");
    if (!rows.length) return;
    var d = readData();
    var txs = (d.transactions || []).filter(function (t) { return t && map[t.accountId]; });
    if (!txs.length) return;
    var pool = {};
    txs.forEach(function (t) {
      var sign = (t.type === "income" || t.type === "transfer_in") ? "+" : "-";
      // 只按「日期 + 收支方向 + 金额」配对：摘要列第一行是 item、第二行才是商户，取哪个都对不准
      var k = String(t.date || "").slice(5) + "|" + sign + (Math.abs(Number(t.amount) || 0)).toFixed(2);
      var nm = map[t.accountId];
      nm = nm && (nm.name || nm);
      (pool[k] = pool[k] || []).push(nm || "");
    });
    [].forEach.call(rows, function (row) {
      var cells = row.children;
      if (!cells || cells.length < 6) return;
      var dateCell = cells[0];
      var dateTxt = (dateCell.innerText || "").trim().split("\n");
      var md = dateTxt[0] || "";
      if (!/^\d{2}-\d{2}$/.test(md)) return;
      var amtCell = null;
      for (var i = 2; i < cells.length; i++) {
        if (/^[-+]?¥[\d,]+\.\d{2}$/.test((cells[i].innerText || "").trim())) { amtCell = cells[i]; break; }
      }
      if (!amtCell) return;
      var amt = (amtCell.innerText || "").trim();
      var sign = amt.charAt(0) === "+" ? "+" : "-";
      var num = amt.replace(/[^\d.]/g, "");
      var key = md + "|" + sign + num;
      var names = pool[key];
      if (!names || !names.length) return;
      // 账户列：金额列之后、操作列之前的那个单元格；账户被删后这里会显示「未知账户」
      var accCell = null;
      for (var j = 0; j < cells.length; j++) {
        var c = cells[j];
        if (c === dateCell || c === cells[1] || c === amtCell) continue;
        var ct = (c.innerText || "").trim();
        if ((ct === "" || ct === "未知账户") && !c.querySelector("button")) { accCell = c; break; }
      }
      if (!accCell) return;
      var shown = (accCell.dataset.lpPurgedName || "");
      if (shown === names[0] && accCell.querySelector(".lp-purged-name")) return;
      accCell.dataset.lpPurgedName = names[0];
      if ((accCell.innerText || "").trim() === "未知账户") {
        // 把 React 写的「未知账户」压成 0 号字（不改它的文字节点），用我们自己的 span 顶上来
        accCell.style.fontSize = "0px";
        accCell.style.color = "transparent";
      }
      var sp = accCell.querySelector(".lp-purged-name");
      if (!sp) {
        sp = document.createElement("span");
        sp.className = "lp-purged-name";
        sp.style.cssText = "font-size:12px;line-height:1.4;color:#64748b;";
        accCell.appendChild(sp);
      }
      sp.textContent = names[0];
    });
  }

  /* 老版本彻底删除留下过“名称占位账户”，这里顺手清掉，避免统计里多出账户。
     注意：apply 有可能被上层拒掉，所以写完要回读校验，没清掉就退回直接写存储。 */
  function cleanupPurgedStubs() {
    var map = purgedMap();
    var ids = Object.keys(map);
    if (!ids.length) return true;
    var d = readData(true);
    var before = (d.accounts || []).length;
    if (!before) return true;
    var list = (d.accounts || []).filter(function (a) { return !(a && map[a.id]); });
    if (list.length === before) return true;
    d.accounts = list;
    dropCache();
    try { if (window.__lpApplyData) window.__lpApplyData(d); } catch (e) { /* 忽略 */ }
    dropCache();
    var still = (readData(true).accounts || []).filter(function (a) { return a && map[a.id]; }).length;
    if (still) {
      try { writeData(d); } catch (e) { /* 忽略 */ }
      dropCache();
      still = (readData(true).accounts || []).filter(function (a) { return a && map[a.id]; }).length;
    }
    return still === 0;
  }

  function closeMasks() {
    [].forEach.call(document.querySelectorAll(".lp-ct-mask"), function (m) { m.remove(); });
  }

  function showClosedList() {
    var list = closedAccounts();
    if (!list.length) { toast("没有已销户的信用卡"); return; }
    var mask = document.createElement("div");
    mask.className = "lp-ct-mask";
    var box = document.createElement("div");
    box.className = "lp-ct-modal";
    var h = document.createElement("div");
    h.className = "lp-ct-modal-title";
    h.textContent = "已销户账户";
    var body = document.createElement("div");
    body.className = "lp-ct-modal-body";
    var hint = document.createElement("div");
    hint.className = "lp-ct-hint";
    hint.innerHTML = "销户只是把卡片收起来，历史流水不受影响；恢复后卡片重新出现在账户列表里。<br>「彻底删除」会把卡片从本机存储中永久移除，<b>删除后无法找回</b>，但历史流水仍会保留。";
    list.forEach(function (a) {
      var acc = readData().accounts.filter(function (x) { return x && x.id === a.id; })[0] || { id: a.id, name: a.name };
      var own = (readData().transactions || []).filter(function (t) { return t && t.accountId === a.id; }).length;
      var row = document.createElement("div");
      row.className = "lp-ct-closed-row";
      var name = document.createElement("span");
      var day = daysSince(a.closedAt);
      name.innerHTML = esc(a.name) + "　<span class='lp-ct-warn'>销户 " + day + " 天</span>　<span style='color:#94a3b8'>" + own + " 笔流水</span>";
      var acts = document.createElement("div");
      acts.className = "lp-ct-row-acts";
      var back = document.createElement("button");
      back.type = "button";
      back.className = "lp-ct-btn-ghost";
      back.textContent = "恢复";
      back.addEventListener("click", function () {
        setClosed({ id: a.id, name: a.name }, false);
        mask.remove();
        toast("已恢复：" + a.name);
      });
      var purge = document.createElement("button");
      purge.type = "button";
      purge.className = "lp-ct-btn-danger";
      purge.textContent = "彻底删除";
      purge.addEventListener("click", function () { purgeAccount(acc, own); });
      acts.appendChild(back);
      acts.appendChild(purge);
      row.appendChild(name);
      row.appendChild(acts);
      body.appendChild(row);
    });
    body.appendChild(hint);
    var act = document.createElement("div");
    act.className = "lp-ct-modal-actions";
    var close = document.createElement("button");
    close.type = "button";
    close.className = "lp-ct-btn-ghost";
    close.textContent = "关闭";
    close.addEventListener("click", function () { mask.remove(); });
    act.appendChild(close);
    box.appendChild(h);
    box.appendChild(body);
    box.appendChild(act);
    mask.appendChild(box);
    document.body.appendChild(mask);
  }

  // 记一笔的账户下拉里不再出现已销户的卡
  function hideClosedOptions() {
    var opts = document.querySelectorAll('[role="option"]');
    if (!opts.length) return;
    var names = closedAccounts().map(function (a) { return a.name; });
    if (!names.length) return;
    [].forEach.call(opts, function (o) {
      var t = (o.textContent || "").trim();
      var hit = names.some(function (n) { return t.indexOf(n) === 0; });
      if (hit && o.style.display !== "none") o.style.display = "none";
    });
  }

  /* ---------------- 启动 ---------------- */
  function appReady() {
    var nav = [].slice.call(document.querySelectorAll("button")).some(function (b) {
      var t = (b.textContent || "").trim();
      return t === "流水账" || t === "数据看板" || t === "账户管理";
    });
    return nav;
  }

  var catDone = false;
  var stubTries = 0;
  function boot() {
    ensureStyle();
    var busy = false;
    function tick() {
      if (busy) return;
      busy = true;
      try {
        if (!catDone && appReady()) { ensureCategory(); catDone = true; }
        // 占位账户清理：清不掉就间隔重试几次（React 可能把自己的旧状态回写回来）
        if (appReady() && stubTries < 8) {
          if (cleanupPurgedStubs()) stubTries = 8; else stubTries++;
        }
        var dlg = currentDialog();
        if (dlg) patchDialog(dlg);
        decorateCards();
        ensureClosedEntry();
        hideClosedOptions();
        fillPurgedNames();
      } catch (e) { /* 忽略 */ }
      busy = false;
    }
    var pending = 0;
    var mo = new MutationObserver(function () {
      if (pending) return;
      pending = setTimeout(function () { pending = 0; tick(); }, 250);
    });
    mo.observe(document.body, { childList: true, subtree: true });
    setInterval(tick, 1500);
    tick();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();


















