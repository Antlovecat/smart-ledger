/* 首页看板卡片：隐藏原生悬浮按钮，长按进入编辑模式，通过底部工具条调整大小/位置 */
(function () {
  'use strict';
  var BAR_ID = 'lp-dash-editbar';
  var selected = null;
  var bar = null;
  var dirty = false;
  var DEFAULT_WIDGETS = [
    { id: 'kpi-net', size: 'sm' }, { id: 'kpi-liability', size: 'sm' },
    { id: 'kpi-income', size: 'sm' }, { id: 'kpi-expense', size: 'sm' },
    { id: 'investment', size: 'lg' }, { id: 'calendar', size: 'lg' },
    { id: 'reminder', size: 'lg' }, { id: 'trend', size: 'lg' },
    { id: 'pie', size: 'md' }, { id: 'accounts', size: 'md' },
    { id: 'transactions', size: 'lg' }
  ];
  var SIZE_LABEL = { sm: '小', md: '中', lg: '大' };
  var SIZE_OVERRIDE_KEY = 'ledgerpro:dashboard-size-overrides-v1';
  var HIDDEN_KEY = 'ledgerpro:dashboard-hidden-v1';
  var DASH_KEY = 'dashboard_widgets_v1';
  var WIDGET_LABEL = {
    'kpi-net': '净资产', 'kpi-liability': '负债', 'kpi-income': '本月收入', 'kpi-expense': '本月支出',
    'investment': '投资概览', 'calendar': '收支日历', 'reminder': '待办提醒', 'trend': '收支趋势',
    'pie': '本月支出分类', 'accounts': '账户概览', 'transactions': '近期流水'
  };

  function dashKey() {
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k && k.slice(-DASH_KEY.length) === DASH_KEY) return k;
      }
    } catch (e) { /* 忽略 */ }
    return DASH_KEY;
  }

  function ensureStyle() {
    if (document.getElementById('lp-dash-edit-style')) return;
    var s = document.createElement('style');
    s.id = 'lp-dash-edit-style';
    s.textContent = [
      '.lp-dash-card{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;}',
      '.lp-dash-card>.rounded-xl>.absolute.top-2.right-2{display:none!important;opacity:0!important;pointer-events:none!important;}',
      '.lp-dash-card[data-lp-size="lg"]{grid-column:span 12/span 12;}',
      '@media (min-width:768px){.lp-dash-card[data-lp-size="sm"]{grid-column:span 3/span 3;}.lp-dash-card[data-lp-size="md"]{grid-column:span 6/span 6;}}',
      '@media (max-width:640px){.lp-dash-card[data-lp-size="md"],.lp-dash-card[data-lp-size="lg"]{grid-column:span 12/span 12;}.lp-dash-card[data-lp-size="sm"]{grid-column:span 6/span 6;}}',
      '.lp-dash-selected{position:relative;z-index:2;}',
      '.lp-dash-selected>.rounded-xl{box-shadow:0 0 0 2px rgba(37,99,235,.8),0 10px 28px rgba(15,23,42,.16)!important;}',
      '.lp-dash-editbar{position:fixed;left:10px;right:10px;bottom:82px;z-index:9999;display:none;align-items:center;gap:5px;padding:8px 9px;border:1px solid rgba(37,99,235,.28);border-radius:12px;background:rgba(255,255,255,.98);box-shadow:0 10px 28px rgba(15,23,42,.2);}',
      '.lp-dash-editbar.show{display:flex;}',
      '.lp-dash-editbar .lp-dash-name{flex:1 1 auto;min-width:0;font-size:11px;font-weight:600;color:#334155;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
      '.lp-dash-editbar button{flex:0 0 auto;height:30px;padding:0 8px;border:1px solid #dbe4f0;border-radius:8px;background:#fff;color:#475569;font-size:11px;font-weight:600;cursor:pointer;-webkit-tap-highlight-color:transparent;}',
      '.lp-dash-editbar button:active{background:#eef4ff;color:#2563eb;}',
      '.lp-dash-editbar button[data-act="done"]{background:#2563eb;border-color:#2563eb;color:#fff;}',
      '.lp-dash-editbar button:disabled{opacity:.32;cursor:default;}',
      '.lp-dash-panel{position:fixed;left:10px;right:10px;bottom:124px;z-index:9999;display:none;max-height:56vh;overflow:auto;-webkit-overflow-scrolling:touch;padding:10px 12px;border:1px solid rgba(37,99,235,.28);border-radius:12px;background:rgba(255,255,255,.99);box-shadow:0 10px 28px rgba(15,23,42,.22);}',
      '.lp-dash-panel.show{display:block;}',
      '.lp-dash-panel .lp-dash-panel-title{font-size:11px;font-weight:700;color:#334155;margin-bottom:8px;}',
      '.lp-dash-panel .lp-dash-toggle{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 2px;border-bottom:1px solid #eef2f7;}',
      '.lp-dash-panel .lp-dash-toggle:last-child{border-bottom:0;}',
      '.lp-dash-panel .lp-dash-toggle span{font-size:12px;color:#334155;}',
      '.lp-dash-panel .lp-dash-toggle button{flex:0 0 auto;height:26px;min-width:52px;border-radius:999px;border:1px solid #dbe4f0;background:#f1f5f9;color:#64748b;font-size:11px;font-weight:700;cursor:pointer;}',
      '.lp-dash-panel .lp-dash-toggle button.on{background:#2563eb;border-color:#2563eb;color:#fff;}'
    ].join('\n');
    document.head.appendChild(s);
  }

  function cards() {
    var grid = [].slice.call(document.querySelectorAll('main .grid.grid-cols-12'));
    if (!grid.length) return [];
    // 首页 KPI/投资/趋势等卡片都带 draggable 的栅格子项
    var items = [].slice.call(grid[0].children).filter(function (c) {
      return c.querySelector && c.querySelector('.rounded-xl');
    });
    return items;
  }

  function cardLabel(card) {
    var head = card.querySelector('.text-base.font-semibold');
    var text = head ? head.textContent.trim() : (card.textContent || '').replace(/\s+/g, ' ').trim();
    return (text || '卡片').slice(0, 10);
  }

  function readWidgets() {
    try {
      var a = JSON.parse(localStorage.getItem(dashKey()) || '[]');
      if (Array.isArray(a) && a.length) {
        var known = {};
        DEFAULT_WIDGETS.forEach(function (w) { known[w.id] = w.size; });
        var cleaned = a.filter(function (x) { return x && known[x.id]; }).map(function (x) {
          return { id: x.id, size: (x.size === 'sm' || x.size === 'md' || x.size === 'lg') ? x.size : known[x.id] };
        });
        DEFAULT_WIDGETS.forEach(function (w) {
          if (!cleaned.some(function (x) { return x.id === w.id; })) cleaned.push({ id: w.id, size: w.size });
        });
        if (cleaned.length === 11) return cleaned;
      }
    } catch (e) { /* 忽略 */ }
    return DEFAULT_WIDGETS.map(function (w) { return { id: w.id, size: w.size }; });
  }

  function writeWidgets(list) {
    try { localStorage.setItem(dashKey(), JSON.stringify(list)); } catch (e) { /* 忽略 */ }
  }

  function readSizeOverrides() {
    try {
      var o = JSON.parse(localStorage.getItem(SIZE_OVERRIDE_KEY) || '{}');
      return o && typeof o === 'object' ? o : {};
    } catch (e) { return {}; }
  }

  function writeSizeOverride(id, size) {
    var o = readSizeOverrides();
    o[id] = size;
    try { localStorage.setItem(SIZE_OVERRIDE_KEY, JSON.stringify(o)); } catch (e) { /* 忽略 */ }
  }

  function applySizeClass(card, size) {
    if (card) card.setAttribute('data-lp-size', size || 'lg');
  }

  function readHidden() {
    try {
      var a = JSON.parse(localStorage.getItem(HIDDEN_KEY) || '[]');
      if (!Array.isArray(a)) return [];
      var known = {};
      DEFAULT_WIDGETS.forEach(function (w) { known[w.id] = 1; });
      // 至少保留一张卡片，避免看板被全部隐藏后无处可操作
      var list = a.filter(function (id) { return known[id]; });
      return list.length >= DEFAULT_WIDGETS.length ? [] : list;
    } catch (e) { return []; }
  }

  function writeHidden(list) {
    try { localStorage.setItem(HIDDEN_KEY, JSON.stringify(list)); } catch (e) { /* 忽略 */ }
  }

  function isHidden(id) {
    return readHidden().indexOf(id) >= 0;
  }

  function applyHidden() {
    var list = readWidgets();
    var hidden = readHidden();
    cards().forEach(function (c, i) {
      var w = list[i];
      if (!w) return;
      c.classList.toggle('lp-dash-hidden', hidden.indexOf(w.id) >= 0);
    });
  }

  function toggleWidget(id) {
    var hidden = readHidden();
    var i = hidden.indexOf(id);
    if (i >= 0) hidden.splice(i, 1);
    else hidden.push(id);
    writeHidden(hidden);
    applyHidden();
    if (selected && selected.classList.contains('lp-dash-hidden')) stopEdit();
    renderPanel();
    dirty = true;
  }

  var panel = null;
  function ensurePanel() {
    if (panel) return panel;
    panel = document.createElement('div');
    panel.className = 'lp-dash-panel';
    panel.id = 'lp-dash-panel';
    panel.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    panel.addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-widget]');
      if (!btn) return;
      e.preventDefault(); e.stopPropagation();
      toggleWidget(btn.getAttribute('data-widget'));
    });
    document.body.appendChild(panel);
    return panel;
  }

  function renderPanel() {
    if (!panel) return;
    var hidden = readHidden();
    panel.innerHTML = '<div class="lp-dash-panel-title">卡片显隐（关掉后不在看板显示，随时可再打开）</div>' +
      DEFAULT_WIDGETS.map(function (w) {
        var off = hidden.indexOf(w.id) >= 0;
        return '<div class="lp-dash-toggle"><span>' + (WIDGET_LABEL[w.id] || w.id) + '</span>' +
          '<button type="button" data-widget="' + w.id + '" class="' + (off ? '' : 'on') + '">' + (off ? '已隐藏' : '显示中') + '</button></div>';
      }).join('');
  }

  function togglePanel() {
    ensurePanel();
    renderPanel();
    panel.classList.toggle('show');
  }

  function applyAllSizes() {
    var list = readWidgets();
    var overrides = readSizeOverrides();
    cards().forEach(function (c, i) {
      var w = list[i];
      if (!w) return;
      // 始终写入当前尺寸，不能只写“手动改过”的卡片：
      // 否则构建产物缺少 col-span-* 样式时，所有卡片都会退化成单列细条。
      applySizeClass(c, overrides[w.id] || w.size);
    });
  }

  function widgetAt(card) {
    var all = cards();
    var i = all.indexOf(card);
    var list = readWidgets();
    return i >= 0 ? list[i] : null;
  }

  function ensureBar() {
    if (bar) return bar;
    bar = document.createElement('div');
    bar.id = BAR_ID;
    bar.className = 'lp-dash-editbar';
    bar.innerHTML = '<span class="lp-dash-name">调整卡片</span>' +
      '<button type="button" data-act="up">↑ 上移</button>' +
      '<button type="button" data-act="down">↓ 下移</button>' +
      '<button type="button" data-act="size">切换大小</button>' +
      '<button type="button" data-act="toggle">卡片显隐</button>' +
      '<button type="button" data-act="done">完成</button>';
    bar.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    bar.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      var btn = e.target.closest('button[data-act]');
      if (!btn || !selected) return;
      var act = btn.getAttribute('data-act');
      if (act === 'done') { stopEdit(); return; }
      if (act === 'toggle') { togglePanel(); return; }
      if (act === 'size') { resize(selected); return; }
      var all = cards();
      var i = all.indexOf(selected);
      if (i < 0) return;
      var target = act === 'up' ? all[i - 1] : all[i + 1];
      if (!target) return;
      moveCard(selected, target, act === 'up');
      refresh();
    });
    document.body.appendChild(bar);
    return bar;
  }

  function moveCard(src, target, up) {
    var all = cards();
    var from = all.indexOf(src);
    var to = all.indexOf(target);
    if (from < 0 || to < 0) return;
    var list = readWidgets();
    var item = list.splice(from, 1)[0];
    if (!item) return;
    list.splice(to, 0, item);
    writeWidgets(list);
    var box = src.parentElement;
    if (!box) return;
    var moved = false;
    try {
      var rk = Object.keys(src).filter(function (k) { return k.indexOf('__reactProps$') === 0; })[0];
      var sp = rk && src[rk];
      var tk = Object.keys(target).filter(function (k) { return k.indexOf('__reactProps$') === 0; })[0];
      var tp = tk && target[tk];
      if (sp && tp && typeof sp.onDragStart === 'function' && typeof tp.onDrop === 'function') {
        sp.onDragStart();
        tp.onDrop();
        moved = true;
      }
    } catch (e) { moved = false; }
    if (!moved) {
      try {
        if (typeof DataTransfer === 'function' && typeof DragEvent === 'function') {
          var dt = new DataTransfer();
          src.draggable = true;
          src.dispatchEvent(new DragEvent('dragstart', { bubbles: true, cancelable: true, dataTransfer: dt }));
          target.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt }));
          target.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt }));
          src.dispatchEvent(new DragEvent('dragend', { bubbles: true, cancelable: true, dataTransfer: dt }));
          src.draggable = false;
          moved = true;
        }
      } catch (e) { moved = false; }
    }
    if (!moved) {
      if (up) box.insertBefore(src, target);
      else box.insertBefore(target, src);
    }
    dirty = true;
    setTimeout(function () {
      if (cards().indexOf(src) === from) {
        if (up) box.insertBefore(src, target);
        else box.insertBefore(target, src);
        refresh();
      }
    }, 360);
  }

  function resize(card) {
    var w = widgetAt(card);
    if (!w) return;
    var next = w.size === 'sm' ? 'md' : w.size === 'md' ? 'lg' : 'sm';
    var list = readWidgets();
    var i = cards().indexOf(card);
    if (i < 0) return;
    list[i].size = next;
    writeWidgets(list);
    writeSizeOverride(w.id, next);
    applySizeClass(card, next);
    try {
      var btn = card.querySelector('button[title^="当前："]');
      if (btn) btn.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));
    } catch (e) { /* 忽略 */ }
    dirty = true;
    refresh();
  }

  function refresh() {
    if (!bar || !selected) return;
    var all = cards();
    var i = all.indexOf(selected);
    var name = bar.querySelector('.lp-dash-name');
    var w = widgetAt(selected);
    if (name) name.textContent = cardLabel(selected) + (w ? ' · ' + (SIZE_LABEL[w.size] || '') : '');
    var size = bar.querySelector('[data-act="size"]');
    if (size) size.textContent = '切换大小';
    var up = bar.querySelector('[data-act="up"]');
    var down = bar.querySelector('[data-act="down"]');
    if (up) up.disabled = i <= 0;
    if (down) down.disabled = i < 0 || i >= all.length - 1;
  }

  function stopEdit() {
    if (selected) selected.classList.remove('lp-dash-selected');
    selected = null;
    if (bar) bar.classList.remove('show');
    if (panel) panel.classList.remove('show');
    document.documentElement.classList.remove('lp-dash-mode');
    dirty = false;
  }

  function startEdit(card) {
    stopEdit();
    selected = card;
    card.classList.add('lp-dash-selected');
    ensureBar().classList.add('show');
    document.documentElement.classList.add('lp-dash-mode');
    refresh();
    try { if (navigator.vibrate) navigator.vibrate(18); } catch (e) { /* 忽略 */ }
  }

  function bind(card) {
    if (card.dataset.lpDashBound === '1') return;
    card.dataset.lpDashBound = '1';
    card.draggable = false;
    var timer = 0;
    var sx = 0, sy = 0;
    var fired = false;
    function clear() { if (timer) clearTimeout(timer); timer = 0; }
    card.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (e.target.closest && e.target.closest('button,a,input,select,textarea,label')) return;
      sx = e.clientX; sy = e.clientY; fired = false;
      clear();
      timer = setTimeout(function () {
        timer = 0;
        fired = true;
        card.dataset.lpSuppressClick = '1';
        startEdit(card);
      }, 480);
    }, { passive: true });
    card.addEventListener('pointermove', function (e) {
      if (!timer) return;
      if (Math.abs(e.clientX - sx) > 12 || Math.abs(e.clientY - sy) > 12) clear();
    }, { passive: true });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) {
      card.addEventListener(ev, clear);
    });
    card.addEventListener('contextmenu', function (e) {
      if (fired || card.classList.contains('lp-dash-selected')) e.preventDefault();
    });
  }

  function decorate() {
    ensureStyle();
    if (!document.querySelector('main .grid.grid-cols-12')) { stopEdit(); return; }
    cards().forEach(function (card) {
      card.classList.add('lp-dash-card');
      card.draggable = false;
      bind(card);
    });
    applyAllSizes();
    applyHidden();
    if (selected && !document.body.contains(selected)) stopEdit();
    if (selected) refresh();
  }

  document.addEventListener('click', function (e) {
    var card = e.target.closest && e.target.closest('.lp-dash-card');
    if (card && card.dataset.lpSuppressClick === '1') {
      e.preventDefault(); e.stopPropagation();
      card.dataset.lpSuppressClick = '0';
    }
  }, true);

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') stopEdit();
  });
  setInterval(decorate, 700);
  decorate();
})();
