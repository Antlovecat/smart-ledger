/* 手机端 1.1.10：流水筛选紧凑、底部加号语音入口、设置页简化与排序 */
(function () {
  'use strict';

  var ORDER_KEY = 'ledgerpro:settings-order-v1';

  function isMobile() {
    return window.matchMedia && window.matchMedia('(max-width: 640px)').matches;
  }

  function ensureStyle() {
    if (document.getElementById('lp-mobile-ui-style')) return;
    var s = document.createElement('style');
    s.id = 'lp-mobile-ui-style';
    s.textContent = [
      '@media(max-width:640px){',
      /* 流水筛选：4 列紧凑排列 */
      '.lp-tx-filter-card .lp-filter-pad{padding:8px!important;}',
      '.lp-tx-filter-card .lp-filter-grid{display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr))!important;gap:6px!important;align-items:end!important;}',
      '.lp-tx-filter-card .lp-filter-field{display:flex;flex-direction:column;gap:2px!important;min-width:0!important;}',
      '.lp-tx-filter-card .lp-filter-field>label{font-size:10px!important;line-height:12px!important;margin:0!important;color:#7b8798!important;white-space:nowrap!important;}',
      '.lp-tx-filter-card .lp-filter-field button[role="combobox"],',
      '.lp-tx-filter-card .lp-filter-field input{width:100%!important;height:30px!important;min-height:30px!important;box-sizing:border-box!important;padding:0 6px!important;border-radius:7px!important;font-size:11.5px!important;line-height:28px!important;}',
      '.lp-tx-filter-card .lp-filter-field button[role="combobox"]{justify-content:space-between!important;gap:3px!important;overflow:hidden!important;}',
      '.lp-tx-filter-card .lp-filter-field button[role="combobox"] [data-slot="select-value"]{overflow:hidden!important;text-overflow:ellipsis!important;white-space:nowrap!important;}',
      '.lp-tx-filter-card .lp-filter-field button[role="combobox"] svg{width:11px!important;height:11px!important;flex:none!important;}',
      '.lp-tx-filter-card .lp-filter-field input[type="date"]{font-size:10.5px!important;padding-right:2px!important;}',
      '.lp-tx-filter-card .lp-filter-field input[type="date"]::-webkit-calendar-picker-indicator{width:12px!important;height:12px!important;margin-left:1px!important;padding:0!important;}',
      '.lp-tx-filter-card .lp-filter-keyword{grid-column:1/-1;order:99;}',
      '.lp-tx-filter-card .lp-filter-keyword input{padding-left:30px!important;}',
      '.lp-tx-filter-card .lp-filter-keyword .pointer-events-none{left:8px!important;width:13px!important;height:13px!important;}',
      '@media(max-width:360px){.lp-tx-filter-card .lp-filter-grid{grid-template-columns:repeat(3,minmax(0,1fr))!important;}}',

      /* 流水页标题区：标题与四个操作按钮分两行，按钮保持一行 */
      '.lp-tx-head{flex-direction:column!important;align-items:stretch!important;gap:8px!important;}',
      '.lp-tx-head>div:first-child{width:100%;min-width:0!important;}',
      '.lp-tx-actions{display:flex!important;flex-wrap:nowrap!important;gap:5px!important;width:100%!important;min-width:0!important;overflow-x:auto!important;padding-bottom:2px!important;scrollbar-width:none;}',
      '.lp-tx-actions::-webkit-scrollbar{display:none;}',
      '.lp-tx-actions>button{flex:0 0 auto!important;height:28px!important;padding:0 6px!important;font-size:11px!important;gap:2px!important;}',
      '.lp-tx-actions>button svg{width:12px!important;height:12px!important;margin-right:0!important;}',
      '.lp-tx-summary{font-size:11px!important;line-height:1.75!important;white-space:normal!important;}',
      '.lp-tx-summary:not(.lp-tx-sum-lines){display:none!important;}',
      '.lp-tx-sum-lines{margin:0 0 2px!important;}',
      '.lp-tx-summary .lp-sum-line{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',

      /* 底部加号：记一笔流水拆成普通 / 语音两个入口 */
      '.lp-entry-choice-wrap{display:grid;grid-template-columns:1fr 1fr;gap:10px;}',
      '.lp-entry-choice{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;min-height:62px;border:1px solid #dbe4f0;border-radius:12px;background:#fbfcff;color:#20324c;text-decoration:none;font-size:14px;font-weight:600;line-height:1.2;box-shadow:0 1px 2px rgba(15,23,42,.04);}',
      '.lp-entry-choice:active{transform:scale(.98);border-color:#93b4e8;background:#f1f6ff;}',
      '.lp-entry-choice .ico{display:flex;align-items:center;justify-content:center;width:26px;height:26px;border-radius:50%;font-size:15px;background:#eef4ff;color:#2563eb;}',
      '.lp-entry-choice.voice .ico{background:#e8f8f3;color:#0f766e;}',
      '.lp-entry-choice small{font-size:10px;font-weight:400;color:#8a94a6;}',

      /* 设置页：只保留卡片名称（仅手机） */
      '#root .max-w-3xl>div:first-child>p{display:none!important;}',
      '#root .lp-acc-head .text-muted-foreground{display:none!important;}',
      '#root .lp-acc-head>[data-lp-desc]{display:none!important;}',
      '#root .lp-set-card{padding:8px 14px!important;}',
      '#root .lp-acc-head{padding:12px 14px!important;min-height:44px!important;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;}',
      '#root .lp-acc-head>.tracking-tight{font-size:14px!important;line-height:20px!important;}',
      '#root .lp-acc-card{margin-bottom:8px;}',
      '#root .lp-settings-drag{display:none!important;}',
      '.lp-dock-voice{display:none!important;}',
      '.lp-set-editing{box-shadow:0 0 0 2px rgba(37,99,235,.75),0 8px 24px rgba(15,23,42,.16)!important;}',
      '.lp-set-hidden{display:none!important;}',
      '.lp-settings-restore{display:flex;align-items:center;justify-content:space-between;width:100%;height:34px;margin:0 0 8px;padding:0 12px;border:1px dashed rgba(37,99,235,.35);border-radius:9px;background:#f6f9ff;color:#475569;font-size:12px;cursor:pointer;}',
      '.lp-settings-restore b{color:#2563eb;}',
      '.lp-set-editbar{position:fixed;left:10px;right:10px;bottom:82px;z-index:9999;display:none;align-items:center;gap:5px;padding:8px 9px;border:1px solid rgba(37,99,235,.28);border-radius:12px;background:rgba(255,255,255,.98);box-shadow:0 10px 28px rgba(15,23,42,.2);}',
      '.lp-set-editbar.show{display:flex;}',
      '.lp-set-editbar .lp-set-edit-name{flex:1 1 auto;min-width:0;font-size:11px;font-weight:600;color:#334155;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
      '.lp-set-editbar button{flex:0 0 auto;height:30px;padding:0 8px;border:1px solid #dbe4f0;border-radius:8px;background:#fff;color:#475569;font-size:11px;font-weight:600;cursor:pointer;-webkit-tap-highlight-color:transparent;}',
      '.lp-set-editbar button:active{background:#eef4ff;color:#2563eb;}',
      '.lp-set-editbar button[data-act="done"]{background:#2563eb;border-color:#2563eb;color:#fff;}',
      '.lp-set-editbar button[data-act="hide"]{color:#b45309;border-color:#f1d5a8;background:#fffbeb;}',
      '.lp-set-editbar button:disabled{opacity:.32;cursor:default;}',
      '}',
    ].join('\n');
    document.head.appendChild(s);
  }

  /* ---------- 手机流水筛选 ---------- */
  function compactTransactionFilters() {
    if (location.pathname !== '/transactions') return;
    var category = document.getElementById('category-filter');
    if (!category) return;
    var card = category.closest('.rounded-xl');
    if (!card) return;
    card.classList.add('lp-tx-filter-card');
    var grid = category.closest('.grid');
    if (!grid) return;
    grid.classList.add('lp-filter-grid');
    var pad = grid.parentElement;
    if (pad) pad.classList.add('lp-filter-pad');

    [].slice.call(grid.children).forEach(function (field) {
      field.classList.add('lp-filter-field');
    });
    var keyword = document.getElementById('keyword-search');
    var keywordField = keyword && keyword.closest('.space-y-1\\.5, .lp-filter-field');
    if (keywordField) {
      keywordField.classList.add('lp-filter-keyword');
    }
  }

  /* ---------- 底部加号：普通 / 语音两个入口 ---------- */
  function enhanceAddSheet() {
    if (!isMobile()) return;
    var dialog = document.querySelector('[data-slot="sheet-content"]');
    if (!dialog) return;
    var title = dialog.querySelector('[data-slot="sheet-title"]');
    if (!title || title.textContent.trim() !== '添加') return;
    if (dialog.querySelector('.lp-entry-choice-wrap')) return;
    var buttons = [].slice.call(dialog.querySelectorAll('button'));
    var normal = buttons.find(function (b) { return b.textContent.trim() === '记一笔流水'; });
    if (!normal) return;

    // 保留原按钮用于触发 React Router 导航；普通 <a> 会整页重载，
    // 导致应用锁重新弹出且丢失 ?action=add 的后续动作。
    normal.style.display = 'none';
    var wrap = document.createElement('div');
    wrap.className = 'lp-entry-choice-wrap';
    var normalBtn = document.createElement('button');
    normalBtn.type = 'button';
    normalBtn.className = 'lp-entry-choice';
    normalBtn.innerHTML = '<span class="ico">✎</span><span>普通记一笔</span><small>手动填写</small>';
    normalBtn.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      normal.click();
    });
    var voiceBtn = document.createElement('button');
    voiceBtn.type = 'button';
    voiceBtn.className = 'lp-entry-choice voice';
    voiceBtn.innerHTML = '<span class="ico">🎤</span><span>语音记账</span><small>说一句自动识别</small>';
    voiceBtn.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      var link = document.querySelector('a[href="/voice"]');
      if (link) link.click();
    });
    wrap.appendChild(normalBtn);
    wrap.appendChild(voiceBtn);
    normal.parentNode.insertBefore(wrap, normal);
  }

  /* ---------- 底部加号快捷动作：进入页面后自动打开对应弹窗 ---------- */
  var actionGuard = { key: '', clickedAt: 0, dropdownOpened: false };

  function visible(el) {
    return !!(el && (el.offsetWidth || el.offsetHeight || el.getClientRects().length));
  }

  function findButton(text, root) {
    var list = [].slice.call((root || document).querySelectorAll('button'));
    return list.find(function (b) { return visible(b) && (b.textContent || '').replace(/\s+/g, '').trim() === text; });
  }

  function hasActionDialog() {
    return [].slice.call(document.querySelectorAll('[role="dialog"]')).some(function (d) {
      if (d.querySelector('.lp-entry-choice-wrap')) return false;
      return /记一笔|编辑交易|账户转账|信用卡还款|新增账户|编辑账户/.test(d.innerText || '');
    });
  }

  function clearActionQuery() {
    try {
      var u = new URL(location.href);
      u.searchParams.delete('action');
      var clean = u.pathname + (u.search ? u.search : '') + u.hash;
      history.replaceState(history.state, '', clean);
    } catch (e) { /* 忽略 */ }
  }

  function handleRouteAction() {
    if (!isMobile()) return;
    var u;
    try { u = new URL(location.href); } catch (e) { return; }
    var action = u.searchParams.get('action');
    if (!action) return;

    var key = u.pathname + '?' + u.searchParams.toString();
    if (actionGuard.key !== key) actionGuard = { key: key, clickedAt: 0, dropdownOpened: false };
    if (hasActionDialog()) { clearActionQuery(); return; }
    if (Date.now() - actionGuard.clickedAt < 700) return;

    if (u.pathname === '/transactions' && action === 'add' && !u.searchParams.get('account')) {
      var addTx = findButton('记一笔');
      if (addTx) {
        actionGuard.clickedAt = Date.now();
        addTx.click();
      }
      return;
    }

    if (u.pathname === '/accounts' && action === 'transfer') {
      var transfer = findButton('转账/还款');
      if (transfer) {
        actionGuard.clickedAt = Date.now();
        transfer.click();
      }
      return;
    }

    if (u.pathname === '/accounts' && action === 'add') {
      if (!actionGuard.dropdownOpened) {
        var addAccount = findButton('新增账户');
        if (addAccount) {
          actionGuard.clickedAt = Date.now();
          actionGuard.dropdownOpened = true;
          addAccount.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, pointerType: 'mouse' }));
          addAccount.click();
        }
        return;
      }
      var menuItem = [].slice.call(document.querySelectorAll('[role="menuitem"]')).find(function (item) {
        return visible(item) && /普通账户/.test(item.textContent || '');
      });
      if (menuItem) {
        actionGuard.clickedAt = Date.now();
        menuItem.click();
        setTimeout(clearActionQuery, 300);
      }
    }
  }

  /* ---------- 流水页标题区与概况 ---------- */
  function esc(s) {
    return String(s || '').replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function layoutTransactionHeader() {
    if (!isMobile() || location.pathname !== '/transactions') return;
    var h1 = [].slice.call(document.querySelectorAll('h1')).find(function (h) { return h.textContent.trim() === '流水账'; });
    if (!h1) return;
    var header = h1.parentElement && h1.parentElement.parentElement;
    if (!header) return;
    header.classList.add('lp-tx-head');
    var actions = header.lastElementChild;
    if (actions && actions !== h1.parentElement) actions.classList.add('lp-tx-actions');
    var summary = header.querySelector('p');
    if (!summary) return;
    summary.classList.add('lp-tx-summary');
    var raw = (summary.textContent || '').replace(/\s+/g, ' ').trim();
    if (!raw) return;
    var incomeAt = raw.indexOf('收入 ');
    var expenseAt = raw.indexOf('· 支出 ');
    var searchAt = raw.indexOf('· 搜索');
    var line1End = incomeAt >= 0 ? incomeAt : raw.length;
    if (searchAt >= 0 && searchAt < line1End) line1End = searchAt;
    var l1 = raw.slice(0, line1End).trim();
    var l2 = searchAt >= 0 && searchAt < (incomeAt >= 0 ? incomeAt : raw.length)
      ? raw.slice(searchAt, incomeAt >= 0 ? incomeAt : raw.length).trim() : '';
    var l3 = incomeAt >= 0 ? raw.slice(incomeAt, expenseAt >= 0 ? expenseAt : raw.length).trim() : '';
    var l4 = expenseAt >= 0 ? raw.slice(expenseAt).replace(/^·\s*/, '').trim() : '';
    // 不改写 React 管理的 <p>（会触发 removeChild 报错导致整页“页面出错了”），
    // 而是把原文隐藏，另起一个自己维护的兄弟节点展示分行样式。
    if (summary.dataset.lpSumSrc !== raw) {
      var holder = summary.parentNode.querySelector('.lp-tx-sum-lines');
      if (!holder) {
        holder = document.createElement('div');
        holder.className = 'lp-tx-sum-lines lp-tx-summary';
        summary.parentNode.insertBefore(holder, summary.nextSibling);
      }
      holder.innerHTML =
        '<span class="lp-sum-line">' + esc(l1) + '</span>' +
        (l2 ? '<span class="lp-sum-line">' + esc(l2) + '</span>' : '') +
        (l3 ? '<span class="lp-sum-line" style="color:#15803d">' + esc(l3) + '</span>' : '') +
        (l4 ? '<span class="lp-sum-line" style="color:#dc2626">' + esc(l4) + '</span>' : '');
      summary.dataset.lpSumSrc = raw;
    }
    summary.style.display = 'none';
  }

  /* ---------- 设置页卡片排序 ---------- */
  function loadOrder() {
    try {
      var a = JSON.parse(localStorage.getItem(ORDER_KEY) || '[]');
      return Array.isArray(a) ? a.filter(function (x) { return typeof x === 'string' && x; }) : [];
    } catch (e) { return []; }
  }

  function saveOrder(a) {
    try { localStorage.setItem(ORDER_KEY, JSON.stringify(a)); } catch (e) {}
  }

  function cardKey(card) {
    return card.getAttribute('data-acc-id') || card.getAttribute('data-lp-order-key') || '';
  }

  function settingsBox() {
    if (location.pathname !== '/settings') return null;
    var main = document.querySelector('main');
    return main && main.firstElementChild;
  }

  function cardsIn(box) {
    if (!box) return [];
    return [].slice.call(box.children).filter(function (c) {
      return c.classList && c.classList.contains('lp-acc-card');
    });
  }

  function applyOrder(box) {
    var order = loadOrder();
    var cards = cardsIn(box);
    if (!cards.length) return;
    var PIN_TOP = '界面与功能入口';
    var map = {};
    cards.forEach(function (c) { var k = cardKey(c); if (k) map[k] = c; });
    var keys = cards.map(cardKey);
    var wanted = order.filter(function (k) { return map[k]; });
    keys.forEach(function (k) { if (wanted.indexOf(k) < 0 && map[k]) wanted.push(k); });
    wanted = wanted.filter(function (k) { return k !== PIN_TOP; });
    if (map[PIN_TOP]) wanted.unshift(PIN_TOP);
    if (wanted.join('|') !== keys.join('|')) {
      wanted.forEach(function (k) { if (map[k]) box.appendChild(map[k]); });
    }
    var about = box.querySelector('.lp-about-card');
    // 只有确实不在末尾时才移动，否则 appendChild 会触发 DOM 变更 → MutationObserver 再触发 tick → 无限抖动
    if (about && about !== box.lastElementChild) box.appendChild(about);
  }

  function saveBoxOrder(box) {
    saveOrder(cardsIn(box).map(cardKey).filter(Boolean));
  }

  var HIDDEN_KEY = 'ledgerpro:settings-hidden-v1';
  var setEditCard = null;
  var setEditBox = null;

  function readHidden() {
    try {
      var a = JSON.parse(localStorage.getItem(HIDDEN_KEY) || '[]');
      return Array.isArray(a) ? a.filter(function (x) { return typeof x === 'string' && x; }) : [];
    } catch (e) { return []; }
  }
  function writeHidden(a) {
    try { localStorage.setItem(HIDDEN_KEY, JSON.stringify(a)); } catch (e) {}
  }
  function applyHidden(box) {
    if (!box) return;
    var hidden = readHidden().filter(function (k) { return k !== '界面与功能入口'; });
    cardsIn(box).forEach(function (card) {
      var key = cardKey(card);
      card.classList.toggle('lp-set-hidden', !!key && hidden.indexOf(key) >= 0);
    });
    var old = box.querySelector('.lp-settings-restore');
    if (!hidden.length) {
      if (old) old.remove();
      return;
    }
    if (old) {
      // 复用同一条提示条，每次只更新数字，避免删了重建造成闪烁
      var num = old.querySelector('b');
      if (num && num.textContent !== String(hidden.length)) num.textContent = String(hidden.length);
      if (old !== box.firstElementChild) box.insertBefore(old, box.firstElementChild);
      return;
    }
    var bar = document.createElement('button');
    bar.type = 'button';
    bar.className = 'lp-settings-restore';
    bar.innerHTML = '<span>已隐藏 <b>' + hidden.length + '</b> 个设置卡片</span><span>恢复显示</span>';
    bar.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      writeHidden([]);
      applyHidden(box);
    });
    box.insertBefore(bar, box.firstElementChild);
  }
  function ensureEditBar() {
    var bar = document.getElementById('lp-set-editbar');
    if (bar) return bar;
    bar = document.createElement('div');
    bar.id = 'lp-set-editbar';
    bar.className = 'lp-set-editbar';
    bar.innerHTML = '<span class="lp-set-edit-name">调整卡片</span>' +
      '<button type="button" data-act="up">↑ 上移</button>' +
      '<button type="button" data-act="down">↓ 下移</button>' +
      '<button type="button" data-act="hide">隐藏</button>' +
      '<button type="button" data-act="done">完成</button>';
    bar.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    bar.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      var btn = e.target.closest('button[data-act]');
      if (!btn) return;
      var act = btn.getAttribute('data-act');
      if (act === 'done') { exitSetEdit(); return; }
      if (!setEditCard || !setEditBox) return;
      if (act === 'hide') {
        var key = cardKey(setEditCard);
        if (key) {
          var arr = readHidden();
          if (arr.indexOf(key) < 0) arr.push(key);
          writeHidden(arr);
        }
        exitSetEdit();
        applyHidden(setEditBox);
        return;
      }
      var dir = act === 'up' ? -1 : 1;
      var sibling = dir < 0 ? setEditCard.previousElementSibling : setEditCard.nextElementSibling;
      while (sibling && !(sibling.classList && sibling.classList.contains('lp-acc-card'))) {
        sibling = dir < 0 ? sibling.previousElementSibling : sibling.nextElementSibling;
      }
      if (!sibling || sibling.classList.contains('lp-set-hidden')) return;
      if (dir < 0) setEditBox.insertBefore(setEditCard, sibling);
      else setEditBox.insertBefore(sibling, setEditCard);
      saveBoxOrder(setEditBox);
      refreshEditButtons();
    });
    document.body.appendChild(bar);
    return bar;
  }
  function refreshEditButtons() {
    var bar = document.getElementById('lp-set-editbar');
    if (!bar || !setEditCard) return;
    var cards = [].slice.call(setEditCard.parentElement.children).filter(function (c) {
      return c.classList && c.classList.contains('lp-acc-card') && !c.classList.contains('lp-set-hidden');
    });
    var i = cards.indexOf(setEditCard);
    var up = bar.querySelector('[data-act="up"]');
    var down = bar.querySelector('[data-act="down"]');
    if (up) up.disabled = i <= 0;
    if (down) down.disabled = i < 0 || i >= cards.length - 1;
  }
  function exitSetEdit() {
    if (setEditCard) setEditCard.classList.remove('lp-set-editing');
    setEditCard = null;
    setEditBox = null;
    var bar = document.getElementById('lp-set-editbar');
    if (bar) bar.classList.remove('show');
  }
  function openSetEdit(card, box) {
    exitSetEdit();
    setEditCard = card;
    setEditBox = box;
    card.classList.add('lp-set-editing');
    var bar = ensureEditBar();
    var name = bar.querySelector('.lp-set-edit-name');
    if (name) name.textContent = cardKey(card) || '调整卡片';
    bar.classList.add('show');
    refreshEditButtons();
  }
  function bindLongPress(box) {
    cardsIn(box).forEach(function (card) {
      var head = card.querySelector('.lp-acc-head') || card.firstElementChild;
      if (!head || head.dataset.lpLongBound === '1') return;
      head.dataset.lpLongBound = '1';
      var timer = 0;
      var sx = 0, sy = 0;
      var fired = false;
      function clear() {
        if (timer) clearTimeout(timer);
        timer = 0;
      }
      head.addEventListener('pointerdown', function (e) {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        if (e.target.closest && e.target.closest('button,a,input,label,select,textarea')) return;
        sx = e.clientX; sy = e.clientY; fired = false;
        clear();
        timer = setTimeout(function () {
          timer = 0;
          fired = true;
          card.dataset.lpSuppressClick = '1';
          openSetEdit(card, box);
          try { if (navigator.vibrate) navigator.vibrate(18); } catch (err) { /* 忽略 */ }
        }, 480);
      });
      head.addEventListener('pointermove', function (e) {
        if (!timer) return;
        if (Math.abs(e.clientX - sx) > 12 || Math.abs(e.clientY - sy) > 12) clear();
      });
      ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) {
        head.addEventListener(ev, function () { clear(); });
      });
      head.addEventListener('contextmenu', function (e) {
        if (fired || card.classList.contains('lp-set-editing')) e.preventDefault();
      });
    });
  }

  document.addEventListener('click', function (e) {
    var card = e.target.closest && e.target.closest('.lp-acc-card');
    if (card && card.dataset.lpSuppressClick === '1') {
      e.preventDefault();
      e.stopPropagation();
      card.dataset.lpSuppressClick = '0';
    }
  }, true);

  function simplifySettings() {
    var box = settingsBox();
    if (!box) return;
    var cards = cardsIn(box);
    cards.forEach(function (card) {
      var head = card.querySelector('.lp-acc-head') || card.firstElementChild;
      if (!head) return;
      [].slice.call(head.children).forEach(function (child) {
        if (child.classList.contains('text-sm') && child.classList.contains('text-muted-foreground')) {
          child.setAttribute('data-lp-desc', '1');
        }
        if (child.tagName === 'SPAN' && /页面入口显隐|识别 Key/.test(child.textContent)) {
          child.setAttribute('data-lp-desc', '1');
        }
      });
    });
    applyOrder(box);
    applyHidden(box);
    bindLongPress(box);
  }

  function tick() {
    ensureStyle();
    compactTransactionFilters();
    layoutTransactionHeader();
    enhanceAddSheet();
    handleRouteAction();
    if (isMobile()) simplifySettings();
    else {
      exitSetEdit();
      [].slice.call(document.querySelectorAll('.lp-mobile-order')).forEach(function (n) {
        if (n.parentNode) n.parentNode.removeChild(n);
      });
    }
    if (location.pathname !== '/settings') exitSetEdit();
  }

  var scheduled = false;
  function schedule() {
    if (scheduled) return;
    scheduled = true;
    setTimeout(function () {
      scheduled = false;
      tick();
      // 丢弃 tick 自身造成的 DOM 变更记录，避免「改动 → 观察器 → 再改动」的自激循环
      try { observer.takeRecords(); } catch (e) { }
    }, 120);
  }

  var observer = new MutationObserver(schedule);
  function start() {
    tick();
    observer.observe(document.body, { childList: true, subtree: true });
    setInterval(tick, 900);
    window.addEventListener('resize', tick);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
