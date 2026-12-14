/* 坚果云 / WebDAV 备份
 * 作用：把整本账（账户、流水、投资、周期规则、预算、分类、设置）备份到坚果云，
 *      换手机 / 重装 / 误删之后可以一键恢复；也支持下载后合并，不会覆盖本机新增。
 * 走 WebDAV：GET 取备份、PUT 存备份，二进制都不用，纯 JSON。
 * 桌面端由主进程发请求（渲染进程 fetch 受跨域限制），安卓端走原生 HTTP 桥。
 */
(function () {
  "use strict";
  var KEY = "__miaoda___global____:__app_pac_all_data_v1";
  var CFG_KEY = "ledgerpro:nutstore-config";
  var LAST_KEY = "ledgerpro:nutstore-last";
  var BK_KEY = "ledgerpro:nutstore-backup";
  /* 坚果云 WebDAV 的 /dav/ 根是只读的虚拟根，文件必须落在「我的坚果云」目录下，
     否则 PUT 会返回 404 ObjectNotFound（老版本用 /dav/ 根做默认值，备份必然失败）。 */
  var ROOT_DIR = "%E6%88%91%E7%9A%84%E5%9D%9A%E6%9E%9C%E4%BA%91"; // 「我的坚果云」的 percent 编码，安卓原生 URL 也能直接用
  var DEFAULT_BASE = "https://dav.jianguoyun.com/dav/" + ROOT_DIR + "/";
  var LEGACY_ROOT = /^https?:\/\/dav\.jianguoyun\.com\/dav\/?$/i;
  var DEFAULT_FILE = "smart-ledger-backup.json";

  function readData() {
    try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { return {}; }
  }
  function writeData(d) {
    try { localStorage.setItem(KEY, JSON.stringify(d)); return true; } catch (e) { return false; }
  }
  function getCfg() {
    try { return JSON.parse(localStorage.getItem(CFG_KEY) || "{}") || {}; } catch (e) { return {}; }
  }
  function setCfg(c) {
    try { localStorage.setItem(CFG_KEY, JSON.stringify(c)); } catch (e) {}
  }
  function fmtTime(d) {
    function p(n) { return String(n).padStart(2, "0"); }
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + " " + p(d.getHours()) + ":" + p(d.getMinutes());
  }
  function stamp(o) {
    if (!o) return "";
    var t = o.updatedAt || o.createdAt || "";
    if (t) return String(t);
    return String(o.date || "") + " " + String(o.time || "00:00:00");
  }
  function toast(msg, ms) {
    var t = document.querySelector(".lp-toast");
    if (!t) { t = document.createElement("div"); t.className = "lp-toast"; document.body.appendChild(t); }
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(t._tm);
    t._tm = setTimeout(function () { t.classList.remove("show"); }, ms || 2600);
  }

  // 桌面端：主进程透传；安卓端：原生 HTTP 桥
  function request(opts) {
    var impl = window.ledgerProNet || window.__lpNet;
    if (!impl || typeof impl.request !== "function") {
      return Promise.resolve({ ok: false, error: "当前环境不支持访问坚果云" });
    }
    return impl.request(opts);
  }
  function baseUrl(cfg) {
    var s = String(cfg.base || DEFAULT_BASE).trim();
    if (!s) s = DEFAULT_BASE;
    if (!/^https?:\/\//i.test(s)) s = "https://" + s;
    // 旧配置存的是 /dav/ 根：自动补到「我的坚果云」，否则一律 404
    if (LEGACY_ROOT.test(s)) s = s.replace(/\/+$/, "") + "/" + ROOT_DIR + "/";
    if (!/\/$/.test(s)) s += "/";
    return s;
  }
  /* 逐段编码：文件名里带子目录时不能再把 / 编成 %2F，否则服务器当成长文件名 */
  function encPath(p) {
    return String(p == null ? "" : p).split("/").filter(function (x) { return x && x !== "."; })
      .map(encodeURIComponent).join("/");
  }
  function fileName(cfg) { return String(cfg.file || DEFAULT_FILE).trim() || DEFAULT_FILE; }
  function dirName(cfg) {
    var f = fileName(cfg);
    var i = f.lastIndexOf("/");
    return i > 0 ? f.slice(0, i) : "";
  }
  function fileUrl(cfg) {
    return baseUrl(cfg) + encPath(fileName(cfg));
  }
  function dirUrl(cfg) {
    var d = dirName(cfg);
    return baseUrl(cfg) + (d ? encPath(d) + "/" : "");
  }
  function authHeader(cfg) {
    try {
      return "Basic " + btoa(unescape(encodeURIComponent(String(cfg.user || "") + ":" + String(cfg.pass || ""))));
    } catch (e) { return ""; }
  }
  function hasAuth(cfg) { return !!(cfg && cfg.user && cfg.pass); }

  function describeStatus(status) {
    if (status === 401) return "账号或应用密码不对（坚果云要用「应用密码」，不是登录密码）";
    if (status === 403) return "没有权限，请检查应用密码的访问范围";
    if (status === 404) return "路径不存在：坚果云只能写入「我的坚果云」下已存在的文件夹，备份文件请填纯文件名";
    if (status === 409) return "目录不存在，请把文件名放到已有目录下";
    if (status === 507) return "坚果云空间不足";
    return "服务器返回 HTTP " + status;
  }

  /* 先确认目标目录存在：坚果云对目录 GET 返回 403（存在但禁止列目录），不存在才 404 */
  function probeDir(cfg) {
    return request({
      method: "GET",
      url: dirUrl(cfg),
      headers: { Authorization: authHeader(cfg) }
    }).then(function (r) {
      if (!r.ok) throw new Error(r.error || "网络请求失败");
      if (r.status === 200 || r.status === 403) return true;
      if (r.status === 404) throw new Error("目录不存在：备份文件只能放在「我的坚果云」下，请填纯文件名");
      throw new Error(describeStatus(r.status));
    });
  }

  function fetchRemote(cfg) {
    return probeDir(cfg).then(function () {
      return request({
        method: "GET",
        url: fileUrl(cfg),
        headers: { Authorization: authHeader(cfg), "Accept": "application/json" }
      });
    }).then(function (r) {
      if (!r.ok) throw new Error(r.error || "网络请求失败");
      if (r.status === 200) {
        var payload = null;
        try { payload = JSON.parse(r.body || "{}"); } catch (e) { throw new Error("云端文件不是有效的备份格式"); }
        var data = payload && payload.data ? payload.data : payload;
        return { ok: true, exists: true, data: data, savedAt: payload && payload.savedAt ? payload.savedAt : "" };
      }
      if (r.status === 404) return { ok: true, exists: false, data: null };
      throw new Error(describeStatus(r.status));
    });
  }

  /* ---------------- 云端多份备份：主文件 + 每日存档 ---------------- */
  function pad2(n) { return String(n).padStart(2, "0"); }
  function dayKey(d) { return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()); }
  function dailyFileName(cfg, day) {
    var f = fileName(cfg);
    var i = f.lastIndexOf("/");
    var dir = i > 0 ? f.slice(0, i + 1) : "";
    var base = i > 0 ? f.slice(i + 1) : f;
    return dir + base.replace(/\.json$/i, "") + "-" + day + ".json";
  }
  function urlOfName(cfg, name) { return baseUrl(cfg) + encPath(name); }
  /* 读某个文件：不存在返回 null，其它错误抛出让上层提示 */
  function getFile(cfg, name) {
    return request({
      method: "GET",
      url: urlOfName(cfg, name),
      headers: { Authorization: authHeader(cfg), "Accept": "application/json" }
    }).then(function (r) {
      if (!r.ok) throw new Error(r.error || "网络请求失败");
      if (r.status === 404) return null;
      if (r.status !== 200) throw new Error(describeStatus(r.status));
      var payload = null;
      try { payload = JSON.parse(r.body || "{}"); } catch (e) { return null; }
      var data = payload && payload.data ? payload.data : payload;
      if (!data || !Array.isArray(data.transactions)) return null;
      return { name: name, data: data, savedAt: (payload && payload.savedAt) || "", count: data.transactions.length };
    });
  }
  /* 主文件 + 最近 8 天的每日存档，全部读回来（缺的跳过） */
  function fetchAllCopies(cfg) {
    var names = [fileName(cfg)];
    var today = new Date();
    for (var i = 0; i < 8; i++) {
      var d = new Date(today.getTime() - i * 86400000);
      names.push(dailyFileName(cfg, dayKey(d)));
    }
    var seen = {};
    var uniq = names.filter(function (n) { var k = n.toLowerCase(); if (seen[k]) return false; seen[k] = 1; return true; });
    return uniq.reduce(function (p, name) {
      return p.then(function (acc) {
        return getFile(cfg, name).then(function (f) {
          if (f) acc.push(f);
          return acc;
        }, function (err) {
          if (!acc.length) throw err;
          return acc;
        });
      });
    }, Promise.resolve([])).then(function (list) {
      return { ok: true, copies: list };
    });
  }

  function pushRemote(cfg, data, toName) {
    var payload = {
      app: "smart-ledger",
      kind: "backup",
      version: (window.appNative && window.appNative.version) || "",
      savedAt: new Date().toISOString(),
      data: data
    };
    var body = JSON.stringify(payload);
    var bytes = 0;
    try { bytes = new TextEncoder().encode(body).length; } catch (e) { bytes = body.length; }
    return probeDir(cfg).then(function () {
      return request({
        method: "PUT",
        url: toName ? urlOfName(cfg, toName) : fileUrl(cfg),
        headers: {
          Authorization: authHeader(cfg),
          "Content-Type": "application/json; charset=utf-8",
          "Content-Length": String(bytes)
        },
        body: body
      });
    }).then(function (r) {
      if (!r.ok) throw new Error(r.error || "网络请求失败");
      if (r.status >= 200 && r.status < 300) return { ok: true, size: bytes };
      throw new Error(describeStatus(r.status));
    });
  }

  function mergeArrays(localArr, remoteArr) {
    var map = {}, order = [];
    (localArr || []).forEach(function (x) {
      if (!x) return;
      var k = x.id || x.name; if (!k) return;
      map[k] = x; order.push(k);
    });
    (remoteArr || []).forEach(function (x) {
      if (!x) return;
      var k = x.id || x.name; if (!k) return;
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
      if (Array.isArray(remote[k]) || Array.isArray(out[k])) out[k] = mergeArrays(out[k] || [], remote[k] || []);
    });
    if (!out.appSettings && remote.appSettings) out.appSettings = remote.appSettings;
    return out;
  }

  /* 备份前先比一比：云端那份比本机还全就绝不覆盖（误删后最怕自动备份把好数据冲掉） */
  function backupNow(cfg, silent, force) {
    var data = readData();
    var localCount = (data.transactions || []).length;
    return fetchRemote(cfg).then(function (r) {
      var remoteCount = (r && r.exists && r.data && Array.isArray(r.data.transactions)) ? r.data.transactions.length : 0;
      if (!force && remoteCount > localCount) {
        if (!silent) toast("云端备份比本机多 " + (remoteCount - localCount) + " 条，已取消备份以免覆盖好数据；可先点「合并恢复」找回", 4200);
        return { ok: false, skipped: true, remoteCount: remoteCount, localCount: localCount };
      }
      try { localStorage.setItem(BK_KEY, JSON.stringify(data)); } catch (e) {}
      return pushRemote(cfg, data).then(function (res) {
        try { localStorage.setItem(LAST_KEY, String(Date.now())); } catch (e) {}
        // 每日存档：今天的存档如果比本机少，就用本机补上，误删时可回到前几天
        var dname = dailyFileName(cfg, dayKey(new Date()));
        return getFile(cfg, dname).then(function (old) {
          if (old && old.count >= localCount) return { ok: true, size: res.size };
          return pushRemote(cfg, data, dname).then(function () { return { ok: true, size: res.size }; }, function () { return { ok: true, size: res.size }; });
        }, function () { return { ok: true, size: res.size }; });
      });
    }).then(function (out) {
      if (!silent && out && out.ok) toast("已备份到坚果云");
      return out;
    }).catch(function (err) {
      if (!silent) toast("备份失败：" + (err && err.message ? err.message : "网络异常"), 3600);
      return { ok: false, error: String(err && err.message || err) };
    });
  }

  function restoreMerge(cfg, silent) {
    return fetchAllCopies(cfg).then(function (all) {
      var copies = (all && all.copies) || [];
      if (!copies.length) throw new Error("坚果云上还没有备份文件，请先备份一次");
      var local = readData();
      var merged = local;
      copies.forEach(function (c) { merged = mergeData(merged, c.data); });
      // 云端有的记录说明只是本机误删，把对应的删除墓碑撤掉，别再被过滤跑掉
      try {
        var ids = [];
        copies.forEach(function (c) {
          (c.data.transactions || []).forEach(function (t) { if (t && t.id) ids.push(t.id); });
        });
        if (window.__lpTomb && window.__lpTomb.forget && ids.length) window.__lpTomb.forget(ids);
      } catch (e) { /* 忽略 */ }
      // 仍然按删除墓碑剔掉“云端也没有、本机删过”的残留，避免删掉的又并回来
      var drop = 0;
      if (window.__lpTomb) {
        var f = window.__lpTomb.filter(merged.transactions || []);
        merged.transactions = f.list;
        drop = f.dropped;
      }
      try { localStorage.setItem(BK_KEY, JSON.stringify(local)); } catch (e) {}
      // 优先让应用自己导入整库（界面即时刷新，不整页重载，就不会闪白）
      var applied = window.__lpApplyData ? window.__lpApplyData(merged) : false;
      if (!applied) {
        try { localStorage.setItem("ledgerpro:pending-restore-v1", JSON.stringify(merged)); } catch (e) { /* 忽略 */ }
        if (!writeData(merged)) throw new Error("本机存储空间不足，写入失败");
      }
      if (!silent) toast(drop ? ("已从坚果云恢复并合并，按删除记录清理 " + drop + " 条") : "已从坚果云恢复并合并");
      if (!applied) {
        setTimeout(function () {
          try { sessionStorage.setItem("ledgerpro:unlocked", "1"); } catch (e) {}
          if (typeof window.__lpReload === "function") window.__lpReload(0);
          else location.reload();
        }, 600);
      }
      return { ok: true, count: (merged.transactions || []).length, dropped: drop, copies: copies.length };
    }).catch(function (err) {
      if (!silent) toast("恢复失败：" + (err && err.message ? err.message : "网络异常"), 3600);
      return { ok: false, error: String(err && err.message || err) };
    });
  }

  /* 以云端为准：整本换成云端那份，本机多出来的记录清掉（误删后要“完全回到备份那天”用这个） */
  function restoreCloudWins(cfg, silent) {
    return fetchAllCopies(cfg).then(function (all) {
      var copies = ((all && all.copies) || []).slice();
      if (!copies.length) throw new Error("坚果云上还没有备份文件，请先备份一次");
      // 主文件优先，同条数时取最新的；条数不同则取最全的那份
      copies.sort(function (a, b) {
        if (b.count !== a.count) return b.count - a.count;
        return String(b.savedAt).localeCompare(String(a.savedAt));
      });
      var pick = copies[0];
      if (!pick.data || !Array.isArray(pick.data.accounts)) throw new Error("云端备份内容不完整，无法整本恢复");
      var local = readData();
      var backup = JSON.parse(JSON.stringify(pick.data));
      try { localStorage.setItem(BK_KEY, JSON.stringify(local)); } catch (e) {}
      // 云端记录一票通过：把这些 id 从删除清单里撤掉
      try {
        var ids = (backup.transactions || []).map(function (t) { return t && t.id; }).filter(Boolean);
        if (window.__lpTomb && window.__lpTomb.forget && ids.length) window.__lpTomb.forget(ids);
      } catch (e) { /* 忽略 */ }
      var applied = window.__lpApplyData ? window.__lpApplyData(backup) : false;
      if (!applied) {
        try { localStorage.setItem("ledgerpro:pending-restore-v1", JSON.stringify(backup)); } catch (e) { /* 忽略 */ }
        if (!writeData(backup)) throw new Error("本机存储空间不足，写入失败");
      } else if (((JSON.parse(localStorage.getItem(KEY) || "{}").transactions || []).length) !== (backup.transactions || []).length) {
        try { localStorage.setItem("ledgerpro:pending-restore-v1", JSON.stringify(backup)); } catch (e) { /* 忽略 */ }
      }
      if (!silent) toast("已用云端备份整本覆盖本机");
      if (!applied) {
        setTimeout(function () {
          try { sessionStorage.setItem("ledgerpro:unlocked", "1"); } catch (e) {}
          if (typeof window.__lpReload === "function") window.__lpReload(0);
          else location.reload();
        }, 600);
      }
      return { ok: true, count: (backup.transactions || []).length, savedAt: pick.savedAt, file: pick.name };
    }).catch(function (err) {
      if (!silent) toast("恢复失败：" + (err && err.message ? err.message : "网络异常"), 3600);
      return { ok: false, error: String(err && err.message || err) };
    });
  }

  /* ---------------- 面板 ---------------- */
  function ensureStyle() {
    if (document.getElementById("lp-nut-style")) return;
    var s = document.createElement("style");
    s.id = "lp-nut-style";
    s.textContent = [
      ".lp-nut-form{display:flex;flex-direction:column;gap:10px;font-size:13px;color:#334155;}",
      ".lp-nut-form label{display:flex;flex-direction:column;gap:4px;font-size:12px;color:#5b6b80;}",
      ".lp-nut-form input{height:34px;padding:0 10px;border:1px solid #dbe4f0;border-radius:8px;font-size:13px;color:#1c2432;background:#fff;}",
      ".lp-nut-form input:focus{outline:none;border-color:#2563eb;box-shadow:0 0 0 2px rgba(37,99,235,.12);}",
      ".lp-nut-tip{font-size:11px;line-height:1.8;color:#8a94a6;}",
      ".lp-nut-state{font-size:12px;color:#475569;line-height:1.7;}",
      ".lp-nut-auto{display:flex;align-items:center;gap:6px;font-size:12px;color:#475569;}"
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
      '    <div><div class="t">坚果云备份</div><div class="s">把整本账备份到坚果云，换机 / 重装后一键恢复</div></div>' +
      '    <button class="lp-modal-close">关闭</button>' +
      '  </div>' +
      '  <div class="lp-modal-body">' +
      '    <div class="lp-nut-form">' +
      '      <label>坚果云账号<input class="lp-nut-user" placeholder="注册邮箱，例如 name@qq.com" autocapitalize="off" autocorrect="off" /></label>' +
      '      <label>应用密码<input class="lp-nut-pass" type="password" placeholder="坚果云 → 账户信息 → 安全选项 → 添加应用密码" /></label>' +
      '      <label>备份文件<input class="lp-nut-file" placeholder="smart-ledger-backup.json" /></label>' +
      '      <div class="lp-nut-auto"><input type="checkbox" class="lp-nut-autochk" id="lp-nut-auto" /><label for="lp-nut-auto" style="flex-direction:row;align-items:center;display:inline-flex;gap:4px;font-size:12px;color:#475569">每天第一次打开时自动备份</label></div>' +
      '      <div class="lp-nut-state">未检测</div>' +
      '      <div class="lp-nut-tip">坚果云网页版 → 账户信息 → 安全选项 → 添加应用密码，拿到那串密码填到上面。<br/>备份文件只填文件名即可，会自动存到坚果云「我的坚果云」目录下。<br/>备份内容只存在你自己的坚果云里，不经过任何第三方。</div>' +
      '    </div>' +
      '  </div>' +
      '  <div class="lp-modal-foot">' +
      '    <span style="font-size:11px;color:#8a94a6" class="lp-nut-last"></span>' +
      '    <div style="display:flex;gap:8px">' +
      '      <button class="lp-btn ghost lp-nut-test">测试连接</button>' +
      '      <button class="lp-btn ghost lp-nut-restore">合并恢复</button>' +
      '      <button class="lp-btn ghost lp-nut-restore-all">以云端为准覆盖本机</button>' +
      '      <button class="lp-btn lp-nut-backup">立即备份</button>' +
      '    </div>' +
      '  </div>' +
      '</div>';
    document.body.appendChild(mask);

    var userEl = mask.querySelector(".lp-nut-user");
    var passEl = mask.querySelector(".lp-nut-pass");
    var fileEl = mask.querySelector(".lp-nut-file");
    var autoEl = mask.querySelector(".lp-nut-autochk");
    var stateEl = mask.querySelector(".lp-nut-state");
    var lastEl = mask.querySelector(".lp-nut-last");
    userEl.value = cfg.user || "";
    passEl.value = cfg.pass || "";
    fileEl.value = cfg.file || DEFAULT_FILE;
    autoEl.checked = !!cfg.auto;
    var last = localStorage.getItem(LAST_KEY);
    lastEl.textContent = last ? "上次备份 " + fmtTime(new Date(Number(last))) : "还没备份过";

    function save() {
      var c = {
        base: cfg.base || DEFAULT_BASE,
        user: String(userEl.value || "").trim(),
        pass: String(passEl.value || ""),
        file: String(fileEl.value || "").trim() || DEFAULT_FILE,
        auto: !!autoEl.checked
      };
      setCfg(c);
      cfg = c;
      return c;
    }
    [userEl, passEl, fileEl].forEach(function (el) { el.addEventListener("change", save); });
    autoEl.addEventListener("change", save);
    mask.querySelector(".lp-modal-close").addEventListener("click", function () { save(); mask.remove(); });

    mask.querySelector(".lp-nut-test").addEventListener("click", function () {
      var c = save();
      if (!hasAuth(c)) { stateEl.textContent = "账号和应用密码都要填"; return; }
      stateEl.textContent = "正在连接坚果云…";
      fetchAllCopies(c).then(function (all) {
        var copies = ((all && all.copies) || []).slice();
        var localN = (readData().transactions || []).length;
        if (!copies.length) { stateEl.textContent = "连接成功，云端还没有备份，可以点「立即备份」"; return; }
        copies.sort(function (a, b) { return b.count - a.count; });
        var best = copies[0];
        stateEl.textContent = "连接成功，云端最全的一份 " + best.count + " 笔流水（共 " + copies.length + " 份备份）" +
          (best.savedAt ? "，时间 " + fmtTime(new Date(best.savedAt)) : "") + "；本机 " + localN + " 笔" +
          (best.count > localN ? "，云端比本机多 " + (best.count - localN) + " 笔，可点「合并恢复」找回" : "");
      }).catch(function (err) {
        stateEl.textContent = "连接失败：" + (err && err.message ? err.message : "网络异常");
      });
    });

    mask.querySelector(".lp-nut-backup").addEventListener("click", function () {
      var c = save();
      if (!hasAuth(c)) { stateEl.textContent = "账号和应用密码都要填"; return; }
      stateEl.textContent = "正在上传…";
      backupNow(c, true).then(function (r) {
        if (r.ok) {
          stateEl.textContent = "已备份到坚果云（" + Math.round(r.size / 1024) + " KB）";
          lastEl.textContent = "上次备份 " + fmtTime(new Date());
        } else if (r.skipped) {
          stateEl.textContent = "已跳过：云端那份比本机多 " + (r.remoteCount - r.localCount) + " 笔流水。要找回请点「合并恢复」；确认要用本机覆盖云端，请点「以云端为准覆盖本机」后再备份。";
        } else {
          stateEl.textContent = "备份失败：" + (r.error || "网络异常");
        }
      });
    });

    mask.querySelector(".lp-nut-restore").addEventListener("click", function () {
      var c = save();
      if (!hasAuth(c)) { stateEl.textContent = "账号和应用密码都要填"; return; }
      stateEl.textContent = "正在下载并合并…";
      restoreMerge(c, true).then(function (r) {
        if (r.ok) {
          stateEl.textContent = "已合并恢复，当前 " + r.count + " 笔流水，正在刷新…";
        } else {
          stateEl.textContent = "恢复失败：" + (r.error || "网络异常");
        }
      });
    });

    mask.querySelector(".lp-nut-restore-all").addEventListener("click", function () {
      var c = save();
      if (!hasAuth(c)) { stateEl.textContent = "账号和应用密码都要填"; return; }
      var btn = mask.querySelector(".lp-nut-restore-all");
      if (!btn.dataset.armed) {
        btn.dataset.armed = "1";
        btn.textContent = "再点一次确认覆盖";
        stateEl.textContent = "「以云端为准」会把本机账本整本换成云端备份，本机多出来的记录会被清掉；覆盖前会自动在本机留一份快照。";
        setTimeout(function () {
          btn.dataset.armed = "";
          btn.textContent = "以云端为准覆盖本机";
        }, 5000);
        return;
      }
      btn.dataset.armed = "";
      btn.textContent = "以云端为准覆盖本机";
      stateEl.textContent = "正在下载云端备份…";
      restoreCloudWins(c, true).then(function (r) {
        if (r.ok) {
          stateEl.textContent = "已用云端备份整本覆盖（" + r.count + " 笔流水），正在刷新…";
        } else {
          stateEl.textContent = "恢复失败：" + (r.error || "网络异常");
        }
      });
    });
  }

  function autoBackup() {
    var cfg = getCfg();
    if (!cfg.auto || !hasAuth(cfg)) return;
    var last = Number(localStorage.getItem(LAST_KEY) || 0);
    var d = new Date(last || 0);
    var now = new Date();
    var sameDay = last && d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
    if (sameDay) return;
    backupNow(cfg, true).then(function (r) {
      if (r && r.ok) toast("已自动备份到坚果云");
      else if (r && r.skipped) toast("云端备份比本机多 " + (r.remoteCount - r.localCount) + " 条，已跳过自动备份；可在坚果云面板点「合并恢复」找回", 4200);
    });
  }

  
  
  setTimeout(autoBackup, 12000);

  window.ledgerProNutstore = { open: openPanel, backup: function () { return backupNow(getCfg(), false); }, restore: function () { return restoreMerge(getCfg(), false); }, restoreAll: function () { return restoreCloudWins(getCfg(), false); }, config: getCfg };
})();
