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
      '@media(max-width:360px){.lp-tx-filter-card .lp-filter-grid{grid-template-columns:repeat(3,minmax(0,1fr))!important;}}',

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
      '#root .lp-acc-head{padding:12px 48px 12px 14px!important;min-height:44px!important;}',
      '#root .lp-acc-head>.tracking-tight{font-size:14px!important;line-height:20px!important;}',
      '#root .lp-acc-card{margin-bottom:8px;}',
      '#root .lp-settings-drag{display:none!important;}',
      '.lp-dock-voice{display:none!important;}',
      '.lp-mobile-order{position:absolute;right:8px;top:50%;transform:translateY(-50%);display:flex;flex-direction:column;gap:2px;z-index:8;}',
      '.lp-mobile-order button{width:28px;height:20px;padding:0;border:1px solid #dfe6f1;border-radius:5px;background:#fff;color:#64748b;font-size:11px;line-height:18px;text-align:center;cursor:pointer;-webkit-tap-highlight-color:transparent;}',
      '.lp-mobile-order button:active{background:#eef4ff;color:#2563eb;}',
      '.lp-mobile-order button:disabled{opacity:.3;cursor:default;}',
      '}'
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

    var wrap = document.createElement('div');
    wrap.className = 'lp-entry-choice-wrap';
    wrap.innerHTML =
      '<a class="lp-entry-choice" href="/transactions?action=add">' +
        '<span class="ico">✎</span><span>普通记一笔</span><small>手动填写</small>' +
      '</a>' +
      '<a class="lp-entry-choice voice" href="/voice">' +
        '<span class="ico">🎤</span><span>语音记账</span><small>说一句自动识别</small>' +
      '</a>';
    normal.replaceWith(wrap);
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
    if (!order.length) return;
    var cards = cardsIn(box);
    if (!cards.length) return;
    var map = {};
    cards.forEach(function (c) { var k = cardKey(c); if (k) map[k] = c; });
    var keys = cards.map(cardKey);
    var wanted = order.filter(function (k) { return map[k]; });
    keys.forEach(function (k) { if (wanted.indexOf(k) < 0 && map[k]) wanted.push(k); });
    if (wanted.join('|') === keys.join('|')) return;
    wanted.forEach(function (k) { if (map[k]) box.appendChild(map[k]); });
  }

  function saveBoxOrder(box) {
    saveOrder(cardsIn(box).map(cardKey).filter(Boolean));
  }

  function refreshButtons(box) {
    var cards = cardsIn(box);
    cards.forEach(function (card, i) {
      var up = card.querySelector('.lp-mobile-order [data-dir="-1"]');
      var down = card.querySelector('.lp-mobile-order [data-dir="1"]');
      if (up) up.disabled = i === 0;
      if (down) down.disabled = i === cards.length - 1;
    });
  }

  function addOrderControls(box) {
    cardsIn(box).forEach(function (card) {
      var head = card.querySelector('.lp-acc-head') || card.firstElementChild;
      if (!head) return;
      if (head.querySelector('.lp-mobile-order')) return;
      var ctl = document.createElement('div');
      ctl.className = 'lp-mobile-order';
      ctl.innerHTML = '<button type="button" data-dir="-1" aria-label="上移" title="上移">▲</button>' +
                      '<button type="button" data-dir="1" aria-label="下移" title="下移">▼</button>';
      ctl.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
      ctl.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        var btn = e.target.closest('button[data-dir]');
        if (!btn) return;
        var dir = Number(btn.getAttribute('data-dir'));
        var sibling = dir < 0 ? card.previousElementSibling : card.nextElementSibling;
        while (sibling && !(sibling.classList && sibling.classList.contains('lp-acc-card'))) {
          sibling = dir < 0 ? sibling.previousElementSibling : sibling.nextElementSibling;
        }
        if (!sibling) return;
        if (dir < 0) box.insertBefore(card, sibling);
        else box.insertBefore(sibling, card);
        saveBoxOrder(box);
        refreshButtons(box);
      });
      head.appendChild(ctl);
    });
  }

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
    addOrderControls(box);
    applyOrder(box);
    refreshButtons(box);
  }

  function tick() {
    ensureStyle();
    compactTransactionFilters();
    enhanceAddSheet();
    if (isMobile()) simplifySettings();
    else [].slice.call(document.querySelectorAll('.lp-mobile-order')).forEach(function (n) {
      if (n.parentNode) n.parentNode.removeChild(n);
    });
  }

  var scheduled = false;
  function schedule() {
    if (scheduled) return;
    scheduled = true;
    setTimeout(function () {
      scheduled = false;
      tick();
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
