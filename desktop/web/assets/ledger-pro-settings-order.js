/* 设置页卡片拖拽排序：只调整显示顺序，不改动任何设置数据 */
(function () {
  var ORDER_KEY = 'ledgerpro:settings-order-v1';
  var PIN_TOP = '界面与功能入口';
  var PIN_BOTTOM = '关于与更新';
  var CSS = [
    '.lp-set-card,.lp-acc-card{position:relative;}',
    '.lp-settings-drag{position:absolute;right:10px;top:10px;z-index:3;width:26px;height:26px;border:0;background:transparent;color:#b4bdcb;font-size:17px;line-height:26px;text-align:center;cursor:grab;border-radius:7px;padding:0;}',
    '@media (max-width:640px){.lp-settings-drag{display:none!important;}}',
    '.lp-settings-drag:hover{background:#eef4ff;color:#2563eb;}',
    '.lp-settings-drag:active{cursor:grabbing;}',
    '.lp-acc-card.lp-dragging{opacity:.45;}',
    '.lp-acc-card.lp-drop-target{box-shadow:0 0 0 2px rgba(37,99,235,.35)!important;}'
  ].join('\n');

  function loadOrder() {
    try {
      var a = JSON.parse(localStorage.getItem(ORDER_KEY) || '[]');
      return Array.isArray(a) ? a.filter(function (x) { return typeof x === 'string' && x; }) : [];
    } catch (e) {
      return [];
    }
  }
  function saveOrder(a) {
    try { localStorage.setItem(ORDER_KEY, JSON.stringify(a)); } catch (e) {}
  }
  function cardKey(card) {
    return card.getAttribute('data-acc-id') || card.getAttribute('data-lp-order-key') || '';
  }
  function cardList(box) {
    return Array.from(box.children).filter(function (c) {
      return c.classList && (c.classList.contains('lp-acc-card') || c.classList.contains('lp-set-card'));
    });
  }
  function ensureStyle() {
    if (document.getElementById('lp-settings-order-style')) return;
    var s = document.createElement('style');
    s.id = 'lp-settings-order-style';
    s.textContent = CSS;
    document.head.appendChild(s);
  }
  function applyOrder(box) {
    var order = loadOrder();
    var cards = cardList(box);
    if (!cards.length) return;
    var map = {};
    cards.forEach(function (c) { var k = cardKey(c); if (k) map[k] = c; });
    var keys = cards.map(cardKey);
    var wanted = order.filter(function (k) { return map[k]; });
    keys.forEach(function (k) { if (wanted.indexOf(k) < 0 && map[k]) wanted.push(k); });
    // 首张与末张固定：界面与功能入口在最上，关于与更新在最下
    wanted = wanted.filter(function (k) { return k !== PIN_TOP && k !== PIN_BOTTOM; });
    if (map[PIN_TOP]) wanted.unshift(PIN_TOP);
    if (map[PIN_BOTTOM]) wanted.push(PIN_BOTTOM);
    if (wanted.join('|') === keys.join('|')) return;
    wanted.forEach(function (k) {
      if (map[k]) box.appendChild(map[k]);
    });
    // 自建的「关于与更新」卡片永远排在最后（已就位时不再移动，避免反复触发 DOM 变更）
    var about = box.querySelector('.lp-about-card');
    if (about && about !== box.lastElementChild) box.appendChild(about);
  }
  function isPinned(key) { return key === PIN_TOP || key === PIN_BOTTOM; }
  function addHandles(box) {
    cardList(box).forEach(function (card) {
      var key = cardKey(card);
      if (isPinned(key)) {
        var old = card.querySelector('.lp-settings-drag');
        if (old) old.remove();
        card.dataset.lpPinned = '1';
        return;
      }
      if (card.querySelector('.lp-settings-drag')) return;
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'lp-settings-drag';
      btn.title = '拖动调整显示顺序';
      btn.setAttribute('aria-label', '拖动调整显示顺序');
      btn.textContent = '⠿';
      btn.addEventListener('mousedown', function (e) { e.stopPropagation(); });
      btn.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); });
      btn.draggable = true;
      btn.addEventListener('dragstart', function (e) {
        var key = cardKey(card);
        if (!key) { e.preventDefault(); return; }
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', key);
        card.classList.add('lp-dragging');
        setTimeout(function () { if (card) card.classList.add('lp-dragging'); }, 0);
      });
      var head = card.querySelector('.lp-acc-head') || card.firstElementChild || card;
      head.appendChild(btn);
    });
  }
  function mount() {
    if (location.pathname !== '/settings') return;
    var main = document.querySelector('main');
    var box = main && main.firstElementChild;
    if (!box) return;
    ensureStyle();
    addHandles(box);
    applyOrder(box);
  }

  var dragging = null;
  document.addEventListener('dragstart', function (e) {
    var handle = e.target.closest && e.target.closest('.lp-settings-drag');
    if (!handle) return;
    var card = handle.closest('.lp-acc-card, .lp-set-card');
    if (!card) return;
    dragging = card;
    document.querySelectorAll('.lp-acc-card,.lp-set-card').forEach(function (c) {
      c.classList.remove('lp-drop-target');
      if (c !== card) c.classList.remove('lp-dragging');
    });
  });
  document.addEventListener('dragover', function (e) {
    if (!dragging) return;
    var card = e.target.closest && e.target.closest('.lp-acc-card, .lp-set-card');
    if (!card || card === dragging) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    var box = dragging.parentElement;
    if (!box || card.parentElement !== box) return;
    var pinned = card.dataset.lpPinned === '1';
    if (pinned) {
      if (cardKey(card) === PIN_TOP) box.insertBefore(dragging, card.nextSibling);
      else box.insertBefore(dragging, card);
      e.dataTransfer.dropEffect = 'move';
      return;
    }
    var rect = card.getBoundingClientRect();
    var after = e.clientY > rect.top + rect.height / 2;
    if (after) box.insertBefore(dragging, card.nextSibling);
    else box.insertBefore(dragging, card);
    document.querySelectorAll('.lp-acc-card,.lp-set-card').forEach(function (c) {
      c.classList.toggle('lp-drop-target', c === card);
    });
  });
  document.addEventListener('drop', function (e) {
    if (!dragging) return;
    e.preventDefault();
    var box = dragging.parentElement;
    if (box) saveOrder(cardList(box).map(cardKey));
  });
  document.addEventListener('dragend', function () {
    if (!dragging) return;
    var box = dragging.parentElement;
    if (box) saveOrder(cardList(box).map(cardKey));
    dragging.classList.remove('lp-dragging');
    document.querySelectorAll('.lp-acc-card,.lp-set-card').forEach(function (c) {
      c.classList.remove('lp-drop-target', 'lp-dragging');
    });
    dragging = null;
  });

  setInterval(mount, 800);
  mount();
})();
