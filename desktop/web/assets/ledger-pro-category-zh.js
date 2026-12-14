/* 分类显示：只保留中文名称，隐藏分类数据里附带的英文图标名 / 分类 ID */
(function () {
  'use strict';

  var DEFAULT_ICONS = [
    'utensils', 'car', 'shopping-bag', 'gamepad-2', 'home', 'heart-pulse',
    'graduation-cap', 'gift', 'credit-card', 'banknote', 'more-horizontal',
    'briefcase', 'award', 'percent', 'trending-up', 'plane', 'bus', 'fuel',
    'shopping-cart', 'smartphone', 'wifi', 'zap', 'droplet', 'baby',
    'paw-print', 'book-open', 'music', 'film', 'dumbbell', 'stethoscope',
    'pill', 'scissors', 'shirt', 'ticket', 'wallet', 'landmark', 'building-2',
    'chart-line', 'circle-dollar-sign', 'receipt', 'users', 'hand-coins',
    'badge-dollar-sign', 'rotate-ccw', 'repeat', 'calendar', 'clock',
    'star', 'heart', 'sun', 'moon', 'cloud', 'camera', 'mic', 'image',
    'file-text', 'download', 'upload', 'settings', 'sliders', 'eye',
    'eye-off', 'trash-2', 'pencil', 'plus', 'x', 'check', 'chevron-down',
    'search', 'filter', 'refresh-cw', 'external-link', 'copy', 'link',
    'mail', 'phone', 'map-pin', 'tag', 'coins', 'sprout', 'coffee',
    'utensils-crossed', 'chef-hat', 'wine', 'beer', 'cake', 'apple',
    'bed', 'sofa', 'lamp', 'plug', 'washing-machine', 'air-vent',
    'thermometer', 'activity', 'briefcase-medical', 'hospital', 'school',
    'book', 'pencil-ruler', 'palette', 'trophy', 'target', 'dice-5',
    'party-popper', 'tv', 'headphones', 'gamepad', 'bike', 'footprints',
    'trees', 'flower', 'leaf', 'paw', 'fish', 'bird', 'bug', 'cat', 'dog',
    'package', 'boxes', 'archive', 'banknote-arrow-up', 'banknote-arrow-down',
    'badge-percent', 'hand-coins', 'receipt-text', 'clipboard-list',
    'circle-help', 'ellipsis', 'circle-ellipsis', 'circle-plus',
    'user-round', 'users-round', 'contact', 'id-card', 'briefcase-business',
    'building', 'store', 'factory', 'truck', 'train-front', 'ship',
    'plane-takeoff', 'map', 'compass', 'navigation', 'parking-circle',
    'ticket-percent', 'badge-check', 'shield-check', 'lock', 'unlock',
    'key-round', 'fingerprint', 'scan-face', 'qr-code', 'barcode'
  ];

  var known = Object.create(null);
  DEFAULT_ICONS.forEach(function (name) { known[name] = 1; });
  try {
    var raw = localStorage.getItem('__miaoda___global____:__app_pac_all_data_v1') || '{}';
    var data = JSON.parse(raw);
    (data.categories || []).forEach(function (cat) {
      if (cat && cat.icon) known[String(cat.icon).toLowerCase()] = 1;
      if (cat && cat.id) known[String(cat.id).toLowerCase()] = 1;
    });
  } catch (e) { /* 读取失败时使用内置清单 */ }

  var TEXT_RX = /^(\s*)([a-z][a-z0-9_-]{1,36})(\s+)([\u4e00-\u9fa5].*)$/;

  /* ---------- 分类 ID → 中文名：老数据 / 手机同步进来的记录可能存的是 cat_xxx ---------- */
  var DATA_KEY = '__miaoda___global____:__app_pac_all_data_v1';
  var ID_NAME = Object.create(null);

  function loadMap() {
    ID_NAME = Object.create(null);
    try {
      var d = JSON.parse(localStorage.getItem(DATA_KEY) || '{}') || {};
      (d.categories || []).forEach(function (c) {
        if (c && c.id) ID_NAME[String(c.id)] = String(c.name || c.id);
      });
    } catch (e) { /* 忽略 */ }
    return ID_NAME;
  }

  function fixOne(item, changed) {
    if (!item || !item.category) return;
    var v = String(item.category);
    if (ID_NAME[v] && ID_NAME[v] !== v) { item.category = ID_NAME[v]; changed.n++; }
  }

  /* 把库里存成 cat_xxx 的分类改回中文名，改完交给应用自己导入（界面立刻正确） */
  function fixStored() {
    loadMap();
    var changed = { n: 0 };
    var d;
    try { d = JSON.parse(localStorage.getItem(DATA_KEY) || '{}') || {}; } catch (e) { return 0; }
    (d.transactions || []).forEach(function (t) { fixOne(t, changed); });
    (d.budgets || []).forEach(function (b) { fixOne(b, changed); });
    (d.recurringRules || []).forEach(function (r) { fixOne(r, changed); });
    if (!changed.n) return 0;
    var applied = window.__lpApplyData ? window.__lpApplyData(d) : false;
    if (!applied) {
      try {
        localStorage.setItem(DATA_KEY, JSON.stringify(d));
        if (!sessionStorage.getItem('ledgerpro:catfix-reloaded')) {
          sessionStorage.setItem('ledgerpro:catfix-reloaded', '1');
          if (typeof window.__lpReload === 'function') window.__lpReload(0); else location.reload();
        }
      } catch (e) { /* 忽略 */ }
    }
    return changed.n;
  }

  function cleanNode(node) {
    if (!node || node.nodeType !== 3) return;
    var parent = node.parentElement;
    if (!parent) return;
    var tag = (parent.tagName || '').toLowerCase();
    if (tag === 'script' || tag === 'style' || tag === 'textarea') return;
    var s = node.nodeValue || '';
    // 整个文本就是一个分类 ID（cat_xxx）：直接换成中文名
    var bare = s.trim();
    if (bare && ID_NAME[bare] && ID_NAME[bare] !== bare) {
      node.nodeValue = s.replace(bare, ID_NAME[bare]);
      return;
    }
    var m = s.match(TEXT_RX);
    if (!m) return;
    if (!known[m[2].toLowerCase()]) return;
    node.nodeValue = m[1] + m[4];
  }

  function cleanInline(parent) {
    if (!parent || parent.nodeType !== 1) return;
    var tag = (parent.tagName || '').toLowerCase();
    if (tag === 'script' || tag === 'style' || tag === 'textarea') return;
    var texts = [];
    for (var i = 0; i < parent.childNodes.length; i++) {
      var n = parent.childNodes[i];
      if (n.nodeType === 3) texts.push(n);
    }
    if (texts.length < 2) return;
    var full = texts.map(function (n) { return n.nodeValue || ''; }).join('');
    var m = full.match(TEXT_RX);
    if (!m || !known[m[2].toLowerCase()]) return;
    texts[0].nodeValue = m[1] + m[4];
    for (var j = 1; j < texts.length; j++) {
      if (texts[j].nodeValue) texts[j].nodeValue = '';
    }
  }

  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) {
      cleanNode(root);
      return;
    }
    if (root.nodeType !== 1 && root.nodeType !== 9) return;
    var all = root.querySelectorAll ? root.querySelectorAll('*') : [];
    for (var i = 0; i < all.length; i++) cleanInline(all[i]);
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null, false);
    var n;
    while ((n = walker.nextNode())) cleanNode(n);
  }

  function refresh() {
    if (document.body) walk(document.body);
  }

  var timer = null;
  var observer = new MutationObserver(function (records) {
    records.forEach(function (r) {
      if (r.type === 'characterData') cleanNode(r.target);
      else if (r.type === 'childList') {
        for (var i = 0; i < r.addedNodes.length; i++) walk(r.addedNodes[i]);
      }
    });
    if (timer) clearTimeout(timer);
    timer = setTimeout(refresh, 120);
  });

  function start() {
    loadMap();
    refresh();
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    // 部分弹层在打开动画结束后才写入文本，再做两次兜底扫描
    setTimeout(refresh, 300);
    setTimeout(refresh, 900);
    setInterval(refresh, 1500);
    // 数据层一次性修正：库里存着 cat_xxx 的分类改成中文名
    setTimeout(fixStored, 1500);
    setTimeout(fixStored, 12000);
    setInterval(function () { loadMap(); fixStored(); }, 60000);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
