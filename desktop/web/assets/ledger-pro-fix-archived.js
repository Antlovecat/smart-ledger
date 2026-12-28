/* 已销户账户不该带着「隐藏金额」标记。

   销户时 App 会把账户写成 archived:true + isHidden:true；而首页看板判断「要不要打码」
   时把这些账户也数了进去。它们永远不会出现在任何列表里、也永远没法被解锁，
   于是就会出现：账户管理页每张卡都露着真金额（总资产也是真数），
   首页顶部那行却永远是一片星号，输密码解锁也解不掉。

   这个脚本必须在 React 读数据之前跑（放在 index 之前），先把这类标记清掉，
   这样 App 自己算出来的看板数字就是真金额，不需要任何后补绘制。 */
(function () {
  var KEY = '__miaoda___global____:__app_pac_all_data_v1';
  var MASK = 'ledgerpro:sv-mask-v1';
  try {
    var raw = localStorage.getItem(KEY);
    if (!raw) return;
    var d = JSON.parse(raw);
    if (!d || !d.accounts || !d.accounts.length) return;
    var changed = false, archIds = {};
    d.accounts.forEach(function (a) {
      if (!a || !a.id) return;
      if (a.archived !== true) return;
      archIds[a.id] = 1;
      if (a.isHidden === true) { a.isHidden = false; changed = true; }
    });
    if (changed) localStorage.setItem(KEY, JSON.stringify(d));
    /* 顺手清掉已销户账户残留的遮码记录（眼睛按钮那套入口），避免另一条路又把它锁上 */
    try {
      var m = JSON.parse(localStorage.getItem(MASK) || '{}');
      var dirty = false, clean = {};
      for (var k in m) {
        if (!Object.prototype.hasOwnProperty.call(m, k) || !m[k]) continue;
        if (archIds[k]) { dirty = true; continue; }
        clean[k] = 1;
      }
      if (dirty) localStorage.setItem(MASK, JSON.stringify(clean));
    } catch (e2) { }
  } catch (e1) { }
})();
