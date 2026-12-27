/* 投资管理增强：贵金属持仓、期货持仓、存款利率嵌入定期卡片、KPI 合并
 * 数据全部保存在本机 localStorage，不改动主程序账本结构。
 */
(function () {
  'use strict';

  var K_APP = '__miaoda___global____:__app_pac_all_data_v1';
  var K_METAL = 'ledgerpro:metal-positions-v1';
  var K_FUT = 'ledgerpro:futures-positions-v1';
  var K_RATE = 'ledgerpro:dep-rate-filter-v1';
  var K_RATE_OPEN = 'ledgerpro:dep-rate-open';

  var R = window.LedgerRates || { RATES: [], CD_RATES: [], TERMS: [], CD_TERMS: [], TYPES: [] };
  var MKT = window.LedgerMarket;

  var FUT_PRODUCTS = [
    { key: 'AU', name: '沪金主连', unit: '元/克', mult: 1000 },
    { key: 'AG', name: '沪银主连', unit: '元/千克', mult: 15 },
    { key: 'RB', name: '螺纹钢主连', unit: '元/吨', mult: 10 },
    { key: 'SC', name: '原油主连', unit: '元/桶', mult: 1000 },
    { key: 'CU', name: '沪铜主连', unit: '元/吨', mult: 5 },
    { key: 'M', name: '豆粕主连', unit: '元/吨', mult: 10 },
    { key: 'IF', name: '沪深300主连', unit: '点', mult: 300 }
  ];

  function $(s, root) { return (root || document).querySelector(s); }
  function $$(s, root) { return Array.prototype.slice.call((root || document).querySelectorAll(s)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function num(v, d) { var n = Number(v); return isFinite(n) ? n : (d || 0); }
  function fmt(n, d) {
    var v = num(n);
    return v.toLocaleString('zh-CN', { minimumFractionDigits: d == null ? 2 : d, maximumFractionDigits: d == null ? 2 : d });
  }
  function today() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function toast(msg) {
    var t = $('.lp-plus-toast');
    if (!t) {
      t = document.createElement('div');
      t.className = 'lp-plus-toast';
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(t._tm);
    t._tm = setTimeout(function () { t.classList.remove('show'); }, 2400);
  }
  function readJson(key, def) {
    try {
      var v = JSON.parse(localStorage.getItem(key) || 'null');
      return v == null ? def : v;
    } catch (e) { return def; }
  }
  function writeJson(key, v) {
    try { localStorage.setItem(key, JSON.stringify(v)); return true; } catch (e) { return false; }
  }

  // ---------- 数据 ----------
  function readApp() {
    try { return JSON.parse(localStorage.getItem(K_APP) || '{}') || {}; } catch (e) { return {}; }
  }
  /* 定期存款按持有天数摊息：总利息 × 已持有天数 ÷（起息日→到期日 总天数），到期后取全额 */
  function depositAccrued(dp) {
    var ex = num(dp && dp.expectedInterest), pi = num(dp && dp.principal);
    if (!dp || !dp.startDate || !dp.maturityDate) return ex;
    var a = new Date(dp.startDate + 'T00:00:00'), b = new Date(dp.maturityDate + 'T00:00:00'), n = new Date();
    if (isNaN(a.getTime()) || isNaN(b.getTime())) return ex;
    n.setHours(0, 0, 0, 0);
    var t = Math.round((b - a) / 864e5);
    if (!(t > 0)) return ex;
    var h = Math.max(0, Math.round((n - a) / 864e5));
    return ex * Math.min(h, t) / t;
  }
  function basePortfolio() {
    var d = readApp();
    var value = 0, cost = 0;
    (d.investments || []).forEach(function (i) {
      if (i.type === 'deposit' && i.deposit) {
        value += num(i.deposit.principal) + depositAccrued(i.deposit);
        cost += num(i.deposit.principal);
      } else if (i.type === 'fund' && i.fundType === 'money') {
        value += num(i.quantity) * 1;
        cost += num(i.totalCost) || num(i.quantity) * num(i.costPrice);
      } else {
        value += num(i.quantity) * num(i.currentPrice);
        cost += num(i.totalCost) || num(i.quantity) * num(i.costPrice);
      }
    });
    return { value: value, cost: cost, pnl: value - cost };
  }

  function metalStore() {
    var s = readJson(K_METAL, null);
    if (!s || !s.positions) s = { positions: {}, trades: [], realized: 0 };
    ['gold', 'silver', 'platinum'].forEach(function (k) {
      if (!s.positions[k]) s.positions[k] = { qty: 0, avgCost: 0, realized: 0 };
    });
    return s;
  }
  function saveMetal(s) { writeJson(K_METAL, s); }

  function futStore() {
    var s = readJson(K_FUT, null);
    if (!s || !Array.isArray(s.list)) s = { list: [], realized: 0 };
    return s;
  }
  function saveFut(s) { writeJson(K_FUT, s); }

  function metalMeta(key) {
    var q = MKT && MKT.quoteOf ? MKT.quoteOf(key) : null;
    if (key === 'gold') {
      return { name: '黄金', price: q && q.cny ? q.cny.price : null, unit: '克', ccy: 'CNY', label: q && q.cny ? q.cny.name : '黄金 T+D' };
    }
    if (key === 'silver') {
      return { name: '白银', price: q && q.cny ? q.cny.price : null, unit: '千克', ccy: 'CNY', label: q && q.cny ? q.cny.name : '白银 T+D' };
    }
    return { name: '铂金', price: q && q.intl ? q.intl.price : null, unit: '盎司', ccy: 'USD', label: q && q.intl ? q.intl.name : '纽约铂金' };
  }

  function cnyRate() { return MKT && MKT.usdCny ? num(MKT.usdCny(), 7.1) : 7.1; }

  function metalSummary() {
    var s = metalStore();
    var items = [];
    var totalValue = 0, totalCost = 0, totalPnl = 0, realized = 0;
    ['gold', 'silver', 'platinum'].forEach(function (k) {
      var p = s.positions[k] || { qty: 0, avgCost: 0, realized: 0 };
      var m = metalMeta(k);
      var price = m.price != null ? num(m.price) : num(p.lastPrice);
      var qty = num(p.qty);
      var avg = num(p.avgCost);
      var value = qty * price;
      var cost = qty * avg;
      var fx = m.ccy === 'USD' ? cnyRate() : 1;
      totalValue += value * fx;
      totalCost += cost * fx;
      totalPnl += (value - cost) * fx;
      realized += num(p.realized) * fx;
      items.push({ key: k, meta: m, pos: p, price: price, value: value, cost: cost, pnl: value - cost, fx: fx });
    });
    return { items: items, value: totalValue, cost: totalCost, pnl: totalPnl, realized: realized };
  }

  var futLive = { data: null, at: 0, loading: false };

  function futPrice(key) {
    if (futLive.data && futLive.data.items) {
      for (var i = 0; i < futLive.data.items.length; i++) {
        if (futLive.data.items[i].key === key) return num(futLive.data.items[i].price);
      }
    }
    return null;
  }
  function futMeta(key) {
    for (var i = 0; i < FUT_PRODUCTS.length; i++) if (FUT_PRODUCTS[i].key === key) return FUT_PRODUCTS[i];
    return FUT_PRODUCTS[0];
  }
  function futSummary() {
    var s = futStore();
    var margin = 0, pnl = 0, notional = 0;
    s.list.forEach(function (p) {
      var m = futMeta(p.key);
      var cur = futPrice(p.key);
      if (cur == null) cur = num(p.lastPrice) || num(p.openPrice);
      var dir = p.dir === 'short' ? -1 : 1;
      var lots = num(p.lots);
      var pnlOne = (cur - num(p.openPrice)) * m.mult * lots * dir;
      margin += cur * m.mult * lots * num(p.marginRate, 0.12);
      notional += cur * m.mult * lots;
      pnl += pnlOne;
    });
    return { margin: margin, pnl: pnl, notional: notional, realized: num(s.realized) };
  }

  function altTotals() {
    var ms = metalSummary();
    var fs = futSummary();
    var realized = ms.realized + fs.realized;
    var pnl = ms.pnl + fs.pnl + realized;
    return {
      value: ms.value + fs.margin + fs.pnl,
      cost: ms.cost + fs.margin,
      pnl: pnl,
      realized: realized,
      metals: ms,
      futures: fs
    };
  }
  window.LedgerAlt = { totals: altTotals, metalSummary: metalSummary, futSummary: futSummary };
  setTimeout(function () { window.dispatchEvent(new Event('ledger:alt-ready')); }, 0);

  // ---------- 样式 ----------
  var CSS = [
    '.lp-plus-toast{position:fixed;left:50%;bottom:36px;transform:translate(-50%,12px);background:#0f172a;color:#fff;padding:10px 18px;border-radius:10px;font-size:13px;opacity:0;pointer-events:none;transition:.2s;z-index:10001;}',
    '.lp-plus-toast.show{opacity:1;transform:translate(-50%,0);}',
    '.lp-pos-wrap{margin-top:14px;border-top:1px solid #eef2f8;padding-top:12px;}',
    '.lp-pos-head{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px;}',
    '.lp-pos-head b{font-size:13px;color:#1f2937;}',
    '.lp-pos-head .lp-pos-sum{font-size:12px;color:#64748b;}',
    '.lp-pos-head .lp-pos-sum .pos{color:#dc2626;}.lp-pos-head .lp-pos-sum .neg{color:#059669;}',
    '.lp-tiny-btn{border:1px solid #dbe3ef;background:#fff;color:#475569;font-size:11px;padding:3px 9px;border-radius:6px;cursor:pointer;white-space:nowrap;}',
    '.lp-tiny-btn:hover{border-color:#93c5fd;color:#2563eb;}',
    '.lp-tiny-btn.primary{background:#0f766e;border-color:#0f766e;color:#fff;}',
    '.lp-tiny-btn.primary:hover{background:#0d9488;color:#fff;}',
    '.lp-tiny-btn:disabled{opacity:.45;cursor:default;}',
    '.lp-pos-list{display:flex;flex-direction:column;gap:8px;}',
    '.lp-pos-row{border:1px solid #eef2f8;border-radius:10px;padding:9px 11px;background:#fbfdff;}',
    '.lp-pos-line1{display:flex;align-items:center;justify-content:space-between;gap:8px;}',
    '.lp-pos-name{font-size:13px;font-weight:700;color:#1f2937;}',
    '.lp-pos-quote{font-size:11px;color:#94a3b8;}',
    '.lp-pos-line2{display:flex;flex-wrap:wrap;gap:4px 14px;margin-top:6px;font-size:12px;color:#64748b;}',
    '.lp-pos-line2 b{color:#0f172a;font-variant-numeric:tabular-nums;}',
    '.lp-pos-actions{display:flex;gap:6px;margin-top:7px;}',
    '.lp-pos-empty{font-size:12px;color:#94a3b8;padding:8px 2px;}',
    '.lp-fut-row .lp-pos-line2{gap:4px 12px;}',
    '.lp-fut-dir{font-size:10px;padding:1px 6px;border-radius:4px;font-weight:700;}',
    '.lp-fut-dir.long{background:#fef2f2;color:#dc2626;}',
    '.lp-fut-dir.short{background:#ecfdf5;color:#059669;}',
    '.lp-dep-rate{position:absolute;left:0;right:0;top:100%;margin-top:-4px;z-index:70;max-height:62vh;overflow:auto;border:1px solid #e6eaf2;border-radius:14px;padding:12px 14px;background:#fff;box-shadow:0 12px 36px rgba(15,23,42,.18);}',
    '.lp-dep-rate-head{display:flex;align-items:center;justify-content:space-between;gap:6px;}',
    '.lp-dep-rate-head b{font-size:13px;color:#1f2937;}',
    '.lp-dep-rate-head span{font-size:11px;color:#94a3b8;}',
    '.lp-dep-rate-body{margin-top:8px;}',
    '.lp-dep-filters{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;}',
    '.lp-dep-select,.lp-dep-input{height:28px;border:1px solid #dbe3ef;border-radius:7px;padding:0 6px;font-size:11px;color:#334155;background:#fff;min-width:0;}',
    '.lp-dep-input{flex:1 1 90px;}',
    '.lp-dep-input::placeholder,.lp-modal input::placeholder{color:#94a3b8!important;opacity:1;-webkit-text-fill-color:#94a3b8;}',
    '.lp-dep-list{max-height:252px;overflow:auto;border:1px solid #eef2f8;border-radius:9px;}',
    '.lp-dep-item{display:flex;align-items:center;gap:6px;padding:6px 9px;border-bottom:1px solid #f1f5f9;font-size:12px;}',
    '.lp-dep-item:last-child{border-bottom:0;}',
    '.lp-dep-item .b{font-weight:600;color:#0f766e;flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
    '.lp-dep-item .t{font-size:10px;color:#94a3b8;}',
    '.lp-dep-item .r{font-weight:700;color:#dc2626;font-variant-numeric:tabular-nums;}',
    '.lp-dep-note{font-size:10px;color:#94a3b8;margin-top:6px;line-height:1.5;}',
    '.lp-dep-picker{border:1px dashed #99f6e4;background:#f0fdfa;border-radius:10px;padding:10px;margin-bottom:12px;}',
    '.lp-dep-picker-title{font-size:12px;font-weight:700;color:#0f766e;margin-bottom:7px;}',
    '.lp-dep-picker-row{display:flex;gap:6px;flex-wrap:wrap;}',
    '.lp-dep-picker .lp-dep-select{height:32px;flex:1 1 100px;font-size:12px;}',
    '.lp-dep-picker-note{font-size:10px;color:#64748b;margin-top:6px;}',
    '.lp-plus-btn{width:26px;height:26px;border-radius:50%;border:1px solid #dbe3ef;background:#fff;color:#0f766e;font-size:18px;line-height:1;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;padding:0;font-weight:700;}',
    '.lp-plus-btn:hover{background:#ecfdf5;border-color:#5eead4;}',
    '.lp-plus-btn.big{width:52px;height:52px;font-size:28px;margin:0 auto;}',
    '.lp-hold-empty{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:16px 0 12px;color:#94a3b8;font-size:12px;}',
    '.lp-rate-menu{margin-bottom:12px;border:1px solid #dfe6f1;border-radius:10px;background:#f8fbff;overflow:hidden;}',
    '.lp-rate-toggle{display:flex;align-items:center;gap:6px;width:100%;border:0;background:none;padding:9px 11px;cursor:pointer;text-align:left;}',
    '.lp-rate-toggle span{font-size:12px;font-weight:700;color:#0f766e;}',
    '.lp-rate-toggle small{flex:1;font-size:10px;color:#94a3b8;font-weight:400;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
    '.lp-rate-toggle b{font-size:12px;color:#64748b;transition:transform .15s;}',
    '.lp-rate-toggle.open b{transform:rotate(180deg);}',
    '.lp-rate-body{border-top:1px solid #e6eef9;background:#fff;padding:9px 11px 10px;}',
    '.lp-rate-row{display:flex;align-items:center;gap:6px;flex-wrap:nowrap;}',
    '.lp-rate-row+.lp-rate-row{margin-top:6px;}',
    '.lp-rate-row label{display:inline-block!important;margin:0!important;font-size:11px!important;color:#64748b!important;white-space:nowrap;}',
    '.lp-rate-row select{flex:1 1 118px;height:32px!important;font-size:12px!important;}',
    '.lp-rate-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:8px;}',
    '.lp-rate-chip{display:flex;flex-direction:column;align-items:center;gap:2px;border:1px solid #e2e8f0;border-radius:8px;background:#fbfdff;padding:5px 4px;cursor:pointer;}',
    '.lp-rate-chip span{font-size:10px;color:#64748b;}',
    '.lp-rate-chip b{font-size:12px;color:#dc2626;font-variant-numeric:tabular-nums;}',
    '.lp-rate-chip:hover{border-color:#5eead4;background:#f0fdfa;}',
    '.lp-rate-chip:disabled{opacity:.45;cursor:default;}',
    '.lp-modal-mask{position:fixed;inset:0;background:rgba(15,23,42,.46);z-index:10000;display:flex;align-items:center;justify-content:center;padding:18px;}',
    '.lp-modal{background:#fff;border-radius:14px;width:min(430px,100%);max-height:92vh;overflow:auto;padding:18px 20px;box-shadow:0 20px 60px rgba(15,23,42,.28);}',
    '.lp-modal h3{font-size:17px;font-weight:700;color:#0f172a;margin:0 0 4px;}',
    '.lp-modal .sub{font-size:12px;color:#94a3b8;margin-bottom:12px;}',
    '.lp-modal label{display:block;font-size:12px;color:#64748b;margin:9px 0 4px;}',
    '.lp-modal input,.lp-modal select{width:100%;height:36px;border:1px solid #dbe3ef;border-radius:8px;padding:0 9px;font-size:13px;color:#0f172a;background:#fff;box-sizing:border-box;}',
    '.lp-modal input:focus,.lp-modal select:focus{outline:none;border-color:#5eead4;box-shadow:0 0 0 3px rgba(13,148,136,.12);}',
    '.lp-modal .grid2{display:flex;gap:10px;}.lp-modal .grid2>div{flex:1;min-width:0;}',
    '.lp-modal-actions{display:flex;justify-content:flex-end;gap:8px;margin-top:16px;}',
    '.lp-modal-actions button{border:1px solid #dbe3ef;background:#fff;color:#475569;font-size:13px;padding:7px 15px;border-radius:8px;cursor:pointer;}',
    '.lp-modal-actions .ok{background:#0f766e;border-color:#0f766e;color:#fff;}',
    '.lp-modal-hint{font-size:11px;color:#94a3b8;margin-top:8px;line-height:1.5;}',
    '@media (max-width:640px){.lp-modal{padding:16px;border-radius:12px}.lp-pos-line2{gap:4px 10px}.lp-dep-item .t{display:none}.lp-rate-grid{grid-template-columns:repeat(3,1fr)}.lp-alt-hint{display:none!important}}'
  ].join('');

  function injectCss() {
    if ($('#lp-plus-style')) return;
    var s = document.createElement('style');
    s.id = 'lp-plus-style';
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  // ---------- 贵金属持仓 ----------
  var metalDataState = null;

  function renderMetalPos() {
    var card = $('#lp-metal-card');
    if (!card) return;
    var slot = $('#lp-metal-pos-slot');
    if (!slot) return;
    var addSlot = $('#lp-metal-add-slot', card);
    if (addSlot && !addSlot.firstChild) {
      var addBtn = document.createElement('button');
      addBtn.type = 'button';
      addBtn.className = 'lp-plus-btn';
      addBtn.title = '记录贵金属买入';
      addBtn.textContent = '＋';
      addBtn.addEventListener('click', function () { openMetalModal('gold'); });
      addSlot.appendChild(addBtn);
    }
    if (!$('.lp-pos-wrap', slot)) {
      slot.innerHTML =
        '<div class="lp-pos-wrap">' +
          '<div class="lp-pos-head"><b>贵金属持仓</b><span class="lp-pos-sum" id="lp-metal-total"></span></div>' +
          '<div class="lp-pos-list" id="lp-metal-list"></div>' +
          '<div class="lp-dep-note" id="lp-metal-note">持仓只记录在本机，用于核算本金、市值和盈亏，不自动扣减账户余额。</div>' +
        '</div>';
    }
    var sum = metalSummary();
    var list = $('#lp-metal-list');
    var has = false;
    var html = '';
    sum.items.forEach(function (x) {
      var p = x.pos;
      var ccy = x.meta.ccy === 'USD' ? '$' : '¥';
      var qty = num(p.qty);
      if (qty <= 0) return;
      has = true;
      var line2 =
          '<span>持仓 <b>' + fmt(qty, x.meta.unit === '盎司' ? 2 : 3) + '</b> ' + x.meta.unit + '</span>' +
          '<span>成本 <b>' + ccy + fmt(p.avgCost, 3) + '</b>/' + x.meta.unit + '</span>' +
          '<span>市值 <b>' + ccy + fmt(x.value) + '</b></span>' +
          '<span>浮盈 <b class="' + (x.pnl >= 0 ? 'pos' : 'neg') + '" style="color:' + (x.pnl >= 0 ? '#dc2626' : '#059669') + '">' + (x.pnl >= 0 ? '+' : '') + ccy + fmt(x.pnl) + '</b></span>' +
          (num(p.realized) ? '<span>已实现 <b>' + (p.realized >= 0 ? '+' : '') + ccy + fmt(p.realized) + '</b></span>' : '');
      html += '<div class="lp-pos-row">' +
        '<div class="lp-pos-line1"><span class="lp-pos-name">' + esc(x.meta.name) + ' <span class="lp-pos-quote">' + esc(x.meta.label) + ' ' + (x.price ? ccy + fmt(x.price, 2) : '—') + ' / ' + esc(x.meta.unit) + '</span></span></div>' +
        '<div class="lp-pos-line2">' + line2 + '</div>' +
        '<div class="lp-pos-actions">' +
          '<button type="button" class="lp-tiny-btn" data-metal-buy="' + x.key + '">买入</button>' +
          '<button type="button" class="lp-tiny-btn" data-metal-sell="' + x.key + '">卖出</button>' +
        '</div></div>';
    });
    list.innerHTML = html;
    var wrap = slot.querySelector('.lp-pos-wrap');
    if (wrap) wrap.style.display = has ? '' : 'none';
    var note = $('#lp-metal-note');
    if (note) note.style.display = has ? '' : 'none';
    var totalEl = $('#lp-metal-total');
    if (totalEl) {
      totalEl.innerHTML = has ? '市值 <b>¥' + fmt(sum.value) + '</b> · 浮盈 <b class="' + (sum.pnl >= 0 ? 'pos' : 'neg') + '">' + (sum.pnl >= 0 ? '+' : '') + '¥' + fmt(sum.pnl) + '</b>' : '';
    }
    if (!list._lpBound) {
      list._lpBound = true;
      list.addEventListener('click', function (e) {
        var b = e.target.closest('[data-metal-buy],[data-metal-sell]');
        if (!b) return;
        openMetalModal(b.getAttribute('data-metal-buy') || b.getAttribute('data-metal-sell'), b.hasAttribute('data-metal-sell') ? 'sell' : 'buy');
      });
    }
  }

  var modalEl = null;
  function closeModal() { if (modalEl) { modalEl.remove(); modalEl = null; } }

  function openMetalModal(key, side) {
    closeModal();
    var meta = metalMeta(key);
    var pos = metalStore().positions[key] || { qty: 0, avgCost: 0 };
    var side0 = side || 'buy';
    var mask = document.createElement('div');
    mask.className = 'lp-modal-mask';
    mask.innerHTML =
      '<div class="lp-modal">' +
        '<h3 id="pm-title">' + esc(meta.name) + ' · ' + (side0 === 'sell' ? '卖出' : '买入') + '</h3>' +
        '<div class="sub" id="pm-sub">当前 ' + esc(meta.label) + '：' + (meta.price ? (meta.ccy === 'USD' ? '$' : '¥') + fmt(meta.price, 2) + '/' + meta.unit : '暂无报价') + '</div>' +
        '<label>品种</label><select id="pm-key">' +
          ['gold', 'silver', 'platinum'].map(function (k) {
            var m = metalMeta(k);
            return '<option value="' + k + '"' + (k === key ? ' selected' : '') + '>' + m.name + '（' + m.label + '，' + m.unit + '）</option>';
          }).join('') +
        '</select>' +
        '<label>操作</label><select id="pm-side"><option value="buy">买入 / 加仓</option><option value="sell">卖出 / 减仓</option></select>' +
        '<div class="grid2"><div><label>数量（<span id="pm-unit">' + esc(meta.unit) + '</span>）</label><input id="pm-qty" type="number" step="0.001" min="0" placeholder="0"></div>' +
        '<div><label>成交价（<span id="pm-ccy">' + (meta.ccy === 'USD' ? '美元' : '元') + '</span>）</label><input id="pm-price" type="number" step="0.01" min="0"></div></div>' +
        '<label>手续费（可选，按成交金额计）</label><input id="pm-fee" type="number" step="0.01" min="0" placeholder="0">' +
        '<div class="lp-modal-hint" id="pm-hint"></div>' +
        '<div class="lp-modal-actions"><button type="button" id="pm-cancel">取消</button><button type="button" class="ok" id="pm-ok">确认</button></div>' +
      '</div>';
    document.body.appendChild(mask);
    modalEl = mask;
    var selKey = $('#pm-key', mask), selSide = $('#pm-side', mask);
    selSide.value = side0;
    $('#pm-price', mask).value = meta.price ? meta.price.toFixed(2) : '';
    function syncMeta() {
      var k = selKey.value;
      var m = metalMeta(k);
      $('#pm-title', mask).textContent = m.name + ' · ' + (selSide.value === 'sell' ? '卖出' : '买入');
      $('#pm-sub', mask).textContent = '当前 ' + m.label + '：' + (m.price ? (m.ccy === 'USD' ? '$' : '¥') + fmt(m.price, 2) + '/' + m.unit : '暂无报价');
      $('#pm-unit', mask).textContent = m.unit;
      $('#pm-ccy', mask).textContent = m.ccy === 'USD' ? '美元' : '元';
      var p = metalStore().positions[k] || { qty: 0, avgCost: 0 };
      $('#pm-hint', mask).innerHTML = p.qty > 0
        ? '当前持仓 ' + fmt(p.qty, 3) + ' ' + m.unit + '，成本均价 ' + (m.ccy === 'USD' ? '$' : '¥') + fmt(p.avgCost, 3) + '；卖出数量不能超过持仓。'
        : '当前未持仓。买入后按成交金额（含手续费）计算成本均价。';
      var price = $('#pm-price', mask);
      if (!price.value && m.price) price.value = m.price.toFixed(2);
    }
    selKey.addEventListener('change', syncMeta);
    selSide.addEventListener('change', syncMeta);
    syncMeta();
    $('#pm-cancel', mask).addEventListener('click', closeModal);
    mask.addEventListener('click', function (e) { if (e.target === mask) closeModal(); });
    $('#pm-ok', mask).addEventListener('click', function () {
      var k = selKey.value;
      var m = metalMeta(k);
      var side = selSide.value;
      var qty = num($('#pm-qty', mask).value);
      var price = num($('#pm-price', mask).value);
      var fee = num($('#pm-fee', mask).value);
      if (!(qty > 0)) { toast('请输入大于 0 的数量'); return; }
      if (!(price > 0)) { toast('请输入成交价'); return; }
      var s = metalStore();
      var p = s.positions[k];
      if (side === 'buy') {
        var oldCost = num(p.qty) * num(p.avgCost);
        var newQty = num(p.qty) + qty;
        p.avgCost = (oldCost + qty * price + fee) / newQty;
        p.qty = newQty;
      } else {
        if (qty > num(p.qty) + 1e-9) { toast('卖出数量超过持仓'); return; }
        p.realized = num(p.realized) + (price - num(p.avgCost)) * qty - fee;
        p.qty = num(p.qty) - qty;
        if (p.qty < 1e-9) { p.qty = 0; p.avgCost = 0; }
      }
      p.lastPrice = price;
      p.updatedAt = today();
      s.trades.push({ key: k, side: side, qty: qty, price: price, fee: fee, at: new Date().toISOString() });
      if (s.trades.length > 300) s.trades = s.trades.slice(-300);
      saveMetal(s);
      closeModal();
      renderMetalPos();
      syncPageKpi();
      window.dispatchEvent(new Event('ledger:alt-changed'));
      toast((side === 'buy' ? '已记录买入 ' : '已记录卖出 ') + fmt(qty, 3) + ' ' + m.unit);
    });
  }

  // ---------- 期货持仓 ----------
  function futuresData() { return futLive.data; }

  function refreshFutures(force) {
    if (!window.ledgerPro || typeof window.ledgerPro.futures !== 'function') return;
    if (futLive.loading) return;
    if (!force && futLive.data && Date.now() - futLive.at < 60 * 1000) return;
    futLive.loading = true;
    window.ledgerPro.futures().then(function (r) {
      futLive.loading = false;
      if (r && r.ok) { futLive.data = r; futLive.at = r.at || Date.now(); }
      renderFutures();
      syncPageKpi();
      window.dispatchEvent(new Event('ledger:alt-changed'));
    }).catch(function () { futLive.loading = false; });
  }

  function buildFuturesCard(b) {
    var card = document.createElement('div');
    card.id = 'lp-futures-card';
    card.className = 'lp-mk-card lp-lay-card';
    card.setAttribute('data-lp-card', 'futures');
    card.innerHTML =
      '<div class="lp-mk-head"><div><div class="lp-mk-title">期货持仓<span style="font-size:11px;color:#94a3b8;font-weight:400">按合约乘数与保证金核算</span></div>' +
      '<div class="lp-mk-sub" id="lp-fut-stamp">—</div></div>' +
      '<div style="display:flex;gap:6px;align-items:center"><button type="button" class="lp-mk-btn" id="lp-fut-refresh">刷新行情</button>' +
      '<button type="button" class="lp-plus-btn" id="lp-fut-add" title="新增期货持仓">＋</button></div></div>' +
      '<div class="lp-pos-wrap"><div class="lp-pos-head" id="lp-fut-detail-head"><b>持仓明细</b><span class="lp-pos-sum" id="lp-fut-total"></span></div>' +
      '<div class="lp-pos-list" id="lp-fut-list"></div>' +
      '<div class="lp-dep-note" id="lp-fut-note">保证金占用计入投资成本，浮动盈亏按最新价计算；平仓后转入已实现盈亏。</div></div>';
    b.appendChild(card);
    $('#lp-fut-refresh', card).addEventListener('click', function () { refreshFutures(true); });
    $('#lp-fut-add', card).addEventListener('click', function () { openFutModal(); });
    $('#lp-fut-list', card).addEventListener('click', function (e) {
      var edit = e.target.closest('[data-fut-edit]');
      var close = e.target.closest('[data-fut-close]');
      var add = e.target.closest('[data-fut-new]');
      if (add) openFutModal();
      if (edit) openFutModal(edit.getAttribute('data-fut-edit'));
      if (close) closeFut(close.getAttribute('data-fut-close'));
    });
  }

  function renderFutures() {
    var card = $('#lp-futures-card');
    if (!card) return;
    var list = $('#lp-fut-list', card);
    if (!list) return;
    var s = futStore();
    var sum = futSummary();
    var head = $('#lp-fut-detail-head', card);
    var note = $('#lp-fut-note', card);
    if (!s.list.length) {
      list.innerHTML = '<div class="lp-hold-empty"><button type="button" class="lp-plus-btn big" data-fut-new title="新增期货持仓">＋</button><span>添加期货持仓</span></div>';
      if (head) head.style.display = 'none';
      if (note) note.style.display = 'none';
    } else {
      if (head) head.style.display = '';
      if (note) note.style.display = '';
      var html = '';
      s.list.forEach(function (p) {
        var m = futMeta(p.key);
        var cur = futPrice(p.key);
        if (cur == null) cur = num(p.lastPrice) || num(p.openPrice);
        var dir = p.dir === 'short' ? -1 : 1;
        var pnl = (cur - num(p.openPrice)) * m.mult * num(p.lots) * dir;
        var margin = cur * m.mult * num(p.lots) * num(p.marginRate, 0.12);
        html += '<div class="lp-pos-row lp-fut-row">' +
          '<div class="lp-pos-line1"><span class="lp-pos-name">' + esc(m.name) +
            ' <span class="lp-fut-dir ' + (p.dir === 'short' ? 'short' : 'long') + '">' + (p.dir === 'short' ? '空' : '多') + '</span>' +
            '<span class="lp-pos-quote"> ' + esc(m.unit) + ' · ' + fmt(m.mult, 0) + ' 乘数</span></span>' +
            '<span style="font-size:12px;font-weight:700;color:' + (pnl >= 0 ? '#dc2626' : '#059669') + '">' + (pnl >= 0 ? '+' : '') + '¥' + fmt(pnl) + '</span></div>' +
          '<div class="lp-pos-line2">' +
            '<span>' + fmt(p.lots, 0) + ' 手</span>' +
            '<span>开仓 <b>¥' + fmt(p.openPrice) + '</b></span>' +
            '<span>现价 <b>¥' + fmt(cur) + '</b></span>' +
            '<span>保证金 <b>¥' + fmt(margin) + '</b> (' + fmt(num(p.marginRate, 0.12) * 100, 1) + '%)</span>' +
          '</div>' +
          '<div class="lp-pos-actions">' +
            '<button type="button" class="lp-tiny-btn" data-fut-edit="' + p.id + '">编辑</button>' +
            '<button type="button" class="lp-tiny-btn" data-fut-close="' + p.id + '">平仓</button>' +
          '</div></div>';
      });
      list.innerHTML = html;
    }
    var total = $('#lp-fut-total', card);
    if (total) total.innerHTML = s.list.length ? '保证金 <b>¥' + fmt(sum.margin) + '</b> · 浮盈 <b style="color:' + (sum.pnl >= 0 ? '#dc2626' : '#059669') + '">' + (sum.pnl >= 0 ? '+' : '') + '¥' + fmt(sum.pnl) + '</b>' : '';
    var stamp = $('#lp-fut-stamp', card);
    if (stamp) {
      if (futLive.data) {
        var d = new Date(futLive.at || Date.now());
        stamp.textContent = '更新于 ' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') + ' · 新浪财经主连，仅供参考';
      } else stamp.textContent = '行情获取中…';
    }
  }

  function openFutModal(id) {
    closeModal();
    var s = futStore();
    var p = id ? s.list.filter(function (x) { return x.id === id; })[0] : null;
    var mask = document.createElement('div');
    mask.className = 'lp-modal-mask';
    var opts = FUT_PRODUCTS.map(function (m) {
      var cur = futPrice(m.key);
      return '<option value="' + m.key + '">' + m.name + (cur ? '（现价 ' + fmt(cur) + '）' : '') + '</option>';
    }).join('');
    mask.innerHTML =
      '<div class="lp-modal"><h3>' + (p ? '编辑期货持仓' : '新增期货持仓') + '</h3>' +
        '<div class="sub">保证金 = 现价 × 合约乘数 × 手数 × 保证金率；盈亏按多空方向计算。</div>' +
        '<label>品种</label><select id="fm-key">' + opts + '</select>' +
        '<div class="grid2"><div><label>方向</label><select id="fm-dir"><option value="long">多单</option><option value="short">空单</option></select></div>' +
        '<div><label>手数</label><input id="fm-lots" type="number" step="1" min="1" value="' + (p ? p.lots : 1) + '"></div></div>' +
        '<div class="grid2"><div><label>开仓价</label><input id="fm-open" type="number" step="0.01" min="0" value="' + (p ? p.openPrice : '') + '"></div>' +
        '<div><label>保证金率（%）</label><input id="fm-margin" type="number" step="0.1" min="0" value="' + (p ? fmt(num(p.marginRate) * 100, 1) : '12.0') + '"></div></div>' +
        '<div class="lp-modal-hint">开仓价留空时按当前行情价填入；不同期货公司保证金率不同，可按实际调整。</div>' +
        '<div class="lp-modal-actions"><button type="button" id="fm-cancel">取消</button><button type="button" class="ok" id="fm-ok">保存</button></div>' +
      '</div>';
    document.body.appendChild(mask);
    modalEl = mask;
    var keySel = $('#fm-key', mask), dirSel = $('#fm-dir', mask);
    if (p) { keySel.value = p.key; dirSel.value = p.dir; }
    function fillPrice() {
      if (p) return;
      var cur = futPrice(keySel.value);
      if (cur) $('#fm-open', mask).value = fmt(cur);
    }
    keySel.addEventListener('change', fillPrice);
    fillPrice();
    $('#fm-cancel', mask).addEventListener('click', closeModal);
    mask.addEventListener('click', function (e) { if (e.target === mask) closeModal(); });
    $('#fm-ok', mask).addEventListener('click', function () {
      var key = keySel.value;
      var lots = num($('#fm-lots', mask).value);
      var open = num($('#fm-open', mask).value);
      var mr = num($('#fm-margin', mask).value) / 100;
      if (!(lots > 0)) { toast('手数需大于 0'); return; }
      if (!(open > 0)) { toast('请填写开仓价'); return; }
      if (!(mr > 0 && mr < 1)) { toast('保证金率请在 0–100% 之间'); return; }
      if (!p) {
        p = { id: 'fut_' + Date.now().toString(36), key: key, dir: dirSel.value, lots: lots, openPrice: open, marginRate: mr, openedAt: today() };
        s.list.push(p);
      } else {
        p.key = key; p.dir = dirSel.value; p.lots = lots; p.openPrice = open; p.marginRate = mr;
      }
      p.lastPrice = futPrice(key) || open;
      saveFut(s);
      closeModal();
      renderFutures();
      syncPageKpi();
      window.dispatchEvent(new Event('ledger:alt-changed'));
      toast('期货持仓已保存');
    });
  }

  function closeFut(id) {
    var s = futStore();
    var p = s.list.filter(function (x) { return x.id === id; })[0];
    if (!p) return;
    if (!confirm('确认平仓 ' + futMeta(p.key).name + ' ' + p.lots + ' 手？')) return;
    var m = futMeta(p.key);
    var cur = futPrice(p.key) || num(p.lastPrice) || num(p.openPrice);
    var dir = p.dir === 'short' ? -1 : 1;
    s.realized = num(s.realized) + (cur - num(p.openPrice)) * m.mult * num(p.lots) * dir;
    s.list = s.list.filter(function (x) { return x.id !== id; });
    saveFut(s);
    renderFutures();
    syncPageKpi();
    window.dispatchEvent(new Event('ledger:alt-changed'));
    toast('已平仓，盈亏计入已实现');
  }

  // ---------- 存款利率嵌入定期卡片 ----------
  function loadRateFilter() {
    var def = { mode: 'time', type: '全部', term: 'y3', sort: 'desc', q: '' };
    try {
      var o = JSON.parse(localStorage.getItem(K_RATE) || '{}') || {};
      return Object.assign(def, o);
    } catch (e) { return def; }
  }
  var rateFilter = loadRateFilter();
  function saveRateFilter() { writeJson(K_RATE, rateFilter); }

  function rateTerms() { return rateFilter.mode === 'cd' ? R.CD_TERMS : R.TERMS; }
  function rateList() { return rateFilter.mode === 'cd' ? R.CD_RATES : R.RATES; }
  function termIndex(terms, key) {
    for (var i = 0; i < terms.length; i++) if (terms[i].k === key) return i;
    return -1;
  }

  function depositCard() {
    if (location.pathname !== '/investments') return null;
    var cols = $$('.lp-lay-flat > *');
    for (var i = 0; i < cols.length; i++) {
      var t = cols[i].textContent || '';
      if (t.indexOf('定期存款') === 0 || (t.indexOf('定期存款') >= 0 && t.indexOf('股票') < 0 && t.indexOf('基金') < 0 && cols[i].querySelector('button'))) return cols[i];
    }
    return null;
  }

  function renderDepRates() {
    var card = depositCard();
    if (!card) return;
    var panel = card.querySelector('.lp-dep-rate');
    if (!panel) {
      panel = document.createElement('div');
      panel.className = 'lp-dep-rate';
      card.appendChild(panel);
      panel.innerHTML =
        '<div class="lp-dep-rate-head"><b>存款利率参考</b><button type="button" class="lp-tiny-btn" id="lp-dep-toggle">' +
          (localStorage.getItem(K_RATE_OPEN) === '1' ? '收起' : '展开') + '</button></div>' +
        '<div class="lp-dep-rate-body"><div class="lp-dep-filters">' +
          '<select class="lp-dep-select" id="lp-dep-mode"><option value="time">整存整取</option><option value="cd">大额存单</option></select>' +
          '<select class="lp-dep-select" id="lp-dep-type"></select>' +
          '<select class="lp-dep-select" id="lp-dep-term"></select>' +
          '<select class="lp-dep-select" id="lp-dep-sort"><option value="desc">利率高→低</option><option value="asc">低→高</option><option value="bank">按银行</option></select>' +
          '<input class="lp-dep-input" id="lp-dep-q" type="search" placeholder="搜银行">' +
        '</div><div class="lp-dep-list" id="lp-dep-list"></div>' +
        '<div class="lp-dep-note">挂牌利率核对 2026-11-20，点「选用」自动带入添加定期表单；实际以网点/App 当日为准。</div></div>';
      panel.querySelector('#lp-dep-toggle').addEventListener('click', function () {
        var open = localStorage.getItem(K_RATE_OPEN) === '1';
        localStorage.setItem(K_RATE_OPEN, open ? '0' : '1');
        renderDepRates();
      });
      var mode = panel.querySelector('#lp-dep-mode');
      mode.addEventListener('change', function () { rateFilter.mode = mode.value; rateFilter.term = 'y3'; saveRateFilter(); renderDepRates(); });
      var type = panel.querySelector('#lp-dep-type');
      type.innerHTML = R.TYPES.map(function (t) { return '<option value="' + esc(t) + '">' + esc(t) + '</option>'; }).join('');
      type.addEventListener('change', function () { rateFilter.type = type.value; saveRateFilter(); renderDepRates(); });
      var term = panel.querySelector('#lp-dep-term');
      term.addEventListener('change', function () { rateFilter.term = term.value; saveRateFilter(); renderDepRates(); });
      var sort = panel.querySelector('#lp-dep-sort');
      sort.addEventListener('change', function () { rateFilter.sort = sort.value; saveRateFilter(); renderDepRates(); });
      var q = panel.querySelector('#lp-dep-q');
      q.addEventListener('input', function () { rateFilter.q = q.value; saveRateFilter(); renderDepRates(); });
      panel.querySelector('#lp-dep-list').addEventListener('click', function (e) {
        var b = e.target.closest('[data-use-bank]');
        if (!b) return;
        var bank = b.getAttribute('data-use-bank');
        var termKey = b.getAttribute('data-use-term');
        var rate = b.getAttribute('data-use-rate');
        openDepositModal(bank, termKey, rate);
      });
    }
    var open = localStorage.getItem(K_RATE_OPEN) === '1';
    var body = panel.querySelector('.lp-dep-rate-body');
    if (body) body.style.display = open ? '' : 'none';
    var tgl = panel.querySelector('#lp-dep-toggle');
    if (tgl && !tgl._lpToggleBound) {
      tgl._lpToggleBound = true;
    }
    if (tgl) tgl.textContent = open ? '收起' : '展开';

    var mode = panel.querySelector('#lp-dep-mode');
    var type = panel.querySelector('#lp-dep-type');
    var term = panel.querySelector('#lp-dep-term');
    var sort = panel.querySelector('#lp-dep-sort');
    var q = panel.querySelector('#lp-dep-q');
    if (mode) mode.value = rateFilter.mode;
    if (type) type.value = rateFilter.type;
    var terms = rateTerms();
    if (!terms.some(function (t) { return t.k === rateFilter.term; })) rateFilter.term = 'y3';
    if (term) term.innerHTML = terms.map(function (t) { return '<option value="' + t.k + '">' + t.l + '</option>'; }).join('');
    if (term) term.value = rateFilter.term;
    if (sort) sort.value = rateFilter.sort;
    if (q) q.value = rateFilter.q;

    var idx = termIndex(terms, rateFilter.term);
    var list = rateList().filter(function (b) {
      if (rateFilter.type !== '全部' && b.type !== rateFilter.type) return false;
      if (rateFilter.q && b.bank.indexOf(rateFilter.q) < 0) return false;
      return b.r[idx] != null;
    });
    if (rateFilter.sort === 'desc') list.sort(function (a, b) { return b.r[idx] - a.r[idx]; });
    else if (rateFilter.sort === 'asc') list.sort(function (a, b) { return a.r[idx] - b.r[idx]; });
    else list.sort(function (a, b) { return a.bank.localeCompare(b.bank, 'zh'); });
    var html = '';
    if (!list.length) html = '<div class="lp-dep-empty" style="padding:12px;text-align:center;color:#94a3b8;font-size:12px">没有符合的银行产品</div>';
    else list.forEach(function (b) {
      html += '<div class="lp-dep-item"><span class="b">' + esc(b.bank) + '<span class="t"> ' + esc(b.type) + '</span></span>' +
        '<span class="r">' + b.r[idx].toFixed(2) + '%</span>' +
        '<button type="button" class="lp-tiny-btn" data-use-bank="' + esc(b.bank) + '" data-use-term="' + esc(rateFilter.term) + '" data-use-rate="' + b.r[idx] + '">选用</button></div>';
    });
    var listEl = panel.querySelector('#lp-dep-list');
    if (listEl) listEl.innerHTML = html;
  }

  // ---------- 添加定期弹窗：利率选择器 ----------
  function findDepositModal() {
    for (var i = 0; i < document.body.children.length; i++) {
      var el = document.body.children[i];
      if (el.innerText && el.innerText.trim().indexOf('添加定期存款') === 0) return el;
    }
    return null;
  }

  function setNativeValue(input, value) {
    if (!input) return;
    var setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    setter.call(input, String(value));
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function inputByLabel(modal, labelText) {
    var labels = modal.querySelectorAll('label');
    for (var i = 0; i < labels.length; i++) {
      if ((labels[i].textContent || '').replace(/\s/g, '').indexOf(labelText.replace(/\s/g, '')) === 0) {
        var wrap = labels[i].parentElement;
        return wrap ? wrap.querySelector('input') : null;
      }
    }
    for (var j = 0; j < modal.querySelectorAll('input').length; j++) {
      var ph = modal.querySelectorAll('input')[j].placeholder || '';
      if (labelText === '存款名称' && ph.indexOf('三年定期') >= 0) return modal.querySelectorAll('input')[j];
      if (labelText === '开户银行' && ph.indexOf('招商银行') >= 0) return modal.querySelectorAll('input')[j];
    }
    return null;
  }

  function fillDepositForm(bank, termKey, rate) {
    var modal = findDepositModal();
    if (!modal || !bank) return false;
    if (!modal._lpPicker) injectPicker(modal);
    var terms = rateTerms();
    var term = terms.filter(function (t) { return t.k === termKey; })[0] || R.TERMS[4];
    var nameInput = inputByLabel(modal, '存款名称');
    var bankInput = inputByLabel(modal, '开户银行');
    var rateInput = inputByLabel(modal, '年利率');
    var termInput = inputByLabel(modal, '存期');
    if (nameInput) setNativeValue(nameInput, bank + term.l + '定期存款');
    if (bankInput) setNativeValue(bankInput, bank);
    if (rateInput) setNativeValue(rateInput, rate);
    if (termInput) setNativeValue(termInput, term.m);
    if (modal._lpSyncPicker && !modal._lpSkipSync) modal._lpSyncPicker(bank, termKey);
    return true;
  }

  function injectPicker(modal) {
    if (!modal || modal._lpPicker) return;
    var content = modal.querySelector('.space-y-4');
    if (!content) return;
    modal._lpPicker = true;
    var box = document.createElement('div');
    box.className = 'lp-rate-menu';
    box.innerHTML =
      '<button type="button" class="lp-rate-toggle"><span>存款利率参考</span><small>选择银行查看各期限挂牌利率</small><b>▾</b></button>' +
      '<div class="lp-rate-body" hidden>' +
        '<div class="lp-rate-row"><label>银行</label><select class="lp-dep-select lp-pick-bank"></select></div>' +
        '<div class="lp-rate-row"><label>品种</label><select class="lp-dep-select lp-pick-mode"><option value="time">整存整取</option><option value="cd">大额存单</option></select></div>' +
        '<div class="lp-rate-row"><label>利率排序</label><select class="lp-dep-select lp-pick-sort"><option value="default">按期限</option><option value="desc">利率高→低</option><option value="asc">利率低→高</option></select></div>' +
        '<div class="lp-rate-row"><label>存期</label><select class="lp-dep-select lp-pick-term"><option value="all">全部期限</option></select></div>' +
        '<div class="lp-rate-grid"></div>' +
        '<div class="lp-dep-picker-note">点具体期限的利率即可带入存款名称、银行、年利率和存期；本金仍按实际金额填写。挂牌利率核对 2026-11-20，实际以网点/App 当日为准。</div>' +
      '</div>';
    content.insertBefore(box, content.firstChild);
    var toggle = box.querySelector('.lp-rate-toggle');
    var body = box.querySelector('.lp-rate-body');
    var bankSel = box.querySelector('.lp-pick-bank');
    var modeSel = box.querySelector('.lp-pick-mode');
    var sortSel = box.querySelector('.lp-pick-sort');
    var termSel = box.querySelector('.lp-pick-term');
    var grid = box.querySelector('.lp-rate-grid');
    var summary = toggle.querySelector('small');
    var pickMode = 'time';
    var lastPick = null;

    bankSel.innerHTML = R.RATES.map(function (b) {
      return '<option value="' + esc(b.bank) + '">' + esc(b.bank) + ' · ' + esc(b.type) + '</option>';
    }).join('');

    function modeData() { return pickMode === 'cd' ? R.CD_RATES : R.RATES; }
    function modeTerms() { return pickMode === 'cd' ? R.CD_TERMS : R.TERMS; }
    function renderTermOptions() {
      var cur = termSel.value || 'all';
      termSel.innerHTML = '<option value="all">全部期限</option>' + modeTerms().map(function (t) {
        return '<option value="' + esc(t.k) + '">' + esc(t.l) + '</option>';
      }).join('');
      termSel.value = modeTerms().some(function (t) { return t.k === cur; }) ? cur : 'all';
    }
    function renderGrid() {
      var b = modeData().filter(function (x) { return x.bank === bankSel.value; })[0];
      if (!b) { grid.innerHTML = ''; return; }
      var rows = modeTerms().map(function (t, i) {
        return { k: t.k, l: t.l, r: b.r[i], i: i };
      });
      if (termSel.value !== 'all') rows = rows.filter(function (x) { return x.k === termSel.value; });
      if (sortSel.value === 'desc') rows.sort(function (a, b2) { return (b2.r == null ? -1e9 : b2.r) - (a.r == null ? -1e9 : a.r); });
      else if (sortSel.value === 'asc') rows.sort(function (a, b2) { return (a.r == null ? 1e9 : a.r) - (b2.r == null ? 1e9 : b2.r); });
      grid.innerHTML = rows.map(function (x) {
        return '<button type="button" class="lp-rate-chip" data-term="' + esc(x.k) + '" data-rate="' + (x.r == null ? '' : x.r) + '"' + (x.r == null ? ' disabled' : '') + '>' +
          '<span>' + esc(x.l) + '</span><b>' + (x.r == null ? '—' : x.r.toFixed(2) + '%') + '</b></button>';
      }).join('');
    }
    function updateSummary() {
      if (lastPick) {
        summary.textContent = lastPick.bank + ' · ' + lastPick.termLabel + ' · ' + lastPick.rate.toFixed(2) + '%';
        return;
      }
      var b = modeData().filter(function (x) { return x.bank === bankSel.value; })[0];
      summary.textContent = b ? b.bank + ' · ' + b.type + '，点开查看各期限利率' : '选择银行查看各期限挂牌利率';
    }
    function showBody(open) {
      body.hidden = !open;
      toggle.classList.toggle('open', open);
    }
    toggle.addEventListener('click', function () { showBody(body.hidden); renderGrid(); });
    bankSel.addEventListener('change', function () { lastPick = null; renderGrid(); updateSummary(); });
    modeSel.addEventListener('change', function () { pickMode = modeSel.value; lastPick = null; renderTermOptions(); renderGrid(); updateSummary(); });
    sortSel.addEventListener('change', function () { renderGrid(); });
    termSel.addEventListener('change', function () { lastPick = null; renderGrid(); });
    grid.addEventListener('click', function (e) {
      var btn = e.target.closest('.lp-rate-chip');
      if (!btn || btn.disabled) return;
      var bank = bankSel.value;
      var key = btn.getAttribute('data-term');
      var rate = Number(btn.getAttribute('data-rate'));
      var termLabel = btn.querySelector('span').textContent;
      termSel.value = key;
      lastPick = { bank: bank, termLabel: termLabel, rate: rate };
      updateSummary();
      modal._lpSkipSync = true;
      fillDepositForm(bank, key, rate);
      modal._lpSkipSync = false;
      showBody(false);
    });

    modal._lpSyncPicker = function (bank, termKey) {
      if (!bank) return;
      bankSel.value = bank;
      if (termKey && R.CD_TERMS.some(function (t) { return t.k === termKey; }) && !R.TERMS.some(function (t) { return t.k === termKey; })) {
        modeSel.value = 'cd';
        pickMode = 'cd';
      }
      renderTermOptions();
      if (termKey && modeTerms().some(function (t) { return t.k === termKey; })) termSel.value = termKey;
      renderGrid();
      var chip = Array.prototype.slice.call(grid.querySelectorAll('.lp-rate-chip')).filter(function (x) { return x.getAttribute('data-term') === termKey; })[0];
      if (chip && !chip.disabled) {
        lastPick = { bank: bank, termLabel: chip.querySelector('span').textContent, rate: Number(chip.getAttribute('data-rate')) };
      }
      updateSummary();
    };

    renderTermOptions();
    renderGrid();
    updateSummary();
  }

  function openDepositModal(bank, termKey, rate) {
    var existing = findDepositModal();
    if (existing) {
      injectPicker(existing);
      fillDepositForm(bank, termKey, rate);
      return;
    }
    var card = depositCard();
    if (!card) { toast('未找到定期存款卡片'); return; }
    var addBtn = card.querySelector('button');
    if (addBtn) addBtn.click();
    var tries = 0;
    var timer = setInterval(function () {
      tries++;
      var modal = findDepositModal();
      if (modal) {
        clearInterval(timer);
        injectPicker(modal);
        setTimeout(function () { fillDepositForm(bank, termKey, rate); }, 80);
      } else if (tries > 20) clearInterval(timer);
    }, 50);
  }

  // ---------- KPI 合并 ----------
  function kpiGrid() {
    if (location.pathname !== '/investments') return null;
    var main = document.querySelector('main');
    var box = main && main.firstElementChild;
    if (!box) return null;
    for (var i = 0; i < box.children.length; i++) {
      var el = box.children[i];
      var t = el.textContent || '';
      if (el.classList.contains('grid') && t.indexOf('持仓市值') >= 0 && t.indexOf('累计投入') >= 0) return el;
    }
    return null;
  }
  var kpiPatched = false;
  function paintKpi(value, cost, pnl, rate) {
    var grid = kpiGrid();
    if (!grid) return;
    var cards = grid.children;
    for (var i = 0; i < cards.length; i++) {
      var labelEl = cards[i].querySelector('.text-muted-foreground');
      if (!labelEl) continue;
      var label = labelEl.textContent.replace('含贵金属/期货/理财', '').replace('含贵金属/期货', '').trim();
      var valEl = labelEl.parentElement.querySelector('.text-2xl');
      if (!valEl) continue;
      if (label === '持仓市值') valEl.textContent = '¥' + fmt(value);
      else if (label === '累计投入') valEl.textContent = '¥' + fmt(cost);
      else if (label === '累计收益') {
        valEl.textContent = (pnl >= 0 ? '+' : '') + '¥' + fmt(pnl);
        valEl.classList.toggle('text-destructive', pnl >= 0);
        valEl.classList.toggle('text-green-600', pnl < 0);
      } else if (label === '收益率') {
        valEl.textContent = (rate >= 0 ? '+' : '') + rate.toFixed(2) + '%';
        valEl.classList.toggle('text-destructive', rate >= 0);
        valEl.classList.toggle('text-green-600', rate < 0);
      }
    }
    kpiPatched = true;
  }
  function syncPageKpi() {
    var grid = kpiGrid();
    if (!grid) return;
    var alt = altTotals();
    var base = basePortfolio();
    var w = (window.LedgerWealth && typeof window.LedgerWealth.totals === 'function')
      ? window.LedgerWealth.totals() : { value: 0, cost: 0, pnl: 0 };
    if (!(alt.value || alt.cost || alt.pnl || w.value || w.cost || w.pnl)) {
      if (kpiPatched) paintKpi(base.value, base.cost, base.pnl, base.cost > 0 ? base.pnl / base.cost * 100 : 0);
      return;
    }
    var value = base.value + alt.value + num(w.value);
    var cost = base.cost + alt.cost + num(w.cost);
    var pnl = base.pnl + alt.pnl + num(w.pnl);
    var rate = cost > 0 ? pnl / cost * 100 : 0;
    paintKpi(value, cost, pnl, rate);
  }

  function addKpiHint() {
    var grid = kpiGrid();
    if (!grid) return;
    var card = grid.children[0];
    if (!card || card.querySelector('.lp-alt-hint')) return;
    var label = card.querySelector('.text-muted-foreground');
    if (!label) return;
    var s = document.createElement('span');
    s.className = 'lp-alt-hint';
    s.style.cssText = 'font-size:10px;color:#94a3b8;margin-left:4px;';
    s.textContent = '含贵金属/期货/理财';
    label.appendChild(s);
  }

  // ---------- 挂载 ----------
  function box() {
    if (location.pathname !== '/investments') return null;
    var main = document.querySelector('main');
    var b = main && main.firstElementChild;
    if (!b || !b.textContent || b.textContent.indexOf('持仓市值') < 0) return null;
    return b;
  }

  function hookDepositRatePicker() {
    var card = depositCard();
    if (!card || card._lpRateHook) return;
    card._lpRateHook = true;
    card.addEventListener('click', function () {
      var tries = 0;
      var timer = setInterval(function () {
        tries++;
        var modal = findDepositModal();
        if (modal) {
          clearInterval(timer);
          injectPicker(modal);
        } else if (tries > 15) clearInterval(timer);
      }, 40);
    });
  }

  function mount() {
    var b = box();
    if (!b) return;
    injectCss();
    if (!b.querySelector('#lp-futures-card')) {
      buildFuturesCard(b);
      refreshFutures(false);
    }
    renderMetalPos();
    renderFutures();
    hookDepositRatePicker();
    addKpiHint();
    syncPageKpi();
  }

  /* 对外暴露投资总市值：基金/存单 + 贵金属/期货 + 定期理财，供「净资产」口径复用 */
  window.__lpInvestTotals = function () {
    try {
      var alt = altTotals();
      var base = basePortfolio();
      var w = (window.LedgerWealth && typeof window.LedgerWealth.totals === 'function')
        ? window.LedgerWealth.totals() : { value: 0, cost: 0, pnl: 0 };
      return {
        value: num(base.value) + num(alt.value) + num(w.value),
        cost: num(base.cost) + num(alt.cost) + num(w.cost),
        pnl: num(base.pnl) + num(alt.pnl) + num(w.pnl)
      };
    } catch (e) {
      return { value: 0, cost: 0, pnl: 0 };
    }
  };

  window.addEventListener('ledger:metals', function () {
    renderMetalPos();
    syncPageKpi();
    window.dispatchEvent(new Event('ledger:alt-changed'));
  });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  mount();
  setInterval(mount, 1000);
  setInterval(function () {
    if (document.visibilityState === 'visible') refreshFutures(false);
  }, 60 * 1000);
})();
