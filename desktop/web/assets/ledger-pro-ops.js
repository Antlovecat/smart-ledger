/* 流水管理 1.2.3：手机端流水操作列可用化 + 删除联动余额（原生流程）+ 今日操作撤销 */
(function () {
  if (window.__lpOpsReady) return;
  window.__lpOpsReady = true;

  var DATA_KEY = '__miaoda___global____:__app_pac_all_data_v1';
  var HIST_KEY = 'ledgerpro:undo-v1';
  var MAX_HIST = 12;
  var bootAt = Date.now();

  /* ---------------- 基础工具 ---------------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function all(sel, root) { return [].slice.call((root || document).querySelectorAll(sel)); }
  function vis(e) { return !!(e && (e.offsetWidth || e.offsetHeight || e.getClientRects().length)); }

  function readRaw() { try { return localStorage.getItem(DATA_KEY) || ''; } catch (e) { return ''; } }
  function readMetaRaw() { try { return localStorage.getItem('ledgerpro:sv-meta-v1') || ''; } catch (e) { return ''; } }
  function parse(raw) { try { return JSON.parse(raw || '{}'); } catch (e) { return null; } }
  function money(n) {
    var v = Number(n || 0);
    return (v < 0 ? '-' : '') + '¥' + (Math.round(Math.abs(v) * 100) / 100).toFixed(2);
  }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function hhmm(iso) {
    var d = iso ? new Date(iso) : new Date();
    return pad(d.getHours()) + ':' + pad(d.getMinutes());
  }
  function todayStr(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  /* ---------------- 读取应用自身的数据接口 ----------------
     应用把账户/流水状态放在 React 上下文里，同时对外暴露了
     addTransaction / deleteTransaction / importData 等原生方法。
     复用这些方法可以做到：余额自动重算、数据自动持久化、不触发隐私密码页。 */
  var ctxCache = null;
  var ctxAt = 0;
  function findCtx() {
    if (ctxCache && Date.now() - ctxAt < 1500) return ctxCache;
    var root = document.getElementById('root');
    if (!root) return null;
    var key = Object.keys(root).filter(function (k) { return k.indexOf('__reactContainer$') === 0; })[0];
    if (!key) return null;
    var stack = [root[key]], guard = 0, hit = null;
    while (stack.length && guard++ < 9000) {
      var f = stack.pop();
      if (!f) continue;
      var v = f.memoizedProps && f.memoizedProps.value;
      if (v && typeof v === 'object' && Array.isArray(v.accounts) && Array.isArray(v.transactions) &&
        typeof v.deleteTransaction === 'function' && typeof v.importData === 'function') { hit = v; break; }
      if (f.child) stack.push(f.child);
      if (f.sibling) stack.push(f.sibling);
    }
    if (hit) { ctxCache = hit; ctxAt = Date.now(); }
    return hit;
  }

  // 供同步模块复用：把整库交给应用自身导入，界面立刻刷新，不用整页重载（重载会闪白）
  window.__lpApplyData = function (obj) {
    if (!obj || typeof obj !== 'object') return false;
    try {
      var ctx = findCtx();
      if (ctx && typeof ctx.importData === 'function') {
        var r = ctx.importData(JSON.stringify(Object.assign({ version: 1 }, obj)));
        if (r && r.success) {
          // 已经落到账本里的流水不该再被墓碑挡住（撤销、对方补录都走这条路）
          try { window.__lpTomb.forget((obj.transactions || []).map(function (t) { return t && t.id; })); } catch (e) { /* 忽略 */ }
          return true;
        }
      }
    } catch (e) { /* 落到调用方兜底 */ }
    return false;
  };

  function toast(msg, kind) {
    var t = document.createElement('div');
    t.className = 'lp-ops-toast' + (kind === 'error' ? ' is-error' : '');
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(function () { t.classList.add('is-out'); }, 1700);
    setTimeout(function () { t.remove(); }, 2100);
  }

  /* ---------------- 撤销历史 ---------------- */
  /* 历史里存的是整库快照，条目一多就会变几 MB：这里加内存缓存 + 体积上限，
     并把落盘放到下一个事件循环，避免每次记账都被一次大写入卡住。 */
  var histCache = null;
  var HIST_MAX_CHARS = 1800000;
  function loadHist() {
    if (histCache) return histCache;
    try {
      var arr = JSON.parse(localStorage.getItem(HIST_KEY) || '[]');
      if (!Array.isArray(arr)) arr = [];
      var today = todayStr();
      histCache = arr.filter(function (x) { return x && typeof x.prev === 'string' && todayStr(new Date(x.at)) === today; });
    } catch (e) { histCache = []; }
    return histCache;
  }
  function saveHist(arr) {
    histCache = arr;
    var keep = [], used = 0;
    for (var i = 0; i < arr.length; i++) {
      var size = (arr[i].prev || '').length + (arr[i].meta || '').length;
      if (keep.length && used + size > HIST_MAX_CHARS) break;
      keep.push(arr[i]);
      used += size;
    }
    var raw = JSON.stringify(keep);
    setTimeout(function () {
      try { localStorage.setItem(HIST_KEY, raw); } catch (e) {
        try { localStorage.setItem(HIST_KEY, JSON.stringify(keep.slice(0, 1))); } catch (e2) { }
      }
    }, 0);
  }
  function pushHist(prev, next, metaRaw) {
    if (!prev || prev === next) return;
    // 启动阶段应用会先用默认数据回写一次，这种「从空到有」的写入不算用户操作
    if (Date.now() - bootAt < 5000) return;
    var a = parse(prev), b = parse(next);
    if (!a || !b) return;
    if (!(a.accounts || []).length && (b.accounts || []).length) return;
    var label = describe(a, b);
    if (!label) return;
    var arr = loadHist();
    arr.unshift({ id: 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), at: new Date().toISOString(), label: label, prev: prev, meta: metaRaw || null });
    if (arr.length > MAX_HIST) arr = arr.slice(0, MAX_HIST);
    saveHist(arr);
    renderPill();
  }

  function describe(a, b) {
    var at = a.transactions || [], bt = b.transactions || [];
    var aa = a.accounts || [], ba = b.accounts || [];
    function wpList(x) { var e = x.appSettings && x.appSettings.lpExt; return e && e.wealth && Array.isArray(e.wealth.items) ? e.wealth.items : []; }
    var aMap = {}, bMap = {};
    at.forEach(function (t) { aMap[t.id] = t; });
    bt.forEach(function (t) { bMap[t.id] = t; });
    var removed = at.filter(function (t) { return !bMap[t.id]; });
    var added = bt.filter(function (t) { return !aMap[t.id]; });
    var aAcc0 = {}, bAcc0 = {};
    aa.forEach(function (x) { aAcc0[x.id] = x; });
    ba.forEach(function (x) { bAcc0[x.id] = x; });
    var accDel0 = aa.filter(function (x) { return !bAcc0[x.id]; });
    var accAdd0 = ba.filter(function (x) { return !aAcc0[x.id]; });
    // 删账户会连带删掉它的流水，优先按账户维度描述
    if (accDel0.length === 1) {
      var gone = accDel0[0];
      var own = removed.filter(function (t) { return t.accountId === gone.id; }).length;
      return '删除账户「' + gone.name + '」' + (own ? '（含 ' + own + ' 笔流水）' : '');
    }
    if (accAdd0.length === 1) return '新增账户「' + accAdd0[0].name + '」';
    if (removed.length === 1 && added.length === 0) {
      var t = removed[0];
      var who = t.merchant || t.item || t.category || '一笔流水';
      return '删除流水「' + who + ' ' + money(t.amount) + '」';
    }
    if (removed.length > 1 && added.length === 0) return '删除 ' + removed.length + ' 笔流水';
    if (added.length === 1 && removed.length === 0) {
      var t2 = added[0];
      return '新增流水「' + (t2.merchant || t2.item || t2.category || '一笔') + ' ' + money(t2.amount) + '」';
    }
    if (added.length > 1 && removed.length === 0) return '新增 ' + added.length + ' 笔流水';
    var aAcc = {}, bAcc = {};
    aa.forEach(function (x) { aAcc[x.id] = x; });
    ba.forEach(function (x) { bAcc[x.id] = x; });
    var accDel = aa.filter(function (x) { return !bAcc[x.id]; });
    var accAdd = ba.filter(function (x) { return !aAcc[x.id]; });
    if (accDel.length === 1 && accAdd.length === 0) return '删除账户「' + accDel[0].name + '」';
    if (accAdd.length === 1 && accDel.length === 0) return '新增账户「' + accAdd[0].name + '」';
    // 银行理财清单存放在 appSettings.lpExt.wealth，单独识别，避免被笼统标成「修改设置」
    var awp = wpList(a), bwp = wpList(b);
    if (JSON.stringify(awp) !== JSON.stringify(bwp)) {
      var aW = {}, bW = {};
      awp.forEach(function (p) { aW[p.id] = p; });
      bwp.forEach(function (p) { bW[p.id] = p; });
      var wAdded = bwp.filter(function (p) { return !aW[p.id]; });
      var wRemoved = awp.filter(function (p) { return !bW[p.id]; });
      if (wAdded.length === 1) return '新增银行理财「' + (wAdded[0].name || '未命名') + '」';
      if (wRemoved.length === 1) return '删除银行理财「' + (wRemoved[0].name || '未命名') + '」';
      if (wAdded.length) return '新增 ' + wAdded.length + ' 项银行理财';
      if (wRemoved.length) return '删除 ' + wRemoved.length + ' 项银行理财';
      return '修改银行理财';
    }
    if (accDel.length === 0 && accAdd.length === 0) {
      var changed = ba.filter(function (x) {
        var o = aAcc[x.id];
        return o && (o.archived !== x.archived || o.sortIndex !== x.sortIndex || o.name !== x.name);
      });
      if (changed.length) {
        var one = changed[0], old = aAcc[one.id];
        if (old.archived !== one.archived) return (one.archived ? '归档账户「' : '恢复账户「') + one.name + '」';
        if (old.sortIndex !== one.sortIndex) return '调整账户排序';
        return '修改账户「' + one.name + '」';
      }
      if (JSON.stringify(a.appSettings) !== JSON.stringify(b.appSettings)) return '修改设置';
      if (JSON.stringify(a.categories) !== JSON.stringify(b.categories)) return '修改分类';
    }
    if (removed.length || added.length) return '修改流水';
    return '';
  }

  /* 拦截应用写库，记录写之前的整库快照 */
  var suppress = 0, burst = null, pendingMeta = null;
  function markWrite() {
    if (suppress) return;
    if (!burst) burst = { prev: readRaw(), meta: pendingMeta != null ? pendingMeta : readMetaRaw(), timer: null };
    pendingMeta = null;
    if (burst.timer) clearTimeout(burst.timer);
    burst.timer = setTimeout(flushWrite, 900);
  }
  function flushWrite() {
    if (!burst) return;
    var prev = burst.prev, meta = burst.meta;
    burst = null;
    // 快照对比要 parse 整库，放到空闲时段做，别卡住用户的下一步操作
    var run = function () {
      var next = readRaw();
      // 记录“被删掉”的流水 id：同步合并按 id 取并集，不记删除的话，
      // 一端删掉的流水下次同步会被另一端的旧数据并回来（4.9 元那笔就是这么复活的）
      try {
        var a = parse(prev), b = parse(next);
        if (a && b && Array.isArray(a.transactions) && Array.isArray(b.transactions)) {
          var alive = {}, before = {};
          b.transactions.forEach(function (t) { if (t && t.id) alive[t.id] = 1; });
          a.transactions.forEach(function (t) { if (t && t.id) before[t.id] = 1; });
          var gone = [];
          a.transactions.forEach(function (t) { if (t && t.id && !alive[t.id]) gone.push(t.id); });
          if (gone.length) tombAdd(gone);
          // 撤销删除会把流水加回来，这时要撤掉墓碑，否则下次同步又把它当“已删”剔掉
          var back = [];
          b.transactions.forEach(function (t) { if (t && t.id && !before[t.id]) back.push(t.id); });
          if (back.length) window.__lpTomb.forget(back);
        }
      } catch (e) { /* 忽略 */ }
      pushHist(prev, next, meta);
    };
    if (window.requestIdleCallback) window.requestIdleCallback(run, { timeout: 1200 });
    else setTimeout(run, 0);
  }
  (function patchStorage() {
    var proto = Storage.prototype;
    var origSet = proto.setItem, origRemove = proto.removeItem;
    proto.setItem = function (k) {
      if (k === DATA_KEY) { markWrite(); }
      return origSet.apply(this, arguments);
    };
    proto.removeItem = function (k) {
      if (k === DATA_KEY) { markWrite(); }
      return origRemove.apply(this, arguments);
    };
  })();

  /* ---------------- 删除墓碑 ----------------
     同步合并是“按 id 取并集 + updatedAt 新的胜”，删除从来不参与合并；
     而两端删的往往不是同一个 id（同一笔被记了两次、id 不同），
     结果就是“今天删掉、明天同步又回来”，永远清不干净。
     这里把删掉的 id 记下来，合并前统一过滤，删除才真正生效。 */
  var TOMB_KEY = 'ledgerpro:deleted-tx-v1';
  function tombLoad() {
    try {
      var o = JSON.parse(localStorage.getItem(TOMB_KEY) || '{}');
      return o && typeof o === 'object' ? o : {};
    } catch (e) { return {}; }
  }
  function tombSave(o) { try { localStorage.setItem(TOMB_KEY, JSON.stringify(o)); } catch (e) { /* 忽略 */ } }
  function tombAdd(ids) {
    if (!ids || !ids.length) return;
    var o = tombLoad(), t = Date.now();
    ids.forEach(function (id) { if (id) o[id] = t; });
    var keys = Object.keys(o);
    if (keys.length > 600) {
      keys.sort(function (x, y) { return (o[x] || 0) - (o[y] || 0); });
      keys.slice(0, keys.length - 600).forEach(function (k) { delete o[k]; });
    }
    tombSave(o);
  }
  window.__lpTomb = {
    add: tombAdd,
    load: tombLoad,
    count: function () { return Object.keys(tombLoad()).length; },
    // 记录又回到账本里（撤销删除、或对方补录），就用不着一票否决了
    forget: function (ids) {
      if (!ids || !ids.length) return;
      var o = tombLoad(), hit = 0;
      ids.forEach(function (id) { if (id && o[id] !== undefined) { delete o[id]; hit++; } });
      if (hit) tombSave(o);
    },
    clear: function () { try { localStorage.removeItem(TOMB_KEY); } catch (e) { /* 忽略 */ } },
    // 合并前调用：把已删除的流水从列表里剔掉，并返回剔掉了几条
    filter: function (list) {
      var o = tombLoad(), drop = 0, out = [];
      (list || []).forEach(function (t) {
        if (t && t.id && o[t.id]) { drop++; return; }
        out.push(t);
      });
      return { list: out, dropped: drop };
    }
  };

  function applyUndo(entry) {
    var ctx = findCtx();
    if (!ctx) { toast('数据尚未就绪，请稍后再试', 'error'); return; }
    var snap = parse(entry.prev);
    if (!snap || !Array.isArray(snap.accounts)) { toast('这条记录缺少完整数据，无法撤销', 'error'); return; }
    if (!snap.accounts.length && (ctx.accounts || []).length) { toast('这条记录不是有效操作，已忽略', 'error'); return; }
    suppress++;
    var ok = false;
    try {
      // importData 只认带 version 字段的导出结构，缺 version 会被当成空数据
      var payload = JSON.stringify(Object.assign({ version: 1 }, snap));
      var r = ctx.importData(payload);
      ok = !!(r && r.success);
    } catch (e) { ok = false; }
    setTimeout(function () { suppress--; }, 1200);
    if (!ok) { toast('撤销失败，数据可能已变化', 'error'); return; }
    // 撤销可能把删掉的流水加回来，同步过滤前要先撤掉它的墓碑，否则下次同步又被当成“已删”剔掉
    try {
      window.__lpTomb.forget((snap.transactions || []).map(function (t) { return t && t.id; }));
    } catch (e) { /* 忽略 */ }
    // 储值卡元数据单独存放，一并还原
    if (entry.meta != null) {
      try { localStorage.setItem('ledgerpro:sv-meta-v1', entry.meta); } catch (e) { }
    }
    // 其它侧车（银行理财等）在主库还原后回灌本机缓存并重绘；把快照内容一并传入
    try { (window.__lpRestoreHooks || []).forEach(function (fn) { try { fn(snap); } catch (e) { } }); } catch (e) { }
    var arr = loadHist();
    var idx = -1;
    for (var i = 0; i < arr.length; i++) if (arr[i].id === entry.id) { idx = i; break; }
    if (idx >= 0) arr = arr.slice(idx + 1); else arr = [];
    saveHist(arr);
    renderPill();
    closeSheet();
    toast('已撤销：' + entry.label);
  }

  /* ---------------- 通用二次确认弹窗 ---------------- */
  function confirmDialog(opt) {
    return new Promise(function (resolve) {
      var mask = document.createElement('div');
      mask.className = 'lp-cf-mask';
      mask.innerHTML = '<div class="lp-cf-card" role="dialog">' +
        '<div class="lp-cf-t">' + escapeHtml(opt.title || '确认操作') + '</div>' +
        '<div class="lp-cf-d">' + (opt.html || escapeHtml(opt.desc || '')) + '</div>' +
        '<div class="lp-cf-b"><button type="button" data-r="0">取消</button>' +
        '<button type="button" class="ok' + (opt.danger ? ' danger' : '') + '" data-r="1">' + escapeHtml(opt.okText || '确认') + '</button></div></div>';
      document.body.appendChild(mask);
      function done(v) { mask.remove(); resolve(v); }
      mask.addEventListener('click', function (e) {
        if (e.target === mask) return done(false);
        var b = e.target.closest('button');
        if (!b) return;
        done(b.getAttribute('data-r') === '1');
      });
    });
  }

  function txOf(id) {
    var ctx = findCtx();
    if (!ctx) return null;
    return (ctx.transactions || []).filter(function (t) { return t.id === id; })[0] || null;
  }
  function accountName(id) {
    var ctx = findCtx();
    var a = ctx && (ctx.accounts || []).filter(function (x) { return x.id === id; })[0];
    return a ? a.name : '';
  }

  var pendingDel = false;
  function onDeleteClick(e) {
    var btn = e.target && e.target.closest && e.target.closest('.lp-tx-table button[aria-label="删除"]');
    if (!btn) return;
    e.preventDefault();
    e.stopPropagation();
    if (pendingDel) return;
    var tr = btn.closest('tr');
    var fk = tr && Object.keys(tr).filter(function (k) { return k.indexOf('__reactFiber$') === 0; })[0];
    var id = fk ? tr[fk].key : null;
    if (!id) return;
    var tx = txOf(id);
    if (!tx) { toast('未找到这笔流水，请刷新后再试', 'error'); return; }
    pendingDel = true;
    var who = tx.merchant || tx.item || tx.category || '这笔流水';
    var acc = accountName(tx.accountId);
    var isTransfer = tx.transferId && (tx.type === 'transfer_in' || tx.type === 'transfer_out');
    confirmDialog({
      title: '删除这笔流水？',
      desc: (tx.type === 'income' ? '收入' : tx.type === 'expense' ? '支出' : '转账') + ' · ' + who + ' · ' + money(tx.amount) +
        (acc ? '\n账户：' + acc : '') + '\n日期：' + tx.date +
        (isTransfer ? '\n这是转账记录，关联的另一笔也会一起删除。' : '') +
        '\n删除后账户余额会同步还原，可在右下角「撤销」里恢复。',
      danger: true,
      okText: '确认删除'
    }).then(function (ok) {
      pendingDel = false;
      if (!ok) return;
      var ctx = findCtx();
      if (!ctx) { toast('数据尚未就绪', 'error'); return; }
      try { ctx.deleteTransaction(id); toast('已删除，可在右下角撤销'); }
      catch (err) { toast('删除失败：' + (err && err.message || err), 'error'); }
    });
  }

  /* ---------------- 手机端流水表适配 ---------------- */
  var CSS = [
    '.lp-ops-toast{position:fixed;left:50%;bottom:96px;transform:translateX(-50%);z-index:9997;max-width:calc(100vw - 40px);padding:9px 14px;border-radius:10px;background:rgba(15,23,42,.92);color:#fff;font-size:13px;line-height:18px;box-shadow:0 8px 24px rgba(15,23,42,.25);opacity:1;transition:opacity .3s,transform .3s;}',
    '.lp-ops-toast.is-error{background:rgba(190,18,60,.95);}',
    '.lp-ops-toast.is-out{opacity:0;transform:translateX(-50%) translateY(6px);}',
    '@media(min-width:769px){.lp-ops-toast{bottom:32px;}}',
    '.lp-undo-pill{position:fixed;right:14px;bottom:96px;z-index:9990;display:none;align-items:center;gap:6px;padding:8px 12px;border-radius:999px;border:1px solid rgba(13,148,136,.28);background:rgba(255,255,255,.98);color:#0f766e;font-size:12px;font-weight:600;box-shadow:0 8px 22px rgba(15,23,42,.16);cursor:pointer;}',
    '.lp-undo-pill.show{display:inline-flex;}',
    '.lp-undo-pill:active{transform:scale(.97);}',
    '.lp-undo-pill i{font-style:normal;font-size:13px;}',
    '.lp-undo-pill span{max-width:132px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:500;color:#334155;}',
    '.lp-undo-pill b{display:none;position:absolute;top:-6px;right:-6px;min-width:17px;height:17px;padding:0 4px;border-radius:9px;background:#0d9488;color:#fff;font-size:10px;font-weight:700;line-height:17px;text-align:center;font-variant-numeric:tabular-nums;}',
    '@media(min-width:769px){.lp-undo-pill{bottom:24px;right:24px;left:auto;}}',
    /* 手机端：撤销改成右侧中部的圆形悬浮气泡，不再和右下角的同步/加号抢位置 */
    '@media(max-width:768px){',
    '.lp-undo-pill{top:38%;bottom:auto;right:10px;width:44px;height:44px;padding:0;border-radius:50%;justify-content:center;opacity:.92;}',
    '.lp-undo-pill span{display:none;}',
    '.lp-undo-pill i{font-size:17px;}',
    '.lp-undo-pill b{display:block;}',
    '}',
    '.lp-undo-mask{position:fixed;inset:0;z-index:9995;background:rgba(15,23,42,.38);display:flex;align-items:flex-end;justify-content:center;}',
    '@media(min-width:769px){.lp-undo-mask{align-items:center;}}',
    '.lp-undo-sheet{width:100%;max-width:440px;max-height:74vh;overflow:auto;background:#fff;border-radius:18px 18px 0 0;padding:16px 16px 20px;box-shadow:0 -10px 40px rgba(15,23,42,.2);}',
    '@media(min-width:769px){.lp-undo-sheet{border-radius:16px;}}',
    '.lp-undo-sheet h3{margin:0 0 2px;font-size:16px;font-weight:700;color:#0f172a;}',
    '.lp-undo-sheet .lp-undo-sub{font-size:12px;color:#64748b;margin-bottom:12px;}',
    '.lp-undo-row{display:flex;align-items:center;gap:10px;padding:11px 12px;border:1px solid #e2e8f0;border-radius:12px;margin-bottom:8px;}',
    '.lp-undo-row .t{font-size:12px;color:#94a3b8;font-variant-numeric:tabular-nums;}',
    '.lp-undo-row .l{flex:1;font-size:13px;color:#0f172a;line-height:18px;}',
    '.lp-undo-row button{border:1px solid #99f6e4;background:#f0fdfa;color:#0f766e;border-radius:8px;padding:5px 10px;font-size:12px;font-weight:600;}',
    '.lp-undo-empty{padding:26px 0;text-align:center;color:#94a3b8;font-size:13px;}',
    '.lp-undo-foot{display:flex;justify-content:space-between;align-items:center;margin-top:6px;}',
    '.lp-undo-foot button{border:0;background:transparent;color:#64748b;font-size:12px;padding:6px;}',
    '.lp-undo-foot .close{color:#0f766e;font-weight:600;}',
    '.lp-dock-toggle{display:none;align-items:center;justify-content:center;width:38px;height:38px;border-radius:50%;border:1px solid #dde6f4;background:rgba(255,255,255,.96);color:#33507a;font-size:18px;line-height:1;box-shadow:0 4px 14px rgba(23,43,77,.16);cursor:pointer;}',
    '.lp-dock.lp-dock-min .lp-dock-btn{display:none!important;}',
    '.lp-dock.lp-dock-min .lp-dock-toggle{display:flex;}',
    '@media(max-width:768px){',
    '.lp-dock-toggle{display:flex;}',
    '}',
    'body.lp-acct-edit .lp-dock{display:none!important;}',
    'body.lp-acct-edit .lp-original-action{display:inline-flex!important;}',
    'body.lp-acct-edit .lp-account-card .lp-acct-actions{flex-wrap:wrap!important;gap:6px!important;justify-content:flex-start!important;}',
    'body.lp-acct-edit .lp-account-card .lp-acct-actions button{height:28px!important;font-size:12px!important;padding:0 9px!important;width:auto!important;}',
    '.lp-cf-mask{position:fixed;inset:0;z-index:100000;background:rgba(15,23,42,.42);display:flex;align-items:center;justify-content:center;padding:22px;}',
    '.lp-cf-card{width:100%;max-width:360px;background:#fff;border-radius:16px;padding:18px 18px 14px;box-shadow:0 18px 50px rgba(15,23,42,.28);}',
    '.lp-cf-t{font-size:16px;font-weight:700;color:#0f172a;margin-bottom:8px;}',
    '.lp-cf-d{font-size:13px;line-height:20px;color:#475569;white-space:pre-line;}',
    '.lp-cf-b{display:flex;justify-content:flex-end;gap:8px;margin-top:16px;}',
    '.lp-cf-b button{height:36px;padding:0 16px;border-radius:9px;border:1px solid #e2e8f0;background:#fff;color:#334155;font-size:13px;font-weight:600;}',
    '.lp-cf-b button.ok{background:#0d9488;border-color:#0d9488;color:#fff;}',
    '.lp-cf-b button.ok.danger{background:#dc2626;border-color:#dc2626;}',
    /* 手机端流水表：只保留 日期 / 摘要 / 金额 / 操作，让删除按钮回到屏幕内 */
    '@media(max-width:768px){',
    '.lp-tx-table{width:100%!important;table-layout:fixed;}',
    '.lp-tx-table th:nth-child(3),.lp-tx-table td:nth-child(3),',
    '.lp-tx-table th:nth-child(5),.lp-tx-table td:nth-child(5),',
    '.lp-tx-table th:nth-child(6),.lp-tx-table td:nth-child(6),',
    '.lp-tx-table th:nth-child(7),.lp-tx-table td:nth-child(7){display:none!important;}',
    '.lp-tx-table th,.lp-tx-table td{padding:9px 6px!important;font-size:12px;}',
    '.lp-tx-table th:nth-child(1),.lp-tx-table td:nth-child(1){width:50px;}',
    '.lp-tx-table th:nth-child(4),.lp-tx-table td:nth-child(4){width:84px;text-align:right;}',
    '.lp-tx-table th:nth-child(8),.lp-tx-table td:nth-child(8){display:table-cell!important;width:78px;text-align:right;}',
    '.lp-tx-table td:nth-child(8) button{display:inline-flex!important;}',
    '.lp-tx-table td:nth-child(8) .flex{gap:2px;justify-content:flex-end;}',
    '.lp-tx-table td:nth-child(8) button{width:32px!important;height:32px!important;}',
    '.lp-tx-table td div.truncate{max-width:100%!important;}',
    'body[data-lp-tx="1"] .lp-dock{display:none!important;}',
    /* 流水页原来是连同步球一起隐藏，手机上等于把唯一的同步入口藏了；
       现在只收工具坞，同步球保留，并往上挪一点避开表格最后一行的删除按钮 */
    'body[data-lp-tx="1"] #lpSyncFab{display:flex!important;bottom:calc(150px + env(safe-area-inset-bottom))!important;}',
    '}'
  ].join('\n');

  function ensureCss() {
    if (document.getElementById('lp-ops-style')) return;
    var s = document.createElement('style');
    s.id = 'lp-ops-style';
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  function isTxPage() { return /^\/transactions/.test(location.pathname); }

  function decorateTable() {
    document.body.setAttribute('data-lp-tx', isTxPage() ? '1' : '0');
    if (!isTxPage()) return;
    var t = $('table');
    if (!t) return;
    var ths = all('th', t).map(function (x) { return (x.textContent || '').trim(); });
    if (ths.indexOf('摘要') < 0 || ths.indexOf('操作') < 0) return;
    if (!t.classList.contains('lp-tx-table')) t.classList.add('lp-tx-table');
    // 给删除按钮补一个可读标签，方便误触时确认
    all('button[aria-label="删除"]', t).forEach(function (b) {
      if (!b.title) b.title = '删除这笔流水';
    });
  }

  /* 原生删除确认弹窗里补一句「可撤销」提示 */
  function decorateConfirm() {
    var dlgs = all('[role="dialog"]');
    dlgs.forEach(function (d) {
      if (d.dataset.lpOpsTip) return;
      if (!/确认删除/.test(d.textContent || '')) return;
      if (!/不可撤销/.test(d.textContent || '')) return;
      d.dataset.lpOpsTip = '1';
      var p = all('p', d).filter(function (x) { return /不可撤销/.test(x.textContent || ''); })[0];
      if (!p) return;
      var tip = document.createElement('p');
      tip.className = 'text-sm text-primary';
      tip.textContent = '删除后可在右下角「撤销」里恢复到删除前，余额会自动还原。';
      p.insertAdjacentElement('afterend', tip);
    });
  }

  /* ---------------- 撤销入口 ---------------- */
  var pill = null, sheetWrap = null;

  function ensurePill() {
    if (!pill) {
      pill = document.createElement('button');
      pill.className = 'lp-undo-pill';
      pill.type = 'button';
      pill.title = '查看可撤销的步骤';
      pill.innerHTML = '<i>↩</i><span>撤销</span><b>0</b>';
      pill.addEventListener('click', openSheet);
      document.body.appendChild(pill);
    }
    return pill;
  }

  /* 锁屏/进入页（还没输密码进来）时不显示撤销气泡，免得在登录页右下角露出来 */
  function onEntryPage() {
    try {
      var nodes = document.querySelectorAll('#app-lock-password, input[placeholder="请输入登录密码"]');
      for (var i = 0; i < nodes.length; i++) {
        var el = nodes[i];
        if (el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden') return true;
      }
      var root = document.getElementById('root');
      if (root && !root.children.length) return true;
    } catch (e) { }
    return false;
  }

  function renderPill() {
    var arr = loadHist();
    var el = ensurePill();
    if (!arr.length || onEntryPage()) { el.classList.remove('show'); return; }
    el.classList.add('show');
    $('span', el).textContent = arr[0].label;
    var badge = el.querySelector('b');
    if (badge) badge.textContent = arr.length > 9 ? '9+' : String(arr.length);
    placePill(el);
    // 同步球可能晚一点才注入，稍后再校正两次，避免一开始还是叠在一起
    setTimeout(function () { if (el.classList.contains('show')) placePill(el); }, 400);
    setTimeout(function () { if (el.classList.contains('show')) placePill(el); }, 1400);
  }

  /* 手机端已经固定在右侧中部，不需要再跟着同步球挪位置；桌面端保持贴左下角 */
  function placePill(el) {
    try {
      if (window.innerWidth <= 768) { el.style.bottom = ''; el.style.right = ''; return; }
      var fab = document.getElementById('lpSyncFab');
      var vh = window.innerHeight || document.documentElement.clientHeight;
      if (fab) {
        var r = fab.getBoundingClientRect();
        var shown = r.width > 0 && r.height > 0 && getComputedStyle(fab).display !== 'none';
        if (shown) {
          el.style.bottom = Math.max(96, Math.round(vh - r.top) + 12) + 'px';
          el.style.right = '14px';
          return;
        }
      }
      el.style.bottom = '';
      el.style.right = '';
    } catch (e) { }
  }
  window.addEventListener('resize', function () { if (pill && pill.classList.contains('show')) placePill(pill); });

  function closeSheet() {
    if (sheetWrap) { sheetWrap.remove(); sheetWrap = null; }
  }

  function openSheet() {
    closeSheet();
    var arr = loadHist();
    var wrap = document.createElement('div');
    wrap.className = 'lp-undo-mask';
    var rows = arr.map(function (x) {
      return '<div class="lp-undo-row" data-id="' + x.id + '"><span class="t">' + hhmm(x.at) + '</span>' +
        '<span class="l">' + escapeHtml(x.label) + '</span><button type="button">撤销</button></div>';
    }).join('');
    wrap.innerHTML = '<div class="lp-undo-sheet"><h3>撤销今日操作</h3>' +
      '<div class="lp-undo-sub">默认记录今天的改动，撤销后余额与账户金额自动还原</div>' +
      (rows || '<div class="lp-undo-empty">今天还没有可撤销的操作</div>') +
      '<div class="lp-undo-foot"><button type="button" data-act="clear">清空记录</button><button type="button" class="close" data-act="close">关闭</button></div></div>';
    document.body.appendChild(wrap);
    sheetWrap = wrap;
    wrap.addEventListener('click', function (e) {
      if (e.target === wrap) return closeSheet();
      var btn = e.target.closest('button');
      if (!btn) return;
      var act = btn.getAttribute('data-act');
      if (act === 'close') return closeSheet();
      if (act === 'clear') { saveHist([]); renderPill(); return closeSheet(); }
      var row = btn.closest('.lp-undo-row');
      if (!row) return;
      var id = row.getAttribute('data-id');
      var hit = loadHist().filter(function (x) { return x.id === id; })[0];
      if (hit) applyUndo(hit);
    });
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; });
  }

  /* ---------------- 主循环 ---------------- */
  /* 右上工具坞在手机端收成一枚圆钮，避免压住流水/账户卡片 */
  function ensureDock() {
    var dock = document.querySelector('.lp-dock');
    if (!dock || dock.querySelector('.lp-dock-toggle')) return;
    var t = document.createElement('button');
    t.type = 'button';
    t.className = 'lp-dock-toggle';
    t.title = '更多工具';
    t.textContent = '⋯';
    t.addEventListener('click', function (e) {
      e.stopPropagation();
      dock.classList.toggle('lp-dock-min');
      dock.dataset.lpManual = dock.classList.contains('lp-dock-min') ? 'min' : 'open';
    });
    dock.appendChild(t);
    if (window.innerWidth <= 768) dock.classList.add('lp-dock-min');
  }

  /* 电脑端流水页：工具坞会压住表格右侧的删除图标，进页面自动收成「⋯」，用户手动展开后不再强制收起 */
  function autoMinDock() {
    var dock = document.querySelector('.lp-dock');
    if (!dock) return;
    var onTx = /^\/transactions/.test(location.pathname);
    var wide = window.innerWidth > 768;
    if (wide && onTx && dock.dataset.lpManual !== 'open') {
      if (!dock.classList.contains('lp-dock-min')) { dock.classList.add('lp-dock-min'); dock.dataset.lpAuto = '1'; }
    } else if (dock.dataset.lpAuto === '1') {
      dock.classList.remove('lp-dock-min');
      delete dock.dataset.lpAuto;
      if (!onTx || !wide) delete dock.dataset.lpManual;
    }
  }

  function tick() {
    ensureCss();
    ensureDock();
    autoMinDock();
    decorateTable();
    decorateConfirm();
    if (!pill) ensurePill();
    else if (!pill.isConnected) { pill = null; ensurePill(); renderPill(); }
    // 进入页（锁屏/登录）不管历史里有没有记录都不显示撤销气泡
    if (pill && pill.isConnected && onEntryPage()) { pill.classList.remove('show'); return; }
    // 页面重载（同步后会整体刷新）会让按钮丢掉 show，历史其实还在，这里补回来
    if (pill && pill.isConnected && !pill.classList.contains('show') && loadHist().length) renderPill();
  }

  setInterval(tick, 700);
  setTimeout(tick, 400);
  window.addEventListener('popstate', function () { setTimeout(tick, 260); });
  document.addEventListener('click', onDeleteClick, true);

  /* 桌面端：Ctrl/⌘ + Z 撤销最近一步（输入框内不拦截） */
  document.addEventListener('keydown', function (e) {
    if (!(e.ctrlKey || e.metaKey) || String(e.key).toLowerCase() !== 'z') return;
    var el = e.target;
    if (el && el.closest && el.closest('input,textarea,select,[contenteditable="true"]')) return;
    var arr = loadHist();
    if (!arr.length) return;
    e.preventDefault();
    applyUndo(arr[0]);
  }, true);

  /* 供其它侧车复用 */
  window.__lpOps = {
    ctx: findCtx, toast: toast, money: money, confirm: confirmDialog, esc: escapeHtml,
    beforeChange: function () { pendingMeta = readMetaRaw(); }
  };
})();
