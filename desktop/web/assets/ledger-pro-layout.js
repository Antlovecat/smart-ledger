/* 投资管理页卡片布局：拖动排序 + 大小调整 + 自动吸附，持久化保存 */
(function () {
  'use strict';
  const KEY = 'ledgerpro:invest-layout';
  const DEFAULT_ORDER = ['kpi', 'curve', 'stock', 'fund', 'deposit', 'metal', 'futures'];
  const DEF = () => ({ order: DEFAULT_ORDER.slice(), size: {}, hidden: [] });
  function load() {
    try {
      const o = JSON.parse(localStorage.getItem(KEY) || '{}') || {};
      const st = DEF();
      if (Array.isArray(o.order)) st.order = o.order.slice();
      else if (o.blocks && Array.isArray(o.blocks.order)) st.order = o.blocks.order.slice();
      st.size = Object.assign({}, o.size || (o.blocks && o.blocks.size) || {});
      st.hidden = Array.isArray(o.hidden) ? o.hidden.slice() : [];
      DEFAULT_ORDER.forEach((id) => { if (!st.order.includes(id)) st.order.push(id); });
      return st;
    } catch (e) { return DEF(); }
  }
  let st = load();
  try {
    if (!localStorage.getItem('ledgerpro:layout-equal-v114')) {
      st.size.stock = 33.33;
      st.size.fund = 33.33;
      st.size.deposit = 33.33;
      localStorage.setItem('ledgerpro:layout-equal-v114', '1');
      save();
    }
  } catch (e) { /* 忽略 */ }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} }

  const CSS = `
.lp-lay-blocks{display:flex !important;flex-wrap:wrap;gap:24px !important;align-items:stretch;}
.lp-lay-blocks > *{margin-top:0 !important;}
.lp-lay-flat{display:contents !important;}
.lp-lay-card{position:relative;min-width:0;visibility:hidden;}
.lp-lay-card.lp-lay-ready{visibility:visible;}
.lp-lay-card.lp-kpi-narrow{grid-template-columns:repeat(2,minmax(0,1fr)) !important;}
.lp-lay-tools{position:absolute;top:-21px;right:0;z-index:30;display:flex;gap:3px;opacity:.7;transition:opacity .15s ease;}
.lp-lay-card:hover .lp-lay-tools,.lp-lay-card.lp-lay-dragging .lp-lay-tools{opacity:1;}
.lp-lay-tools button{border:1px solid #dfe6f1;background:rgba(255,255,255,.96);color:#5b6b86;font-size:11px;line-height:1;padding:3px 6px;border-radius:6px;cursor:pointer;box-shadow:0 1px 2px rgba(20,40,80,.08);}
.lp-lay-tools button:hover{color:#2563eb;border-color:#b9cdf0;}
.lp-lay-hide{color:#b45353;font-size:13px;padding:2px 6px;}
.lp-lay-hide:hover{color:#dc2626!important;border-color:#fecaca!important;}
.lp-lay-drag{cursor:grab !important;letter-spacing:1px;}
.lp-lay-drag:active{cursor:grabbing !important;}
.lp-lay-card.lp-lay-dragging{outline:2px dashed #2563eb;outline-offset:-2px;opacity:.92;}
.lp-lay-ghost{outline:2px dashed #b9cdf0;outline-offset:-2px;}
.lp-lay-reset{font-size:12px;color:#8a94a6;background:none;border:none;cursor:pointer;padding:2px 6px;margin-left:8px;vertical-align:middle;}
.lp-lay-reset:hover{color:#2563eb;}
.lp-lay-hint{font-size:11px;color:#9aa4b8;margin-left:4px;vertical-align:middle;}
.lp-lay-show{font-size:12px;color:#2563eb;background:#eff6ff;border:1px solid #bfdbfe;cursor:pointer;padding:3px 9px;border-radius:7px;margin-left:8px;vertical-align:middle;}
.lp-lay-show:hover{background:#dbeafe;}
.lp-lay-menu{position:absolute;top:34px;right:0;z-index:60;background:#fff;border:1px solid #dfe6f1;border-radius:10px;box-shadow:0 8px 28px rgba(15,23,42,.16);padding:10px 12px;min-width:186px;}
.lp-lay-menu-title{font-size:12px;font-weight:700;color:#334155;margin-bottom:6px;}
.lp-lay-menu label{display:flex;align-items:center;gap:6px;font-size:12px;color:#475569;padding:4px 0;cursor:pointer;}
.lp-lay-menu input{accent-color:#0f766e;}
.lp-lay-menu-actions{display:flex;gap:6px;justify-content:flex-end;margin-top:6px;border-top:1px solid #eef2f8;padding-top:7px;}
.lp-lay-menu-actions button{font-size:11px;border:0;background:none;color:#2563eb;cursor:pointer;padding:2px 4px;}
.lp-lay-menu-actions button:hover{text-decoration:underline;}
@media (max-width:640px){
  .lp-lay-hint,.lp-lay-reset{display:none!important;}
  .lp-lay-show{margin-left:6px;padding:3px 8px;}
  .lp-alt-hint{display:none!important;}
  .lp-lay-card{min-height:0!important;}
  .lp-lay-tools{opacity:1;}
}
`;

  function injectCss() {
    if (document.getElementById('lp-lay-style')) return;
    const s = document.createElement('style');
    s.id = 'lp-lay-style';
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  const SZ_COL = [{ v: 33.33, l: '1栏' }, { v: 66.66, l: '2栏' }, { v: 100, l: '整行' }];
  const SZ_KPI = SZ_COL;

  function kpiId(card) {
    const t = card.textContent || '';
    if (t.includes('持仓市值')) return 'mv';
    if (t.includes('累计投入')) return 'cost';
    if (t.includes('累计收益')) return 'profit';
    if (t.includes('收益率')) return 'rate';
    return null;
  }
  function colId(col) {
    const t = col.textContent || '';
    if (t.includes('股票')) return 'stock';
    if (t.includes('基金')) return 'fund';
    if (t.includes('定期')) return 'deposit';
    return null;
  }

  function discover() {
    if (location.pathname !== '/investments') return null;
    const main = document.querySelector('main');
    const box = main && main.firstElementChild;
    if (!box) return null;
    const head = box.children[0];
    if (!head) return null;
    const kpiGrid = Array.from(box.children).find(
      (g) => !g.classList.contains('lp-panel') && g.textContent.includes('持仓市值') && g.textContent.includes('累计投入')
    );
    if (!kpiGrid) return null;
    const panel = box.querySelector('.lp-panel');
    const holdGrid = Array.from(box.children).find(
      (g) => g.classList.contains('grid') && g !== kpiGrid && g.textContent.includes('股票') && g.textContent.includes('定期')
    );
    const items = [];
    items.push({ id: 'kpi', el: kpiGrid, sizes: SZ_KPI, def: 100 });
    if (panel) items.push({ id: 'curve', el: panel, sizes: SZ_COL, def: 66.66 });
    if (holdGrid) {
      Array.from(holdGrid.children).forEach((el) => {
        const id = colId(el);
        if (id) items.push({ id, el: el, sizes: SZ_COL });
      });
    }
    const metal = box.querySelector('#lp-metal-card');
    if (metal) items.push({ id: 'metal', el: metal, sizes: SZ_COL });
    const futures = box.querySelector('#lp-futures-card');
    if (futures) items.push({ id: 'futures', el: futures, sizes: SZ_COL });
    return { box, head, items, holdGrid, kpiGrid };
  }

  function sizeOf(it) {
    const found = it.sizes.find((s) => String(s.v) === String(st.size[it.id]));
    if (found) return found;
    if (it.def != null) {
      const d = it.sizes.find((s) => String(s.v) === String(it.def));
      if (d) return d;
    }
    return it.sizes[0];
  }

  function applyGroup(d) {
    const box = d.box;
    box.classList.add('lp-lay-blocks');
    d.head.style.flex = '0 0 100%';
    d.head.style.order = '-1';
    if (d.holdGrid) d.holdGrid.classList.add('lp-lay-flat');
    const ids = d.items.map((x) => x.id);
    ids.forEach((id) => { if (!st.order.includes(id)) st.order.push(id); });
    const kept = st.order.filter((id) => ids.includes(id));
    const hidden = st.hidden || [];
    d.items.forEach((it) => {
      const el = it.el;
      el.classList.add('lp-lay-card');
      if (it.id === 'kpi' || it.id === 'curve') el.classList.add('lp-lay-blk');
      const size = sizeOf(it);
      if (it.id === 'kpi') el.classList.toggle('lp-kpi-narrow', size.v < 66.66);
      if (window.innerWidth <= 640) el.style.flex = '0 0 100%';
      else el.style.flex = size.v >= 100 ? '0 0 100%' : '0 0 calc(' + size.v + '% - 16px)';
      el.style.order = String(kept.indexOf(it.id));
      el.style.display = hidden.includes(it.id) ? 'none' : '';
      ensureTools(d, it, size);
    });
    box.dataset.lpOrder = JSON.stringify(kept);
    window.__lpLayout = st;
    equalizeRows(d);
    d.items.forEach((it) => { it.el.classList.add('lp-lay-ready'); });
  }

  function equalizeRows(d) {
    const vis = d.items.filter((it) => it.el && it.el.style.display !== 'none' && it.el.getBoundingClientRect().width > 0);
    vis.forEach((it) => { it.el.style.minHeight = ''; it.el.style.height = ''; });
    if (!vis.length) return;
    const groups = [];
    vis.forEach((it) => {
      const r = it.el.getBoundingClientRect();
      const top = Math.round(r.top);
      let g = groups.find((x) => Math.abs(x.top - top) <= 2);
      if (!g) { g = { top: top, height: 0, els: [] }; groups.push(g); }
      g.height = Math.max(g.height, r.height);
      g.els.push(it.el);
    });
    groups.forEach((g) => {
      if (g.els.length < 2) return;
      const target = Math.ceil(g.height);
      g.els.forEach((el) => { el.style.height = target + 'px'; });
    });
  }

  function ensureTools(d, it, size) {
    const el = it.el;
    let tools = el.querySelector('.lp-lay-tools');
    if (!tools) {
      tools = document.createElement('div');
      tools.className = 'lp-lay-tools';
      const sBtn = document.createElement('button');
      sBtn.className = 'lp-lay-size';
      sBtn.title = '调整卡片大小';
      const dBtn = document.createElement('button');
      dBtn.className = 'lp-lay-drag';
      dBtn.title = '按住拖动，可拖到空白处自动吸附';
      dBtn.textContent = '⋮⋮';
      const hBtn = document.createElement('button');
      hBtn.className = 'lp-lay-hide';
      hBtn.title = '隐藏这张卡片（可在“卡片显示”里恢复）';
      hBtn.textContent = '×';
      tools.appendChild(sBtn);
      tools.appendChild(dBtn);
      tools.appendChild(hBtn);
      el.appendChild(tools);
      sBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const cur = sizeOf(it);
        const i = it.sizes.indexOf(cur);
        const next = it.sizes[(i + 1) % it.sizes.length];
        st.size[it.id] = next.v;
        save();
        applyAll();
        window.dispatchEvent(new Event('resize'));
      });
      dBtn.addEventListener('pointerdown', (e) => startDrag(e, d, it));
      hBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const cur = (st.hidden || []).filter((x) => x !== it.id);
        cur.push(it.id);
        st.hidden = cur;
        save();
        applyAll();
        window.dispatchEvent(new Event('resize'));
      });
    }
    const label = tools.querySelector('.lp-lay-size');
    if (label) {
      if (it.sizes.length < 2) { label.style.display = 'none'; }
      else {
        label.style.display = '';
        var txt = '⤢ ' + size.l;
        if (label.textContent !== txt) label.textContent = txt;
      }
    }
  }

  function startDrag(e, d, it) {
    e.preventDefault();
    e.stopPropagation();
    const sx = e.clientX, sy = e.clientY;
    let moved = false;
    let pending = null; // {item, after}
    it.el.classList.add('lp-lay-dragging');
    document.body.style.userSelect = 'none';
    function resolve(ev) {
      const x = ev.clientX, y = ev.clientY;
      let best = null, area = Infinity;
      let after = null;
      d.items.forEach((o) => {
        if (!o.el || o.el === it.el) return;
        const r = o.el.getBoundingClientRect();
        if (r.width === 0) return;
        if (x >= r.left - 10 && x <= r.right + 10 && y >= r.top - 10 && y <= r.bottom + 10) {
          const a = r.width * r.height;
          if (a < area) { area = a; best = o; after = null; }
        }
      });
      if (best) return { item: best, after: null };
      // 落在某张卡片右侧的空白区：插到它后面
      d.items.forEach((o) => {
        if (!o.el || o.el === it.el) return;
        const r = o.el.getBoundingClientRect();
        if (r.width === 0) return;
        if (y >= r.top && y <= r.bottom && x > r.right + 10 && x < r.right + 400) {
          if (!after) after = o;
        }
      });
      if (after) return { item: after, after: true };
      // 兜底：最近的卡片
      let near = null, nd = Infinity;
      d.items.forEach((o) => {
        if (!o.el || o.el === it.el) return;
        const r = o.el.getBoundingClientRect();
        if (r.width === 0) return;
        const dx = Math.max(r.left - x, 0, x - r.right);
        const dy = Math.max(r.top - y, 0, y - r.bottom);
        const dist = Math.hypot(dx, dy);
        if (dist < nd) { nd = dist; near = o; }
      });
      return nd < 140 ? { item: near, after: null } : null;
    }
    function move(ev) {
      if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 5) return;
      moved = true;
      it.el.style.zIndex = '40';
      it.el.style.transform = 'translate(' + (ev.clientX - sx) + 'px,' + (ev.clientY - sy) + 'px)';
      pending = resolve(ev);
      if (pending) markGhost(pending.item.el);
      else clearGhost();
    }
    function up() {
      document.removeEventListener('pointermove', move, true);
      document.removeEventListener('pointerup', up, true);
      document.body.style.userSelect = '';
      it.el.classList.remove('lp-lay-dragging');
      it.el.style.transform = '';
      it.el.style.zIndex = '';
      clearGhost();
      if (moved && pending && pending.item) {
        const from = st.order.indexOf(it.id);
        if (from >= 0 && pending.item.id !== it.id) {
          const targetId = pending.item.id;
          st.order.splice(from, 1);
          let to = st.order.indexOf(targetId);
          if (to < 0) to = st.order.length;
          if (pending.after) to = to + 1;
          st.order.splice(to, 0, it.id);
          save();
          applyGroup(d);
          window.dispatchEvent(new Event('resize'));
        }
      } else if (moved) {
        window.dispatchEvent(new Event('resize'));
      }
    }
    document.addEventListener('pointermove', move, true);
    document.addEventListener('pointerup', up, true);
  }
  let ghostEl = null;
  function markGhost(el) {
    if (ghostEl === el) return;
    clearGhost();
    ghostEl = el;
    el.classList.add('lp-lay-ghost');
  }
  function clearGhost() {
    if (ghostEl) ghostEl.classList.remove('lp-lay-ghost');
    ghostEl = null;
  }

  const LABELS = {
    kpi: '关键指标',
    curve: '投资总额走势',
    stock: '股票持仓',
    fund: '基金持仓',
    deposit: '定期存款（含利率）',
    metal: '贵金属行情与持仓',
    futures: '期货持仓'
  };

  function ensureShowButton(head, items) {
    head.style.position = 'relative';
    head._lpItems = items;
    let btn = head.querySelector('.lp-lay-show');
    if (!btn) {
      btn = document.createElement('button');
      btn.className = 'lp-lay-show';
      btn.type = 'button';
      btn.textContent = '卡片显示';
      btn.title = '勾选要在投资页显示的卡片';
      const title = head.children[0] || head;
      (title.firstElementChild || title).appendChild(btn);
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        openShowMenu(head);
      });
    }
  }

  function closeShowMenu() {
    const old = document.querySelector('.lp-lay-menu');
    if (old) old.remove();
  }

  function openShowMenu(head) {
    if (head.querySelector('.lp-lay-menu')) { closeShowMenu(); return; }
    closeShowMenu();
    const menu = document.createElement('div');
    menu.className = 'lp-lay-menu';
    menu.addEventListener('click', (e) => e.stopPropagation());
    const items = head._lpItems || [];
    const hidden = st.hidden || [];
    let html = '<div class="lp-lay-menu-title">显示哪些卡片</div>';
    items.forEach((it) => {
      html += '<label><input type="checkbox" data-id="' + it.id + '"' + (hidden.includes(it.id) ? '' : ' checked') + '>' + (LABELS[it.id] || it.id) + '</label>';
    });
    html += '<div class="lp-lay-menu-actions"><button type="button" data-act="reset">重置布局</button><button type="button" data-act="all">全部显示</button><button type="button" data-act="close">关闭</button></div>';
    menu.innerHTML = html;
    head.appendChild(menu);
    menu.querySelectorAll('input[data-id]').forEach((cb) => {
      cb.addEventListener('change', () => {
        const id = cb.getAttribute('data-id');
        const cur = (st.hidden || []).filter((x) => x !== id);
        if (!cb.checked) cur.push(id);
        st.hidden = cur;
        save();
        applyAll();
        window.dispatchEvent(new Event('resize'));
      });
    });
    menu.querySelector('[data-act="all"]').addEventListener('click', () => {
      st.hidden = [];
      save();
      applyAll();
      closeShowMenu();
      window.dispatchEvent(new Event('resize'));
    });
    menu.querySelector('[data-act="reset"]').addEventListener('click', () => {
      st = DEF();
      save();
      applyAll();
      closeShowMenu();
      window.dispatchEvent(new Event('resize'));
    });
    menu.querySelector('[data-act="close"]').addEventListener('click', closeShowMenu);
    setTimeout(() => {
      document.addEventListener('click', function onDoc() {
        document.removeEventListener('click', onDoc);
        closeShowMenu();
      });
    }, 0);
  }

  function ensureResetButton(head) {
    if (head.querySelector('.lp-lay-reset')) return;
    const btn = document.createElement('button');
    btn.className = 'lp-lay-reset';
    btn.textContent = '重置卡片布局';
    btn.title = '恢复默认顺序与大小';
    btn.addEventListener('click', () => {
      st = DEF();
      save();
      applyAll();
      window.dispatchEvent(new Event('resize'));
    });
    const hint = document.createElement('span');
    hint.className = 'lp-lay-hint';
    hint.textContent = '· 悬停卡片右上角：⋮⋮ 拖动换位置，⤢ 改大小，拖到空白处自动吸附';
    const title = head.children[0] || head;
    const h1 = title.firstElementChild || title;
    h1.appendChild(btn);
    const sub = title.children[1] || h1;
    sub.appendChild(hint);
  }

  function applyAll() {
    const d = discover();
    if (!d || !d.items.length) return false;
    injectCss();
    ensureShowButton(d.head, d.items);
    ensureResetButton(d.head);
    applyGroup(d);
    return true;
  }

  function tick() { try { applyAll(); } catch (e) {} }

  let scheduled = false;
  function scheduleApply() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      tick();
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', scheduleApply);
  scheduleApply();
  try {
    new MutationObserver(scheduleApply).observe(document.documentElement, { childList: true, subtree: true });
  } catch (e) { /* 忽略 */ }
  setInterval(tick, 1200);
  window.addEventListener('resize', () => { try { applyAll(); } catch (e) {} });
})();
