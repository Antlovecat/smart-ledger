/* 记一笔弹窗里，账户下拉不再列出「已折叠」的账户。
   折叠状态由 ledger-pro-account-eye.js 维护在 localStorage 的
   ledgerpro:fold-v1（账户 id 数组）。这里在弹窗打开、下拉展开时，
   把标题是折叠账户的 option 打上 data-lp-fold-hide，由 CSS 隐藏；
   不删除 React 管理的节点（删节点会让 Radix 卸载时报错）。 */
(function () {
  var FOLD_KEY = 'ledgerpro:fold-v1';
  var RAW_KEY = '__miaoda___global____:__app_pac_all_data_v1';
  var SUFFIX = '__app_pac_all_data_v1';
  var STYLE_ID = 'lp-fold-opt-style';

  function readJSON(key) {
    try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) { return null; }
  }
  function appData() {
    var d = readJSON(RAW_KEY);
    if (d) return d;
    var ks = Object.keys(localStorage);
    for (var i = 0; i < ks.length; i++) {
      if (ks[i].slice(-SUFFIX.length) === SUFFIX) return readJSON(ks[i]);
    }
    return null;
  }
  function norm(s) { return String(s || '').replace(/\s+/g, ''); }

  /* 折叠账户的「名字」清单：卡片上的账户名就是账本里的 name */
  function foldedNames() {
    var fold = readJSON(FOLD_KEY);
    if (!Array.isArray(fold) || !fold.length) return [];
    var d = appData();
    if (!d || !d.accounts) return [];
    var out = [];
    d.accounts.forEach(function (a) {
      if (!a || !a.id || a.archived === true) return;
      if (fold.indexOf(a.id) < 0) return;
      var n = norm(a.name);
      if (n) out.push(n);
    });
    return out;
  }

  function ensureStyle() {
    if (document.getElementById(STYLE_ID)) return;
    var st = document.createElement('style');
    st.id = STYLE_ID;
    /* data-lp-fold-hide 的 option 直接不占位；顺带把只给它们用的分隔线也收掉 */
    st.textContent = '[role="option"][data-lp-fold-hide]{display:none !important;}';
    (document.head || document.documentElement).appendChild(st);
  }

  function dialogOpen() {
    var dlgs = document.querySelectorAll('[role="dialog"][data-state="open"], [role="dialog"]');
    for (var i = 0; i < dlgs.length; i++) {
      var d = dlgs[i];
      if (!d || d.getAttribute('data-state') === 'closed') continue;
      var txt = d.textContent || '';
      if (txt.indexOf('记一笔') >= 0 || txt.indexOf('确认记账') >= 0 || txt.indexOf('编辑流水') >= 0) return true;
    }
    return false;
  }

  /* 只处理「账户」下拉：它的选项形如「工商银行 (¥9298.04)」 */
  function isAccountOption(el) {
    var t = el.textContent || '';
    return t.indexOf('¥') >= 0 || t.indexOf('￥') >= 0;
  }

  function scan() {
    ensureStyle();
    if (!dialogOpen()) return 0;
    var names = foldedNames();
    if (!names.length) return 0;
    var hidden = 0;
    var lists = document.querySelectorAll('[role="listbox"]');
    for (var i = 0; i < lists.length; i++) {
      var opts = lists[i].querySelectorAll('[role="option"]');
      var anyAccount = false;
      for (var k = 0; k < opts.length; k++) { if (isAccountOption(opts[k])) { anyAccount = true; break; } }
      if (!anyAccount) continue;
      for (var j = 0; j < opts.length; j++) {
        var o = opts[j];
        var txt = norm(o.textContent);
        var hit = false;
        for (var n = 0; n < names.length; n++) {
          if (txt.indexOf(names[n]) === 0) { hit = true; break; }
        }
        if (hit && !o.hasAttribute('data-lp-fold-hide')) { o.setAttribute('data-lp-fold-hide', '1'); hidden++; }
        if (!hit && o.hasAttribute('data-lp-fold-hide')) o.removeAttribute('data-lp-fold-hide');
      }
    }
    return hidden;
  }

  var timer = null;
  function schedule() {
    if (timer) return;
    timer = setTimeout(function () { timer = null; try { scan(); } catch (e) { } }, 60);
  }

  function boot() {
    ensureStyle();
    try {
      new MutationObserver(schedule).observe(document.documentElement, { childList: true, subtree: true });
    } catch (e) { }
    document.addEventListener('click', function () { setTimeout(schedule, 0); setTimeout(schedule, 120); }, true);
    schedule();
    /* 调试用：手动触发一次扫描 */
    window.__lpFoldOptionsScan = scan;
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
