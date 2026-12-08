/* 储值卡：建卡 / 充值 / 消费（金额或次数）/ 详情 / 到期提醒
 * 账户里新增 type=other 的账户，附加 sv 字段；余额由流水推导，次数单独记账。
 */
(function () {
  "use strict";
  if (window.__lpSvReady) return;
  window.__lpSvReady = true;

  var DATA_KEY = "__miaoda___global____:__app_pac_all_data_v1";
  var CSS_ID = "lp-sv-css";

  function uid(p) {
    return (p || "sv_") + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }
  function today() {
    var d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  function nowIso() { return new Date().toISOString(); }
  function nowHM() { var d = new Date(); return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"); }

  function readData() {
    try { return JSON.parse(localStorage.getItem(DATA_KEY) || "{}") || {}; } catch (e) { return {}; }
  }
  function writeData(d) {
    try { localStorage.setItem(DATA_KEY, JSON.stringify(d)); return true; } catch (e) { return false; }
  }

  function accounts(d) { return (d.accounts || []); }
  function svCards(d) {
    return accounts(d).filter(function (a) { return a && a.sv && typeof a.sv === "object"; });
  }
  function txOf(d) { return (d.transactions || []); }

  function balanceOf(acc, txs) {
    var b = Number(acc.initialBalance || 0);
    (txs || []).forEach(function (t) {
      if (t.accountId !== acc.id) return;
      if (t.date && acc.initialBalanceDate && t.date < acc.initialBalanceDate) return;
      b += (t.type === "income" || t.type === "transfer_in") ? Number(t.amount || 0) : -Number(t.amount || 0);
    });
    return b;
  }

  function toast(msg) {
    var t = document.createElement("div");
    t.textContent = msg;
    t.style.cssText = "position:fixed;left:50%;bottom:80px;transform:translateX(-50%);max-width:80vw;background:rgba(17,24,39,.94);color:#fff;padding:10px 16px;border-radius:10px;font-size:13px;z-index:2147483200;box-shadow:0 8px 24px rgba(0,0,0,.28);line-height:1.5";
    document.body.appendChild(t);
    setTimeout(function () { t.style.opacity = "0"; t.style.transition = "opacity .3s"; setTimeout(function () { t.remove(); }, 340); }, 2200);
  }

  function ensureCss() {
    if (document.getElementById(CSS_ID)) return;
    var s = document.createElement("style");
    s.id = CSS_ID;
    s.textContent = [
      ".lp-sv-panel{margin:0 0 18px;border:1px solid #e5e7eb;border-radius:14px;background:#fff;padding:14px 16px;box-shadow:0 2px 10px rgba(15,23,42,.04)}",
      ".lp-sv-head{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;margin-bottom:10px;flex-wrap:wrap}",
      ".lp-sv-title{font-size:15px;font-weight:700;color:#111827}",
      ".lp-sv-sub{font-size:11px;color:#6b7280;margin-top:2px;line-height:1.5}",
      ".lp-sv-add{flex:0 0 auto;white-space:nowrap;height:30px;padding:0 12px;border-radius:8px;border:1px solid #0d9488;background:#0d9488;color:#fff;font-size:12px;font-weight:600;cursor:pointer}",
      "@media (max-width:560px){.lp-sv-panel{margin:0 0 12px;padding:12px 13px;border-radius:12px}.lp-sv-title{font-size:14px}.lp-sv-sub{font-size:10.5px}.lp-sv-add{height:28px;padding:0 10px;font-size:11.5px}.lp-sv-money{font-size:14px}}",
      ".lp-sv-list{display:flex;flex-direction:column;gap:9px}",
      ".lp-sv-card{border:1px solid #e8eef7;border-radius:11px;padding:11px 13px;background:#fbfdff}",
      ".lp-sv-top{display:flex;align-items:flex-start;justify-content:space-between;gap:10px}",
      ".lp-sv-name{font-size:14px;font-weight:700;color:#111827}",
      ".lp-sv-badge{display:inline-block;margin-left:6px;font-size:10px;font-weight:600;color:#0d9488;background:rgba(13,148,136,.1);border-radius:5px;padding:1px 5px;vertical-align:middle}",
      ".lp-sv-money{font-size:15px;font-weight:700;color:#0f766e;text-align:right;white-space:nowrap}",
      ".lp-sv-meta{font-size:11px;color:#64748b;margin-top:5px;line-height:1.7}",
      ".lp-sv-acts{display:flex;flex-wrap:wrap;gap:7px;margin-top:9px}",
      ".lp-sv-btn{height:27px;padding:0 11px;border-radius:7px;border:1px solid #d7e2ee;background:#fff;color:#334155;font-size:12px;cursor:pointer}",
      ".lp-sv-btn.primary{border-color:#0d9488;background:#0d9488;color:#fff}",
      ".lp-sv-empty{padding:14px;text-align:center;color:#94a3b8;font-size:12px;border:1px dashed #dbe4f0;border-radius:10px}",
      ".lp-sv-mask{position:fixed;inset:0;background:rgba(15,23,42,.42);z-index:2147483300;display:flex;align-items:center;justify-content:center;padding:16px}",
      ".lp-sv-modal{width:100%;max-width:420px;max-height:86vh;overflow:auto;background:#fff;border-radius:16px;padding:16px 16px 14px;box-shadow:0 20px 50px rgba(15,23,42,.3)}",
      ".lp-sv-mtitle{font-size:16px;font-weight:700;color:#111827;margin-bottom:12px}",
      ".lp-sv-field{margin-bottom:11px}",
      ".lp-sv-label{font-size:12px;color:#475569;margin-bottom:5px;font-weight:600}",
      ".lp-sv-input,.lp-sv-select{width:100%;box-sizing:border-box;height:38px;border:1px solid #d1d5db;border-radius:9px;padding:0 10px;font-size:13px;color:#111827;background:#fff;outline:none}",
      ".lp-sv-row2{display:flex;gap:9px}.lp-sv-row2>*{flex:1 1 0;min-width:0}",
      ".lp-sv-tip{font-size:11px;color:#6b7280;line-height:1.6;margin:2px 0 10px}",
      ".lp-sv-foot{display:flex;gap:9px;justify-content:flex-end;margin-top:14px}",
      ".lp-sv-foot button{height:36px;padding:0 16px;border-radius:9px;font-size:13px;font-weight:600;cursor:pointer;border:1px solid #d7e2ee;background:#fff;color:#334155}",
      ".lp-sv-foot button.primary{background:#0d9488;border-color:#0d9488;color:#fff}",
      ".lp-sv-chip{display:inline-flex;align-items:center;gap:6px;height:32px;padding:0 12px;margin:6px 8px 0 0;border-radius:999px;border:1px solid rgba(13,148,136,.4);background:rgba(13,148,136,.08);color:#0f766e;font-size:12px;font-weight:600;cursor:pointer}",
      ".lp-sv-rem{margin:0 0 12px;padding:10px 12px;border-radius:11px;background:#fff7ed;border:1px solid #fed7aa;color:#9a3412;font-size:12px;line-height:1.7}"
    ].join("\n");
    document.head.appendChild(s);
  }

  function el(html) {
    var d = document.createElement("div");
    d.innerHTML = html.trim();
    return d.firstElementChild;
  }

  function modal(title, bodyHtml, onOk, okText) {
    var mask = el('<div class="lp-sv-mask"><div class="lp-sv-modal">' +
      '<div class="lp-sv-mtitle">' + title + '</div>' + bodyHtml +
      '<div class="lp-sv-foot"><button data-a="cancel">取消</button><button class="primary" data-a="ok">' + (okText || "确定") + '</button></div>' +
      '</div></div>');
    document.body.appendChild(mask);
    mask.addEventListener("click", function (e) {
      if (e.target === mask) { mask.remove(); return; }
      var b = e.target.closest("button[data-a]");
      if (!b) return;
      if (b.getAttribute("data-a") === "cancel") { mask.remove(); return; }
      if (onOk && onOk(mask) === false) return;
      mask.remove();
    });
    return mask;
  }

  function optionList(list, valueKey, labelKey) {
    return list.map(function (x) {
      return '<option value="' + x[valueKey] + '">' + x[labelKey] + '</option>';
    }).join("");
  }

  /* ---------------- 业务 ---------------- */

  function createCard(opts) {
    var d = readData();
    d.accounts = d.accounts || [];
    d.transactions = d.transactions || [];
    var id = uid("sv_");
    var sortIndex = 10;
    d.accounts.forEach(function (a) { sortIndex = Math.max(sortIndex, Number(a.sortIndex || 0) + 10); });
    var acc = {
      id: id,
      name: opts.store,
      type: "other",
      initialBalance: 0,
      balance: 0,
      initialBalanceDate: today(),
      sortIndex: sortIndex,
      isHidden: false,
      note: opts.note || "",
      sv: {
        store: opts.store,
        phone: opts.phone || "",
        expire: opts.expire || "",
        totalAmount: Number(opts.amount || 0),
        totalTimes: Number(opts.times || 0),
        usedTimes: 0,
        autoTodo: !!opts.autoTodo
      }
    };
    d.accounts.push(acc);
    if (opts.fromAccountId && Number(opts.amount) > 0) {
      var t = nowIso(), tid = uid("trf_");
      d.transactions.push({
        id: uid("t_"), date: today(), time: nowHM(), type: "transfer_out", category: "转账", amount: Number(opts.amount),
        accountId: opts.fromAccountId, merchant: opts.store, item: "转入储值卡", note: "", transferId: tid,
        source: "manual", createdAt: nowIso(), updatedAt: nowIso()
      });
      d.transactions.push({
        id: uid("t_"), date: today(), time: nowHM(), type: "transfer_in", category: "转账", amount: Number(opts.amount),
        accountId: id, merchant: opts.store, item: "开卡充值", note: "", transferId: tid,
        source: "manual", createdAt: nowIso(), updatedAt: nowIso()
      });
    }
    d.accounts = d.accounts.map(function (a) { return Object.assign({}, a, { balance: balanceOf(a, d.transactions) }); });
    writeData(d);
    return acc;
  }

  function recharge(cardId, amount, fromId) {
    var d = readData();
    var acc = (d.accounts || []).filter(function (a) { return a.id === cardId; })[0];
    if (!acc) return false;
    var t = nowIso(), tid = uid("trf_");
    d.transactions = d.transactions || [];
    d.transactions.push({
      id: uid("t_"), date: today(), time: nowHM(), type: "transfer_out", category: "转账", amount: Number(amount),
      accountId: fromId, merchant: acc.name, item: "储值卡充值", note: "", transferId: tid,
      source: "manual", createdAt: nowIso(), updatedAt: nowIso()
    });
    d.transactions.push({
      id: uid("t_"), date: today(), time: nowHM(), type: "transfer_in", category: "转账", amount: Number(amount),
      accountId: cardId, merchant: acc.name, item: "储值卡充值", note: "", transferId: tid,
      source: "manual", createdAt: nowIso(), updatedAt: nowIso()
    });
    acc.sv.totalAmount = Number(acc.sv.totalAmount || 0) + Number(amount);
    d.accounts = d.accounts.map(function (a) { return Object.assign({}, a, { balance: balanceOf(a, d.transactions) }); });
    writeData(d);
    return true;
  }

  function consumeAmount(cardId, amount, note, category) {
    var d = readData();
    var acc = (d.accounts || []).filter(function (a) { return a.id === cardId; })[0];
    if (!acc) return false;
    d.transactions = d.transactions || [];
    d.transactions.push({
      id: uid("t_"), date: today(), time: nowHM(), type: "expense", category: category || "其他", amount: Number(amount),
      accountId: cardId, merchant: acc.name, item: note || "储值卡消费", note: note || "",
      source: "manual", createdAt: nowIso(), updatedAt: nowIso()
    });
    d.accounts = d.accounts.map(function (a) { return Object.assign({}, a, { balance: balanceOf(a, d.transactions) }); });
    writeData(d);
    return true;
  }

  function consumeTimes(cardId, times, note) {
    var d = readData();
    var acc = (d.accounts || []).filter(function (a) { return a.id === cardId; })[0];
    if (!acc) return false;
    var total = Number(acc.sv.totalTimes || 0);
    var used = Number(acc.sv.usedTimes || 0);
    var left = Math.max(0, total - used);
    if (times > left) return false;
    var unit = total > 0 ? Number(acc.sv.totalAmount || 0) / total : 0;
    acc.sv.usedTimes = used + times;
    d.transactions = d.transactions || [];
    d.transactions.push({
      id: uid("t_"), date: today(), time: nowHM(), type: "expense", category: "其他", amount: Number((unit * times).toFixed(2)),
      accountId: cardId, merchant: acc.name, item: (note || "储值卡消费") + " · " + times + "次", note: note || "",
      source: "manual", createdAt: nowIso(), updatedAt: nowIso()
    });
    d.accounts = d.accounts.map(function (a) { return Object.assign({}, a, { balance: balanceOf(a, d.transactions) }); });
    writeData(d);
    return true;
  }

  function daysLeft(expire) {
    if (!expire) return null;
    var t = new Date(expire + "T23:59:59").getTime() - Date.now();
    if (isNaN(t)) return null;
    return Math.ceil(t / 86400000);
  }

  function reload() {
    try {
      sessionStorage.setItem("ledgerpro:auto-login", "1");
      sessionStorage.setItem("ledgerpro:unlocked", "1");
    } catch (e) {}
    location.reload();
  }

  /* ---------------- 弹窗 ---------------- */

  function openCreate() {
    ensureCss();
    var d = readData();
    var sources = accounts(d).filter(function (a) { return a.type !== "credit_card"; });
    modal("新建储值卡",
      '<div class="lp-sv-tip">储值卡会作为独立账户出现在账户管理里，充值时从所选账户转出，余额自动扣减。</div>' +
      '<div class="lp-sv-field"><div class="lp-sv-label">店名</div><input class="lp-sv-input" data-f="store" placeholder="例如：街角理发店"></div>' +
      '<div class="lp-sv-row2"><div class="lp-sv-field"><div class="lp-sv-label">联系方式</div><input class="lp-sv-input" data-f="phone" placeholder="选填"></div>' +
      '<div class="lp-sv-field"><div class="lp-sv-label">有效期至</div><input class="lp-sv-input" type="date" data-f="expire"></div></div>' +
      '<div class="lp-sv-row2"><div class="lp-sv-field"><div class="lp-sv-label">储值金额（元）</div><input class="lp-sv-input" type="number" min="0" step="0.01" data-f="amount" value="300"></div>' +
      '<div class="lp-sv-field"><div class="lp-sv-label">可用次数</div><input class="lp-sv-input" type="number" min="0" step="1" data-f="times" value="12"></div></div>' +
      '<div class="lp-sv-field"><div class="lp-sv-label">充值来源账户</div><select class="lp-sv-select" data-f="from">' + optionList(sources, "id", "name") + "</select></div>" +
      '<div class="lp-sv-field"><label style="font-size:12px;color:#475569"><input type="checkbox" data-f="todo" checked> 到期前在待办事项里提醒</label></div>',
      function (m) {
        var g = function (k) { var n = m.querySelector('[data-f="' + k + '"]'); return n ? n.value.trim() : ""; };
        var store = g("store");
        if (!store) { toast("请填写店名"); return false; }
        createCard({
          store: store, phone: g("phone"), expire: g("expire"),
          amount: g("amount"), times: g("times"),
          fromAccountId: g("from"), autoTodo: m.querySelector('[data-f="todo"]').checked
        });
        toast("储值卡已创建");
        setTimeout(reload, 500);
      }, "创建");
  }

  function openRecharge(cardId) {
    ensureCss();
    var d = readData();
    var acc = svCards(d).filter(function (a) { return a.id === cardId; })[0];
    if (!acc) return;
    var sources = accounts(d).filter(function (a) { return a.id !== cardId && a.type !== "credit_card"; });
    modal("给「" + acc.name + "」充值",
      '<div class="lp-sv-field"><div class="lp-sv-label">充值金额（元）</div><input class="lp-sv-input" type="number" min="0" step="0.01" data-f="amount" placeholder="100"></div>' +
      '<div class="lp-sv-field"><div class="lp-sv-label">从哪个账户转出</div><select class="lp-sv-select" data-f="from">' + optionList(sources, "id", "name") + "</select></div>" +
      '<div class="lp-sv-tip">会生成一条转账流水（转出 + 转入），储值卡余额与总额同步增加。</div>',
      function (m) {
        var amount = Number(m.querySelector('[data-f="amount"]').value);
        var from = m.querySelector('[data-f="from"]').value;
        if (!(amount > 0)) { toast("请输入充值金额"); return false; }
        recharge(cardId, amount, from);
        toast("已充值 ¥" + amount.toFixed(2));
        setTimeout(reload, 500);
      }, "充值");
  }

  function openConsume(cardId) {
    ensureCss();
    var d = readData();
    var cards = svCards(d);
    if (!cards.length) { toast("还没有储值卡"); return; }
    var acc = cardId ? cards.filter(function (a) { return a.id === cardId; })[0] : cards[0];
    if (!acc) acc = cards[0];
    var bal = balanceOf(acc, txOf(d));
    var left = Math.max(0, Number(acc.sv.totalTimes || 0) - Number(acc.sv.usedTimes || 0));
    modal("储值卡消费",
      '<div class="lp-sv-field"><div class="lp-sv-label">选择储值卡</div><select class="lp-sv-select" data-f="card">' + optionList(cards, "id", "name") + "</select></div>" +
      '<div class="lp-sv-field"><div class="lp-sv-label">消费方式</div><select class="lp-sv-select" data-f="mode"><option value="amount">按金额</option>' +
      (Number(acc.sv.totalTimes || 0) > 0 ? '<option value="times">按次数</option>' : "") + "</select></div>" +
      '<div class="lp-sv-field"><div class="lp-sv-label">数量</div><input class="lp-sv-input" type="number" min="0" step="0.01" data-f="value" placeholder="金额或次数"></div>' +
      '<div class="lp-sv-field"><div class="lp-sv-label">备注</div><input class="lp-sv-input" data-f="note" placeholder="剪发 / 洗车等，选填"></div>' +
      '<div class="lp-sv-tip" data-hint>当前余额 ¥' + bal.toFixed(2) + "，剩余 " + left + " 次</div>",
      function (m) {
        var cid = m.querySelector('[data-f="card"]').value;
        var mode = m.querySelector('[data-f="mode"]').value;
        var v = Number(m.querySelector('[data-f="value"]').value);
        var note = m.querySelector('[data-f="note"]').value.trim();
        if (!(v > 0)) { toast("请输入数量"); return false; }
        var ok = mode === "times" ? consumeTimes(cid, v, note) : consumeAmount(cid, v, note);
        if (!ok) { toast("次数不足，请检查剩余次数"); return false; }
        toast(mode === "times" ? "已记录消费 " + v + " 次" : "已记录消费 ¥" + v.toFixed(2));
        setTimeout(reload, 500);
      }, "记一笔");
    var sel = document.querySelector(".lp-sv-modal select[data-f='card']");
    if (sel && acc.id) sel.value = acc.id;
  }

  function openDetail(cardId) {
    ensureCss();
    var d = readData();
    var acc = svCards(d).filter(function (a) { return a.id === cardId; })[0];
    if (!acc) return;
    var bal = balanceOf(acc, txOf(d));
    var left = Math.max(0, Number(acc.sv.totalTimes || 0) - Number(acc.sv.usedTimes || 0));
    var dl = daysLeft(acc.sv.expire);
    modal("「" + acc.name + "」详情",
      '<div class="lp-sv-meta" style="font-size:12.5px;line-height:2">' +
      "<div>店名：" + acc.name + "</div>" +
      "<div>联系方式：" + (acc.sv.phone || "未填写") + "</div>" +
      "<div>有效期：" + (acc.sv.expire || "未设置") + (dl === null ? "" : "（剩余 " + dl + " 天）") + "</div>" +
      "<div>储值总额：¥" + Number(acc.sv.totalAmount || 0).toFixed(2) + "</div>" +
      "<div>当前余额：<b style='color:#0f766e'>¥" + bal.toFixed(2) + "</b></div>" +
      "<div>可用次数：" + Number(acc.sv.totalTimes || 0) + " 次，已用 " + Number(acc.sv.usedTimes || 0) + " 次，剩余 <b style='color:#0f766e'>" + left + "</b> 次</div>" +
      "<div>单次折合：¥" + (Number(acc.sv.totalTimes || 0) > 0 ? (Number(acc.sv.totalAmount || 0) / Number(acc.sv.totalTimes)).toFixed(2) : "—") + "</div>" +
      "</div>",
      function () { return true; }, "知道了");
  }

  /* ---------------- 账户页面板 ---------------- */

  function accountPage() {
    var h1 = [].slice.call(document.querySelectorAll("h1")).filter(function (h) { return (h.textContent || "").trim() === "账户管理"; })[0];
    if (!h1) return false;
    return true;
  }

  function relabelCards(cards) {
    if (!cards.length) return;
    var names = cards.map(function (a) { return a.name; });
    [].slice.call(document.querySelectorAll(".lp-account-card")).forEach(function (c) {
      var txt = (c.innerText || "");
      var hit = names.some(function (n) { return txt.indexOf(n) > -1; });
      if (!hit) return;
      [].slice.call(c.querySelectorAll("span,div")).forEach(function (s) {
        if (s.children.length === 0 && (s.textContent || "").trim() === "其他") s.textContent = "储值卡";
      });
    });
  }

  function renderPanel() {
    if (!accountPage()) return;
    var main = document.querySelector("main");
    if (!main) return;
    var wrap = main.firstElementChild;
    if (!wrap) return;
    ensureCss();
    var panel = wrap.querySelector(".lp-sv-panel");
    var d = readData();
    var cards = svCards(d);
    if (!panel) {
      panel = el('<div class="lp-sv-panel"><div class="lp-sv-head"><div><div class="lp-sv-title">储值卡</div>' +
        '<div class="lp-sv-sub">理发卡、洗车卡、健身卡等，支持按金额或按次数消费</div></div>' +
        '<button class="lp-sv-add" type="button" data-a="new">+ 新建储值卡</button></div><div class="lp-sv-list"></div></div>');
      // 放在账户分组列表之前（汇总卡片之后），更贴近账户区
      wrap.insertBefore(panel, wrap.children[1] || null);
      panel.querySelector('[data-a="new"]').addEventListener("click", function (e) { e.stopPropagation(); openCreate(); });
    }
    var list = panel.querySelector(".lp-sv-list");
    var txs = txOf(d);
    relabelCards(cards);
    var html = cards.map(function (a) {
      var bal = balanceOf(a, txs);
      var left = Math.max(0, Number(a.sv.totalTimes || 0) - Number(a.sv.usedTimes || 0));
      var dl = daysLeft(a.sv.expire);
      var warn = dl !== null && dl <= 30;
      return '<div class="lp-sv-card" data-id="' + a.id + '">' +
        '<div class="lp-sv-top"><div><div class="lp-sv-name">' + a.name + '<span class="lp-sv-badge">储值卡</span></div>' +
        '<div class="lp-sv-meta">' + (a.sv.phone ? a.sv.phone + " · " : "") +
        (a.sv.expire ? (warn ? '<span style="color:#b45309">' + a.sv.expire + " · 剩 " + dl + " 天</span>" : "有效期 " + a.sv.expire) : "未设置有效期") +
        "</div></div><div class='lp-sv-money'>¥" + bal.toFixed(2) + "</div></div>" +
        '<div class="lp-sv-meta">剩余 <b>' + left + "</b> / " + Number(a.sv.totalTimes || 0) + " 次 · 单次折合 ¥" +
        (Number(a.sv.totalTimes || 0) > 0 ? (Number(a.sv.totalAmount || 0) / Number(a.sv.totalTimes)).toFixed(2) : "—") + "</div>" +
        '<div class="lp-sv-acts"><button class="lp-sv-btn primary" data-a="consume" data-id="' + a.id + '">记一笔消费</button>' +
        '<button class="lp-sv-btn" data-a="recharge" data-id="' + a.id + '">充值</button>' +
        '<button class="lp-sv-btn" data-a="detail" data-id="' + a.id + '">详情</button></div></div>';
    }).join("");
    list.innerHTML = html || '<div class="lp-sv-empty">还没有储值卡，点右上角「新建储值卡」开始</div>';

    // 到期提醒
    var old = wrap.querySelector(".lp-sv-rem");
    if (old) old.remove();
    var warnCards = cards.filter(function (a) {
      var dl = daysLeft(a.sv.expire);
      return a.sv.autoTodo && dl !== null && dl <= 30;
    });
    if (warnCards.length) {
      var rem = el('<div class="lp-sv-rem">' + warnCards.map(function (a) {
        var dl = daysLeft(a.sv.expire);
        var left = Math.max(0, Number(a.sv.totalTimes || 0) - Number(a.sv.usedTimes || 0));
        return "「" + a.name + "」还有 " + dl + " 天到期，余额 ¥" + balanceOf(a, txs).toFixed(2) + "，剩余 " + left + " 次";
      }).join("<br>") + "</div>");
      panel.parentElement.insertBefore(rem, panel);
    }
  }

  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest(".lp-sv-panel button[data-a]");
    if (!b) return;
    e.preventDefault(); e.stopPropagation();
    var act = b.getAttribute("data-a");
    var id = b.getAttribute("data-id");
    if (act === "new") openCreate();
    else if (act === "consume") openConsume(id);
    else if (act === "recharge") openRecharge(id);
    else if (act === "detail") openDetail(id);
  }, true);

  /* ---------------- 记一笔里的快捷入口 ---------------- */

  function hookEntryForm() {
    var dlg = document.querySelector('[role="dialog"]');
    if (!dlg) return;
    if (!svCards(readData()).length) return;
    var txt = dlg.innerText || "";
    if (txt.indexOf("金额") === -1 || txt.indexOf("分类") === -1) return;
    if (dlg.querySelector(".lp-sv-chip")) return;
    var host = dlg.querySelector("form") || dlg;
    var chip = el('<button type="button" class="lp-sv-chip">🧾 储值卡消费</button>');
    chip.addEventListener("click", function (e) {
      e.preventDefault(); e.stopPropagation();
      openConsume();
    });
    host.insertBefore(chip, host.firstChild);
  }

  var lastPanelAt = 0;
  setInterval(function () {
    var now = Date.now();
    if (now - lastPanelAt > 900) {
      lastPanelAt = now;
      renderPanel();
    }
    hookEntryForm();
  }, 700);
  setTimeout(renderPanel, 800);
})();
