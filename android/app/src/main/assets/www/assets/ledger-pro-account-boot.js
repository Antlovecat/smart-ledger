/* 账户金额「解锁状态」开机还原：
   旧版 App 的「解锁查看」是会话级状态（React 内存里的 Set），关掉就没了，
   所以用户点了解锁、下次打开还是星号。侧车脚本在解锁成功那一刻把账户 id 记进
   localStorage 的解锁表 ledgerpro:acct-visible-v1；这个脚本在所有业务脚本之前
   同步执行，把解锁表里的账户在数据层 accounts[].isHidden 改成 false，
   App 首帧读到的就是「显示金额」，看板/账户页/流水页一起恢复正常。
   用户点「重新加锁 / 隐藏账户」时侧车会把这个 id 从表里删掉，下次打开就还是隐藏。 */
(function () {
  try {
    var VISIBLE_KEY = 'ledgerpro:acct-visible-v1';
    var RAW_KEY = '__miaoda___global____:__app_pac_all_data_v1';
    var SUFFIX = '__app_pac_all_data_v1';

    var raw = localStorage.getItem(VISIBLE_KEY);
    if (!raw) return;
    var map = JSON.parse(raw);
    if (!map || typeof map !== 'object') return;
    var ids = Object.keys(map).filter(function (k) { return map[k]; });
    if (!ids.length) return;

    var key = localStorage.getItem(RAW_KEY) !== null ? RAW_KEY : null;
    if (!key) {
      var ks = Object.keys(localStorage);
      for (var i = 0; i < ks.length; i++) {
        if (ks[i].slice(-SUFFIX.length) === SUFFIX) { key = ks[i]; break; }
      }
    }
    if (!key) return;

    var data = JSON.parse(localStorage.getItem(key) || '{}');
    if (!data || typeof data !== 'object') return;
    var list = data.accounts || [];
    var changed = false;
    for (var j = 0; j < list.length; j++) {
      var a = list[j];
      if (!a || !a.id) continue;
      if (a.archived === true) continue;          /* 已销户账户不参与显隐 */
      if (ids.indexOf(a.id) < 0) continue;
      if (a.isHidden !== false) { a.isHidden = false; changed = true; }
    }
    if (changed) localStorage.setItem(key, JSON.stringify(data));
    window.__lpBootRevealed = changed ? ids.length : 0;
  } catch (e) { /* 静默：任何异常都不能拦住应用启动 */ }
})();
