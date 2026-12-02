/* 投资管理页行情层：贵金属实时报价 + 银行存款利率数据
 * 持仓、期货、存款利率面板由 ledger-pro-invest-plus.js 挂载。
 */
(function () {
  'use strict';

  var TERMS = [
    { k: 'cur', l: '活期', m: 0 },
    { k: 'm3', l: '3个月', m: 3 },
    { k: 'm6', l: '6个月', m: 6 },
    { k: 'y1', l: '1年', m: 12 },
    { k: 'y2', l: '2年', m: 24 },
    { k: 'y3', l: '3年', m: 36 },
    { k: 'y5', l: '5年', m: 60 }
  ];
  var CD_TERMS = [
    { k: 'y1', l: '1年', m: 12 },
    { k: 'y2', l: '2年', m: 24 },
    { k: 'y3', l: '3年', m: 36 }
  ];

  var RATES = [
    { bank: '工商银行', type: '国有大行', r: [0.05, 0.65, 0.85, 0.95, 1.05, 1.25, 1.30], url: 'https://www.icbc.com.cn/page/1098160857106124800.html' },
    { bank: '农业银行', type: '国有大行', r: [0.05, 0.65, 0.85, 0.95, 1.05, 1.25, 1.30], url: 'https://www.abchina.com/' },
    { bank: '中国银行', type: '国有大行', r: [0.05, 0.65, 0.85, 0.95, 1.05, 1.25, 1.30], url: 'https://www.bankofchina.com/' },
    { bank: '建设银行', type: '国有大行', r: [0.05, 0.65, 0.85, 0.95, 1.05, 1.25, 1.30], url: 'https://www.ccb.com/' },
    { bank: '交通银行', type: '国有大行', r: [0.05, 0.65, 0.85, 0.95, 1.05, 1.25, 1.30], url: 'https://www.bankcomm.com/' },
    { bank: '邮储银行', type: '国有大行', r: [0.05, 0.65, 0.86, 0.98, 1.05, 1.25, 1.30], url: 'https://www.psbc.com/' },
    { bank: '招商银行', type: '股份制', r: [0.05, 0.65, 0.85, 0.95, 1.05, 1.25, 1.30], url: 'https://www.cmbchina.com/' },
    { bank: '中信银行', type: '股份制', r: [0.05, 0.70, 0.95, 1.15, 1.20, 1.30, 1.35], url: 'https://www.citicbank.com/' },
    { bank: '浦发银行', type: '股份制', r: [0.05, 0.70, 0.95, 1.15, 1.20, 1.30, 1.35], url: 'https://www.spdb.com.cn/' },
    { bank: '兴业银行', type: '股份制', r: [0.05, 0.70, 0.95, 1.15, 1.20, 1.30, 1.35], url: 'https://www.cib.com.cn/' },
    { bank: '光大银行', type: '股份制', r: [0.05, 0.70, 0.95, 1.15, 1.20, 1.30, 1.35], url: 'https://www.cebbank.com/' },
    { bank: '民生银行', type: '股份制', r: [0.05, 0.70, 0.95, 1.15, 1.15, 1.30, 1.35], url: 'https://www.cmbc.com.cn/sy/xqsj/cdll/rmbgrckll/index.htm' },
    { bank: '华夏银行', type: '股份制', r: [0.05, 0.70, 0.95, 1.15, 1.20, 1.30, 1.35], url: 'https://www.hxb.com.cn/' },
    { bank: '平安银行', type: '股份制', r: [0.05, 0.70, 0.95, 1.15, 1.20, 1.30, 1.35], url: 'https://bank.pingan.com/' },
    { bank: '广发银行', type: '股份制', r: [0.05, 0.70, 0.95, 1.15, 1.20, 1.30, 1.35], url: 'https://www.cgbchina.com.cn/' },
    { bank: '北京银行', type: '城商行', r: [0.05, 0.70, 0.95, 1.15, 1.20, 1.30, 1.35], url: 'https://www.bankofbeijing.com.cn/' },
    { bank: '上海银行', type: '城商行', r: [0.05, 0.70, 0.95, 1.15, 1.20, 1.25, 1.30], url: 'https://www.bankofshanghai.com/' },
    { bank: '南京银行', type: '城商行', r: [0.05, 0.70, 0.95, 1.15, null, 1.35, 1.35], url: 'https://www.njcb.com.cn/' },
    { bank: '宁波银行', type: '城商行', r: [0.05, 0.80, 1.05, 1.25, 1.30, 1.55, 1.60], url: 'https://www.nbcb.com.cn/' },
    { bank: '微众银行', type: '民营银行', r: [0.25, 1.10, 1.30, 1.50, 1.60, 1.60, 1.60], url: 'https://www.webank.com/' },
    { bank: '网商银行', type: '民营银行', r: [0.25, 1.10, 1.30, 1.40, 1.55, 1.60, 1.80], url: 'https://www.mynetbank.com/' }
  ];

  var CD_RATES = [
    { bank: '招商银行', type: '股份制', r: [1.55, 1.65, 1.90], url: 'https://www.cmbchina.com/' },
    { bank: '浦发银行', type: '股份制', r: [1.60, 1.70, 1.95], url: 'https://www.spdb.com.cn/' },
    { bank: '民生银行', type: '股份制', r: [1.60, 1.70, 1.95], url: 'https://www.cmbc.com.cn/sy/xqsj/cdll/rmbgrckll/index.htm' },
    { bank: '光大银行', type: '股份制', r: [1.60, 1.70, 1.95], url: 'https://www.cebbank.com/' },
    { bank: '工商银行', type: '国有大行', r: [1.60, 1.60, 1.60], url: 'https://www.icbc.com.cn/' },
    { bank: '建设银行', type: '国有大行', r: [1.55, 1.55, 1.60], url: 'https://www.ccb.com/' }
  ];

  var TYPES = ['全部', '国有大行', '股份制', '城商行', '民营银行'];

  window.LedgerRates = {
    RATES: RATES, CD_RATES: CD_RATES, TERMS: TERMS, CD_TERMS: CD_TERMS, TYPES: TYPES
  };

  var CSS = [
    '.lp-mk-card{background:#fff;border:1px solid #e6eaf2;border-radius:14px;padding:16px 18px;box-shadow:0 2px 10px rgba(20,40,80,.05);margin:0;width:100%;box-sizing:border-box;}',
    '.lp-mk-head{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;}',
    '.lp-mk-title{font-size:16px;font-weight:700;color:#1f2937;display:flex;align-items:center;gap:8px;}',
    '.lp-mk-sub{font-size:12px;color:#94a3b8;margin-top:4px;}',
    '.lp-mk-btn{border:1px solid #dbe3ef;background:#f8fafc;color:#334155;font-size:12px;padding:5px 12px;border-radius:8px;cursor:pointer;}',
    '.lp-mk-btn:hover{border-color:#93c5fd;color:#2563eb;}',
    '.lp-mk-btn:disabled{opacity:.6;cursor:default;}',
    '.lp-metals{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-top:14px;}',
    '.lp-metal{border:1px solid #eef2f8;border-radius:12px;padding:12px 14px;background:linear-gradient(180deg,#fbfdff,#f6f9fd);}',
    '.lp-metal-name{font-size:13px;color:#64748b;display:flex;align-items:center;gap:6px;}',
    '.lp-metal-dot{width:8px;height:8px;border-radius:50%;display:inline-block;}',
    '.lp-metal-price{font-size:22px;font-weight:800;color:#0f172a;margin-top:6px;font-variant-numeric:tabular-nums;line-height:1.2;}',
    '.lp-metal-unit{font-size:11px;color:#94a3b8;margin-left:3px;font-weight:400;}',
    '.lp-metal-chg{display:inline-block;margin-top:6px;font-size:12px;font-weight:600;padding:1px 7px;border-radius:999px;}',
    '.lp-up{color:#dc2626;background:#fef2f2;}',
    '.lp-down{color:#059669;background:#ecfdf5;}',
    '.lp-flat{color:#64748b;background:#f1f5f9;}',
    '.lp-metal-cny{font-size:12px;color:#64748b;margin-top:8px;border-top:1px dashed #e6ebf3;padding-top:6px;}',
    '.lp-metal-err{color:#b45309;background:#fffbeb;border:1px solid #fde68a;border-radius:10px;padding:10px 12px;font-size:12px;margin-top:12px;}',
    '@media (max-width:640px){.lp-metals{grid-template-columns:1fr;}.lp-mk-card{padding:14px;}}'
  ].join('');

  function injectCss() {
    if (document.getElementById('lp-mk-style')) return;
    var s = document.createElement('style');
    s.id = 'lp-mk-style';
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function fmtPct(v) {
    if (v == null || !isFinite(v)) return '—';
    return (v >= 0 ? '+' : '') + v.toFixed(2) + '%';
  }
  function chgClass(v) {
    if (v == null || !isFinite(v)) return 'lp-flat';
    return v > 0 ? 'lp-up' : v < 0 ? 'lp-down' : 'lp-flat';
  }
  function fmtTime(ts) {
    var d = new Date(ts || Date.now());
    function p(n) { return (n < 10 ? '0' : '') + n; }
    return p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }

  var state = { data: null, at: 0, loading: false, error: '' };

  function quoteOf(key) {
    var it = (state.data && state.data.items || []).filter(function (x) { return x.key === key; })[0];
    return it || null;
  }

  function usdCny() {
    return (state.data && state.data.usdCny) || 7.1;
  }

  function refresh(force) {
    if (state.loading) return;
    if (!window.ledgerPro || typeof window.ledgerPro.metals !== 'function') {
      state.error = '当前版本未提供行情接口';
      render(true);
      return;
    }
    if (!force && state.data && Date.now() - state.at < 60 * 1000) return;
    state.loading = true;
    state.error = '';
    render(true);
    window.ledgerPro.metals().then(function (r) {
      state.loading = false;
      if (r && r.ok && r.items && r.items.length) {
        state.data = r;
        state.at = r.at || Date.now();
        state.error = r.stale ? '网络不佳，显示的是上次缓存' : '';
      } else {
        state.error = (r && r.error) ? r.error : '未获取到报价';
      }
      render(true);
      window.dispatchEvent(new CustomEvent('ledger:metals', { detail: state.data }));
    }).catch(function (e) {
      state.loading = false;
      state.error = '获取失败：' + (e && e.message ? e.message : e);
      render(true);
    });
  }

  function tileHtml(it) {
    var intl = it.intl || null;
    var cny = it.cny || null;
    var dot = it.key === 'gold' ? '#d4a017' : it.key === 'silver' ? '#94a3b8' : '#7c8fa6';
    var price = intl
      ? '<div class="lp-metal-price">' + esc(intl.price.toFixed(2)) + '<span class="lp-metal-unit">' + esc(intl.unit) + '</span></div>' +
        '<span class="lp-metal-chg ' + chgClass(intl.changePct) + '">' + fmtPct(intl.changePct) + '</span>'
      : '<div class="lp-metal-price">—</div>';
    var cnyHtml = cny
      ? '<div class="lp-metal-cny">' + esc(cny.name) + ' ' + esc(cny.price.toFixed(2)) + ' ' + esc(cny.unit) +
        ' <span class="' + (cny.changePct >= 0 ? 'lp-up' : 'lp-down') + '" style="background:none;padding:0">' + fmtPct(cny.changePct) + '</span></div>'
      : '';
    return '<div class="lp-metal">' +
      '<div class="lp-metal-name"><span class="lp-metal-dot" style="background:' + dot + '"></span>' + esc(it.name) +
      '<span style="font-size:11px;color:#94a3b8">' + esc(intl ? intl.name : '') + '</span></div>' +
      price + cnyHtml + '</div>';
  }

  function render(forceQuotes) {
    var box = document.getElementById('lp-metal-quotes');
    if (!box) return;
    if (!state.data) {
      box.innerHTML = '<div class="lp-metal-err">' + (state.loading ? '正在获取贵金属报价…' : esc(state.error || '点击刷新获取报价')) + '</div>';
      return;
    }
    if (forceQuotes || !box.querySelector('.lp-metals')) {
      var html = '<div class="lp-metals">';
      (state.data.items || []).forEach(function (it) { html += tileHtml(it); });
      html += '</div>';
      if (state.error) html += '<div class="lp-metal-err">' + esc(state.error) + '</div>';
      box.innerHTML = html;
    }
    var stamp = document.getElementById('lp-metal-stamp');
    if (stamp) stamp.textContent = '更新于 ' + fmtTime(state.at) + ' · 来源新浪财经，仅供参考';
  }

  function buildCard() {
    var card = document.createElement('div');
    card.id = 'lp-metal-card';
    card.className = 'lp-mk-card lp-lay-card';
    card.setAttribute('data-lp-card', 'metal');
    card.innerHTML =
      '<div class="lp-mk-head">' +
        '<div><div class="lp-mk-title">贵金属行情<span style="font-size:11px;color:#94a3b8;font-weight:400">黄金 · 白银 · 铂金</span></div>' +
        '<div class="lp-mk-sub" id="lp-metal-stamp">—</div></div>' +
        '<div style="display:flex;gap:6px;align-items:center"><button type="button" class="lp-mk-btn" id="lp-metal-refresh">刷新行情</button>' +
        '<span id="lp-metal-add-slot"></span></div>' +
      '</div><div id="lp-metal-quotes"></div><div id="lp-metal-pos-slot"></div>';
    card.querySelector('#lp-metal-refresh').addEventListener('click', function () { refresh(true); });
    return card;
  }

  function box() {
    if (location.pathname !== '/investments') return null;
    var main = document.querySelector('main');
    var b = main && main.firstElementChild;
    if (!b || !b.textContent || b.textContent.indexOf('持仓市值') < 0) return null;
    return b;
  }

  function mount() {
    var b = box();
    if (!b) return;
    injectCss();
    var card = document.getElementById('lp-metal-card');
    if (!card) {
      card = buildCard();
      b.appendChild(card);
      render(false);
      refresh(false);
    } else {
      render(false);
    }
  }

  window.LedgerMarket = {
    getData: function () { return state.data; },
    quoteOf: quoteOf,
    usdCny: usdCny,
    refresh: refresh,
    at: function () { return state.at; }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  mount();
  setInterval(mount, 1000);
  setInterval(function () {
    if (document.visibilityState === 'visible' && document.getElementById('lp-metal-card')) refresh(false);
  }, 60 * 1000);
})();
