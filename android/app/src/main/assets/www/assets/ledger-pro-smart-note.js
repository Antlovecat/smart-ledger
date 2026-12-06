/* 备注 → 商家 记忆联想
 * 1) 从历史流水里学习「备注/品名 → 商家/对手方」的对应关系（同一备注出现最多的商家）
 * 2) 内置常用默认：电费 → 国网、酸奶泥泥 → 茶羽果
 * 3) 记一笔 / 编辑交易时，填了备注就自动带出商家（用户手动改过则不覆盖）
 */
(function () {
  "use strict";
  var KEY = "__miaoda___global____:__app_pac_all_data_v1";
  var DEFAULTS = {
    "电费": "国网",
    "水费": "自来水公司",
    "燃气费": "燃气公司",
    "话费": "中国移动",
    "酸奶泥泥": "茶羽果"
  };

  function readData() {
    try {
      return JSON.parse(localStorage.getItem(KEY) || "{}") || {};
    } catch (e) {
      return {};
    }
  }

  var cached = { at: 0, map: null };
  function learnMap() {
    if (cached.map && Date.now() - cached.at < 5000) return cached.map;
    var map = {};
    Object.keys(DEFAULTS).forEach(function (k) { map[k] = DEFAULTS[k]; });
    var tx = (readData().transactions || []);
    var counts = {};
    tx.forEach(function (t) {
      if (!t) return;
      var item = String(t.item || "").trim();
      var merchant = String(t.merchant || "").trim();
      if (!item || !merchant || item === merchant) return;
      if (!counts[item]) counts[item] = {};
      counts[item][merchant] = (counts[item][merchant] || 0) + 1;
    });
    Object.keys(counts).forEach(function (item) {
      var best = "";
      var bestN = 0;
      Object.keys(counts[item]).forEach(function (m) {
        if (counts[item][m] > bestN) { bestN = counts[item][m]; best = m; }
      });
      if (best) map[item] = best;
    });
    cached = { at: Date.now(), map: map };
    return map;
  }

  function lookup(text) {
    var s = String(text || "").trim();
    if (!s) return "";
    var map = learnMap();
    if (map[s]) return map[s];
    var bestKey = "";
    Object.keys(map).forEach(function (k) {
      if (k && s.indexOf(k) >= 0 && k.length > bestKey.length) bestKey = k;
    });
    return bestKey ? map[bestKey] : "";
  }

  function isVisible(el) {
    return !!(el && (el.offsetWidth || el.offsetHeight || el.getClientRects().length));
  }

  function findFields() {
    var item = null;
    var merchant = null;
    var inputs = [].slice.call(document.querySelectorAll("input"));
    for (var i = 0; i < inputs.length; i++) {
      var el = inputs[i];
      if (!isVisible(el)) continue;
      var ph = el.getAttribute("placeholder") || "";
      if (ph === "交易说明") item = el;
      else if (ph.indexOf("如：星巴克") === 0) merchant = el;
    }
    return { item: item, merchant: merchant };
  }

  function setValue(el, val) {
    try {
      var setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
      setter.call(el, val);
      el.dispatchEvent(new Event("input", { bubbles: true }));
      el.dispatchEvent(new Event("change", { bubbles: true }));
    } catch (e) {
      el.value = val;
    }
  }

  var autoFilled = "";
  var timer = null;

  function apply() {
    var f = findFields();
    if (!f.item || !f.merchant) return;
    var note = String(f.item.value || "").trim();
    if (!note) { autoFilled = ""; return; }
    var want = lookup(note);
    if (!want) return;
    var cur = String(f.merchant.value || "").trim();
    if (cur && cur !== autoFilled) return; // 用户自己填过，不覆盖
    if (cur === want) { autoFilled = want; return; }
    setValue(f.merchant, want);
    autoFilled = want;
  }

  document.addEventListener("input", function (e) {
    var t = e.target;
    if (!t || t.tagName !== "INPUT") return;
    if ((t.getAttribute("placeholder") || "") !== "交易说明") return;
    clearTimeout(timer);
    timer = setTimeout(apply, 180);
  }, true);

  // 换弹窗时重置记忆，避免把上一条的自动值当成用户输入
  document.addEventListener("click", function () {
    setTimeout(function () {
      var f = findFields();
      if (!f.item || !String(f.item.value || "").trim()) autoFilled = "";
    }, 60);
  }, true);
})();
