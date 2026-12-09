/* 储值卡（v1.2.2）
 * 设计要点：
 * 1) 储值卡只是普通账户 + 一份独立元数据（次数/有效期/联系方式/已用次数），
 *    元数据单独存 key，不与应用主数据混写，避免触发应用锁或数据被覆盖。
 * 2) 创建走应用原生「新增账户」流程（新增账户下拉里的第四项「储值卡账户」），
 *    创建过程完全由 React 负责 -> 不会弹登录/隐私密码页。
 * 3) 消费走应用原生「记一笔」流程：在弹窗内注入储值卡面板，
 *    按次数时自动把金额折算好，确认记账后累加已用次数。
 */
(function () {
  "use strict";
  if (window.__lpSvReady) return;
  window.__lpSvReady = true;

  var META_KEY = "ledgerpro:sv-meta-v1";
  var DATA_KEY = "__miaoda___global____:__app_pac_all_data_v1";
  var CSS_ID = "lp-sv-css";

  /* ---------------- 存储 ---------------- */
  function readMeta() {
    try {
      var o = JSON.parse(localStorage.getItem(META_KEY) || "{}");
      return o && typeof o === "object" ? o : {};
    } catch (e) { return {}; }
  }
  function writeMeta(o) {
    try { localStorage.setItem(META_KEY, JSON.stringify(o)); } catch (e) {}
  }
  function readData() {
    try { return JSON.parse(localStorage.getItem(DATA_KEY) || "{}") || {}; } catch (e) { return {}; }
  }
  function accounts() { return (readData().accounts || []); }
  function byId(id) {
    return accounts().filter(function (a) { return a.id === id; })[0] || null;
  }
  function cards() {
    var m = readMeta();
    return accounts().filter(function (a) { return a && m[a.id]; }).map(function (a) {
      var sv = m[a.id] || {};
      return {
        id: a.id,
        name: a.name,
        type: a.type,
        balance: Number(a.balance || 0),
        times: Number(sv.times || 0),
        used: Number(sv.used || 0),
        totalAmount: Number(sv.totalAmount || 0),
        phone: sv.phone || "",
        expire: sv.expire || "",
        autoTodo: !!sv.autoTodo
      };
    });
  }
  function leftTimes(c) { return Math.max(0, Number(c.times || 0) - Number(c.used || 0)); }
  function unitPrice(c) {
    if (!c.times) return 0;
    var total = c.totalAmount > 0 ? c.totalAmount : 0;
    return total > 0 ? total / c.times : 0;
  }
  function unitOf(c) {
    var up = unitPrice(c);
    if (up > 0) return up;
    // 未登记总额时，用「当前余额 + 已消费」估算单次价格
    return c.times ? Math.max(0, c.balance) / Math.max(1, leftTimes(c)) : 0;
  }
  function daysLeft(expire) {
    if (!expire) return null;
    var t = new Date(expire + "T23:59:59").getTime() - Date.now();
    return isNaN(t) ? null : Math.ceil(t / 86400000);
  }
  function fmt(n) { return (Math.round(Number(n || 0) * 100) / 100).toFixed(2); }

  /* ---------------- 通用工具 ---------------- */
  function el(html) {
    var d = document.createElement("div");
    d.innerHTML = (html || "").trim();
    return d.firstElementChild;
  }
  function vis(e) { return !!(e && (e.offsetWidth || e.offsetHeight || e.getClientRects().length)); }
  function realClick(e) {
    if (!e) return;
    var r = e.getBoundingClientRect();
    var o = { bubbles: true, cancelable: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, button: 0 };
    e.dispatchEvent(new PointerEvent("pointerdown", o));
    e.dispatchEvent(new MouseEvent("mousedown", o));
    e.dispatchEvent(new PointerEvent("pointerup", o));
    e.dispatchEvent(new MouseEvent("mouseup", o));
    e.dispatchEvent(new MouseEvent("click", o));
  }
  function setInput(input, val) {
    if (!input) return;
    var desc = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value");
    if (desc && desc.set) desc.set.call(input, String(val));
    else input.value = String(val);
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new Event("change", { bubbles: true }));
  }
  function chooseOption(trigger, match) {
    if (!trigger) return;
    realClick(trigger);
    setTimeout(function () {
      var opts = [].slice.call(document.querySelectorAll('[role="option"]'));
      var hit = opts.filter(function (o) { return match(o.textContent || ""); })[0];
      if (hit) realClick(hit);
    }, 220);
  }
  function toast(msg) {
    var t = document.getElementById("lp-sv-toast");
    if (t) t.remove();
    t = el('<div id="lp-sv-toast">' + msg + "</div>");
    document.body.appendChild(t);
    setTimeout(function () {
      t.style.opacity = "0";
      setTimeout(function () { t.remove(); }, 320);
    }, 2400);
  }

  /* ---------------- 样式 ---------------- */
  function ensureCss() {
    if (document.getElementById(CSS_ID)) return;
    var s = document.createElement("style");
    s.id = CSS_ID;
    s.textContent = [
      "#lp-sv-toast{position:fixed;left:50%;bottom:96px;transform:translateX(-50%);max-width:84vw;background:rgba(17,24,39,.94);color:#fff;padding:10px 16px;border-radius:10px;font-size:13px;line-height:1.5;z-index:2147483200;box-shadow:0 8px 24px rgba(0,0,0,.28);transition:opacity .3s}",
      ".lp-sv-panel{margin:0 0 16px;border:1px solid #e5e7eb;border-radius:14px;background:#fff;padding:14px 16px;box-shadow:0 2px 10px rgba(15,23,42,.04)}",
      ".lp-sv-head{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;margin-bottom:10px;flex-wrap:wrap}",
      ".lp-sv-title{font-size:15px;font-weight:700;color:#111827}",
      ".lp-sv-sub{font-size:11px;color:#6b7280;margin-top:2px;line-height:1.5}",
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
      ".lp-sv-rem{margin:0 0 12px;padding:10px 12px;border-radius:11px;background:#fff7ed;border:1px solid #fed7aa;color:#9a3412;font-size:12px;line-height:1.7}",
      "@media (max-width:560px){.lp-sv-panel{margin:0 0 12px;padding:12px 13px;border-radius:12px}.lp-sv-title{font-size:14px}.lp-sv-sub{font-size:10.5px}.lp-sv-money{font-size:14px}}",
      /* 新增账户弹窗里的储值卡字段 */
      ".lp-sv-form{margin-top:4px;padding:10px 12px;border:1px dashed rgba(13,148,136,.45);border-radius:10px;background:rgba(13,148,136,.045)}",
      ".lp-sv-form-t{font-size:12px;font-weight:700;color:#0f766e;margin-bottom:8px}",
      ".lp-sv-form label{display:block;font-size:11px;color:#475569;margin:6px 0 3px;font-weight:600}",
      ".lp-sv-form input[type=text],.lp-sv-form input[type=number],.lp-sv-form input[type=date]{width:100%;box-sizing:border-box;height:34px;border:1px solid #d1d5db;border-radius:8px;padding:0 9px;font-size:13px;background:#fff}",
      ".lp-sv-form .lp-sv-two{display:flex;gap:8px}.lp-sv-form .lp-sv-two>div{flex:1 1 0;min-width:0}",
      ".lp-sv-form .lp-sv-ck{display:flex;align-items:center;gap:6px;margin-top:8px;font-size:11.5px;color:#475569}",
      /* 记一笔弹窗里的储值卡面板 */
      ".lp-sv-use{margin:0 0 10px;padding:10px 12px;border:1px solid rgba(13,148,136,.35);border-radius:11px;background:rgba(13,148,136,.05)}",
      ".lp-sv-use-t{font-size:12px;font-weight:700;color:#0f766e;margin-bottom:8px}",
      ".lp-sv-use select{height:34px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;font-size:13px;padding:0 8px;width:100%;box-sizing:border-box}",
      ".lp-sv-use .lp-sv-use-line{display:flex;gap:8px;margin-top:8px;flex-wrap:wrap}",
      ".lp-sv-use .lp-sv-use-line>*{flex:1 1 90px;min-width:0}",
      ".lp-sv-use button{height:34px;border:0;border-radius:8px;background:#0d9488;color:#fff;font-size:13px;font-weight:600;cursor:pointer;flex:0 0 auto;padding:0 14px}",
      ".lp-sv-use-hint{font-size:11px;color:#64748b;margin-top:7px;line-height:1.6}",
      /* 手机加号里的入口 */
      ".lp-sv-entry{display:flex;align-items:center;gap:10px;width:100%;margin-top:8px;padding:12px 14px;border:1px solid #dbe4f0;border-radius:12px;background:#fff;font-size:14px;color:#111827;text-align:left;cursor:pointer}",
      ".lp-sv-entry .ico{font-size:18px}.lp-sv-entry small{display:block;color:#94a3b8;font-size:11px;margin-top:2px}"
    ].join("\n");
    document.head.appendChild(s);
  }

  /* ---------------- 账户页：储值卡面板（只做展示与入口） ---------------- */
  function isAccountPage() {
    return !!document.querySelector('a[href="/accounts"].bg-primary, a[href="/accounts"][aria-current], a[href="/accounts"]') &&
      /账户管理/.test((document.querySelector("h1") || {}).textContent || "");
  }

  function renderPanel() {
    if (!/账户管理/.test((document.querySelector("h1") || {}).textContent || "")) return;
    var main = document.querySelector("main");
    var wrap = main && main.firstElementChild;
    if (!wrap) return;
    ensureCss();
    var list = cards();
    var panel = wrap.querySelector(".lp-sv-panel");
    if (!list.length) { if (panel) panel.remove(); return; }
    if (!panel) {
      panel = el('<div class="lp-sv-panel"><div class="lp-sv-head"><div><div class="lp-sv-title">储值卡</div>' +
        '<div class="lp-sv-sub">理发卡、洗车卡、健身卡等，可在「新增账户」里继续添加</div></div></div><div class="lp-sv-list"></div></div>');
      wrap.insertBefore(panel, wrap.children[1] || null);
    }
    var box = panel.querySelector(".lp-sv-list");
    var html = list.map(function (c) {
      var dl = daysLeft(c.expire);
      var warn = dl !== null && dl <= 30;
      return '<div class="lp-sv-card" data-id="' + c.id + '">' +
        '<div class="lp-sv-top"><div><div class="lp-sv-name">' + c.name + '<span class="lp-sv-badge">储值卡</span></div>' +
        '<div class="lp-sv-meta">' + (c.phone ? c.phone + " · " : "") +
        (c.expire ? (warn ? '<span style="color:#b45309">' + c.expire + " · 剩 " + dl + " 天</span>" : "有效期 " + c.expire) : "未设置有效期") +
        "</div></div><div class='lp-sv-money'>¥" + fmt(c.balance) + "</div></div>" +
        '<div class="lp-sv-meta">剩余 <b>' + leftTimes(c) + "</b> / " + c.times + " 次 · 单次折合 ¥" + fmt(unitOf(c)) + "</div>" +
        '<div class="lp-sv-acts"><button class="lp-sv-btn primary" data-a="use" data-id="' + c.id + '">记一笔消费</button>' +
        '<button class="lp-sv-btn" data-a="detail" data-id="' + c.id + '">详情</button></div></div>';
    }).join("");
    box.innerHTML = html;

    var old = wrap.querySelector(".lp-sv-rem");
    if (old) old.remove();
    var warnCards = list.filter(function (c) {
      var dl = daysLeft(c.expire);
      return c.autoTodo && dl !== null && dl <= 30;
    });
    if (warnCards.length) {
      var rem = el('<div class="lp-sv-rem">' + warnCards.map(function (c) {
        return "「" + c.name + "」还有 " + daysLeft(c.expire) + " 天到期，余额 ¥" + fmt(c.balance) + "，剩余 " + leftTimes(c) + " 次";
      }).join("<br>") + "</div>");
      panel.parentElement.insertBefore(rem, panel);
    }
  }

  function openRecordWithSv(cardId) {
    if (cardId) window.__lpSvPreset = cardId;
    var tryOpen = function () {
      var dlg = document.querySelector('[role="dialog"]');
      if (dlg && /确认记账/.test(dlg.innerText || "")) return true;
      var btn = [].slice.call(document.querySelectorAll("button")).filter(function (b) {
        return vis(b) && /^记一笔$/.test((b.textContent || "").trim());
      })[0];
      if (btn) { realClick(btn); return true; }
      return false;
    };
    if (location.pathname === "/transactions" && tryOpen()) return;
    try {
      history.pushState({}, "", "/transactions?action=add");
      window.dispatchEvent(new PopStateEvent("popstate"));
    } catch (e) {}
    var n = 0;
    var timer = setInterval(function () {
      n += 1;
      if (tryOpen() || n > 25) clearInterval(timer);
    }, 420);
  }

  function closeSheet() {
    try {
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", code: "Escape", keyCode: 27, bubbles: true }));
    } catch (e) {}
    var sheet = document.querySelector('[data-slot="sheet-content"]');
    if (!sheet) return;
    var closer = [].slice.call(sheet.querySelectorAll("button")).filter(function (b) {
      return /取消|关闭|Close/.test((b.textContent || "") + (b.getAttribute("aria-label") || ""));
    })[0];
    if (closer) realClick(closer);
  }

  function openDetail(id) {
    var c = cards().filter(function (x) { return x.id === id; })[0];
    if (!c) return;
    ensureCss();
    var dl = daysLeft(c.expire);
    var mask = el('<div class="lp-sv-mask" style="position:fixed;inset:0;background:rgba(15,23,42,.42);z-index:2147483300;display:flex;align-items:center;justify-content:center;padding:16px">' +
      '<div style="width:100%;max-width:380px;background:#fff;border-radius:16px;padding:16px 18px;box-shadow:0 20px 50px rgba(15,23,42,.3)">' +
      '<div class="lp-sv-title" style="margin-bottom:10px">' + c.name + " · 储值卡</div>" +
      '<div class="lp-sv-meta" style="font-size:12.5px;line-height:2">' +
      "<div>联系方式：" + (c.phone || "未填写") + "</div>" +
      "<div>有效期：" + (c.expire || "未设置") + (dl === null ? "" : "（剩余 " + dl + " 天）") + "</div>" +
      "<div>当前余额：<b style='color:#0f766e'>¥" + fmt(c.balance) + "</b></div>" +
      "<div>可用次数：" + c.times + " 次，已用 " + c.used + " 次，剩余 <b style='color:#0f766e'>" + leftTimes(c) + "</b> 次</div>" +
      "<div>单次折合：¥" + fmt(unitOf(c)) + "</div>" +
      '<div style="margin-top:8px;color:#94a3b8;font-size:11px">次数与有效期可在「新增账户」创建时填写；余额/次数会随记一笔自动增减。</div>' +
      "</div>" +
      '<div style="display:flex;gap:9px;justify-content:flex-end;margin-top:14px"><button class="lp-sv-btn primary" data-a="close">知道了</button></div>' +
      "</div></div>");
    document.body.appendChild(mask);
    mask.addEventListener("click", function (e) {
      if (e.target === mask || (e.target.closest && e.target.closest("[data-a=close]"))) mask.remove();
    });
  }

  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest(".lp-sv-panel button[data-a]");
    if (!b) return;
    e.preventDefault();
    e.stopPropagation();
    var act = b.getAttribute("data-a");
    var id = b.getAttribute("data-id");
    if (act === "use") openRecordWithSv(id);
    else if (act === "detail") openDetail(id);
  }, true);

  /* ---------------- 新增账户：加入「储值卡账户」入口 ---------------- */
  var pendingCreate = null;

  function addSvMenuItem() {
    var menu = document.querySelector('[role="menu"]');
    if (!menu || menu.querySelector("[data-lp-sv-menu]")) return;
    var items = [].slice.call(menu.querySelectorAll('[role="menuitem"]'));
    if (!items.length) return;
    // 直接克隆原生第一项，字体/颜色/间距/悬停态与其它菜单项完全一致
    var proto = items[0];
    var item = proto.cloneNode(true);
    item.setAttribute("data-lp-sv-menu", "1");
    item.removeAttribute("data-radix-collection-item");
    item.removeAttribute("data-state");
    item.classList.remove("lp-sv-menu-item");
    var txtNode = null;
    for (var i = item.childNodes.length - 1; i >= 0; i--) {
      var n = item.childNodes[i];
      if (n.nodeType === 3 && /\S/.test(n.nodeValue)) { txtNode = n; break; }
    }
    if (txtNode) txtNode.nodeValue = "储值卡账户";
    var svg = item.querySelector("svg");
    if (svg && svg.parentNode) {
      var box = document.createElement("span");
      box.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-credit-card size-4 mr-2 text-muted-foreground"><rect width="20" height="14" x="2" y="5" rx="2"></rect><line x1="2" x2="22" y1="10" y2="10"></line></svg>';
      svg.parentNode.replaceChild(box.firstChild, svg);
    }
    item.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      // 先关掉下拉，再打开应用原生的「新增账户」弹窗
      var normal = items[0];
      document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
      setTimeout(function () {
        realClick(normal);
        setTimeout(augmentCreateDialog, 500);
      }, 120);
    });
    menu.insertBefore(item, proto.nextSibling);
  }

  function augmentCreateDialog() {
    var dlg = document.querySelector('[role="dialog"]');
    if (!dlg || dlg.querySelector(".lp-sv-form")) return;
    if (!/新增账户/.test(dlg.innerText || "")) return;
    ensureCss();
    var host = dlg.querySelector(".space-y-4.py-2") || dlg.querySelector(".space-y-4");
    if (!host) return;
    var form = el('<div class="lp-sv-form">' +
      '<div class="lp-sv-form-t">储值卡信息</div>' +
      '<div class="lp-sv-two"><div><label>可用次数</label><input type="number" min="0" step="1" data-f="times" placeholder="如 12"></div>' +
      '<div><label>有效期至</label><input type="date" data-f="expire"></div></div>' +
      '<label>联系方式</label><input type="text" data-f="phone" placeholder="门店电话，选填">' +
      '<label>储值总额（元，选填）</label><input type="number" min="0" step="0.01" data-f="total" placeholder="如 300">' +
      '<div class="lp-sv-ck"><input type="checkbox" data-f="todo" checked><span>到期前在待办里提醒剩余天数与余额</span></div>' +
      '<div class="lp-sv-use-hint">创建后会出现在账户列表里，可在「记一笔」中按金额或按次数消费。</div>' +
      "</div>");
    host.appendChild(form);
    var nameInput = dlg.querySelector('input[data-slot="input"]');
    if (nameInput) nameInput.setAttribute("placeholder", "如：街角理发店");

    // 从「储值卡账户」入口进来时，账户类型默认就是储值卡，直接把「账户类型」这一栏隐藏
    if (window.__lpSvWantCreate) {
      var row = [].slice.call(dlg.querySelectorAll(".grid.grid-cols-2")).filter(function (g) {
        return /账户类型/.test(g.innerText || "");
      })[0];
      if (row && !row.dataset.lpSvTypeRow) {
        row.dataset.lpSvTypeRow = "1";
        var cells = [].slice.call(row.children);
        var typeCell = cells.filter(function (c) { return /账户类型/.test(c.innerText || ""); })[0];
        var balCell = cells.filter(function (c) { return /初始余额/.test(c.innerText || ""); })[0];
        if (typeCell) typeCell.style.display = "none";
        if (balCell) balCell.style.gridColumn = "1 / -1";
      }
    }

    var createBtn = [].slice.call(dlg.querySelectorAll("button")).filter(function (b) { return /创建/.test(b.textContent || ""); })[0];
    if (!createBtn) return;
    createBtn.addEventListener("click", function () {
      var g = function (k) { var n = form.querySelector('[data-f="' + k + '"]'); return n ? n.value : ""; };
      pendingCreate = {
        name: nameInput ? nameInput.value.trim() : "",
        times: Number(g("times") || 0),
        expire: g("expire"),
        phone: g("phone").trim(),
        totalAmount: Number(g("total") || 0),
        autoTodo: !!form.querySelector('[data-f="todo"]').checked,
        at: Date.now()
      };
    }, true);
  }

  function commitPendingCreate() {
    if (!pendingCreate) return;
    var p = pendingCreate;
    if (Date.now() - p.at > 20000) { pendingCreate = null; return; }
    var list = accounts();
    var hit = list.filter(function (a) { return a.name === p.name; })[0];
    if (!hit) return;
    var m = readMeta();
    if (m[hit.id]) { pendingCreate = null; return; }
    m[hit.id] = {
      times: p.times || 0,
      used: 0,
      expire: p.expire || "",
      phone: p.phone || "",
      totalAmount: p.totalAmount || 0,
      autoTodo: p.autoTodo
    };
    writeMeta(m);
    pendingCreate = null;
    toast("储值卡已创建：" + p.name);
    setTimeout(renderPanel, 600);
  }

  /* ---------------- 记一笔：储值卡面板 ---------------- */
  var pendingUse = null;

  function ensureUsePanel(dlg) {
    if (!dlg || dlg.querySelector(".lp-sv-use")) return;
    if (!/确认记账/.test(dlg.innerText || "")) return;
    var list = cards();
    if (!list.length) return;
    var preset = window.__lpSvPreset;
    window.__lpSvPreset = null;
    var cur = list.filter(function (c) { return c.id === preset; })[0] || list[0];
    var opts = list.map(function (c) {
      return '<option value="' + c.id + '"' + (c.id === cur.id ? " selected" : "") + ">" + c.name + "（¥" + fmt(c.balance) + " / 剩 " + leftTimes(c) + " 次）</option>";
    }).join("");
    var panel = el('<div class="lp-sv-use">' +
      '<div class="lp-sv-use-t">储值卡消费</div>' +
      '<select data-f="card">' + opts + "</select>" +
      '<div class="lp-sv-use-line"><select data-f="mode" style="flex:0 0 104px">' +
      (cur.times ? '<option value="times">按次数</option>' : "") + '<option value="amount" ' + (cur.times ? "" : "selected") + ">按金额</option></select>" +
      '<input type="number" min="0" step="0.01" data-f="value" placeholder="数量" style="height:34px;border:1px solid #cbd5e1;border-radius:8px;padding:0 9px;font-size:13px;box-sizing:border-box;flex:1 1 70px;min-width:0">' +
      '<button type="button" data-a="fill">按此记账</button></div>' +
      '<div class="lp-sv-use-hint" data-hint></div></div>');
    var host = dlg.querySelector(".space-y-4.py-2") || dlg.querySelector(".space-y-4") || dlg;
    host.insertBefore(panel, host.firstChild);

    var cardSel = panel.querySelector('[data-f="card"]');
    var modeSel = panel.querySelector('[data-f="mode"]');
    var valInp = panel.querySelector('[data-f="value"]');
    var hint = panel.querySelector("[data-hint]");

    function current() {
      return cards().filter(function (c) { return c.id === cardSel.value; })[0];
    }
    function refreshHint() {
      var c = current();
      if (!c) { hint.textContent = ""; return; }
      var dl = daysLeft(c.expire);
      hint.innerHTML = "余额 ¥" + fmt(c.balance) + "，剩余 " + leftTimes(c) + " 次" +
        (c.times ? "，单次折合 ¥" + fmt(unitOf(c)) : "") +
        (dl === null ? "" : (dl <= 30 ? '，<span style="color:#b45309">' + dl + " 天后到期</span>" : "，有效期剩 " + dl + " 天"));
      if (modeSel.value === "times" && c.times) setInput(valInp, "1");
      else setInput(valInp, "");
    }
    cardSel.addEventListener("change", refreshHint);
    modeSel.addEventListener("change", refreshHint);
    refreshHint();

    panel.querySelector('[data-a="fill"]').addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      var c = current();
      if (!c) return;
      var mode = modeSel.value;
      var v = Number(valInp.value || 0);
      if (mode === "times") {
        if (!(v > 0)) { toast("请输入次数"); return; }
        if (v > leftTimes(c)) { toast("剩余次数不足"); return; }
      } else if (!(v >= 0) || v === 0) {
        var bal = c.balance;
        if (!(bal > 0)) { toast("请输入消费金额"); return; }
        v = bal;
        setInput(valInp, String(bal));
      }
      var amount = mode === "times" ? Math.round(unitOf(c) * v * 100) / 100 : v;
      // 账户
      var triggers = [].slice.call(dlg.querySelectorAll('[role="combobox"]'));
      var accTrigger = triggers.filter(function (t) { return /¥/.test(t.textContent || ""); })[0] || triggers[triggers.length - 1];
      chooseOption(accTrigger, function (txt) { return txt.indexOf(c.name) > -1; });
      // 金额
      setTimeout(function () {
        var numInput = dlg.querySelector('input[type="number"][data-slot="input"]');
        if (numInput) setInput(numInput, amount);
        var textInputs = [].slice.call(dlg.querySelectorAll('input[type="text"][data-slot="input"]'));
        if (textInputs[0] && !textInputs[0].value) setInput(textInputs[0], c.name);
        var note = textInputs[1];
        if (note && !note.value) setInput(note, mode === "times" ? "储值卡消费 " + v + " 次" : "储值卡消费");
      }, 320);
      pendingUse = { id: c.id, mode: mode, qty: mode === "times" ? v : 0, amount: amount, at: Date.now() };
      toast("已填入：" + c.name + " - ¥" + fmt(amount) + (mode === "times" ? "（" + v + " 次）" : "") + "，确认即可记账");
    });
  }

  function commitUse() {
    if (!pendingUse) return;
    if (Date.now() - pendingUse.at > 120000) { pendingUse = null; return; }
    var p = pendingUse;
    pendingUse = null;
    if (p.mode !== "times" || !p.qty) return;
    var m = readMeta();
    if (!m[p.id]) return;
    m[p.id].used = Number(m[p.id].used || 0) + Number(p.qty || 0);
    writeMeta(m);
    setTimeout(renderPanel, 800);
  }

  document.addEventListener("click", function (e) {
    var opt = e.target.closest && e.target.closest('[role="option"]');
    if (!opt) return;
    var txt = opt.textContent || "";
    var hit = cards().filter(function (c) { return txt.indexOf(c.name) > -1; })[0];
    if (!hit) return;
    setTimeout(function () {
      var dlg = document.querySelector('[role="dialog"]');
      if (!dlg || !/确认记账/.test(dlg.innerText || "")) return;
      var panel = dlg.querySelector(".lp-sv-use");
      if (!panel) return;
      var cardSel = panel.querySelector('[data-f="card"]');
      var modeSel = panel.querySelector('[data-f="mode"]');
      if (!cardSel || !modeSel) return;
      cardSel.value = hit.id;
      modeSel.value = hit.times ? "times" : "amount";
      cardSel.dispatchEvent(new Event("change", { bubbles: true }));
      modeSel.dispatchEvent(new Event("change", { bubbles: true }));
    }, 360);
  }, true);

  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("button");
    if (!b) return;
    var t = (b.textContent || "").replace(/\s+/g, "");
    if (t === "确认记账") setTimeout(commitUse, 400);
  }, true);

  /* ---------------- 手机加号菜单入口 ---------------- */
  function enhanceSheet() {
    var sheet = document.querySelector('[data-slot="sheet-content"]');
    if (!sheet) return;
    var title = sheet.querySelector('[data-slot="sheet-title"]');
    if (!title || (title.textContent || "").trim() !== "添加") return;
    if (sheet.querySelector(".lp-sv-entry")) return;
    var host = sheet.querySelector(".lp-entry-choice-wrap") || sheet;
    var btn = el('<button type="button" class="lp-sv-entry"><span class="ico">💳</span><span>储值卡消费<small>按金额或按次数扣减</small></span></button>');
    btn.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      if (!cards().length) { toast("还没有储值卡，先在「账户 → 新增账户 → 储值卡账户」里建一张"); return; }
      closeSheet();
      setTimeout(function () { openRecordWithSv(); }, 260);
    });
    host.appendChild(btn);
  }

  /* 记一笔：选中储值卡账户时自动进「储值卡消费」模式（隐藏商家/备注/人情来往/周期记账） */
  function recHost(dlg) {
    return dlg.querySelector(".space-y-4.py-2") || dlg.querySelector(".space-y-4") || null;
  }

  function recAccName(dlg) {
    var host = recHost(dlg);
    if (!host) return "";
    var accBlock = [].slice.call(host.children).filter(function (k) {
      return !k.classList.contains("lp-sv-use") && /^账户/.test((k.innerText || "").trim());
    })[0];
    if (!accBlock) return "";
    var trig = accBlock.querySelector('[role="combobox"]') || accBlock;
    var txt = (trig.innerText || trig.textContent || "").trim();
    return txt.split("(")[0].replace(/[¥\s]/g, "").trim();
  }

  function setRecCompact(dlg, on, cutIdx) {
    var host = recHost(dlg);
    if (!host) return;
    var style = document.getElementById("lp-sv-rec-style");
    if (!style) {
      style = document.createElement("style");
      style.id = "lp-sv-rec-style";
      document.head.appendChild(style);
    }
    if (!on) {
      host.classList.remove("lp-sv-rec-compact");
      style.textContent = "";
      return;
    }
    host.classList.add("lp-sv-rec-compact");
    style.textContent = cutIdx > 0
      ? ".lp-sv-rec-compact > :nth-child(n+" + cutIdx + "){display:none!important;}"
      : "";
  }

  function pickAccByName(dlg, name) {
    var host = recHost(dlg);
    if (!host) return;
    var openOpts = [].slice.call(document.querySelectorAll('[role="option"]'));
    if (openOpts.length) {
      var o = openOpts.filter(function (x) { return (x.textContent || "").indexOf(name) > -1; })[0];
      if (o) o.click();
      return;
    }
    var accBlock = [].slice.call(host.children).filter(function (k) {
      return !k.classList.contains("lp-sv-use") && /^账户/.test((k.innerText || "").trim());
    })[0];
    var trig = accBlock && accBlock.querySelector('[role="combobox"]');
    if (!trig) return;
    trig.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    trig.click();
    setTimeout(function () {
      var o2 = [].slice.call(document.querySelectorAll('[role="option"]')).filter(function (x) {
        return (x.textContent || "").indexOf(name) > -1;
      })[0];
      if (o2) o2.click();
    }, 280);
  }

  function syncRecordMode(dlg) {
    if (!dlg || !/确认记账/.test(dlg.innerText || "")) return;
    var host = recHost(dlg);
    if (!host) return;
    var list = cards();
    var nm = recAccName(dlg);

    // 从储值卡卡片「记一笔消费」进来时，先把账户切到这张卡
    var preset = window.__lpSvPreset;
    if (preset) {
      var pc = list.filter(function (c) { return c.id === preset; })[0];
      if (!pc || nm === pc.name || (nm && nm.indexOf(pc.name) > -1)) {
        window.__lpSvPreset = null;
        window.__lpSvForce = 0;
      } else {
        window.__lpSvForce = (window.__lpSvForce || 0) + 1;
        if (window.__lpSvForce > 5) { window.__lpSvPreset = null; window.__lpSvForce = 0; }
        else { pickAccByName(dlg, pc.name); return; }
      }
    }
    var hit = list.filter(function (c) { return c.name === nm; })[0] ||
      (nm ? list.filter(function (c) { return nm.indexOf(c.name) > -1 && c.name.length > 1; })[0] : null);

    if (!hit) {
      var old = dlg.querySelector(".lp-sv-use");
      if (old) { old.remove(); pendingUse = null; }
      setRecCompact(dlg, false);
      return;
    }

    var panel = dlg.querySelector(".lp-sv-use");
    if (!panel) {
      window.__lpSvPreset = hit.id;
      ensureUsePanel(dlg);
      panel = dlg.querySelector(".lp-sv-use");
      if (!panel) return;
    } else {
      var cs = panel.querySelector('[data-f="card"]');
      if (cs && cs.value !== hit.id) {
        cs.value = hit.id;
        cs.dispatchEvent(new Event("change", { bubbles: true }));
      }
    }
    // 从「账户」这块之后的内容（商家、备注、人情往来、周期记账）整段收起
    var kids = [].slice.call(host.children);
    var idx = -1;
    kids.forEach(function (k, i) {
      if (!k.classList.contains("lp-sv-use") && /^账户/.test((k.innerText || "").trim())) idx = i;
    });
    setRecCompact(dlg, true, idx >= 0 ? idx + 2 : 0);
  }

  /* 给账户页的「储值卡账户」分组复用：直接调起原生记一笔 / 储值卡详情 */
  window.__lpSvApi = { openRecord: openRecordWithSv, openDetail: openDetail, readMeta: readMeta, writeMeta: writeMeta };

  /* ---------------- 轮询挂载 ---------------- */
  var lastPanel = 0;
  setInterval(function () {
    addSvMenuItem();
    var dlg = document.querySelector('[role="dialog"]');
    if (dlg) {
      if (/新增账户/.test(dlg.innerText || "")) { if (!dlg.querySelector(".lp-sv-form") && window.__lpSvWantCreate) augmentCreateDialog(); }
      else if (/确认记账/.test(dlg.innerText || "")) syncRecordMode(dlg);
    } else if (pendingCreate) {
      commitPendingCreate();
    }
    enhanceSheet();
    var now = Date.now();
    if (now - lastPanel > 1200) { lastPanel = now; renderPanel(); }
  }, 600);

  // 只有从「储值卡账户」菜单进入的创建弹窗才注入额外字段
  document.addEventListener("click", function (e) {
    var it = e.target.closest && e.target.closest("[data-lp-sv-menu]");
    if (it) window.__lpSvWantCreate = true;
    setTimeout(function () {
      if (document.querySelector('[role="dialog"]') && /新增账户/.test((document.querySelector('[role="dialog"]').innerText || ""))) {
        if (window.__lpSvWantCreate) augmentCreateDialog();
      } else {
        window.__lpSvWantCreate = false;
      }
    }, 700);
  }, true);
})();
