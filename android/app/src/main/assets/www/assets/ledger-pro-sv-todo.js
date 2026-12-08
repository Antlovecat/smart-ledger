/* 待办提醒补充：把「储值卡到期 / 剩余次数不足」并入看板与账户页的待办提醒卡片
 * 原生待办只根据周期记账等规则计算，储值卡信息存在 ledgerpro:sv-meta-v1，需要在这里合流。
 * 只接管「近 7 天内无待办事项」的空状态，不改动原生已有的待办列表。
 */
(function () {
  'use strict';
  var DATA_KEY = '__miaoda___global____:__app_pac_all_data_v1';
  var META_KEY = 'ledgerpro:sv-meta-v1';
  var STYLE_ID = 'lp-sv-todo-style';
  var EMPTY_RE = /近\s*7\s*天内无待办事项/;

  var CSS = [
    '.lp-sv-todo{padding:2px 0 0;}',
    '.lp-sv-todo-row{display:flex;align-items:flex-start;gap:8px;padding:8px 2px;border-bottom:1px dashed rgba(15,23,42,.08);}',
    '.lp-sv-todo-row:last-child{border-bottom:0;}',
    '.lp-sv-todo-dot{width:22px;height:22px;flex:0 0 auto;border-radius:7px;display:flex;align-items:center;justify-content:center;font-size:12px;background:#fef3c7;color:#b45309;}',
    '.lp-sv-todo-row.warn .lp-sv-todo-dot{background:#fee2e2;color:#b91c1c;}',
    '.lp-sv-todo-main{min-width:0;flex:1 1 auto;}',
    '.lp-sv-todo-t{font-size:13px;line-height:19px;color:#0f172a;font-weight:600;}',
    '.lp-sv-todo-s{font-size:11px;line-height:17px;color:#64748b;margin-top:1px;word-break:break-all;}',
    '.lp-sv-todo-go{flex:0 0 auto;height:26px;padding:0 9px;border-radius:7px;border:1px solid #dbe4f0;background:#fff;color:#0f766e;font-size:11px;font-weight:600;cursor:pointer;}',
    '.lp-sv-todo-empty-hidden{display:none!important;}'
  ].join('\n');

  function ensureStyle() {
    if (document.getElementById(STYLE_ID)) return;
    var s = document.createElement('style');
    s.id = STYLE_ID;
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  function readJson(key, fallback) {
    try { var v = JSON.parse(localStorage.getItem(key) || 'null'); return v == null ? fallback : v; } catch (e) { return fallback; }
  }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function todayStr() {
    var d = new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  function daysLeft(expire) {
    if (!expire) return null;
    var d = new Date(String(expire) + 'T23:59:59');
    if (isNaN(d.getTime())) return null;
    var now = new Date();
    return Math.ceil((d.getTime() - now.getTime()) / 86400000);
  }
  function money(n) {
    return '¥' + (Math.round((Number(n) || 0) * 100) / 100).toFixed(2);
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c];
    });
  }

  /* 生成储值卡待办：7 天内到期，或剩余次数 ≤ 2 次 */
  function items() {
    var data = readJson(DATA_KEY, {}) || {};
    var meta = readJson(META_KEY, {}) || {};
    var accounts = (data.accounts || []).filter(function (a) { return a && !a.archived && meta[a.id]; });
    var out = [];
    accounts.forEach(function (a) {
      var m = meta[a.id] || {};
      if (m.autoTodo === false) return;
      var dl = daysLeft(m.expire);
      var times = Number(m.times || 0), used = Number(m.used || 0);
      var left = Math.max(0, times - used);
      if (dl !== null && dl >= 0 && dl <= 7) {
        out.push({
          id: a.id,
          kind: 'expire',
          warn: dl <= 2,
          title: '「' + a.name + '」' + (dl === 0 ? '今天到期' : '还有 ' + dl + ' 天到期'),
          sub: '余额 ' + money(a.balance) + (times ? '，剩余 ' + left + ' 次' : '') + (m.expire ? '，有效期至 ' + m.expire : '')
        });
        return;
      }
      if (times > 0 && left <= 2) {
        out.push({
          id: a.id,
          kind: 'times',
          warn: left <= 1,
          title: '「' + a.name + '」仅剩 ' + left + ' 次',
          sub: '余额 ' + money(a.balance) + '，共 ' + times + ' 次已用 ' + used + ' 次'
        });
      }
    });
    out.sort(function (x, y) {
      var dx = x.kind === 'expire' ? (daysLeft((meta[x.id] || {}).expire) || 0) : 99;
      var dy = y.kind === 'expire' ? (daysLeft((meta[y.id] || {}).expire) || 0) : 99;
      return dx - dy;
    });
    return out;
  }

  function signature(list) {
    return list.map(function (x) { return [x.id, x.kind, x.title, x.sub, x.warn ? 1 : 0].join('~'); }).join('|');
  }

  function renderList(list) {
    var rows = list.map(function (x) {
      return '<div class="lp-sv-todo-row' + (x.warn ? ' warn' : '') + '" data-id="' + esc(x.id) + '">' +
        '<div class="lp-sv-todo-dot">' + (x.kind === 'expire' ? '⏰' : '🎫') + '</div>' +
        '<div class="lp-sv-todo-main"><div class="lp-sv-todo-t">' + esc(x.title) + '</div>' +
        '<div class="lp-sv-todo-s">' + esc(x.sub) + '</div></div>' +
        '<button type="button" class="lp-sv-todo-go" data-id="' + esc(x.id) + '">去处理</button>' +
        '</div>';
    }).join('');
    var box = document.createElement('div');
    box.className = 'lp-sv-todo';
    box.innerHTML = rows;
    box.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('.lp-sv-todo-go');
      if (!b) return;
      e.preventDefault();
      e.stopPropagation();
      var id = b.getAttribute('data-id');
      if (window.__lpSvApi && window.__lpSvApi.openDetail) {
        // 详情弹层要求先到账户页
        if (location.pathname !== '/accounts') {
          history.pushState({}, '', '/accounts');
          window.dispatchEvent(new PopStateEvent('popstate'));
          setTimeout(function () { window.__lpSvApi.openDetail(id); }, 700);
        } else {
          window.__lpSvApi.openDetail(id);
        }
      }
    });
    return box;
  }

  function emptyHosts() {
    var out = [];
    var nodes = document.querySelectorAll('div, p, span, section');
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      var direct = '';
      for (var k = 0; k < n.childNodes.length; k++) {
        var c = n.childNodes[k];
        if (c.nodeType === 3) direct += c.nodeValue;
      }
      if (!EMPTY_RE.test(direct)) continue;
      // 只处理待办卡里的空状态
      var card = n.closest('[data-lp-widget-id="reminder"]') || n.closest('.rounded-xl, .rounded-2xl');
      if (!card) continue;
      if (!/待办/.test(card.textContent || '')) continue;
      out.push(n);
    }
    return out;
  }

  var lastSig = '';
  function tick() {
    ensureStyle();
    var list = items();
    var sig = signature(list);
    var hosts = emptyHosts();

    // 没有储值卡待办：把我们插过的节点与隐藏标记恢复
    if (!list.length) {
      if (lastSig !== '__empty') {
        lastSig = '__empty';
        [].slice.call(document.querySelectorAll('.lp-sv-todo')).forEach(function (n) { n.remove(); });
        [].slice.call(document.querySelectorAll('.lp-sv-todo-empty-hidden')).forEach(function (n) {
          n.classList.remove('lp-sv-todo-empty-hidden');
        });
      }
      return;
    }

    if (!hosts.length) return;

    var rebuilt = false;
    hosts.forEach(function (empty) {
      var parent = empty.parentElement;
      if (!parent) return;
      var existing = parent.querySelector('.lp-sv-todo');
      if (!existing) {
        parent.insertBefore(renderList(list), empty);
        rebuilt = true;
      } else if (existing.dataset.sig !== sig) {
        parent.replaceChild(renderList(list), existing);
        rebuilt = true;
      }
      empty.classList.add('lp-sv-todo-empty-hidden');
    });
    if (rebuilt) {
      [].slice.call(document.querySelectorAll('.lp-sv-todo')).forEach(function (n) { n.dataset.sig = sig; });
    }
    lastSig = sig;
  }

  setInterval(tick, 900);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', tick);
  else tick();
  window.addEventListener('popstate', function () { setTimeout(tick, 260); });
})();
