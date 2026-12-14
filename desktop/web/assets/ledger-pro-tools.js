(function() {
  "use strict";
  const KEY = "__miaoda___global____:__app_pac_all_data_v1";
  const fmt = (n) => (Number(n) || 0).toLocaleString("zh-CN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const readData = () => {
    try {
      return JSON.parse(localStorage.getItem(KEY) || "{}") || {};
    } catch (e) {
      return {};
    }
  };
  const writeData = (d) => {
    try {
      localStorage.setItem(KEY, JSON.stringify(d));
      return true;
    } catch (e) {
      return false;
    }
  };
  const today = () => {
    const d = /* @__PURE__ */ new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };
  const uid = (p) => (p || "x") + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  function toast(msg) {
    let t = document.querySelector(".lp-toast");
    if (!t) {
      t = el("div", "lp-toast");
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(t._tm);
    t._tm = setTimeout(() => t.classList.remove("show"), 2600);
  }
  function reloadApp() {
    try {
      sessionStorage.setItem("ledgerpro:auto-login", "1");
    } catch (e) {
    }
    if (typeof window.__lpReload === "function") window.__lpReload(400);
    else setTimeout(() => location.reload(), 400);
  }
  function isAppUnlocked() {
    return !!document.querySelector('a[href="/settings"]');
  }
  function autoLoginOnce() {
    try {
      // 本标签页已经进入应用过一次 → 记住“已解锁”，之后同步、刷新、切页重载都不再弹密码
      if (isAppUnlocked()) {
        sessionStorage.setItem("ledgerpro:unlocked", "1");
        sessionStorage.removeItem("ledgerpro:auto-login");
        return;
      }
      const want = sessionStorage.getItem("ledgerpro:auto-login") === "1" || sessionStorage.getItem("ledgerpro:unlocked") === "1";
      if (!want) return;
      const input = document.querySelector('#app-lock-password, input[type="password"]');
      if (!input) return;
      const data = readData();
      const pw = data && data.loginPassword;
      if (!pw) {
        sessionStorage.removeItem("ledgerpro:auto-login");
        sessionStorage.removeItem("ledgerpro:unlocked");
        return;
      }
      if (input.value !== pw) {
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
        setter.call(input, pw);
        input.dispatchEvent(new Event("input", { bubbles: true }));
        input.dispatchEvent(new Event("change", { bubbles: true }));
      }
      const btn = Array.from(document.querySelectorAll("button")).find((b) => b.textContent.trim() === "进入应用" && !b.disabled);
      if (btn) btn.click();
    } catch (e) {
    }
  }
  setInterval(autoLoginOnce, 600);
  let dock = null;
  function buildDock() {
    dock = el("div", "lp-dock");
    const sync = el("div", "lp-dock-btn");
    sync.innerHTML = '📱 手机同步 <span class="dot-badge"></span>';
    sync.addEventListener("click", openSync);
    const imp = el("div", "lp-dock-btn");
    imp.innerHTML = "📥 批量导入账单";
    imp.addEventListener("click", openImport);
    dock.appendChild(sync);
    dock.appendChild(imp);
    document.body.appendChild(dock);
    return sync;
  }
  function ensureDock() {
    const loggedIn = !!document.querySelector('a[href="/settings"]');
    if (!loggedIn) {
      if (dock) {
        dock.remove();
        dock = null;
      }
      return;
    }
    if (!dock || !dock.isConnected) buildDock();
  }
  setInterval(ensureDock, 900);
  let xlsxLoading = null;
  function loadXLSX() {
    if (window.XLSX) return Promise.resolve(window.XLSX);
    if (xlsxLoading) return xlsxLoading;
    xlsxLoading = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "./assets/xlsx.full.min.js";
      s.onload = () => resolve(window.XLSX);
      s.onerror = () => reject(new Error("表格解析组件加载失败"));
      document.head.appendChild(s);
    });
    return xlsxLoading;
  }
  const DATES = ["交易时间", "交易日期", "日期", "记账日期", "交易创建时间", "付款时间", "收/付款时间", "发生日期", "入账时间", "消费时间", "时间"];
  const AMOUNTS = ["金额", "交易金额", "发生额", "金额(元)", "金额（元）", "人民币金额", "交易额", "收支金额"];
  const INCOMES = ["收入金额", "收入", "贷方发生额", "贷方金额", "收入(元)", "收入（元）"];
  const EXPENSES = ["支出金额", "支出", "借方发生额", "借方金额", "支出(元)", "支出（元）"];
  const DIRECTIONS = ["收/支", "收支", "交易类型", "借贷标志", "借/贷", "收支类型", "类型", "方向"];
  const PARTIES = ["交易对方", "对方账号", "对方户名", "商户名称", "收款方", "付款方", "对方", "商户", "交易对手", "对方名称"];
  const PRODUCTS = ["商品", "商品说明", "备注", "摘要", "交易分类", "用途", "说明", "产品名称", "分类", "消费类型", "记账分类"];
  const PAYS = ["支付方式", "付款方式", "账户", "交易渠道", "方式", "支付渠道", "付款账户", "支付账户", "账户名称"];
  const CATS = ["交易分类", "记账分类", "消费类型", "分类", "类别"];
  function pick(header, names) {
    for (const n of names) {
      const i = header.findIndex((h) => h === n || h && h.includes(n));
      if (i >= 0) return i;
    }
    return -1;
  }
  function normDate(v) {
    if (!v) return "";
    const s = String(v).trim();
    const m = s.match(/(\d{4})[-/.年](\d{1,2})[-/.月](\d{1,2})/);
    if (m) return `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`;
    if (/^\d{8}$/.test(s)) return `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`;
    const d = new Date(s);
    if (!isNaN(d.getTime())) return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    return "";
  }
  function num(v) {
    return Number(String(v == null ? "" : v).replace(/[¥￥,，\s]/g, "")) || 0;
  }
  function parseRows(rows, fileName) {
    if (!rows || rows.length < 2) return { records: [], source: "空表" };
    let headerIdx = -1;
    for (let i = 0; i < Math.min(rows.length, 60); i++) {
      const h = rows[i].map((x) => String(x == null ? "" : x).trim());
      const hasDate = h.some((x) => DATES.some((n) => x === n || x && x.includes(n)));
      const hasAmt = h.some((x) => AMOUNTS.some((n) => x === n || x && x.includes(n)) || INCOMES.includes(x) || EXPENSES.includes(x));
      if (hasDate && hasAmt) {
        headerIdx = i;
        break;
      }
    }
    if (headerIdx < 0) return { records: [], source: "未识别表头" };
    const header = rows[headerIdx].map((x) => String(x == null ? "" : x).trim());
    const di = pick(header, DATES);
    const ai = pick(header, AMOUNTS);
    const ini = pick(header, INCOMES);
    const outi = pick(header, EXPENSES);
    const diri = pick(header, DIRECTIONS);
    const pi = pick(header, PARTIES);
    const pri = pick(header, PRODUCTS);
    const payi = pick(header, PAYS);
    const cati = pick(header, CATS);
    const sourceTag = header.some((h) => h.includes("支付宝")) ? "支付宝" : header.some((h) => h.includes("微信")) ? "微信" : (fileName || "").includes("支付宝") ? "支付宝" : (fileName || "").includes("微信") ? "微信" : "通用";
    const records = [];
    for (let r = headerIdx + 1; r < rows.length; r++) {
      const row = rows[r] || [];
      const date = normDate(row[di]);
      if (!date) continue;
      let type = "";
      let amount = 0;
      const hasIn = ini >= 0 && num(row[ini]) > 0;
      const hasOut = outi >= 0 && num(row[outi]) > 0;
      if (hasIn) {
        type = "income";
        amount = num(row[ini]);
      } else if (hasOut) {
        type = "expense";
        amount = num(row[outi]);
      } else if (ai >= 0) {
        amount = num(row[ai]);
        const dirRaw = diri >= 0 ? String(row[diri] || "").trim() : "";
        if (dirRaw) {
          if (dirRaw.includes("不计") || dirRaw.includes("中性") || dirRaw === "/") continue;
          if (dirRaw.includes("收入") || dirRaw.includes("收") || dirRaw.includes("贷")) type = "income";
          else if (dirRaw.includes("支出") || dirRaw.includes("支") || dirRaw.includes("借")) type = "expense";
        }
        if (!type) type = amount < 0 ? "expense" : "expense";
        amount = Math.abs(amount);
      }
      if (!type || !(amount > 0)) continue;
      const party = pi >= 0 ? String(row[pi] || "").trim() : "";
      const prod = pri >= 0 ? String(row[pri] || "").trim() : "";
      const catFromFile = cati >= 0 ? String(row[cati] || "").trim() : "";
      const pay = payi >= 0 ? String(row[payi] || "").trim() : "";
      records.push({
        date,
        type,
        amount,
        merchant: party || prod || (type === "income" ? "收入" : "支出"),
        item: prod || party || "",
        pay,
        categoryRaw: catFromFile || prod,
        source: sourceTag,
        fileName
      });
    }
    return { records, source: sourceTag };
  }
  async function readFileRows(file, XLSX) {
    const ab = await file.arrayBuffer();
    const lower = file.name.toLowerCase();
    if (lower.endsWith(".csv")) {
      let text;
      try {
        text = new TextDecoder("utf-8", { fatal: true }).decode(ab);
      } catch (e) {
        text = new TextDecoder("gbk").decode(ab);
      }
      if (text.charCodeAt(0) === 65279) text = text.slice(1);
      const wb2 = XLSX.read(text, { type: "string", raw: false });
      const ws2 = wb2.Sheets[wb2.SheetNames[0]];
      return XLSX.utils.sheet_to_json(ws2, { header: 1, defval: "", raw: false });
    }
    const wb = XLSX.read(ab, { type: "array", codepage: 936 });
    const ws = wb.Sheets[wb.SheetNames[0]];
    return XLSX.utils.sheet_to_json(ws, { header: 1, defval: "", raw: false });
  }
  function matchAccount(pay, accounts, fallbackId) {
    const s = (pay || "").toLowerCase();
    if (!s) return fallbackId;
    const rules = [
      [/微信|零钱|wechat/, "wechat"],
      [/支付宝|余额宝|花呗|借呗|alipay/, "alipay"],
      [/现金|钱包/, "cash"],
      [/信用卡|信用/, "credit_card"]
    ];
    for (const [re, type] of rules) {
      if (re.test(s)) {
        const byType = accounts.find((a) => a.type === type && !a.archived);
        if (byType) return byType.id;
      }
    }
    const named = accounts.find((a) => !a.archived && a.name && (s.includes(a.name.toLowerCase()) || a.name.includes(pay)));
    if (named) return named.id;
    const bank = ["工商", "建设", "农业", "中国银行", "招商", "浦发", "兴业", "民生", "光大", "中信", "交通", "邮储", "平安", "广发", "华夏", "农商", "农信"].find((b) => s.includes(b));
    if (bank) {
      const acc = accounts.find((a) => !a.archived && a.name.includes(bank));
      if (acc) return acc.id;
    }
    return fallbackId;
  }
  function keyOf(t) {
    return [t.date, t.type, Number(t.amount).toFixed(2), String(t.merchant || "").slice(0, 8)].join("|");
  }
  function openImport() {
    const mask = el("div", "lp-modal-mask");
    mask.innerHTML = `
      <div class="lp-modal">
        <div class="lp-modal-head">
          <div><div class="t">批量导入账单</div><div class="s">支付宝 / 微信 / 银行 / 随手记等记账 App 导出的 CSV、Excel，可一次拖入多个文件</div></div>
          <button class="lp-modal-close">关闭</button>
        </div>
        <div class="lp-modal-body">
          <div class="lp-drop">
            <div class="big">把账单文件拖到这里，或点击选择</div>
            <div class="small">支持 .csv / .xlsx / .xls，可多选；支付宝账单请直接从支付宝导出，不要改表头<br/>
            已支持：支付宝、微信支付、银行流水、随手记/鲨鱼记账等常见导出格式</div>
            <input type="file" class="lp-file-input" accept=".csv,.xlsx,.xls" multiple hidden />
          </div>
          <div class="lp-file-list"></div>
          <div style="display:flex;gap:14px;align-items:center;margin-top:14px;flex-wrap:wrap">
            <label class="lp-chk"><input type="checkbox" class="lp-skip-dup" checked /> 自动跳过重复记录</label>
            <label class="lp-chk"><input type="checkbox" class="lp-skip-neutral" checked /> 跳过“不计收支”的转账/充值</label>
            <label class="lp-chk">默认账户
              <select class="lp-def-acc" style="border:1px solid #dfe6f1;border-radius:7px;padding:5px 8px;font-size:12px"></select>
            </label>
          </div>
          <div class="lp-summary"></div>
          <div class="lp-preview" style="display:none"></div>
        </div>
        <div class="lp-modal-foot">
          <span class="lp-foot-note" style="font-size:11px;color:#8a94a6">导入后会写入本地账本，并自动刷新页面</span>
          <div style="display:flex;gap:8px">
            <button class="lp-btn ghost lp-cancel">取消</button>
            <button class="lp-btn lp-commit" disabled>导入 0 笔</button>
          </div>
        </div>
      </div>`;
    document.body.appendChild(mask);
    const state = { files: [], records: [], error: "" };
    const drop = mask.querySelector(".lp-drop");
    const input = mask.querySelector(".lp-file-input");
    const fileList = mask.querySelector(".lp-file-list");
    const summary = mask.querySelector(".lp-summary");
    const preview = mask.querySelector(".lp-preview");
    const commitBtn = mask.querySelector(".lp-commit");
    const defAcc = mask.querySelector(".lp-def-acc");
    const data0 = readData();
    const accounts = (data0.accounts || []).filter((a) => !a.archived);
    defAcc.innerHTML = accounts.map((a) => `<option value="${a.id}">${a.name}</option>`).join("");
    const savedDefault = localStorage.getItem("ledgerpro:default-import-account");
    const guess = accounts.find((a) => a.type === "alipay") || accounts.find((a) => a.type === "debit_card") || accounts[0];
    defAcc.value = savedDefault && accounts.some((a) => a.id === savedDefault) ? savedDefault : guess ? guess.id : "";
    drop.addEventListener("click", () => input.click());
    drop.addEventListener("dragover", (e) => {
      e.preventDefault();
      drop.classList.add("over");
    });
    drop.addEventListener("dragleave", () => drop.classList.remove("over"));
    drop.addEventListener("drop", (e) => {
      e.preventDefault();
      drop.classList.remove("over");
      handleFiles(Array.from(e.dataTransfer.files || []));
    });
    input.addEventListener("change", () => handleFiles(Array.from(input.files || [])));
    let busy = false;
    async function handleFiles(files) {
      if (!files.length || busy) return;
      busy = true;
      let XLSX;
      try {
        XLSX = await loadXLSX();
      } catch (e) {
        toast("解析组件加载失败");
        busy = false;
        return;
      }
      for (const f of files) {
        if (!/\.(csv|xlsx|xls)$/i.test(f.name)) {
          state.files.push({ name: f.name, error: "格式不支持" });
          continue;
        }
        try {
          const rows = await readFileRows(f, XLSX);
          const parsed = parseRows(rows, f.name);
          if (!parsed.records.length) {
            state.files.push({ name: f.name, error: "未解析到记录" });
            continue;
          }
          state.files.push({ name: f.name, count: parsed.records.length, source: parsed.source });
          state.records = state.records.concat(parsed.records);
        } catch (e) {
          state.files.push({ name: f.name, error: e.message || "解析失败" });
        }
      }
      renderFiles();
      renderResult();
      busy = false;
    }
    function renderFiles() {
      fileList.innerHTML = "";
      state.files.forEach((f) => {
        const row = el("div", "lp-file");
        row.innerHTML = `<span class="name">${f.name}</span>${f.error ? `<span class="tag err">${f.error}</span>` : `<span class="tag">${f.source}</span><span class="cnt">${f.count} 笔</span>`}`;
        fileList.appendChild(row);
      });
    }
    function buildPreview() {
      const skipDup = mask.querySelector(".lp-skip-dup").checked;
      const existing = data0.transactions || [];
      const existingKeys = new Set(existing.map(keyOf));
      const seen = /* @__PURE__ */ new Set();
      const out = [];
      let dup = 0;
      for (const r of state.records) {
        const rec = Object.assign({}, r);
        rec.accountId = matchAccount(r.pay, accounts, defAcc.value);
        rec.category = matchCategory(r.categoryRaw, r.type, data0.categories || []);
        rec.merchant = r.merchant;
        rec.item = r.item;
        const k = keyOf(rec);
        if (seen.has(k)) {
          dup++;
          continue;
        }
        if (skipDup && existingKeys.has(k)) {
          dup++;
          continue;
        }
        seen.add(k);
        out.push(rec);
      }
      return { out, dup };
    }
    function renderResult() {
      const { out, dup } = buildPreview();
      state.final = out;
      const total = out.length;
      summary.innerHTML = state.files.length ? `共读取 <b>${state.files.length}</b> 个文件，解析 <b>${state.records.length}</b> 条，去重/跳过 <b>${dup}</b> 条，待导入 <b>${total}</b> 条。` : "";
      commitBtn.disabled = !total;
      commitBtn.textContent = `导入 ${total} 笔`;
      if (!total) {
        preview.style.display = "none";
        return;
      }
      preview.style.display = "block";
      const rows = out.slice(0, 20);
      preview.innerHTML = `<table><thead><tr><th>日期</th><th>类型</th><th>对方/备注</th><th>账户</th><th>分类</th><th style="text-align:right">金额</th></tr></thead><tbody>${rows.map((r) => `<tr><td>${r.date}</td><td>${r.type === "income" ? "收入" : "支出"}</td>
          <td>${escapeHtml(r.merchant)}${r.item && r.item !== r.merchant ? " · " + escapeHtml(r.item) : ""}</td>
          <td>${escapeHtml((accounts.find((a) => a.id === r.accountId) || {}).name || "")}</td>
          <td>${escapeHtml(categoryName(r.category, data0.categories || []))}</td>
          <td class="amount" style="color:${r.type === "income" ? "#12a06a" : "#d14343"}">${r.type === "income" ? "+" : "-"}${fmt(r.amount)}</td></tr>`).join("")}</tbody></table>${out.length > 20 ? `<div style="padding:8px 10px;font-size:11px;color:#8a94a6">仅预览前 20 条，共 ${out.length} 条</div>` : ""}`;
    }
    mask.querySelector(".lp-skip-dup").addEventListener("change", renderResult);
    mask.querySelector(".lp-skip-neutral").addEventListener("change", renderResult);
    defAcc.addEventListener("change", () => {
      localStorage.setItem("ledgerpro:default-import-account", defAcc.value);
      renderResult();
    });
    mask.querySelectorAll(".lp-modal-close, .lp-cancel").forEach((b) => b.addEventListener("click", () => mask.remove()));
    commitBtn.addEventListener("click", async () => {
      const list = state.final || [];
      if (!list.length) return;
      const d = readData();
      const now = today();
      list.forEach((r) => {
        d.transactions.push({
          id: uid("imp"),
          date: r.date,
          type: r.type,
          category: r.category,
          amount: +Number(r.amount).toFixed(2),
          accountId: r.accountId,
          merchant: r.merchant,
          item: r.item,
          source: "import",
          importSource: r.source,
          createdAt: now,
          updatedAt: now
        });
        const acc = (d.accounts || []).find((a) => a.id === r.accountId);
        if (acc) {
          const cur = Number(acc.balance) || 0;
          acc.balance = +(cur + (r.type === "income" ? Number(r.amount) : -Number(r.amount))).toFixed(2);
        }
      });
      d.updatedAt = now;
      if (!writeData(d)) {
        toast("写入失败，本地存储空间不足");
        return;
      }
      localStorage.setItem("ledgerpro:default-import-account", defAcc.value);
      mask.remove();
      toast(`已导入 ${list.length} 笔，正在刷新…`);
      reloadApp();
    });
  }
  const CATEGORY_HINTS = [
    [["餐饮", "美食", "外卖", "快餐", "饮品", "咖啡"], "餐饮"],
    [["日用", "百货", "购物", "服饰", "数码", "电商", "超市"], "购物"],
    [["交通", "出行", "打车", "地铁", "公交", "加油"], "交通"],
    [["医疗", "健康", "药", "医院"], "医疗"],
    [["教育", "培训", "书店", "学费"], "教育"],
    [["居家", "生活缴费", "水电", "物业", "房租"], "居家"],
    [["娱乐", "游戏", "电影", "旅游", "运动"], "娱乐"],
    [["人情", "红包", "礼", "转账"], "人情往来"]
  ];
  function matchCategory(raw, type, categories) {
    const s = String(raw || "").trim();
    if (!s) return type === "income" ? "cat_salary" : "cat_other";
    const hit = categories.find((c) => c.name === s && c.type === type) || categories.find((c) => c.name === s);
    if (hit) return hit.id;
    const soft = categories.find((c) => c.type === type && s.includes(c.name));
    if (soft) return soft.id;
    for (const [keys, target] of CATEGORY_HINTS) {
      if (keys.some((k) => s.includes(k))) {
        const c = categories.find((x) => x.name === target && (x.type === type || type === "expense"));
        if (c) return c.id;
      }
    }
    return s;
  }
  function categoryName(id, categories) {
    const c = categories.find((x) => x.id === id);
    return c ? c.name : id || "未分类";
  }
  function escapeHtml(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[m]);
  }
  /* 推给手机的数据里带上“电脑已删除的流水 id”，手机合并时会照着清掉自己的副本，
     否则一笔在电脑删了、手机还留着的记录会永远差一条。 */
  function seedPayload(d, replaceAll) {
    const copy = JSON.parse(JSON.stringify(d || {}));
    try {
      const tomb = window.__lpTomb ? window.__lpTomb.load() : {};
      copy.appSettings = copy.appSettings || {};
      const ext = Object.assign({}, copy.appSettings.lpExt || {}, { deletedTx: tomb });
      // 打上“整本覆盖”标记：手机拉到这份数据后直接把本机账本换成电脑这份，不再按 id 合并
      if (replaceAll) ext.replaceAll = Date.now();
      else delete ext.replaceAll;
      copy.appSettings.lpExt = ext;
    } catch (e) { /* 忽略 */ }
    return JSON.stringify(copy);
  }
  async function openSync() {
    // 打开面板前先把电脑当前账本推给手机，保证手机看到的“电脑端 N 笔”是最新的
    try { await window.ledgerPro.lanSeed(seedPayload(readData())); } catch (e) { /* 忽略 */ }
    const mask = el("div", "lp-modal-mask");
    mask.innerHTML = `
      <div class="lp-modal" style="width:min(820px,94vw)">
        <div class="lp-modal-head">
          <div><div class="t">手机同步</div><div class="s">手机和电脑连同一个 WiFi，用手机扫二维码即可记账，回来自动合入</div></div>
          <button class="lp-modal-close">关闭</button>
        </div>
        <div class="lp-modal-body">
          <div class="lp-sync-grid">
            <div class="lp-qr">
              <div class="lp-qr-box"><div class="lp-qr-loading" style="font-size:12px;color:#8a94a6">正在生成…</div></div>
              <div class="lp-qr-url"></div>
              <div class="lp-qr-token"></div>
            </div>
            <div class="lp-sync-main">
              <div class="lp-sync-step">
                1. 手机连上和电脑同一个 WiFi<br/>
                2. 微信/相机扫左侧二维码，或手机浏览器输入上面的地址<br/>
                3. 手机上记的账先存在电脑的“待同步”里，回来后点下面的按钮合入<br/>
                4. 电脑误删了记录：先在手机上点「测试连接 / 智能同步」，再点「以手机为准恢复电脑」整本拿回来
              </div>
              <div class="lp-pending">
                <div class="lp-pending-title"><span>手机待同步记录</span><span class="lp-pending-count">--</span></div>
                <div class="lp-pending-list"><div style="padding:14px;font-size:12px;color:#8a94a6">读取中…</div></div>
              </div>
              <div class="lp-warn">局域网同步只在你家的 WiFi 内生效，数据不经过任何服务器；如果电脑防火墙拦截，请允许“智能记账本”访问专用网络。</div>
            </div>
          </div>
        </div>
        <div class="lp-modal-foot">
          <span style="font-size:11px;color:#8a94a6" class="lp-sync-status">正在获取电脑地址…</span>
          <div style="display:flex;gap:8px">
            <button class="lp-btn ghost lp-reseed">电脑覆盖手机</button>
            <button class="lp-btn ghost lp-fromphone">以手机为准恢复电脑</button>
            <button class="lp-btn lp-merge" disabled>同步手机记录</button>
          </div>
        </div>
      </div>`;
    document.body.appendChild(mask);
    mask.querySelector(".lp-modal-close").addEventListener("click", () => mask.remove());
    const qrBox = mask.querySelector(".lp-qr-box");
    const urlBox = mask.querySelector(".lp-qr-url");
    const tokenBox = mask.querySelector(".lp-qr-token");
    const status = mask.querySelector(".lp-sync-status");
    const listBox = mask.querySelector(".lp-pending-list");
    const countBox = mask.querySelector(".lp-pending-count");
    const mergeBtn = mask.querySelector(".lp-merge");
    const reseedBtn = mask.querySelector(".lp-reseed");
    async function renderQR(info2) {
      const data = readData();
      await window.ledgerPro.lanSeed(seedPayload(data));
      if (!info2 || !info2.ok) {
        qrBox.innerHTML = '<div style="font-size:12px;color:#c53030">同步服务未启动</div>';
        status.textContent = "同步服务未启动，请重启软件";
        return;
      }
      urlBox.textContent = info2.url;
      tokenBox.textContent = "同步码 " + info2.token;
      status.textContent = "地址 " + info2.shortUrl;
      try {
        const qrc = window.qrcode(0, "M");
        qrc.addData(info2.url);
        qrc.make();
        qrBox.innerHTML = qrc.createImgTag(5, 4);
        const img = qrBox.querySelector("img");
        if (img) {
          img.style.width = "100%";
          img.style.height = "100%";
        }
      } catch (e) {
        qrBox.innerHTML = '<div style="font-size:12px">二维码生成失败，请手动输入地址</div>';
      }
    }
    async function refreshPending() {
      const recs = await window.ledgerPro.lanPull();
      window._lpPending = recs || [];
      const deskCount = (readData().transactions || []).length;
      countBox.textContent = window._lpPending.length
        ? `${window._lpPending.length} 笔待导入（电脑 ${deskCount} 笔）`
        : `0 笔（电脑 ${deskCount} 笔）`;
      mergeBtn.disabled = !window._lpPending.length;
      mergeBtn.textContent = window._lpPending.length ? `同步手机记录（${window._lpPending.length}）` : "同步手机记录";
      const badge = document.querySelector(".lp-dock-btn .dot-badge");
      if (badge) {
        badge.textContent = window._lpPending.length;
        badge.classList.toggle("show", window._lpPending.length > 0);
      }
      if (!window._lpPending.length) {
        listBox.innerHTML = '<div style="padding:14px;font-size:12px;color:#8a94a6">暂时没有手机记的记录，记完会自动出现在这里</div>';
        return;
      }
      const accounts = readData().accounts || [];
      listBox.innerHTML = window._lpPending.map((r) => `<div class="lp-pending-row">
        <span class="d">${r.date || ""}</span>
        <span class="n">${escapeHtml(r.merchant || r.item || (r.type === "income" ? "收入" : "支出"))} · ${escapeHtml((accounts.find((a) => a.id === r.accountId) || {}).name || "")}</span>
        <span class="a ${r.type === "income" ? "inc" : "exp"}">${r.type === "income" ? "+" : "-"}${fmt(r.amount)}</span>
      </div>`).join("");
    }
    mergeBtn.addEventListener("click", async () => {
      const recs = window._lpPending || [];
      if (!recs.length) return;
      const d = readData();
      // 只把手机端新增（电脑还没有的）记录合入，并在确认框里写清楚本次新增条数
      // 已在本机删掉的流水（删除墓碑里有记录的）直接跳过，避免删除后又被手机端带回来
      let tombDropped = 0;
      const tomb = window.__lpTomb ? window.__lpTomb.load() : {};
      const fresh = recs.filter((r) => {
        if ((d.transactions || []).some((t) => t.id === r.id)) return false;
        if (tomb[r.id]) { tombDropped++; return false; }
        return true;
      });
      const desktopCount = (d.transactions || []).length;
      const phoneCount = desktopCount + fresh.length;
      if (!fresh.length) {
        if (tombDropped) {
          // 这些记录电脑上已经删了，手机还留着：把删除清单一起推给手机，两边才会一致
          const ask = window.confirm(
            "手机待同步的 " + tombDropped + " 条记录，电脑上已经删除过（所以没有导入）。\n\n" +
            "是否同时从手机删掉这 " + tombDropped + " 条，让两边条数一致？\n" +
            "选“确定”后，请在手机上再点一次「智能同步」完成清理。"
          );
          await window.ledgerPro.lanAck(recs.map((r) => r.id));
          if (ask) {
            await window.ledgerPro.lanSeed(seedPayload(readData()));
            toast("已把删除记录同步给手机，请在手机端点一次「智能同步」");
          } else {
            toast("已保留手机上这 " + tombDropped + " 条，电脑账本没有改动");
          }
          refreshPending();
          return;
        }
        toast("手机待同步记录都已在账本里，无需重复导入");
        await window.ledgerPro.lanAck(recs.map((r) => r.id));
        refreshPending();
        return;
      }
      const ok = window.confirm(
        "比对结果：手机端 " + phoneCount + " 条流水／电脑端 " + desktopCount + " 条流水。" +
        "以较新且较多的数据为准，只导入电脑没有的记录。\n\n" +
        "本次手机端新增 " + fresh.length + " 条数据，是否将新数据导入电脑？"
      );
      if (!ok) {
        toast("已取消，电脑账本没有改动");
        return;
      }
      const ids = [];
      fresh.forEach((r) => {
        d.transactions.push({
          id: r.id,
          date: r.date,
          time: r.time,
          type: r.type,
          category: r.category,
          amount: Number(r.amount) || 0,
          accountId: r.accountId,
          merchant: r.merchant || r.item || "",
          item: r.item || "",
          source: "mobile",
          createdAt: r.createdAt || r.date,
          updatedAt: r.updatedAt || r.date
        });
        const acc = (d.accounts || []).find((a) => a.id === r.accountId);
        if (acc) acc.balance = +((Number(acc.balance) || 0) + (r.type === "income" ? Number(r.amount) : -Number(r.amount))).toFixed(2);
        ids.push(r.id);
      });
      d.updatedAt = today();
      if (!writeData(d)) {
        toast("写入失败");
        return;
      }
      await window.ledgerPro.lanAck(ids.concat(recs.filter((r) => fresh.indexOf(r) < 0).map((r) => r.id)));
      await window.ledgerPro.lanSeed(seedPayload(d));
      mask.remove();
      // 同步期间弹过原生确认框，Windows 上窗口激活状态可能已经丢了（点输入框不出光标），补一次
      if (typeof window.__lpRefocus === "function") window.__lpRefocus();
      // 优先让应用自己导入整库：界面即时刷新，不整页重载，同步完就不会闪白
      const applied = window.__lpApplyData ? window.__lpApplyData(d) : false;
      if (applied) {
        toast(`已导入 ${ids.length} 条手机新增记录` + (tombDropped ? `，按删除记录跳过 ${tombDropped} 条` : ""));
      } else {
        toast(`已导入 ${ids.length} 条手机新增记录，正在刷新…`);
        reloadApp();
      }
    });
    reseedBtn.addEventListener("click", async () => {
      const d = readData();
      const cnt = (d.transactions || []).length;
      const accs = (d.accounts || []).length;
      const ok = window.confirm(
        "本次会用电脑端账本整本覆盖手机：流水 " + cnt + " 条、账户 " + accs + " 个。\n" +
        "手机上多出来的记录会被清掉（手机原有数据不保留）。\n\n" +
        "覆盖后请到手机上点一次「智能同步」生效。是否继续？"
      );
      if (!ok) return;
      const pushed = await window.ledgerPro.lanSeed(seedPayload(d, true));
      toast(pushed ? "已把电脑账本设为整本覆盖，到手机上点一次「智能同步」" : "推送失败");
      refreshPending();
    });

    /* 以手机为准整本恢复电脑：手机误删/电脑误删时用来把整本拿回来 */
    const phoneBtn = mask.querySelector(".lp-fromphone");
    phoneBtn.addEventListener("click", async () => {
      if (!window.ledgerPro || typeof window.ledgerPro.lanPhone !== "function") {
        toast("当前版本不支持读取手机账本，请重启软件后再试");
        return;
      }
      let r = null;
      try { r = await window.ledgerPro.lanPhone(); } catch (e) { r = null; }
      if (!r || !r.data) {
        toast("还没有拿到手机账本：请先在手机上打开同步面板点一次「测试连接」或「智能同步」");
        return;
      }
      let pd = null;
      try { pd = JSON.parse(r.data); } catch (e) { pd = null; }
      if (!pd || !Array.isArray(pd.accounts)) { toast("手机账本解析失败"); return; }
      const local = readData();
      const lc = (local.transactions || []).length;
      const pc = (pd.transactions || []).length;
      const when = r.at ? new Date(r.at).toLocaleString("zh-CN") : "未知";
      const ok = window.confirm(
        "将以手机账本整本覆盖电脑：\n\n" +
        "手机端 " + pc + " 条流水 / " + (pd.accounts || []).length + " 个账户（上传于 " + when + "）\n" +
        "电脑端 " + lc + " 条流水 / " + (local.accounts || []).length + " 个账户\n\n" +
        "覆盖后电脑与手机完全一致，电脑上多出来的记录会被清掉（删除记录一并作废）。\n" +
        "覆盖前会在本机存一份快照，可在「设置 → 数据快照」找回。\n\n" +
        "确定用手机账本覆盖电脑吗？"
      );
      if (!ok) return;
      try {
        localStorage.setItem("ledgerpro:pre-overwrite-v1", JSON.stringify({ at: Date.now(), data: local }));
      } catch (e) { /* 忽略 */ }
      // 手机上有这些记录，说明电脑是误删：把对应删除墓碑撤掉，避免下次合并又被剔掉
      try {
        const ids = (pd.transactions || []).map((t) => t && t.id).filter(Boolean);
        if (window.__lpTomb && window.__lpTomb.forget) window.__lpTomb.forget(ids);
      } catch (e) { /* 忽略 */ }
      const applied = window.__lpApplyData ? window.__lpApplyData(pd) : false;
      if (!applied) {
        // 应用在运行时会把内存里的旧状态回写，先暂存整本，下次启动读数据前落盘
        try { localStorage.setItem("ledgerpro:pending-restore-v1", JSON.stringify(pd)); } catch (e) { /* 忽略 */ }
        if (!writeData(pd)) { toast("写入失败"); return; }
      } else {
        await new Promise((r) => setTimeout(r, 900));
        if (((readData().transactions || []).length) !== pc) {
          try { localStorage.setItem("ledgerpro:pending-restore-v1", JSON.stringify(pd)); } catch (e) { /* 忽略 */ }
        }
      }
      try {
        await window.ledgerPro.lanAck((window._lpPending || []).map((x) => x.id));
        await window.ledgerPro.lanSeed(seedPayload(readData()));
      } catch (e) { /* 忽略 */ }
      mask.remove();
      if (typeof window.__lpRefocus === "function") window.__lpRefocus();
      toast("已用手机账本覆盖电脑：" + pc + " 条流水");
      if (applied) refreshPending();
      else reloadApp();
    });
    const info = await window.ledgerPro.lanInfo();
    await renderQR(info);
    refreshPending();
    const timer = setInterval(() => {
      if (!mask.isConnected) {
        clearInterval(timer);
        return;
      }
      refreshPending();
    }, 5e3);
  }
  async function seedLoop() {
    if (!window.ledgerPro) return;
    try {
      const info = await window.ledgerPro.lanInfo();
      if (info && info.ok) await window.ledgerPro.lanSeed(seedPayload(readData()));
      const recs = await window.ledgerPro.lanPull();
      const badge = document.querySelector(".lp-dock-btn .dot-badge");
      if (badge && recs) {
        badge.textContent = recs.length;
        badge.classList.toggle("show", recs.length > 0);
      }
    } catch (e) {
    }
  }
  setTimeout(seedLoop, 3e3);
  setInterval(seedLoop, 24e4);
  // 原来只在开面板/定时时才把账本推给手机，删改后要等好几分钟手机才看到新数字，
  // 于是出现“手机说电脑端 139 笔、电脑其实只有 137 笔”。这里改成本地数据一改就推。
  (function watchDataChanges() {
    // 注意：不能直接给 localStorage 实例挂 setItem —— 那会盖住 ledger-pro-ops.js
    // 注册在 Storage.prototype 上的写库拦截，撤销历史就记录不到了。这里同样打在原型上。
    var proto = null, origSet = null;
    try { proto = Storage.prototype; origSet = proto.setItem; } catch (e) { return; }
    if (typeof origSet !== "function") return;
    var timer = null;
    proto.setItem = function (k, v) {
      var r = origSet.apply(this, arguments);
      try {
        if (k === KEY) {
          if (timer) clearTimeout(timer);
          timer = setTimeout(function () { timer = null; seedLoop(); }, 900);
        }
      } catch (e) { /* 忽略 */ }
      return r;
    };
  })();
  let lastSeed = 0;
  window.addEventListener("focus", () => {
    if (Date.now() - lastSeed < 3e4) return;
    lastSeed = Date.now();
    seedLoop();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") seedLoop();
  });
})();
