/* 操作日志瘦身：v1.2.6 及以前「看板卡片无限递归」会在每个页面刷出
 * Uncaught RangeError: Maximum call stack size exceeded，被应用写进
 * __app_pac_op_logs_v1；日志上限 2000 条 ≈ 1.6MB，之后每次记账都要整串重写一次，
 * 是明显的卡顿来源。这里只清掉这类「同一栈溢出异常」的噪声记录，保留真实操作日志。
 */
(function () {
  'use strict';
  var KEY = '__miaoda___global____:__app_pac_op_logs_v1';
  var FLAG = 'ledgerpro:op-log-cleaned-v1';
  var KEEP_MAX = 600;

  function isStackNoise(x) {
    if (!x) return false;
    var msg = '';
    try { msg = JSON.stringify(x.params || {}) + ' ' + (x.error || ''); } catch (e) { msg = ''; }
    return /Maximum call stack size exceeded/.test(msg);
  }

  function run() {
    try {
      if (localStorage.getItem(FLAG) === '1') return;
      var raw = localStorage.getItem(KEY);
      if (!raw) { localStorage.setItem(FLAG, '1'); return; }
      var arr;
      try { arr = JSON.parse(raw); } catch (e) { localStorage.setItem(FLAG, '1'); return; }
      if (!Array.isArray(arr) || !arr.length) { localStorage.setItem(FLAG, '1'); return; }
      var kept = arr.filter(function (x) { return !isStackNoise(x); });
      if (kept.length > KEEP_MAX) kept = kept.slice(kept.length - KEEP_MAX);
      if (kept.length !== arr.length) {
        try { localStorage.setItem(KEY, JSON.stringify(kept)); } catch (e) { }
      }
      localStorage.setItem(FLAG, '1');
    } catch (e) { /* 忽略 */ }
  }

  /* 应用每次都把内存里那 2000 条整串重写回来，所以还要拦一道写入：
     只针对这个日志 key、且只在有明显栈溢出噪声时才过滤，其余原样透传。 */
  (function patchSetItem() {
    try {
      var proto = Storage.prototype;
      if (proto.__lpLogPatched) return;
      proto.__lpLogPatched = true;
      var orig = proto.setItem;
      proto.setItem = function (k, v) {
        try {
          if (k === KEY && typeof v === 'string' && v.length > 200000 && v.indexOf('Maximum call stack') >= 0) {
            var arr = JSON.parse(v);
            if (Array.isArray(arr)) {
              var kept = arr.filter(function (x) { return !isStackNoise(x); });
              if (kept.length > KEEP_MAX) kept = kept.slice(kept.length - KEEP_MAX);
              v = JSON.stringify(kept);
            }
          }
        } catch (e) { /* 出错就按原值写 */ }
        return orig.call(this, k, v);
      };
    } catch (e) { /* 忽略 */ }
  })();

  // 等应用启动写入完成后再动手，避免和它自己的日志初始化抢写
  setTimeout(run, 6000);
})();
