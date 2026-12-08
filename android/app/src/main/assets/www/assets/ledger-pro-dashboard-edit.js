/* 首页看板卡片：长按进入编辑模式，拖动排序 / 切换大小 / 隐藏当前卡片
   隐藏的卡片直接不占位，页面上方显示「已隐藏 N 张」，点开可逐张恢复 */
(function () {
  'use strict';
  var BAR_ID = 'lp-dash-editbar';
  var CHIP_ID = 'lp-dash-hiddenbar';
  var SHEET_ID = 'lp-dash-restore';
  var selected = null;
  var bar = null;
  var chip = null;
  var sheet = null;
  var editing = false;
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
      '.lp-dash-card button[title^="当前："]{display:none!important;}',
      '.lp-dash-card[data-lp-size="lg"]{grid-column:span 12/span 12;}',
      '@media (min-width:768px){.lp-dash-card[data-lp-size="sm"]{grid-column:span 3/span 3;}.lp-dash-card[data-lp-size="md"]{grid-column:span 6/span 6;}}',
      '@media (max-width:640px){.lp-dash-card[data-lp-size="md"],.lp-dash-card[data-lp-size="lg"]{grid-column:span 12/span 12;}.lp-dash-card[data-lp-size="sm"]{grid-column:span 6/span 6;}}',
      /* 隐藏的卡片直接不占位，也不留占位条 */
      '.lp-dash-card.lp-dash-hidden{display:none!important;}',
      /* 收支日历在任何宽度下都不裁切内容 */
      '.lp-dash-card[data-lp-widget-id="calendar"]>.rounded-xl{overflow-x:auto;}',
      '.lp-dash-card[data-lp-widget-id="calendar"] .grid-cols-7{min-width:0;}',
      '.lp-dash-card[data-lp-widget-id="calendar"] .grid-cols-7>*{min-width:0;}',
      '@media (max-width:420px){.lp-dash-card[data-lp-widget-id="calendar"] .grid-cols-7>*{font-size:11px!important;padding-left:1px!important;padding-right:1px!important;}}',
      /* 编辑模式下的拖拽反馈 */
      'html.lp-dash-mode .lp-dash-card{cursor:grab;}',
      'html.lp-dash-mode .lp-dash-card>.rounded-xl{outline:1px dashed rgba(37,99,235,.35);outline-offset:2px;}',
      '.lp-dash-selected{position:relative;z-index:2;}',
      '.lp-dash-selected>.rounded-xl{outline:2px solid rgba(37,99,235,.75)!important;box-shadow:0 10px 28px rgba(15,23,42,.16)!important;}',
      '.lp-dash-dragging{opacity:.45;}',
      '.lp-dash-drop>.rounded-xl{outline:2px dashed #2563eb!important;background:rgba(37,99,235,.06)!important;}',
      '.lp-dash-editbar{position:fixed;left:10px;right:10px;bottom:82px;z-index:9999;display:none;align-items:center;gap:5px;padding:8px 9px;border:1px solid rgba(37,99,235,.28);border-radius:12px;background:rgba(255,255,255,.98);box-shadow:0 10px 28px rgba(15,23,42,.2);}',
      '.lp-dash-editbar.show{display:flex;}',
      '.lp-dash-editbar .lp-dash-name{flex:1 1 auto;min-width:0;font-size:11px;font-weight:600;color:#334155;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
      '.lp-dash-editbar button{flex:0 0 auto;height:30px;padding:0 8px;border:1px solid #dbe4f0;border-radius:8px;background:#fff;color:#475569;font-size:11px;font-weight:600;cursor:pointer;-webkit-tap-highlight-color:transparent;}',
      '.lp-dash-editbar button:active{background:#eef4ff;color:#2563eb;}',
      '.lp-dash-editbar button[data-act="done"]{background:#2563eb;border-color:#2563eb;color:#fff;}',
      '.lp-dash-editbar button:disabled{opacity:.32;cursor:default;}',
      /* 顶部「已隐藏 N 张」入口 */
      '.lp-dash-hiddenbar{display:none;justify-content:flex-end;margin:0 0 6px;}',
      '.lp-dash-hiddenbar.show{display:flex;}',
      '.lp-dash-hiddenbar button{display:inline-flex;align-items:center;gap:5px;height:26px;padding:0 10px;border:1px solid rgba(100,116,139,.3);border-radius:999px;background:rgba(255,255,255,.9);color:#64748b;font-size:11px;font-weight:600;cursor:pointer;-webkit-tap-highlight-color:transparent;}',
      '.lp-dash-hiddenbar button:hover{background:#eef4ff;color:#2563eb;border-color:rgba(37,99,235,.32);}',
      '.lp-dash-hiddenbar b{color:#2563eb;}',
      /* 恢复面板 */
      '.lp-dash-sheet{position:fixed;left:10px;right:10px;bottom:82px;z-index:9998;display:none;flex-direction:column;max-height:52vh;padding:10px 11px;border:1px solid rgba(37,99,235,.24);border-radius:14px;background:rgba(255,255,255,.99);box-shadow:0 14px 34px rgba(15,23,42,.22);}',
      '.lp-dash-sheet.show{display:flex;}',
      '.lp-dash-sheet-head{display:flex;align-items:center;gap:8px;padding-bottom:6px;}',
      '.lp-dash-sheet-title{flex:1 1 auto;font-size:12px;font-weight:700;color:#334155;}',
      '.lp-dash-sheet-head button{height:26px;padding:0 9px;border:1px solid #dbe4f0;border-radius:8px;background:#fff;color:#475569;font-size:11px;font-weight:600;cursor:pointer;}',
      '.lp-dash-sheet-list{display:flex;flex-direction:column;gap:5px;overflow:auto;}',
      '.lp-dash-sheet-row{display:flex;align-items:center;gap:8px;padding:7px 9px;border:1px solid #e8eef7;border-radius:9px;background:#fbfdff;}',
      '.lp-dash-sheet-row span{flex:1 1 auto;min-width:0;font-size:12px;color:#334155;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
      '.lp-dash-sheet-row button{height:26px;padding:0 10px;border:1px solid rgba(37,99,235,.3);border-radius:7px;background:#fff;color:#2563eb;font-size:11px;font-weight:600;cursor:pointer;}',
      '.lp-dash-sheet-empty{padding:12px;text-align:center;font-size:12px;color:#94a3b8;}'
    ].join('\n');
    document.head.appendChild(s);
  }

  function grid() {
    return document.querySelector('main .grid.grid-cols-12');
  }

  function cards() {
    var g = grid();
    if (!g) return [];
    return [].slice.call(g.children).filter(function (c) {
      return c.querySelector && c.querySelector('.rounded-xl');
    });
  }

  function cardLabel(card) {
    var head = card.querySelector('.text-base.font-semibold');
    var text = head ? head.textContent.trim() : (card.textContent || '').replace(/\s+/g, ' ').trim();
    return (text || '卡片').slice(0, 10);
  }

  // 用卡片内容识别它是哪个挂件，顺序变化后依然认得准
  function identify(card) {
    if (card.dataset && card.dataset.lpWidgetId) return card.dataset.lpWidgetId;
    var t = (card.textContent || '').replace(/\s+/g, '');
    var id = '';
    if (t.indexOf('本月支出分类') === 0) id = 'pie';
    else if (t.indexOf('本月支出') === 0) id = 'kpi-expense';
    else if (t.indexOf('本月收入') === 0) id = 'kpi-income';
    else if (t.indexOf('净资产') === 0) id = 'kpi-net';
    else if (t.indexOf('负债') === 0) id = 'kpi-liability';
    else if (t.indexOf('投资概览') === 0) id = 'investment';
    else if (t.indexOf('收支日历') === 0) id = 'calendar';
    else if (t.indexOf('收支趋势') === 0) id = 'trend';
    else if (t.indexOf('账户概览') === 0) id = 'accounts';
    else if (t.indexOf('近期流水') === 0) id = 'transactions';
    else if (t.indexOf('待办') >= 0) id = 'reminder';
    if (id && card.dataset) card.dataset.lpWidgetId = id;
    return id;
  }

  // 兜底：仍识别不出时按当前 DOM 顺序对应存储顺序
  function idOf(card) {
    var id = identify(card);
    if (id) return id;
    var i = cards().indexOf(card);
    var list = readWidgets();
    return i >= 0 && list[i] ? list[i].id : '';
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

  function sizeOf(id) {
    // 收支日历固定占满整行，避免小尺寸下内容被裁切
    if (id === 'calendar') return 'lg';
    var o = readSizeOverrides();
    if (o[id] === 'sm' || o[id] === 'md' || o[id] === 'lg') return o[id];
    var found = readWidgets().filter(function (w) { return w.id === id; })[0];
    return found ? found.size : 'lg';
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

  function applyHidden() {
    cards().forEach(function (c) {
      var id = idOf(c);
      if (!id) return;
      c.classList.toggle('lp-dash-hidden', readHidden().indexOf(id) >= 0);
    });
    renderChip();
  }

  // 只切换当前这一张卡片，不做多选列表
  function setHidden(id, off) {
    if (!id) return;
    var hidden = readHidden();
    var i = hidden.indexOf(id);
    if (off && i < 0) hidden.push(id);
    if (!off && i >= 0) hidden.splice(i, 1);
    // 至少保留一张可见卡片
    if (hidden.length >= DEFAULT_WIDGETS.length) hidden = hidden.slice(0, DEFAULT_WIDGETS.length - 1);
    writeHidden(hidden);
    applyHidden();
    if (!hidden.length) closeSheet();
  }

  function applyAllSizes() {
    cards().forEach(function (c) {
      var id = idOf(c);
      if (id) applySizeClass(c, sizeOf(id));
    });
  }

  function ensureChip() {
    if (chip && document.body.contains(chip)) return chip;
    var g = grid();
    if (!g || !g.parentElement) return null;
    chip = document.createElement('div');
    chip.id = CHIP_ID;
    chip.className = 'lp-dash-hiddenbar';
    chip.innerHTML = '<button type="button"><span>已隐藏 <b>0</b> 张卡片</span><span>· 点击恢复</span></button>';
    chip.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      openSheet();
    });
    g.parentElement.insertBefore(chip, g);
    return chip;
  }

  function renderChip() {
    var c = ensureChip();
    if (!c) return;
    var n = readHidden().length;
    var b = c.querySelector('b');
    if (b) b.textContent = String(n);
    c.classList.toggle('show', n > 0);
  }

  function ensureSheet() {
    if (sheet && document.body.contains(sheet)) return sheet;
    sheet = document.createElement('div');
    sheet.id = SHEET_ID;
    sheet.className = 'lp-dash-sheet';
    sheet.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    sheet.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      var btn = e.target.closest('button[data-act]');
      if (!btn) return;
      var act = btn.getAttribute('data-act');
      if (act === 'close') { closeSheet(); return; }
      if (act === 'all') {
        writeHidden([]);
        applyHidden();
        closeSheet();
        return;
      }
      if (act === 'restore') {
        setHidden(btn.getAttribute('data-id'), false);
        renderSheet();
      }
    });
    document.body.appendChild(sheet);
    return sheet;
  }

  function renderSheet() {
    var s = ensureSheet();
    var hidden = readHidden();
    var rows = hidden.map(function (id) {
      return '<div class="lp-dash-sheet-row"><span>' + (WIDGET_LABEL[id] || id) +
        '</span><button type="button" data-act="restore" data-id="' + id + '">恢复</button></div>';
    }).join('');
    s.innerHTML = '<div class="lp-dash-sheet-head"><span class="lp-dash-sheet-title">已隐藏 ' + hidden.length + ' 张卡片</span>' +
      (hidden.length > 1 ? '<button type="button" data-act="all">全部恢复</button>' : '') +
      '<button type="button" data-act="close">关闭</button></div>' +
      '<div class="lp-dash-sheet-list">' + (rows || '<div class="lp-dash-sheet-empty">没有隐藏的卡片</div>') + '</div>';
    return s;
  }

  function openSheet() {
    stopEdit();
    renderSheet();
    ensureSheet().classList.add('show');
  }

  function closeSheet() {
    if (sheet) sheet.classList.remove('show');
  }

  function ensureBar() {
    if (bar && document.body.contains(bar)) return bar;
    bar = document.createElement('div');
    bar.id = BAR_ID;
    bar.className = 'lp-dash-editbar';
    bar.innerHTML = '<span class="lp-dash-name">调整卡片</span>' +
      '<button type="button" data-act="up">↑</button>' +
      '<button type="button" data-act="down">↓</button>' +
      '<button type="button" data-act="hide">隐藏此卡</button>' +
      '<button type="button" data-act="done">完成</button>';
    bar.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    bar.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      var btn = e.target.closest('button[data-act]');
      if (!btn || !selected) return;
      var act = btn.getAttribute('data-act');
      if (act === 'done') { stopEdit(); return; }
      if (act === 'hide') {
        var hid = idOf(selected);
        stopEdit();
        if (hid) setHidden(hid, true);
        return;
      }
      if (act === 'size') { return; }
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

  // 用应用自身的拖拽回调排序，React 会把新顺序写回 dashboard_widgets_v1
  function reorderByDrop(src, target) {
    var moved = false;
    try {
      if (typeof DataTransfer === 'function' && typeof DragEvent === 'function') {
        var dt = new DataTransfer();
        var was = src.draggable;
        src.draggable = true;
        src.dispatchEvent(new DragEvent('dragstart', { bubbles: true, cancelable: true, dataTransfer: dt }));
        target.dispatchEvent(new DragEvent('dragenter', { bubbles: true, cancelable: true, dataTransfer: dt }));
        target.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt }));
        target.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt }));
        src.dispatchEvent(new DragEvent('dragend', { bubbles: true, cancelable: true, dataTransfer: dt }));
        src.draggable = was;
        moved = true;
      }
    } catch (e) { moved = false; }
    return moved;
  }

  function moveCard(src, target, up) {
    var g = grid();
    if (!g) return;
    if (!reorderByDrop(src, target)) {
      // 兜底：直接搬 DOM（下次渲染可能被应用自身顺序覆盖）
      if (up) g.insertBefore(src, target);
      else g.insertBefore(target, src);
      var ids = cards().map(function (c) { return idOf(c); }).filter(Boolean);
      if (ids.length === 11) {
        var map = {};
        readWidgets().forEach(function (w) { map[w.id] = w; });
        writeWidgets(ids.map(function (id) { return map[id] || { id: id, size: 'lg' }; }));
      }
    }
    setTimeout(function () { decorate(); refresh(); }, 260);
  }

  function resize(card) {
    var id = idOf(card);
    if (!id) return;
    var cur = sizeOf(id);
    var next = cur === 'sm' ? 'md' : cur === 'md' ? 'lg' : 'sm';
    var list = readWidgets();
    var item = list.filter(function (w) { return w.id === id; })[0];
    if (item) { item.size = next; writeWidgets(list); }
    writeSizeOverride(id, next);
    applySizeClass(card, next);
    try {
      var btn = card.querySelector('button[title^="当前："]');
      if (btn) btn.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));
    } catch (e) { /* 忽略 */ }
    refresh();
  }

  function refresh() {
    if (!bar || !selected) return;
    var all = cards();
    var i = all.indexOf(selected);
    var name = bar.querySelector('.lp-dash-name');
    var id = idOf(selected);
    if (name) name.textContent = (id ? WIDGET_LABEL[id] : cardLabel(selected)) || '调整卡片';
    var up = bar.querySelector('[data-act="up"]');
    var down = bar.querySelector('[data-act="down"]');
    if (up) up.disabled = i <= 0;
    if (down) down.disabled = i < 0 || i >= all.length - 1;
  }

  function setDraggable(on) {
    cards().forEach(function (c) {
      var show = !!on && !c.classList.contains('lp-dash-hidden');
      if (c.draggable !== show) c.draggable = show;
    });
  }

  function stopEdit(silent) {
    if (selected) selected.classList.remove('lp-dash-selected');
    selected = null;
    editing = false;
    if (bar) bar.classList.remove('show');
    document.documentElement.classList.remove('lp-dash-mode');
    setDraggable(false);
    clearDropMarks();
    // 手机上拖拽结束时可能收不到 dragend，残留的半透明状态在这里清掉
    cards().forEach(function (c) {
      c.classList.remove('lp-dash-dragging');
      c.classList.remove('lp-dash-drop');
      c.classList.remove('lp-dash-selected');
      c.style.opacity = '';
      c.style.filter = '';
    });
    var g = grid();
    if (g) { void g.offsetHeight; }
    if (!silent) refreshAll();
  }

  function refreshAll() {
    [].slice.call(document.querySelectorAll('.lp-dash-dragging,.lp-dash-drop')).forEach(function (c) {
      c.classList.remove('lp-dash-dragging');
      c.classList.remove('lp-dash-drop');
    });
    cards().forEach(function (c) {
      if (c.style.opacity) c.style.opacity = '';
      if (c.style.filter) c.style.filter = '';
    });
    // 只有看板页存在卡片网格时才重新装饰，避免「无网格 → stopEdit → refreshAll → decorate」递归爆栈
    if (grid()) decorate();
  }

  function startEdit(card) {
    closeSheet();
    if (selected && selected !== card) selected.classList.remove('lp-dash-selected');
    selected = card;
    editing = true;
    card.classList.add('lp-dash-selected');
    ensureBar().classList.add('show');
    document.documentElement.classList.add('lp-dash-mode');
    setDraggable(true);
    refresh();
    try { if (navigator.vibrate) navigator.vibrate(18); } catch (e) { /* 忽略 */ }
  }

  function clearDropMarks() {
    [].slice.call(document.querySelectorAll('.lp-dash-drop,.lp-dash-dragging')).forEach(function (el) {
      el.classList.remove('lp-dash-drop', 'lp-dash-dragging');
    });
  }

  function bind(card) {
    if (card.dataset.lpDashBound === '1') return;
    card.dataset.lpDashBound = '1';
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
    // 拖拽反馈（顺序由应用自身处理，这里只做视觉提示）
    card.addEventListener('dragstart', function () {
      if (!editing) return;
      card.classList.add('lp-dash-dragging');
    });
    card.addEventListener('dragend', function () {
      clearDropMarks();
      setTimeout(function () { decorate(); }, 60);
    });
    card.addEventListener('dragover', function (e) {
      if (!editing || card === selected) return;
      if (e.preventDefault) e.preventDefault();
      card.classList.add('lp-dash-drop');
    });
    card.addEventListener('dragleave', function () {
      card.classList.remove('lp-dash-drop');
    });
    card.addEventListener('drop', function () {
      setTimeout(function () { clearDropMarks(); decorate(); refresh(); }, 40);
    });
  }

  function decorate() {
    ensureStyle();
    var g = grid();
    if (!g) { if (editing || selected) stopEdit(true); return; }
    cards().forEach(function (card) {
      card.classList.add('lp-dash-card');
      bind(card);
    });
    // 尺寸与隐藏都按卡片身份处理，顺序被拖动改变后也不会错位
    cards().forEach(function (c) {
      var id = idOf(c);
      if (!id) return;
      applySizeClass(c, sizeOf(id));
    });
    applyHidden();
    setDraggable(editing);
    if (selected && !document.body.contains(selected)) stopEdit();
    if (selected) refresh();
  }

  document.addEventListener('click', function (e) {
    var card = e.target.closest && e.target.closest('.lp-dash-card');
    if (!card) return;
    if (card.dataset.lpSuppressClick === '1') {
      e.preventDefault(); e.stopPropagation();
      card.dataset.lpSuppressClick = '0';
    }
  }, true);

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { stopEdit(); closeSheet(); }
  });

  setInterval(decorate, 700);
  decorate();
})();
