/* 投资页「收益走势」卡片：多标的收益率曲线 + 金额加权汇总 + 紧凑持仓卡
   数据全部走公共行情接口（基金净值 / 股票日K / 期货·贵金属日K / 指数），
   拿不到历史的标的不画线、不编造数据。 */
(function () {
  'use strict';
  var CARD_ID = 'lp-trend-card';
  var HIDDEN_KEY = 'ledgerpro:invest-trend-hidden-v1';
  var RANGE_KEY = 'ledgerpro:invest-trend-range-v1';
  var SEL_KEY = 'ledgerpro:invest-trend-selected-v1';
  var APP_DATA_KEY = '__miaoda___global____:__app_pac_all_data_v1';
  var PALETTE = ['#e11d48', '#0ea5e9', '#f59e0b', '#7c3aed', '#059669', '#0f766e', '#db2777', '#2563eb', '#65a30d', '#c2410c'];
  var state = {
    range: 180,
    selected: null, // null = 全选
    sse: false,
    spx: false,
    holdings: [],
    series: {},
    dates: [],
    agg: [],
    ready: false,
    loading: false
  };

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  function num(v) { var n = Number(v); return isFinite(n) ? n : 0; }
  function fmt(n, d) {
    var v = num(n);
    return (v < 0 ? '-' : '') + '¥' + Math.abs(v).toLocaleString('zh-CN', { minimumFractionDigits: d == null ? 2 : d, maximumFractionDigits: d == null ? 2 : d });
  }
  function pct(v, d) {
    var n = num(v);
    return (n > 0 ? '+' : '') + n.toFixed(d == null ? 1 : d) + '%';
  }
  function isInvestPage() {
    var p = location.pathname;
    return p.indexOf('invest') >= 0;
  }
  function appDataKey() {
    try {
      if (localStorage.getItem(APP_DATA_KEY) !== null) return APP_DATA_KEY;
      var keys = Object.keys(localStorage);
      for (var i = 0; i < keys.length; i++) if (keys[i].slice(-APP_DATA_KEY.length) === APP_DATA_KEY) return keys[i];
    } catch (e) { /* 忽略 */ }
    return APP_DATA_KEY;
  }
  function readApp() {
    try { return JSON.parse(localStorage.getItem(appDataKey()) || '{}') || {}; } catch (e) { return {}; }
  }
  function readJson(k, def) {
    try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? def : v; } catch (e) { return def; }
  }
  function writeJson(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 忽略 */ }
  }
  function capitalize(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }

  // ---------- 标的识别 ----------
  function holdingKind(h) {
    var t = String(h.type || '').toLowerCase();
    if (t === 'fund') return 'fund';
    if (t === 'stock' || t === 'stock_cn' || t === 'etf') return 'stock';
    if (t === 'metal' || t === 'gold' || t === 'silver' || t === 'platinum') return 'metal';
    if (t === 'futures' || t === 'future') return 'futures';
    if (t === 'deposit') return 'deposit';
    return '';
  }
  // 贵金属：按代码/名称映射到新浪外盘连续合约，拿不到就返回空
  function metalSymbol(h) {
    var s = (String(h.code || '') + ' ' + String(h.name || '')).toLowerCase();
    if (s.indexOf('silver') >= 0 || s.indexOf('银') >= 0) return 'XAG';
    if (s.indexOf('platinum') >= 0 || s.indexOf('铂') >= 0) return 'XPT';
    if (s.indexOf('gold') >= 0 || s.indexOf('金') >= 0) return 'XAU';
    return '';
  }
  function stockSymbol(h) {
    var c = String(h.code || '').trim();
    if (/^(sh|sz|bj)\d{6}$/i.test(c)) return c.toLowerCase();
    if (/^\d{6}$/.test(c)) {
      if (/^(6|9)/.test(c)) return 'sh' + c;
      if (/^(0|3)/.test(c)) return 'sz' + c;
      if (/^(4|8)/.test(c)) return 'bj' + c;
    }
    return '';
  }
  function futSymbol(h) {
    var c = String(h.code || '').trim().toUpperCase();
    return /^[A-Z]{1,2}\d{0,4}$/.test(c) ? c : '';
  }

  // ---------- 公共接口封装 ----------
  function api() { return window.ledgerPro || {}; }
  function loadPoints(kind, h) {
    var lp = api();
    if (kind === 'fund') {
      if (!lp.fundNav) return Promise.resolve([]);
      return lp.fundNav(String(h.code || '')).then(function (r) {
        if (!r || !r.ok || !r.points) return [];
        return r.points.map(function (p) { return { date: p.date, v: num(p.nav) }; }).filter(function (p) { return p.v > 0; });
      }).catch(function () { return []; });
    }
    if (kind === 'stock') {
      var sym = stockSymbol(h);
      if (!sym || !lp.assetHistory) return Promise.resolve([]);
      return lp.assetHistory('stock', sym).then(function (r) {
        if (!r || !r.ok || !r.points) return [];
        return r.points.map(function (p) { return { date: p.date, v: num(p.close) }; }).filter(function (p) { return p.v > 0; });
      }).catch(function () { return []; });
    }
    if (kind === 'futures') {
      var fs = futSymbol(h);
      if (!fs || !lp.assetHistory) return Promise.resolve([]);
      return lp.assetHistory('futures', fs).then(function (r) {
        if (!r || !r.ok || !r.points) return [];
        return r.points.map(function (p) { return { date: p.date, v: num(p.close) }; }).filter(function (p) { return p.v > 0; });
      }).catch(function () { return []; });
    }
    if (kind === 'metal') {
      var ms = metalSymbol(h);
      if (!ms || !lp.assetHistory) return Promise.resolve([]);
      return lp.assetHistory('metal', ms).then(function (r) {
        if (!r || !r.ok || !r.points) return [];
        return r.points.map(function (p) { return { date: p.date, v: num(p.close) }; }).filter(function (p) { return p.v > 0; });
      }).catch(function () { return []; });
    }
    return Promise.resolve([]);
  }
  function loadIndex(key) {
    var lp = api();
    function norm(r) {
      if (!r || !r.ok || !r.points) return [];
      return r.points.map(function (p) { return { date: p.date, v: num(p.close) }; }).filter(function (p) { return p.v > 0; });
    }
    var first = lp.indexHistory
      ? lp.indexHistory(key).then(norm).catch(function () { return []; })
      : Promise.resolve([]);
    return first.then(function (pts) {
      if (pts.length || !lp.assetHistory) return pts;
      return lp.assetHistory('index', key).then(norm).catch(function () { return []; });
    });
  }

  function cutoff() {
    if (!state.range) return '';
    var d = new Date(Date.now() - state.range * 86400000);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  // 把价格序列换算成「区间起点=0」的收益率序列
  function toReturn(points) {
    var cut = cutoff();
    var list = cut ? points.filter(function (p) { return p.date >= cut; }) : points.slice();
    if (list.length < 2) return [];
    var base = list[0].v;
    if (!(base > 0)) return [];
    return list.map(function (p) { return { date: p.date, v: (p.v / base - 1) * 100 }; });
  }
  // 按日期对齐（取并集，缺失日期沿用上一个值）
  function alignSeries(map, dates) {
    var out = {};
    Object.keys(map).forEach(function (k) {
      var src = map[k];
      if (!src || !src.length) return;
      var idx = 0, last = src[0].v, arr = [];
      dates.forEach(function (d) {
        while (idx < src.length && src[idx].date <= d) { last = src[idx].v; idx++; }
        arr.push(last);
      });
      out[k] = arr;
    });
    return out;
  }

  function costOf(h) {
    var c = num(h.totalCost) || num(h.quantity) * num(h.costPrice);
    return c > 0 ? c : 0;
  }
  // 市值：数量×现价；若与总成本明显不匹配（期货/贵金属按金额持仓），按成本等比折算
  function valueOf(h) {
    var q = num(h.quantity);
    var p = num(h.currentPrice) || num(h.costPrice);
    var c = num(h.costPrice);
    var cost = costOf(h);
    var v = q * p;
    if (cost > 0 && c > 0 && (q <= 0 || Math.abs(q * c - cost) / cost > 0.15)) v = cost * (p / c);
    if (v > 0) return v;
    return cost;
  }
  function currentRet(h) {
    var cp = num(h.costPrice);
    var p = num(h.currentPrice);
    if (cp > 0 && p > 0) return (p / cp - 1) * 100;
    return 0;
  }
  function colorOf(h, i) {
    var idx = state.holdings.indexOf(h);
    return PALETTE[(idx >= 0 ? idx : i) % PALETTE.length];
  }

  function selectedIds() {
    if (state.selected == null) return state.holdings.filter(function (h) { return h._hasSeries; }).map(function (h) { return h.id; });
    return state.selected.filter(function (id) {
      var h = byId(id);
      return h && h._hasSeries;
    });
  }
  function byId(id) {
    return state.holdings.filter(function (h) { return h.id === id; })[0];
  }
  function isOn(id) { return selectedIds().indexOf(id) >= 0; }

  // 金额加权汇总：Σ(成本i × 收益率i) / Σ成本i
  function computeAgg() {
    var ids = selectedIds();
    var wsum = 0, acc = [];
    state.dates.forEach(function () { acc.push(0); });
    ids.forEach(function (id) {
      var h = byId(id);
      var arr = alignSeries(state.series, state.dates)[id];
      if (!h || !arr) return;
      var w = costOf(h.raw);
      if (!(w > 0)) return;
      wsum += w;
      for (var i = 0; i < arr.length; i++) acc[i] += w * arr[i];
    });
    state.agg = wsum > 0 ? acc.map(function (v) { return v / wsum; }) : [];
  }
  function aggCurrent() {
    return state.agg.length ? state.agg[state.agg.length - 1] : 0;
  }
  function sumCost(ids) {
    return ids.reduce(function (s, id) { var h = byId(id); return s + (h ? costOf(h.raw) : 0); }, 0);
  }
  function sumValue() {
    return state.holdings.reduce(function (s, h) { return s + valueOf(h.raw); }, 0);
  }
  function sumPnl() {
    return state.holdings.reduce(function (s, h) {
      var r = h.raw;
      return s + (valueOf(r) - costOf(r)) + num(r.dividend);
    }, 0);
  }

  // ---------- 样式 ----------
  function ensureStyle() {
    if (document.getElementById('lp-trend-style')) return;
    var s = document.createElement('style');
    s.id = 'lp-trend-style';
    s.textContent = [
      '#lp-trend-card{background:#fff;border:1px solid #f0e7de;border-radius:14px;margin:0 0 14px;padding:0;overflow:hidden;box-sizing:border-box;width:100%;max-width:100%;grid-column:1/-1;flex:1 1 100%;}',
      '#lp-trend-card .lt-head{display:flex;align-items:center;gap:10px;padding:12px 14px 6px;flex-wrap:wrap;}',
      '#lp-trend-card .lt-head h2{margin:0;font-size:15px;color:#111827;white-space:nowrap;}',
      '#lp-trend-card .lt-sub{font-size:12px;color:#9ca3af;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
      '#lp-trend-card .lt-grow{flex:1 1 auto;min-width:8px;}',
      '#lp-trend-card .lt-seg{display:flex;border:1px solid #e5e7eb;border-radius:8px;overflow:hidden;flex:0 0 auto;}',
      '#lp-trend-card .lt-seg span{font-size:11px;padding:4px 8px;color:#6b7280;cursor:pointer;white-space:nowrap;}',
      '#lp-trend-card .lt-seg span.on{background:#0f766e;color:#fff;}',
      '#lp-trend-card .lt-eye{flex:0 0 auto;height:26px;width:26px;border:1px solid #e5e7eb;border-radius:7px;background:#fff;color:#94a3b8;cursor:pointer;font-size:13px;line-height:1;}',
      '#lp-trend-card .lt-body{display:grid;grid-template-columns:224px minmax(0,1fr);gap:12px;padding:0 14px 10px;}',
      '#lp-trend-card .lt-side{border:1px solid #f1f5f9;border-radius:10px;padding:8px 6px;max-height:330px;overflow:auto;}',
      '#lp-trend-card .lt-side h4{margin:2px 6px 6px;font-size:11px;color:#9ca3af;font-weight:600;}',
      '#lp-trend-card .lt-item{display:flex;align-items:center;gap:7px;padding:5px 6px;border-radius:7px;font-size:12px;cursor:pointer;min-width:0;}',
      '#lp-trend-card .lt-item:hover{background:#f8fafc;}',
      '#lp-trend-card .lt-item .ck{flex:0 0 auto;width:13px;height:13px;border-radius:4px;border:1.5px solid #d1d5db;}',
      '#lp-trend-card .lt-item.on .ck{background:currentColor;border-color:currentColor;position:relative;}',
      '#lp-trend-card .lt-item.on .ck::after{content:"";position:absolute;left:3px;top:1px;width:4px;height:7px;border:1.6px solid #fff;border-top:0;border-left:0;transform:rotate(42deg);}',
      '#lp-trend-card .lt-item .nm{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
      '#lp-trend-card .lt-item .v{flex:0 0 auto;font-size:11px;font-weight:700;}',
      '#lp-trend-card .lt-item.off .nm{color:#9ca3af;}',
      '#lp-trend-card .lt-hr{height:1px;background:#f1f5f9;margin:6px;}',
      '#lp-trend-card .lt-main{min-width:0;}',
      '#lp-trend-card .lt-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin-bottom:8px;}',
      '#lp-trend-card .lt-kpi{background:#fbfdff;border:1px solid #eef2f7;border-radius:9px;padding:6px 9px;min-width:0;}',
      '#lp-trend-card .lt-kpi s{display:block;font-size:11px;color:#9ca3af;text-decoration:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
      '#lp-trend-card .lt-kpi b{display:block;font-size:16px;color:#111827;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
      '#lp-trend-card .lt-kpi b.lt-kpi-sm{font-size:13px;}',
      '#lp-trend-card .lt-kpi-hero{background:#f0fdfa;border-color:#ccfbf1;}',
      '#lp-trend-card .lt-kpi-hero b{font-size:18px;}',
      '#lp-trend-card .lt-plot{position:relative;width:100%;height:250px;}',
      '#lp-trend-card canvas{display:block;width:100%;height:100%;}',
      '#lp-trend-card .lt-tip{position:absolute;pointer-events:none;display:none;background:rgba(17,24,39,.94);color:#fff;font-size:11px;line-height:1.55;padding:6px 8px;border-radius:8px;white-space:nowrap;z-index:5;}',
      '#lp-trend-card .lt-empty{padding:26px 10px;text-align:center;font-size:12px;color:#94a3b8;}',
      '#lp-trend-card .lt-accounts{padding:2px 6px 6px;}',
      '#lp-trend-card .lt-arow{display:flex;align-items:center;gap:8px;padding:7px 6px;border-radius:8px;font-size:12px;}',
      '#lp-trend-card .lt-arow:hover{background:#f8fafc;cursor:pointer;}',
      '#lp-trend-card .lt-arow .nm{flex:0 0 74px;font-weight:600;color:#374151;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
      '#lp-trend-card .lt-arow .cnt{flex:0 0 auto;font-size:11px;color:#9ca3af;}',
      '#lp-trend-card .lt-arow .bar{flex:1 1 auto;min-width:20px;height:6px;border-radius:3px;background:#f1f5f9;display:flex;overflow:hidden;}',
      '#lp-trend-card .lt-arow .bar i{height:100%;}',
      '#lp-trend-card .lt-arow .amt{flex:0 0 auto;min-width:74px;text-align:right;font-weight:700;color:#111827;}',
      '#lp-trend-card .lt-arow .rate{flex:0 0 auto;min-width:52px;text-align:right;font-weight:700;font-size:11px;}',
      '#lp-trend-card .lt-arow .arw{flex:0 0 auto;color:#cbd5e1;font-size:10px;}',
      '#lp-trend-card .lt-detail{margin:0 6px 4px 88px;border-left:2px solid #eef2f7;padding-left:8px;}',
      '#lp-trend-card .lt-drow{display:flex;gap:8px;font-size:11px;color:#475569;padding:3px 0;}',
      '#lp-trend-card .lt-drow .nm{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
      '#lp-trend-card .lt-drow .mv{flex:0 0 68px;text-align:right;color:#94a3b8;}',
      '#lp-trend-card .lt-drow .rt{flex:0 0 54px;text-align:right;font-weight:600;}',
      '#lp-trend-card .lt-foot{padding:0 14px 10px;font-size:11px;color:#9ca3af;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
      '#lp-trend-card .lt-pill{display:none;align-items:center;gap:6px;padding:8px 12px;font-size:12px;color:#64748b;cursor:pointer;}',
      '#lp-trend-card.hidden{display:none;}',
      '#lp-trend-restore{display:none;align-items:center;gap:6px;margin:0 0 12px;padding:7px 12px;border:1px dashed #d6d3d1;border-radius:10px;background:#fbfcfe;color:#64748b;font-size:12px;cursor:pointer;}',
      '#lp-trend-restore.on{display:flex;}',
      '.lt-up{color:#16a34a;}.lt-down{color:#dc2626;}',
      '@media (max-width:900px){',
      '#lp-trend-card .lt-body{grid-template-columns:minmax(0,1fr);}',
      '#lp-trend-card .lt-side{max-height:none;display:flex;gap:6px;overflow-x:auto;border:0;padding:0 0 2px;}',
      '#lp-trend-card .lt-side h4,#lp-trend-card .lt-hr{display:none;}',
      '#lp-trend-card .lt-item{flex:0 0 auto;border:1px solid #e5e7eb;border-radius:999px;padding:4px 9px;}',
      '#lp-trend-card .lt-kpis{grid-template-columns:repeat(2,minmax(0,1fr));}',
      '#lp-trend-card .lt-plot{height:210px;}',
      '}',
      '@media (max-width:640px){',
      '#lp-trend-card{padding:0;}',
      '#lp-trend-card .lt-head{gap:6px;padding:10px 42px 6px 10px;position:relative;}',
      '#lp-trend-card .lt-eye{position:absolute;right:8px;top:9px;height:24px;width:24px;}',
      '#lp-trend-card .lt-seg{order:3;flex:1 1 100%;justify-content:space-between;}',
      '#lp-trend-card .lt-head h2{font-size:14px;}',
      '#lp-trend-card .lt-sub{display:none;}',
      '#lp-trend-card .lt-grow{display:none;}',
      '#lp-trend-card .lt-seg span{padding:3px 7px;font-size:10px;}',
      '#lp-trend-card .lt-body{padding:0 10px 8px;gap:8px;}',
      '#lp-trend-card .lt-side{scrollbar-width:none;-webkit-overflow-scrolling:touch;padding-bottom:6px;}',
      '#lp-trend-card .lt-side::-webkit-scrollbar{display:none;height:0;}',
      '#lp-trend-card .lt-item{font-size:11px;padding:4px 8px;max-width:62vw;}',
      '#lp-trend-card .lt-arow{gap:6px;font-size:11px;padding:6px 2px;}',
      '#lp-trend-card .lt-arow .nm{flex:0 0 52px;font-size:11px;}',
      '#lp-trend-card .lt-arow .cnt{display:none;}',
      '#lp-trend-card .lt-arow .bar{display:none;}',
      '#lp-trend-card .lt-arow .amt{min-width:60px;font-size:12px;}',
      '#lp-trend-card .lt-arow .rate{min-width:40px;font-size:11px;}',
      '#lp-trend-card .lt-detail{margin-left:56px;}',
      '#lp-trend-card .lt-drow .mv{flex:0 0 62px;}',
      '#lp-trend-card .lt-drow .rt{flex:0 0 46px;}',
      '#lp-trend-card .lt-foot{white-space:normal;line-height:1.5;}',
      '}'
    ].join('\n');
    document.head.appendChild(s);
  }

  // ---------- 计算 ----------
  function buildHoldings() {
    var d = readApp();
    var list = (d.investments || []).filter(function (h) { return holdingKind(h) && holdingKind(h) !== 'deposit'; });
    state.holdings = list.map(function (h, i) {
      return {
        id: h.id || ('h' + i),
        raw: h,
        kind: holdingKind(h),
        name: String(h.name || h.code || '持仓'),
        code: String(h.code || ''),
        _hasSeries: false
      };
    });
  }

  function loadAll() {
    if (state.loading) return Promise.resolve();
    state.loading = true;
    var jobs = state.holdings.map(function (h) {
      return loadPoints(h.kind, h.raw).then(function (pts) {
        var ret = toReturn(pts);
        if (ret.length >= 2) {
          state.series[h.id] = ret;
          h._hasSeries = true;
        }
      });
    });
    return Promise.all(jobs).then(function () {
      return Promise.all([loadIndex('sse'), loadIndex('spx')]);
    }).then(function (idx) {
      state.bench = { sse: toReturn(idx[0]), spx: toReturn(idx[1]) };
      rebuildDates();
      state.loading = false;
      state.ready = true;
    }).catch(function () { state.loading = false; });
  }

  function rebuildDates() {
    var set = {};
    Object.keys(state.series).forEach(function (k) {
      state.series[k].forEach(function (p) { set[p.date] = 1; });
    });
    if (state.sse && state.bench && state.bench.sse) state.bench.sse.forEach(function (p) { set[p.date] = 1; });
    if (state.spx && state.bench && state.bench.spx) state.bench.spx.forEach(function (p) { set[p.date] = 1; });
    state.dates = Object.keys(set).sort();
    computeAgg();
  }

  // ---------- 绘图 ----------
  function draw() {
    var card = document.getElementById(CARD_ID);
    if (!card) return;
    var box = card.querySelector('.lt-plot');
    var cv = box && box.querySelector('canvas');
    if (!cv) return;
    var w = box.clientWidth || 320;
    var h = box.clientHeight || 240;
    var dpr = window.devicePixelRatio || 1;
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(h * dpr);
    var ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    var padL = 40, padR = 16, padT = 10, padB = 20;
    var iw = Math.max(10, w - padL - padR);
    var ih = Math.max(10, h - padT - padB);

    var lines = [];
    var ids = selectedIds();
    var srcMap = {};
    ids.forEach(function (id) {
      var h2 = byId(id);
      var arr = state.series[id];
      if (h2 && arr && arr.length) srcMap[id] = arr;
    });
    if (state.sse && state.bench && state.bench.sse && state.bench.sse.length) srcMap.sse = state.bench.sse;
    if (state.spx && state.bench && state.bench.spx && state.bench.spx.length) srcMap.spx = state.bench.spx;
    var aligned = alignSeries(srcMap, state.dates);
    ids.forEach(function (id) {
      var h2 = byId(id);
      if (!h2 || !aligned[id]) return;
      lines.push({ key: id, name: h2.name, color: colorOf(h2), data: aligned[id], w: 1.6 });
    });
    if (state.sse && aligned.sse) lines.push({ key: 'sse', name: '上证指数', color: '#94a3b8', data: aligned.sse, dash: [4, 3], w: 1.2 });
    if (state.spx && aligned.spx) lines.push({ key: 'spx', name: '标普500', color: '#a8a29e', data: aligned.spx, dash: [4, 3], w: 1.2 });
    if (state.agg.length) lines.push({ key: 'agg', name: '汇总', color: '#111827', data: state.agg, w: 2.4 });

    if (!state.dates.length || !lines.length) {
      ctx.fillStyle = '#94a3b8';
      ctx.font = '12px -apple-system, "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('暂无可用的历史行情', w / 2, h / 2);
      return;
    }
    var all = [];
    lines.forEach(function (l) { all = all.concat(l.data); });
    var min = Math.min.apply(null, all), max = Math.max.apply(null, all);
    min = Math.min(min, 0); max = Math.max(max, 0);
    var span = Math.max(2, max - min);
    var y0 = padT + ih / 2;
    var scale = ih / span;

    function Y(v) { return y0 - v * scale; }
    function X(i) { return padL + (state.dates.length > 1 ? (i / (state.dates.length - 1)) * iw : iw / 2); }

    // 网格
    var stepVals = [max, (max + min) / 2, min];
    ctx.textAlign = 'right';
    ctx.font = '10px -apple-system, "Microsoft YaHei", sans-serif';
    stepVals.forEach(function (v, idx) {
      var y = Y(v);
      ctx.strokeStyle = idx === 1 ? '#e2e8f0' : '#f1f5f9';
      ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(padL + iw, y); ctx.stroke();
      ctx.fillStyle = '#9ca3af';
      ctx.fillText(pct(v, 0), padL - 5, y + 3);
    });

    // 日期标签
    ctx.textAlign = 'center';
    ctx.fillStyle = '#9ca3af';
    var nLab = Math.min(6, state.dates.length);
    for (var k = 0; k < nLab; k++) {
      var pi = Math.round((k / Math.max(1, nLab - 1)) * (state.dates.length - 1));
      var tx = Math.min(Math.max(X(pi), padL + 10), w - padR - 10);
      ctx.fillText(shortDate(state.dates[pi]), tx, h - 5);
    }

    // 曲线
    lines.forEach(function (l) {
      var arr = l.data;
      if (!arr || !arr.length) return;
      ctx.beginPath();
      ctx.lineWidth = l.w;
      ctx.strokeStyle = l.color;
      ctx.setLineDash(l.dash || []);
      for (var i = 0; i < arr.length; i++) {
        var x = X(i), y = Y(arr[i]);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.setLineDash([]);
    });
    if (state.hoverIdx != null) {
      var hx = X(state.hoverIdx);
      ctx.strokeStyle = 'rgba(17,24,39,.18)';
      ctx.beginPath(); ctx.moveTo(hx, padT); ctx.lineTo(hx, padT + ih); ctx.stroke();
    }
    card._lines = lines;
  }
  function shortDate(d) {
    if (!d) return '';
    var p = d.split('-');
    return p.length >= 2 ? Number(p[1]) + '/' + Number(p[2] || 1) : d;
  }

  // ---------- 渲染 ----------
  function renderList() {
    var card = document.getElementById(CARD_ID);
    if (!card) return;
    var side = card.querySelector('.lt-side');
    var rows = state.holdings.map(function (h) {
      var on = isOn(h.id);
      var ret = currentRet(h.raw);
      var cls = ret >= 0 ? 'lt-up' : 'lt-down';
      var st = h._hasSeries ? '' : ' title="该标的暂无历史行情，不参与曲线"';
      return '<div class="lt-item ' + (on ? 'on' : 'off') + '" data-id="' + h.id + '" style="color:' + colorOf(h) + '"' + st + '>' +
        '<i class="ck"></i><span class="nm" title="' + esc(h.name) + '">' + esc(h.name) + '</span>' +
        '<span class="v ' + (on && h._hasSeries ? cls : '') + '">' + (h._hasSeries ? pct(ret) : '—') + '</span></div>';
    }).join('');
    side.innerHTML = '<h4>持仓标的</h4>' + (rows || '<div class="lt-empty">没有可画曲线的持仓</div>') +
      '<div class="lt-hr"></div>' +
      '<div class="lt-item ' + (state.sse ? 'on' : 'off') + ' lt-bench" data-bench="sse" style="color:#94a3b8"><i class="ck"></i><span class="nm">上证指数</span><span class="v">' + benchText('sse') + '</span></div>' +
      '<div class="lt-item ' + (state.spx ? 'on' : 'off') + ' lt-bench" data-bench="spx" style="color:#a8a29e"><i class="ck"></i><span class="nm">标普 500</span><span class="v">' + benchText('spx') + '</span></div>' +
      '<div class="lt-hr"></div>' +
      '<div class="lt-item on" style="color:#111827"><i class="ck"></i><span class="nm"><b>汇总（金额加权）</b></span><span class="v">' + pct(aggCurrent()) + '</span></div>';
  }

  function benchText(key) {
    var arr = state.bench && state.bench[key];
    if (!arr || !arr.length) return '—';
    return pct(arr[arr.length - 1].v);
  }
  function renderKpis() {
    var card = document.getElementById(CARD_ID);
    var k = card.querySelector('.lt-kpis');
    var ids = selectedIds();
    var agg = aggCurrent();
    var best = null, worst = null;
    ids.forEach(function (id) {
      var h = byId(id);
      var arr = state.series[id];
      if (!h || !arr || !arr.length) return;
      var v = arr[arr.length - 1].v;
      if (!best || v > best.v) best = { name: h.name, v: v };
      if (!worst || v < worst.v) worst = { name: h.name, v: v };
    });
    function dim(name, val) {
      return '<div class="lt-kpi"><s>' + name + '</s><b class="lt-kpi-sm ' + (val >= 0 ? 'lt-up' : 'lt-down') + '">' + pct(val) + '</b></div>';
    }
    k.innerHTML =
      '<div class="lt-kpi lt-kpi-hero"><s>汇总收益率（已选 ' + ids.length + ' 项）</s><b class="' + (agg >= 0 ? 'lt-up' : 'lt-down') + '">' + pct(agg, 2) + '</b></div>' +
      (best ? '<div class="lt-kpi"><s>区间最佳 · ' + esc(clip(best.name, 10)) + '</s><b class="lt-kpi-sm ' + (best.v >= 0 ? 'lt-up' : 'lt-down') + '">' + pct(best.v) + '</b></div>' : '<div class="lt-kpi"><s>区间最佳</s><b class="lt-kpi-sm">—</b></div>') +
      (worst ? '<div class="lt-kpi"><s>区间最差 · ' + esc(clip(worst.name, 10)) + '</s><b class="lt-kpi-sm ' + (worst.v >= 0 ? 'lt-up' : 'lt-down') + '">' + pct(worst.v) + '</b></div>' : '<div class="lt-kpi"><s>区间最差</s><b class="lt-kpi-sm">—</b></div>') +
      '<div class="lt-kpi"><s>曲线覆盖</s><b class="lt-kpi-sm" style="color:#475569">' + ids.length + ' / ' + state.holdings.length + ' 项</b></div>';
    card.querySelector('.lt-foot').setAttribute('data-cover', ids.length + '/' + state.holdings.length);
  }
  function clip(s, n) {
    s = String(s || '');
    return s.length > n ? s.slice(0, n) + '…' : s;
  }
  function contributionText() {
    var groups = { fund: 0, stock: 0, metal: 0, futures: 0 };
    var total = 0;
    state.holdings.forEach(function (h) {
      var p = (valueOf(h.raw) - costOf(h.raw)) + num(h.raw.dividend);
      if (!(p > 0)) return;
      groups[h.kind] = (groups[h.kind] || 0) + p;
      total += p;
    });
    if (!(total > 0)) return '暂无正收益';
    var label = { fund: '基金', stock: '股票', metal: '贵金属', futures: '期货' };
    return Object.keys(groups).filter(function (g) { return groups[g] > 0; })
      .sort(function (a, b) { return groups[b] - groups[a]; })
      .slice(0, 3)
      .map(function (g) { return label[g] + ' ' + Math.round((groups[g] / total) * 100) + '%'; })
      .join(' · ');
  }

  function renderAccounts() {
    var card = document.getElementById(CARD_ID);
    var box = card.querySelector('.lt-accounts');
    var groups = [];
    state.holdings.forEach(function (h) {
      var key = h.kind;
      var g = groups.filter(function (x) { return x.kind === key; })[0];
      if (!g) { g = { kind: key, name: groupName(key), items: [] }; groups.push(g); }
      g.items.push(h);
    });
    var html = groups.map(function (g) {
      var total = g.items.reduce(function (s, h) { return s + valueOf(h.raw); }, 0);
      var cost = g.items.reduce(function (s, h) { return s + costOf(h.raw); }, 0);
      var rate = cost > 0 ? ((total - cost) / cost) * 100 : 0;
      var bars = g.items.map(function (h) {
        var w = total > 0 ? Math.round((valueOf(h.raw) / total) * 100) : 0;
        return '<i style="width:' + w + '%;background:' + colorOf(h) + '"></i>';
      }).join('');
      var detail = g.items.map(function (h) {
        var rt = currentRet(h.raw);
        return '<div class="lt-drow"><span class="nm">' + esc(h.name) + '</span><span class="mv">' + fmt(valueOf(h.raw), 0) + '</span><span class="rt ' + (rt >= 0 ? 'lt-up' : 'lt-down') + '">' + pct(rt) + '</span></div>';
      }).join('');
      return '<div class="lt-agroup" data-g="' + g.kind + '">' +
        '<div class="lt-arow"><span class="nm">' + g.name + '</span><span class="cnt">' + g.items.length + ' 项</span>' +
        '<span class="bar">' + bars + '</span>' +
        '<span class="amt">' + fmt(total, 0) + '</span>' +
        '<span class="rate ' + (rate >= 0 ? 'lt-up' : 'lt-down') + '">' + pct(rate) + '</span>' +
        '<span class="arw">▸</span></div>' +
        '<div class="lt-detail" style="display:none">' + detail + '</div></div>';
    }).join('');
    box.innerHTML = html || '<div class="lt-empty">暂无持仓</div>';
  }
  function groupName(kind) {
    return { fund: '基金账户', stock: '股票账户', metal: '贵金属', futures: '期货保证金', deposit: '存单' }[kind] || kind;
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function renderAll() {
    var card = document.getElementById(CARD_ID);
    if (!card) return;
    renderList();
    renderKpis();
    renderAccounts();
    card.querySelector('.lt-foot').textContent = state.dates.length
      ? '曲线为各自持仓收益率（起点=0%），汇总按持仓成本加权；成本线已移除 · 数据来源：东方财富 / 新浪财经'
      : '正在获取历史行情…';
    draw();
  }

  // ---------- 事件 ----------
  function bindCard(card) {
    card.addEventListener('click', function (e) {
      var eye = e.target.closest('.lt-eye');
      if (eye) {
        var hidden = !card.classList.contains('hidden');
        card.classList.toggle('hidden', hidden);
        writeJson(HIDDEN_KEY, hidden ? 1 : 0);
        var chip2 = document.getElementById('lp-trend-restore');
        if (chip2) chip2.classList.toggle('on', hidden);
        if (!hidden) setTimeout(draw, 30);
        return;
      }
      var pill = e.target.closest('.lt-pill');
      if (pill) {
        card.classList.remove('hidden');
        writeJson(HIDDEN_KEY, 0);
        setTimeout(draw, 30);
        return;
      }
      var seg = e.target.closest('.lt-seg span');
      if (seg) {
        state.range = Number(seg.dataset.r) || 0;
        writeJson(RANGE_KEY, state.range);
        $$('.lt-seg span', card).forEach(function (x) { x.classList.toggle('on', x === seg); });
        refreshSeries();
        return;
      }
      var item = e.target.closest('.lt-item');
      if (item) {
        if (item.dataset.bench) {
          state[item.dataset.bench] = !state[item.dataset.bench];
          rebuildDates(); renderAll();
          return;
        }
        var id = item.dataset.id;
        if (!id) return;
        var ids = selectedIds();
        var i = ids.indexOf(id);
        if (i >= 0) {
          if (ids.length <= 1) return; // 至少留一条
          ids.splice(i, 1);
        } else {
          ids.push(id);
        }
        state.selected = state.holdings.filter(function (h) { return h._hasSeries; })
          .map(function (h) { return h.id; })
          .filter(function (x) { return ids.indexOf(x) >= 0; });
        writeJson(SEL_KEY, state.selected);
        computeAgg();
        renderAll();
        return;
      }
      var arow = e.target.closest('.lt-arow');
      if (arow) {
        var g = arow.parentElement;
        var det = g.querySelector('.lt-detail');
        var open = det.style.display !== 'none';
        det.style.display = open ? 'none' : 'block';
        arow.querySelector('.arw').textContent = open ? '▸' : '▾';
      }
    });
    var plot = card.querySelector('.lt-plot');
    plot.addEventListener('mousemove', function (e) {
      if (!state.dates.length) return;
      var r = plot.getBoundingClientRect();
      var w = r.width, padL = 40, padR = 16;
      var iw = Math.max(10, w - padL - padR);
      var ratio = (e.clientX - r.left - padL) / iw;
      var idx = Math.max(0, Math.min(state.dates.length - 1, Math.round(ratio * (state.dates.length - 1))));
      state.hoverIdx = idx;
      var tip = card.querySelector('.lt-tip');
      var lines = (card._lines || []).slice().sort(function (a, b) { return b.data[idx] - a.data[idx]; }).slice(0, 5);
      var html = '<b>' + state.dates[idx] + '</b>';
      lines.forEach(function (l) {
        html += '<br>' + l.name + ' ' + pct(l.data[idx]);
      });
      tip.innerHTML = html;
      tip.style.display = 'block';
      var tw = tip.offsetWidth || 120;
      var left = Math.min(Math.max(6, e.clientX - r.left + 10), Math.max(6, w - tw - 6));
      tip.style.left = left + 'px';
      tip.style.top = '6px';
      draw();
    });
    plot.addEventListener('mouseleave', function () {
      state.hoverIdx = null;
      card.querySelector('.lt-tip').style.display = 'none';
      draw();
    });
    if (window.ResizeObserver) {
      new ResizeObserver(function () { draw(); }).observe(plot);
    }
  }

  function refreshSeries() {
    var cut = cutoff();
    var jobs = state.holdings.map(function (h) {
      return loadPoints(h.kind, h.raw).then(function (pts) {
        var ret = toReturn(pts);
        if (ret.length >= 2) { state.series[h.id] = ret; h._hasSeries = true; }
        else { delete state.series[h.id]; h._hasSeries = false; }
      });
    });
    Promise.all(jobs).then(function () {
      rebuildDates();
      renderAll();
    });
  }

  // ---------- 挂载 ----------
  function build() {
    ensureStyle();
    // 整行铺满：挂在页面容器里、位于 12 栅格小组件之上
    var grid = document.querySelector('main .grid.grid-cols-12');
    var host = (grid && grid.parentElement) || document.querySelector('main .space-y-6') || document.querySelector('main');
    var anchor = grid || (host && host.querySelector('.grid')) || null;
    if (!host) return null;
    var card = document.getElementById(CARD_ID);
    if (!card) {
      card = document.createElement('div');
      card.id = CARD_ID;
      card.innerHTML =
        '<div class="lt-head"><h2>投资收益走势</h2><span class="lt-sub">统一按收益率 % 对比 · 起点=0%</span>' +
        '<span class="lt-grow"></span>' +
        '<div class="lt-seg"><span data-r="30">1月</span><span data-r="90">3月</span><span data-r="180" class="on">6月</span><span data-r="365">1年</span><span data-r="0">全部</span></div>' +
        '<button class="lt-eye" title="隐藏这张卡片">◉</button></div>' +
        '<div class="lt-body"><div class="lt-side"></div><div class="lt-main">' +
        '<div class="lt-kpis"></div><div class="lt-plot"><canvas></canvas><div class="lt-tip"></div></div></div></div>' +
        '<div class="lt-accounts"></div><div class="lt-foot"></div>';
      bindCard(card);
    }
    function place(el) {
      if (anchor && anchor.parentElement === host) {
        if (el.nextElementSibling !== anchor) host.insertBefore(el, anchor);
      } else if (el.parentElement !== host) {
        host.appendChild(el);
      }
    }
    place(card);
    var chip = document.getElementById('lp-trend-restore');
    if (!chip) {
      chip = document.createElement('div');
      chip.id = 'lp-trend-restore';
      chip.innerHTML = '◉ 投资收益走势已隐藏 · 点击展开';
      chip.addEventListener('click', function () {
        writeJson(HIDDEN_KEY, 0);
        card.classList.remove('hidden');
        chip.classList.remove('on');
        setTimeout(draw, 30);
      });
    }
    place(chip);
    // 旧的「总额走势」那格整体隐藏（含它自己的工具条），只保留下方持仓明细
    var oldBox = document.querySelector('.lp-chart-box,.lp-legend');
    if (oldBox && grid) {
      var wr = oldBox;
      while (wr && wr.parentElement !== grid) wr = wr.parentElement;
      if (wr && wr.id !== CARD_ID) wr.style.display = 'none';
    }
    $$('.lp-chart-box,.lp-legend,.lp-head-actions,.lp-toggle,.lp-range').forEach(function (n) { n.style.display = 'none'; });
    var oldTitle = host.querySelector('.lp-title span');
    if (oldTitle) oldTitle.textContent = '持仓成本与可用资金';
    var oldSub = host.querySelector('.lp-title .lp-sub');
    if (oldSub) oldSub.textContent = '按数量 / 平均成本价维护，改完即重算投资总额';
    // 恢复范围与选择
    var r = readJson(RANGE_KEY, 180);
    state.range = Number(r) || 0;
    $$('.lt-seg span', card).forEach(function (x) { x.classList.toggle('on', Number(x.dataset.r) === state.range); });
    var sel = readJson(SEL_KEY, null);
    state.selected = Array.isArray(sel) ? sel : null;
    var hid = readJson(HIDDEN_KEY, 0);
    card.classList.toggle('hidden', !!hid);
    var chipNow = document.getElementById('lp-trend-restore');
    if (chipNow) chipNow.classList.toggle('on', !!hid);
    return card;
  }

  var mounted = false;
  function mount() {
    if (!isInvestPage()) return;
    var card = build();
    if (!card) return;
    if (!mounted) {
      mounted = true;
      buildHoldings();
      loadAll().then(function () { renderAll(); });
    } else if (state.ready) {
      renderAll();
    }
  }

  setInterval(mount, 900);
  setTimeout(mount, 400);
})();
