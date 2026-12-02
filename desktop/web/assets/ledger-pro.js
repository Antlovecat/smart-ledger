/* 智能记账本 · 增强层：投资总额曲线 + 可用资金
   独立于主程序包运行，只读写同一份 localStorage 业务数据，不侵入原有渲染。 */
(function () {
  'use strict';
  const KEY = '__miaoda___global____:__app_pac_all_data_v1';
  const HKEY = 'ledgerpro:invest-history-v1';
  const SKEY = '__miaoda___global____:__app_pac_snapshots_v1';

  const readData = () => {
    try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; }
  };
  const writeData = (d) => {
    try { localStorage.setItem(KEY, JSON.stringify(d)); return true; } catch (e) { return false; }
  };
  const fmt = (n) => (Number(n) || 0).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const fmtShort = (n) => {
    const v = Number(n) || 0;
    if (Math.abs(v) >= 10000) return (v / 10000).toFixed(2) + '万';
    return v.toFixed(0);
  };
  const today = () => {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  };
  const dateOf = (iso) => {
    const d = new Date(iso);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  };

  // ---------- 组合计算 ----------
  function investValue(d) {
    return (d.investments || []).reduce((sum, i) => {
      if (i.type === 'deposit' && i.deposit) {
        return sum + (Number(i.deposit.principal) || 0) + (Number(i.deposit.expectedInterest) || 0);
      }
      if (i.type === 'fund' && i.fundType === 'money') return sum + (Number(i.quantity) || 0) * 1;
      return sum + (Number(i.quantity) || 0) * (Number(i.currentPrice) || 0);
    }, 0);
  }
  function investCost(d) {
    return (d.investments || []).reduce((sum, i) => {
      if (i.type === 'deposit' && i.deposit) return sum + (Number(i.deposit.principal) || 0);
      return sum + (Number(i.totalCost) || (Number(i.quantity) || 0) * (Number(i.costPrice) || 0));
    }, 0);
  }
  function availableCash(d) {
    return (d.accounts || []).filter((a) => a.type === 'investment' && !a.archived)
      .reduce((s, a) => s + (a.availableCash != null ? Number(a.availableCash) : Number(a.balance) || 0), 0);
  }
  function altTotals() {
    try {
      if (window.LedgerAlt && typeof window.LedgerAlt.totals === 'function') {
        const a = window.LedgerAlt.totals();
        return { value: Number(a.value) || 0, cost: Number(a.cost) || 0, realized: Number(a.realized) || 0 };
      }
    } catch (e) { /* 忽略 */ }
    return { value: 0, cost: 0, realized: 0 };
  }
  function portfolio(d) {
    const alt = altTotals();
    const value = investValue(d) + alt.value;
    const cost = investCost(d) + alt.cost;
    const avail = availableCash(d);
    // 投资总额 = 投资账户可用资金 + 各股票/基金/定存/贵金属/期货持仓
    return { value, cost, avail, total: cost + avail, pnl: value - cost + alt.realized, mv: value + avail };
  }

  // ---------- 历史 ----------
  const HIST_VER = '4';
  try {
    if (localStorage.getItem('ledgerpro:hist-ver') !== HIST_VER) {
      localStorage.removeItem('ledgerpro:invest-history-v1');
      localStorage.setItem('ledgerpro:hist-ver', HIST_VER);
    }
  } catch (e) { /* 忽略 */ }
  function loadHistory() {
    try {
      const h = JSON.parse(localStorage.getItem(HKEY) || '[]');
      return Array.isArray(h) ? h : [];
    } catch (e) { return []; }
  }
  function saveHistory(h) {
    try { localStorage.setItem(HKEY, JSON.stringify(h)); } catch (e) { /* 忽略 */ }
  }
  function upsertToday(p) {
    const h = loadHistory();
    const d = today();
    const idx = h.findIndex((x) => x.d === d);
    const point = { d, total: +p.total.toFixed(2), pnl: +p.pnl.toFixed(2), avail: +p.avail.toFixed(2), mv: +p.mv.toFixed(2), alt: altTotals().value || altTotals().cost ? 1 : 0 };
    if (idx >= 0) h[idx] = point; else h.push(point);
    h.sort((a, b) => a.d.localeCompare(b.d));
    saveHistory(h);
    return h;
  }
  // 用应用内快照补齐最近几天（真实保存过的历史数据）
  function seedFromSnapshots() {
    let snaps = [];
    try { snaps = JSON.parse(localStorage.getItem(SKEY) || '[]'); } catch (e) { snaps = []; }
    if (!Array.isArray(snaps) || !snaps.length) return;
    const h = loadHistory();
    let changed = false;
    snaps.forEach((s) => {
      if (!s || !s.data) return;
      const d = dateOf(s.createdAt || Date.now());
      if (h.some((x) => x.d === d)) return;
      const p = portfolio(s.data);
      if (!(p.total > 0)) return;
      h.push({ d, total: +p.total.toFixed(2), pnl: +p.pnl.toFixed(2), avail: +p.avail.toFixed(2), mv: +p.mv.toFixed(2), seed: 1 });
      changed = true;
    });
    if (changed) {
      h.sort((a, b) => a.d.localeCompare(b.d));
      saveHistory(h);
    }
  }

  // ---------- 指数 ----------
  const indexCache = {};
  async function getIndex(key) {
    if (indexCache[key]) return indexCache[key];
    try {
      const r = key === 'fut' || key === 'metal'
        ? (window.ledgerPro && window.ledgerPro.altHistory ? await window.ledgerPro.altHistory(key) : null)
        : await window.ledgerPro.indexHistory(key);
      if (r && r.ok && r.points) {
        indexCache[key] = r.points.map((p) => ({ d: p.date || p.d, v: p.close != null ? p.close : p.v }));
        return indexCache[key];
      }
    } catch (e) { /* 忽略 */ }
    return [];
  }

  // 用基金历史净值 + 定存利息回溯估算过去一年组合市值（按当前持仓，标注为估算）
  let backfilling = false;
  async function backfillHistory() {
    if (backfilling) return;
    const d = readData();
    const funds = (d.investments || []).filter((i) => i.type === 'fund' && /^\d{6}$/.test(i.code || ''));
    if (!funds.length) return;
    if (loadHistory().length >= 8) return;
    backfilling = true;
    try {
      const navs = {};
      for (const f of funds) {
        const r = await window.ledgerPro.fundNav(f.code);
        if (r && r.ok) navs[f.code] = r.points;
      }
      if (!Object.keys(navs).length) return;
      const h = loadHistory();
      const known = new Set(h.map((x) => x.d));
      const avail = availableCash(d);
      const deposits = (d.investments || []).filter((i) => i.type === 'deposit');
      const DAYS = 250;
      const points = [];
      for (let k = DAYS; k >= 0; k--) {
        const dt = new Date(Date.now() - k * 86400000);
        const ds = dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0') + '-' + String(dt.getDate()).padStart(2, '0');
        if (known.has(ds)) continue;
        let value = avail;
        let cost = 0;
        let ok = false;
        for (const f of funds) {
          const list = navs[f.code] || [];
          // 找到 <= ds 的最近净值
          let nav = null;
          for (let i = list.length - 1; i >= 0; i--) {
            if (list[i].date <= ds) { nav = list[i].nav; break; }
          }
          const qty = Number(f.quantity) || 0;
          if (nav != null && qty) { value += qty * nav; ok = true; }
          cost += Number(f.totalCost) || qty * (Number(f.costPrice) || 0);
        }
        for (const dep of deposits) {
          const principal = Number(dep.deposit && dep.deposit.principal) || Number(dep.totalCost) || 0;
          value += principal + (Number(dep.deposit && dep.deposit.expectedInterest) || 0);
          cost += principal;
          ok = true;
        }
        if (ok && value > 0) points.push({ d: ds, total: +(cost + avail).toFixed(2), pnl: +(value - cost).toFixed(2), avail: +avail.toFixed(2), mv: +(value + avail).toFixed(2), est: 1 });
      }
      if (!points.length) return;
      h.push(...points);
      h.sort((a, b) => a.d.localeCompare(b.d));
      saveHistory(h);
      if (panel && panel.isConnected) {
        drawChart(panel);
        const legend = panel.querySelector('.lp-legend');
        if (!legend.querySelector('.est-note')) {
          const n = el('span', 'lp-note est-note', '· 历史段为按当前持仓回溯估算');
          legend.appendChild(n);
        }
      }
    } catch (e) { /* 忽略 */ }
    backfilling = false;
  }

  // ---------- 面板 ----------
  let panel = null;
  let chartState = {
    range: 90, sse: true, spx: false, fut: false, metal: false
  };
  // 成本线（可用资金 + 持仓成本）与市值线（可用资金 + 持仓市值）同时画在图上
  const costVal = (p) => Number(p.total) || 0;
  const mvVal = (p) => (p.mv != null ? Number(p.mv) : (Number(p.total) || 0) + (Number(p.pnl) || 0));

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function buildPanel() {
    const wrap = el('div', 'lp-panel');
    wrap.innerHTML = `
      <div class="lp-panel-head">
        <div class="lp-title">
          <span>投资总额走势</span>
          <span class="lp-sub">成本线 vs 市值线 · 两线之差就是浮动盈亏 · 双击放大</span>
        </div>
        <div class="lp-head-actions">
          <div class="lp-toggle" data-k="sse">上证指数</div>
          <div class="lp-toggle" data-k="spx">标普500</div>
          <div class="lp-toggle" data-k="fut">期货</div>
          <div class="lp-toggle" data-k="metal">贵金属</div>
          <div class="lp-range">
            <button data-r="30">30天</button><button data-r="90" class="on">90天</button><button data-r="365">1年</button><button data-r="0">全部</button>
          </div>
        </div>
      </div>
      <div class="lp-chart-box">
        <canvas class="lp-canvas"></canvas>
        <div class="lp-tip"></div>
        <div class="lp-empty">还没有足够的历史点，明天打开软件就会自动续上一个点</div>
      </div>
      <div class="lp-legend">
        <span><i class="dot total"></i>投资总额（成本）</span>
        <span><i class="dot mv"></i>投资总额（市值）</span>
        <span><i class="dot sse"></i>上证指数(归一)</span>
        <span><i class="dot spx"></i>标普500(归一)</span>
        <span><i class="dot fut"></i>期货综合(归一)</span>
        <span><i class="dot metal"></i>贵金属综合(归一)</span>
        <span class="lp-spacer"></span>
        <span class="lp-kpi">总额(成本) <b class="kpi-cost">--</b></span>
        <span class="lp-kpi">总额(市值) <b class="kpi-mv">--</b></span>
        <span class="lp-kpi">浮动盈亏 <b class="kpi-pnl">--</b></span>
        <span class="lp-kpi">可用资金 <b class="kpi-avail">--</b></span>
      </div>
      <div class="lp-detail-head">
        <button type="button" class="lp-detail-toggle">持仓与资金明细 <span class="lp-detail-arrow">▾</span></button>
      </div>
      <div class="lp-detail-body" style="display:none">
        <div class="lp-cost">
          <div class="lp-cash-head">
            <span>持仓成本（数量 / 平均成本价，改完即重算投资总额）</span>
            <button class="lp-cost-save">保存持仓成本</button>
          </div>
          <div class="lp-cost-list"></div>
        </div>
        <div class="lp-cash">
          <div class="lp-cash-head">
            <span>可用资金（每天录入，计入投资总额）</span>
            <button class="lp-cash-save">保存今日可用资金</button>
          </div>
          <div class="lp-cash-list"></div>
        </div>
      </div>`;

    // 事件
    wrap.querySelectorAll('.lp-toggle').forEach((b) => {
      b.classList.toggle('on', !!chartState[b.dataset.k]);
      b.addEventListener('click', () => {
        const k = b.dataset.k;
        chartState[k] = !chartState[k];
        b.classList.toggle('on', chartState[k]);
        drawChart(wrap);
      });
    });
    wrap.querySelectorAll('.lp-range button').forEach((b) => {
      b.addEventListener('click', () => {
        wrap.querySelectorAll('.lp-range button').forEach((x) => x.classList.remove('on'));
        b.classList.add('on');
        chartState.range = Number(b.dataset.r);
        drawChart(wrap);
      });
    });
    wrap.querySelector('.lp-detail-toggle').addEventListener('click', () => {
      const body = wrap.querySelector('.lp-detail-body');
      const arrow = wrap.querySelector('.lp-detail-arrow');
      const open = body.style.display !== 'none';
      body.style.display = open ? 'none' : '';
      arrow.textContent = open ? '▾' : '▴';
    });
    const canvas = wrap.querySelector('.lp-canvas');
    canvas.addEventListener('mousemove', (ev) => onHover(wrap, ev));
    canvas.addEventListener('mouseleave', () => hideTip(wrap));
    canvas.addEventListener('dblclick', () => openFullView());

    const saveBtn = wrap.querySelector('.lp-cash-save');
    saveBtn.addEventListener('click', () => saveCash(wrap));
    wrap.querySelector('.lp-cost-save').addEventListener('click', () => saveCost(wrap));
    return wrap;
  }

  // ---------- 持仓成本 ----------
  function costOf(i) {
    if (i.type === 'deposit' && i.deposit) return Number(i.deposit.principal) || 0;
    if (i.totalCost != null) return Number(i.totalCost);
    return (Number(i.quantity) || 0) * (Number(i.costPrice) || 0);
  }
  function renderCost(wrap) {
    const d = readData();
    const list = wrap.querySelector('.lp-cost-list');
    const invs = (d.investments || []);
    list.innerHTML = '';
    if (!invs.length) {
      list.innerHTML = '<div class="lp-cash-empty">还没有股票/基金/定存，去投资管理里添加后会出现在这里。</div>';
      return;
    }
    invs.forEach((i) => {
      const isDep = i.type === 'deposit';
      const tag = i.type === 'stock' ? '股票' : i.type === 'fund' ? '基金' : isDep ? '定存' : '其他';
      const qty = Number(i.quantity) || 0;
      const price = Number(i.costPrice) || (qty ? costOf(i) / qty : 0);
      const row = el('div', 'lp-cost-row');
      row.dataset.id = i.id;
      row.innerHTML = `<span class="lp-cost-name"><b>${i.name || i.code || '未命名'}</b><i class="lp-tag">${tag}</i></span>
        ${isDep
          ? `<span class="lp-cost-dep">本金 ${fmt(costOf(i))} 元</span>`
          : `<label class="lp-mini">数量<input class="lp-cost-qty" type="number" step="0.01" value="${qty}" /></label>
             <label class="lp-mini">成本价<input class="lp-cost-price" type="number" step="0.0001" value="${price.toFixed(4)}" /></label>`}
        <span class="lp-cost-sum">成本 <b>${fmt(costOf(i))}</b></span>`;
      list.appendChild(row);
    });
  }

  function saveCost(wrap) {
    const d = readData();
    let changed = false;
    wrap.querySelectorAll('.lp-cost-row').forEach((row) => {
      const inv = (d.investments || []).find((x) => x.id === row.dataset.id);
      if (!inv || inv.type === 'deposit') return;
      const qEl = row.querySelector('.lp-cost-qty');
      const pEl = row.querySelector('.lp-cost-price');
      if (!qEl || !pEl) return;
      const qty = Number(qEl.value);
      const price = Number(pEl.value);
      if (!Number.isFinite(qty) || !Number.isFinite(price) || qty < 0 || price < 0) return;
      if (Number(inv.quantity) !== qty || Number(inv.costPrice) !== price) {
        inv.quantity = qty;
        inv.costPrice = price;
        inv.totalCost = +(qty * price).toFixed(2);
        if (inv.cost != null) inv.cost = price;
        inv.updatedAt = today();
        changed = true;
      }
    });
    if (changed) {
      d.updatedAt = today();
      writeData(d);
      const p = portfolio(d);
      upsertToday(p);
      renderKpis(wrap, p);
      drawChart(wrap);
      renderCost(wrap);
    }
    toast(changed ? '持仓成本已保存，投资总额按成本重算' : '持仓数量和成本价没有变化');
  }

  function renderCash(wrap) {
    const d = readData();
    const list = wrap.querySelector('.lp-cash-list');
    const accounts = (d.accounts || []).filter((a) => a.type === 'investment' && !a.archived);
    list.innerHTML = '';
    if (!accounts.length) {
      list.innerHTML = '<div class="lp-cash-empty">还没有“投资”类型的账户，去账户管理里新建一个投资账户即可分开记录可用资金。</div>';
      return;
    }
    accounts.forEach((a) => {
      const row = el('div', 'lp-cash-row');
      row.innerHTML = `<span class="lp-cash-name">${a.name}</span>
        <span class="lp-cash-cur">当前 ${fmt(a.availableCash != null ? a.availableCash : a.balance)}</span>
        <input class="lp-cash-input" type="number" step="0.01" value="${(a.availableCash != null ? a.availableCash : a.balance) || 0}" />
        <span class="lp-unit">元</span>`;
      row.dataset.id = a.id;
      list.appendChild(row);
    });
  }

  function saveCash(wrap) {
    const d = readData();
    let changed = false;
    wrap.querySelectorAll('.lp-cash-row').forEach((row) => {
      const id = row.dataset.id;
      const v = Number(row.querySelector('.lp-cash-input').value);
      const acc = (d.accounts || []).find((a) => a.id === id);
      if (acc && Number.isFinite(v) && Number(acc.availableCash) !== v) {
        acc.availableCash = v;
        changed = true;
      }
    });
    if (changed) {
      d.updatedAt = today();
      writeData(d);
      const p = portfolio(d);
      upsertToday(p);
      renderKpis(wrap, p);
      drawChart(wrap);
    }
    toast(changed ? '已保存，今天的可用资金已计入投资总额' : '可用资金没有变化');
  }

  function renderKpis(wrap, p) {
    const mvEl = wrap.querySelector('.kpi-mv');
    if (mvEl) mvEl.textContent = '¥' + fmt(p.mv != null ? p.mv : p.total + p.pnl);
    wrap.querySelector('.kpi-cost').textContent = '¥' + fmt(p.total);
    wrap.querySelector('.kpi-pnl').textContent = (p.pnl >= 0 ? '+' : '') + '¥' + fmt(p.pnl);
    wrap.querySelector('.kpi-pnl').classList.toggle('neg', p.pnl < 0);
    wrap.querySelector('.kpi-avail').textContent = '¥' + fmt(p.avail);
  }

  // ---------- 绘图 ----------
  function seriesFor(range) {
    const h = loadHistory().slice();
    const p = portfolio(readData());
    const d = today();
    if (!h.length || h[h.length - 1].d !== d) h.push({ d, total: +p.total.toFixed(2), pnl: +p.pnl.toFixed(2), avail: +p.avail.toFixed(2), mv: +(p.mv != null ? p.mv : p.total + p.pnl).toFixed(2) });
    let out = h;
    if (range > 0) {
      const from = new Date(Date.now() - (range - 1) * 86400000);
      const fs = from.getFullYear() + '-' + String(from.getMonth() + 1).padStart(2, '0') + '-' + String(from.getDate()).padStart(2, '0');
      out = h.filter((x) => x.d >= fs);
      if (out.length < 2 && h.length >= 2) out = h.slice(-2);
    }
    const alt = altTotals();
    if ((alt.value || alt.cost) && out.length) {
      let marked = false;
      out = out.map((x) => {
        if (x.alt) return x;
        marked = true;
        return {
          ...x,
          total: x.total + alt.cost,
          mv: (x.mv != null ? x.mv : x.total + x.pnl) + alt.value,
          pnl: x.pnl + alt.pnl,
          alt: 1,
          est: x.est || 1
        };
      });
      if (marked) out.__altMerged = 1;
    }
    return out;
  }

  function drawChart(wrap, canvasOverride, hoverIdxOverride, rangeOverride) {
    const canvas = canvasOverride || wrap.querySelector('.lp-canvas');
    if (!canvas) return;
    const cssW = canvas.clientWidth || 600;
    const cssH = canvas.clientHeight || 240;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.max(1, Math.round(cssW * dpr));
    canvas.height = Math.max(1, Math.round(cssH * dpr));
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);

    const data = seriesFor(rangeOverride == null ? chartState.range : rangeOverride);
    const pad = { l: 56, r: 12, t: 16, b: 26 };
    const w = cssW - pad.l - pad.r;
    const h = cssH - pad.t - pad.b;
    canvas._lpData = { data, pad, w, h };

    if (!data.length) return;
    const emptyEl = canvas.parentElement && canvas.parentElement.querySelector('.lp-empty');
    if (emptyEl) emptyEl.style.display = data.length >= 2 ? 'none' : 'flex';
    const costSeries = data.map(costVal);
    const mvSeries = data.map(mvVal);
    let min = Math.min(...costSeries, ...mvSeries);
    let max = Math.max(...costSeries, ...mvSeries);
    if (max - min < 1) { max = min + 100; min = Math.max(0, min - 100); }
    const padY = (max - min) * 0.18;
    min -= padY; max += padY;
    const xOf = (i) => pad.l + (data.length === 1 ? w / 2 : (i / (data.length - 1)) * w);
    const yOf = (v) => pad.t + h - ((v - min) / (max - min)) * h;

    // 网格与刻度
    ctx.strokeStyle = '#eef2f8';
    ctx.lineWidth = 1;
    ctx.font = '11px -apple-system, "Microsoft YaHei", sans-serif';
    ctx.fillStyle = '#98a3b6';
    for (let i = 0; i <= 4; i++) {
      const y = pad.t + (h / 4) * i;
      ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(pad.l + w, y); ctx.stroke();
      const v = max - ((max - min) / 4) * i;
      ctx.fillText(fmtShort(v), 6, y + 4);
    }
    // 日期轴
    const first = data[0].d.slice(5);
    const last = data[data.length - 1].d.slice(5);
    ctx.fillText(first, pad.l, cssH - 8);
    const lw = ctx.measureText(last).width;
    ctx.fillText(last, pad.l + w - lw, cssH - 8);

    // 指数线（以区间首个可用点归一，跨缺失日期沿用上一个值，保证线条连贯）
    const drawIndex = async (key, color) => {
      const pts = await getIndex(key);
      if (!pts.length) return;
      const valueAt = (d) => {
        let v = null;
        for (const p of pts) {
          if (p.d <= d) v = p.v;
          else break;
        }
        return v;
      };
      const base = valueAt(data[0].d);
      if (!base) return;
      const line = data.map((x) => {
        const v = valueAt(x.d);
        return v == null ? null : v / base * 100;
      });
      const vals = line.filter((v) => v != null);
      if (!vals.length) return;
      let vmin = Math.min(...vals);
      let vmax = Math.max(...vals);
      if (vmax - vmin < 1) { vmax += 1; vmin -= 1; }
      const yIdx = (v) => pad.t + h - ((v - vmin) / (vmax - vmin)) * h;
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.2;
      ctx.setLineDash([]);
      ctx.beginPath();
      let started = false;
      line.forEach((v, i) => {
        if (v == null) return;
        const y = yIdx(v);
        if (!started) { ctx.moveTo(xOf(i), y); started = true; } else ctx.lineTo(xOf(i), y);
      });
      ctx.stroke();
    };
    if (chartState.sse) drawIndex('sse', '#f0a52a');
    if (chartState.spx) drawIndex('spx', '#7b61ff');
    if (chartState.fut) drawIndex('fut', '#0ea5e9');
    if (chartState.metal) drawIndex('metal', '#a855f7');

    // 两线之间的区域（成本线在上=浮亏，市值线在上=浮盈）
    ctx.beginPath();
    data.forEach((x, i) => { const px = xOf(i), py = yOf(costSeries[i]); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); });
    for (let i = data.length - 1; i >= 0; i--) ctx.lineTo(xOf(i), yOf(mvSeries[i]));
    ctx.closePath();
    ctx.fillStyle = mvSeries[mvSeries.length - 1] >= costSeries[costSeries.length - 1]
      ? 'rgba(22,163,74,.08)' : 'rgba(220,38,38,.07)';
    ctx.fill();

    // 成本线（蓝，粗）与市值线（橙，细）
    const drawLine = (vals, color, width) => {
      ctx.beginPath();
      data.forEach((x, i) => { const px = xOf(i), py = yOf(vals[i]); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); });
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.stroke();
    };
    drawLine(costSeries, '#2563eb', 2.2);
    drawLine(mvSeries, '#16a34a', 2.2);

    // 端点
    const lastX = xOf(data.length - 1);
    [[costSeries, '#2563eb'], [mvSeries, '#16a34a']].forEach(([vals, color]) => {
      ctx.beginPath(); ctx.arc(lastX, yOf(vals[vals.length - 1]), 3.2, 0, Math.PI * 2); ctx.fillStyle = color; ctx.fill();
    });

    // 末端标注两条线的当前值，方便直接对比
    ctx.font = '11px -apple-system, "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'right';
    const exact = (v) => '¥' + Math.round(v).toLocaleString('zh-CN');
    ctx.fillStyle = '#12813b';
    ctx.fillText('市值 ' + exact(mvSeries[mvSeries.length - 1]), pad.l + w - 2, yOf(mvSeries[mvSeries.length - 1]) - 9);
    ctx.fillStyle = '#2563eb';
    ctx.fillText('成本 ' + exact(costSeries[costSeries.length - 1]), pad.l + w - 2, yOf(costSeries[costSeries.length - 1]) + 15);
    ctx.textAlign = 'left';

    // 悬浮
    if (hoverIdxOverride != null && data[hoverIdxOverride]) {
      drawHover(ctx, canvas, data[hoverIdxOverride], xOf(hoverIdxOverride), yOf(costSeries[hoverIdxOverride]), yOf(mvSeries[hoverIdxOverride]), costSeries[hoverIdxOverride], mvSeries[hoverIdxOverride], pad, h);
    }
  }

  function drawHover(ctx, canvas, point, x, yCost, yMv, costV, mvV, pad, h) {
    ctx.strokeStyle = 'rgba(37,99,235,.30)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x, pad.t); ctx.lineTo(x, pad.t + h); ctx.stroke();
    ctx.beginPath(); ctx.arc(x, yCost, 4, 0, Math.PI * 2); ctx.fillStyle = '#2563eb'; ctx.fill();
    ctx.beginPath(); ctx.arc(x, yMv, 4, 0, Math.PI * 2); ctx.fillStyle = '#16a34a'; ctx.fill();
    ctx.font = '11px -apple-system, "Microsoft YaHei", sans-serif';
    const above = Math.min(yCost, yMv);
    ctx.fillStyle = '#2563eb';
    ctx.fillText('¥' + fmtShort(costV), Math.min(x + 8, pad.l + 56 + 0), Math.max(pad.t + 12, above - 16));
    ctx.fillStyle = '#12813b';
    ctx.fillText('¥' + fmtShort(mvV), Math.min(x + 8, pad.l + 56 + 0), Math.max(pad.t + 12, above - 2));
  }

  function nearestIndex(canvas, ev) {
    const meta = canvas._lpData;
    if (!meta || !meta.data.length) return -1;
    const rect = canvas.getBoundingClientRect();
    const x = ev.clientX - rect.left;
    const { pad, w, data } = meta;
    if (x < pad.l - 6 || x > pad.l + w + 6) return -1;
    const t = (x - pad.l) / w;
    return Math.max(0, Math.min(data.length - 1, Math.round(t * (data.length - 1))));
  }

  function onHover(wrap, ev) {
    const canvas = wrap.querySelector('.lp-canvas');
    const i = nearestIndex(canvas, ev);
    const tip = wrap.querySelector('.lp-tip');
    const meta = canvas._lpData;
    if (i < 0 || !meta) { tip.style.display = 'none'; return; }
    drawChart(wrap, canvas, i);
    const p = meta.data[i];
    tip.style.display = 'block';
    tip.innerHTML = `<div class="tip-date">${p.d}${p.est ? ' · 回溯估算' : ''}</div>
      <div>投资总额（成本） <b>¥${fmt(costVal(p))}</b></div>
      <div>投资总额（市值） <b>¥${fmt(mvVal(p))}</b></div>
      <div>浮动盈亏 <b class="${p.pnl >= 0 ? 'pos' : 'neg'}">${p.pnl >= 0 ? '+' : ''}¥${fmt(p.pnl)}</b></div>
      <div>可用资金 <b>¥${fmt(p.avail)}</b></div>`;
    const rect = canvas.getBoundingClientRect();
    const wrapRect = wrap.getBoundingClientRect();
    let left = ev.clientX - wrapRect.left + 14;
    if (left + 190 > wrapRect.width) left = ev.clientX - wrapRect.left - 200;
    tip.style.left = left + 'px';
    tip.style.top = Math.max(0, ev.clientY - wrapRect.top - 10) + 'px';
  }

  function hideTip(wrap) {
    wrap.querySelector('.lp-tip').style.display = 'none';
    drawChart(wrap);
  }

  // ---------- 全屏 ----------
  function openFullView() {
    const mask = el('div', 'lp-mask');
    mask.innerHTML = `<div class="lp-full">
      <div class="lp-full-head"><span>投资总额走势 · 放大视图</span>
        <div class="lp-full-actions">
          <div class="lp-full-range"><button data-r="30">30天</button><button data-r="90">90天</button><button data-r="365">1年</button><button data-r="0" class="on">全部</button></div>
          <div class="lp-full-toggles"><button data-k="sse">上证指数</button><button data-k="spx">标普500</button><button data-k="fut">期货</button><button data-k="metal">贵金属</button></div>
          <button class="lp-full-close">关闭</button>
        </div></div>
      <div class="lp-full-chart"><canvas></canvas><div class="lp-tip"></div></div>
      <div class="lp-legend">
        <span><i class="dot total"></i>投资总额（成本）</span>
        <span><i class="dot mv"></i>投资总额（市值）</span>
        <span><i class="dot sse"></i>上证指数</span>
        <span><i class="dot spx"></i>标普500</span>
        <span><i class="dot fut"></i>期货综合</span>
        <span><i class="dot metal"></i>贵金属综合</span>
        <span class="lp-spacer"></span><span class="lp-note">两线之间的缺口就是浮动盈亏：市值线在成本线上方为浮盈</span>
      </div>
    </div>`;
    document.body.appendChild(mask);
    mask.querySelectorAll('.lp-full-toggles button').forEach((b) => {
      b.classList.toggle('on', !!chartState[b.dataset.k]);
    });
    let frange = 0;
    const canvas = mask.querySelector('canvas');
    const tip = mask.querySelector('.lp-tip');
    const redraw = () => {
      const box = mask.querySelector('.lp-full-chart');
      canvas.style.width = '100%';
      canvas.style.height = Math.max(320, box.clientHeight - 8) + 'px';
      drawChart(mask, canvas, undefined, frange);
    };
    setTimeout(redraw, 30);
    mask.querySelectorAll('.lp-full-range button').forEach((b) => {
      b.addEventListener('click', () => {
        mask.querySelectorAll('.lp-full-range button').forEach((x) => x.classList.remove('on'));
        b.classList.add('on');
        frange = Number(b.dataset.r);
        tip.style.display = 'none';
        redraw();
      });
    });
    mask.querySelectorAll('.lp-full-toggles button').forEach((b) => {
      b.addEventListener('click', () => {
        const k = b.dataset.k;
        chartState[k] = !chartState[k];
        b.classList.toggle('on', chartState[k]);
        redraw();
      });
    });
    window.addEventListener('resize', redraw);
    mask.addEventListener('mousemove', (ev) => {
      const i = nearestIndex(canvas, ev);
      const meta = canvas._lpData;
      if (i < 0 || !meta) { tip.style.display = 'none'; drawChart(mask, canvas, undefined, frange); return; }
      drawChart(mask, canvas, i, frange);
      const p = meta.data[i];
      tip.style.display = 'block';
      tip.innerHTML = `<div class="tip-date">${p.d}${p.est ? ' · 回溯估算' : ''}</div>
        <div>投资总额（成本） <b>¥${fmt(costVal(p))}</b></div>
        <div>投资总额（市值） <b>¥${fmt(mvVal(p))}</b></div>
        <div>浮动盈亏 <b class="${p.pnl >= 0 ? 'pos' : 'neg'}">${p.pnl >= 0 ? '+' : ''}¥${fmt(p.pnl)}</b></div>
        <div>可用资金 <b>¥${fmt(p.avail)}</b></div>`;
      const r = canvas.getBoundingClientRect();
      const wr = mask.getBoundingClientRect();
      let left = ev.clientX - wr.left + 16;
      if (left + 200 > wr.width) left = ev.clientX - wr.left - 210;
      tip.style.left = left + 'px';
      tip.style.top = Math.max(4, ev.clientY - wr.top - 8) + 'px';
    });
    const closeMask = () => {
      window.removeEventListener('resize', redraw);
      window.removeEventListener('keydown', onKey);
      mask.remove();
    };
    const onKey = (e) => { if (e.key === 'Escape') closeMask(); };
    window.addEventListener('keydown', onKey);
    mask.querySelector('.lp-full-close').addEventListener('click', closeMask);
    mask.addEventListener('click', (e) => { if (e.target === mask) closeMask(); });
  }

  function toast(msg) {
    let t = document.querySelector('.lp-toast');
    if (!t) { t = el('div', 'lp-toast'); document.body.appendChild(t); }
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(t._tm);
    t._tm = setTimeout(() => t.classList.remove('show'), 2400);
  }

  // ---------- 挂载 ----------
  function mount() {
    if (location.pathname !== '/investments') {
      if (panel && panel.parentNode) panel.remove();
      return;
    }
    if (panel && panel.isConnected) {
      applyCurveFlag(panel);
      const d = readData();
      const sig = (d.investments || []).map((i) => [i.id, i.type, i.quantity, i.costPrice, i.currentPrice, i.totalCost].join(':')).join('|') + '#' + (d.accounts || []).length;
      if (panel._sig !== sig) {
        panel._sig = sig;
        renderCost(panel);
        renderCash(panel);
        const p = portfolio(d);
        renderKpis(panel, p);
        drawChart(panel);
      }
      return;
    }
    const grid = Array.from(document.querySelectorAll('div.grid')).find(
      (g) => g.textContent.includes('持仓市值') && g.textContent.includes('累计投入')
    );
    if (!grid) return;
    panel = buildPanel();
    grid.parentNode.insertBefore(panel, grid.nextSibling);
    const p = portfolio(readData());
    renderKpis(panel, p);
    renderCash(panel);
    renderCost(panel);
    drawChart(panel);
    applyCurveFlag(panel);
    panel._sig = (readData().investments || []).map((i) => [i.id, i.type, i.quantity, i.costPrice, i.currentPrice, i.totalCost].join(':')).join('|');
  }

  function applyCurveFlag(p) {
    const off = localStorage.getItem('ledgerpro:hide-invest-curve') === '1';
    const was = p.classList.contains('lp-curve-off');
    p.classList.toggle('lp-curve-off', off);
    if (was && !off) setTimeout(() => drawChart(p), 60);
  }

  seedFromSnapshots();
  const p0 = portfolio(readData());
  if (p0.total > 0) upsertToday(p0);
  setTimeout(backfillHistory, 2500);

  setInterval(mount, 700);
  window.addEventListener('resize', () => { if (panel && panel.isConnected) drawChart(panel); });
  const refreshAlt = () => {
    if (!panel || !panel.isConnected) return;
    const p = portfolio(readData());
    upsertToday(p);
    renderKpis(panel, p);
    drawChart(panel);
    const d = readData();
    const sig = (d.investments || []).map((i) => [i.id, i.type, i.quantity, i.costPrice, i.currentPrice, i.totalCost].join(':')).join('|');
    if (panel._sig !== sig) { panel._sig = sig; renderCost(panel); renderCash(panel); }
  };
  window.addEventListener('ledger:alt-ready', refreshAlt);
  window.addEventListener('ledger:alt-changed', refreshAlt);
  window.addEventListener('ledger:metals', refreshAlt);
})();

