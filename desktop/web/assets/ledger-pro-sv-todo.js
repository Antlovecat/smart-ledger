/* 待办提醒合流：把「储值卡到期 / 剩余次数不足」并入看板与账户页的待办卡片
 * 原生待办只根据信用卡还款、贷款、借款、周期记账等规则计算（7 天内），
 * 储值卡信息存在 ledgerpro:sv-meta-v1，需要在这里合流，保证两处口径一致。
 * 原则：只读 React 渲染结果，不改写它管理的文字节点；隐藏统一用 class + display:none。
 */
(function () {
  'use strict';
  var DATA_KEY = '__miaoda___global____:__app_pac_all_data_v1';
  var META_KEY = 'ledgerpro:sv-meta-v1';
  var STYLE_ID = 'lp-sv-todo-style';
  var EMPTY_RE = /近\s*7\s*天内无待办事项/;
  var HEAD_SEL = '.tracking-tight.text-base.font-medium';
  var HIDE = 'lp-sv-todo-empty-hidden';

  var CSS = [
    '.lp-sv-todo-empty-hidden{display:none!important;}',
    '.lp-sv-badge-old-hidden{display:none!important;}',
    '.lp-sv-cnt{white-space:nowrap;display:inline-flex;align-items:center;border-radius:6px;padding:2px 10px;font-weight:600;font-size:12px;line-height:18px;background:#f1f5f9;color:#0f172a;margin-left:auto;}',
    '.lp-sv-block{padding-top:0;display:flex;flex-direction:column;gap:8px;}',
    '.lp-sv-row{display:flex;align-items:center;gap:12px;padding:12px;border-radius:8px;background:rgba(241,245,249,.55);cursor:pointer;transition:background .15s;}',
    '.lp-sv-row:hover{background:rgba(241,245,249,.95);}',
    '.lp-sv-ic{width:36px;height:36px;flex:0 0 auto;border-radius:999px;display:flex;align-items:center;justify-content:center;font-size:16px;background:rgba(245,158,11,.15);color:#b45309;}',
    '.lp-sv-row.warn .lp-sv-ic{background:rgba(239,68,68,.14);color:#b91c1c;}',
    '.lp-sv-main{flex:1 1 auto;min-width:0;}',
    '.lp-sv-t{font-size:14px;line-height:20px;font-weight:500;color:#0f172a;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
    '.lp-sv-d{font-size:12px;line-height:17px;color:#64748b;margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
    '.lp-sv-right{flex:0 0 auto;text-align:right;}',
    '.lp-sv-amt{font-size:14px;line-height:20px;font-weight:600;font-variant-numeric:tabular-nums;color:#0f172a;}',
    '.lp-sv-badge{display:inline-flex;align-items:center;border-radius:6px;padding:1px 8px;font-size:12px;line-height:18px;font-weight:600;margin-top:2px;border:1px solid #e2e8f0;color:#475569;background:#fff;}',
    '.lp-sv-row.warn .lp-sv-badge{border-color:#fecaca;color:#b91c1c;background:#fef2f2;}'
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
  function daysLeft(expire) {
    if (!expire) return null;
    var d = new Date(String(expire) + 'T23:59:59');
    if (isNaN(d.getTime())) return null;
    return Math.ceil((d.getTime() - Date.now()) / 86400000);
  }
  function money(n) { return '¥' + (Math.round((Number(n) || 0) * 100) / 100).toFixed(2); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c];
    });
  }

  /* 储值卡待办：7 天内到期，或剩余次数 ≤ 2 次 */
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
          order: dl,
          title: '「' + a.name + '」' + (dl === 0 ? '今天到期' : '还有 ' + dl + ' 天到期'),
          desc: '余额 ' + money(a.balance) + (times ? '，剩余 ' + left + ' 次' : '') + (m.expire ? '，有效期至 ' + m.expire : ''),
          amount: a.balance,
          badge: dl === 0 ? '今天到期' : '剩 ' + dl + ' 天'
        });
        return;
      }
      if (times > 0 && left <= 2) {
        out.push({
          id: a.id,
          kind: 'times',
          warn: left <= 1,
          order: 90 + left,
          title: '「' + a.name + '」仅剩 ' + left + ' 次',
          desc: '余额 ' + money(a.balance) + '，共 ' + times + ' 次已用 ' + used + ' 次',
          amount: a.balance,
          badge: '剩 ' + left + ' 次'
        });
      }
    });
    out.sort(function (x, y) { return x.order - y.order; });
    return out;
  }

  function rowsHtml(list) {
    return list.map(function (x) {
      return '<div class="lp-sv-row' + (x.warn ? ' warn' : '') + '" data-sv-id="' + esc(x.id) + '" title="点击查看储值卡详情">' +
        '<div class="lp-sv-ic">' + (x.kind === 'expire' ? '⏰' : '🎫') + '</div>' +
        '<div class="lp-sv-main"><div class="lp-sv-t">' + esc(x.title) + '</div>' +
        '<div class="lp-sv-d">' + esc(x.desc) + '</div></div>' +
        '<div class="lp-sv-right"><div class="lp-sv-amt">' + money(x.amount) + '</div>' +
        '<div class="lp-sv-badge">' + esc(x.badge) + '</div></div>' +
        '</div>';
    }).join('');
  }

  function onBlockClick(e) {
    var row = e.target.closest && e.target.closest('.lp-sv-row');
    if (!row) return;
    e.preventDefault();
    e.stopPropagation();
    var id = row.getAttribute('data-sv-id');
    if (!id || !(window.__lpSvApi && window.__lpSvApi.openDetail)) return;
    if (location.pathname !== '/accounts') {
      history.pushState({}, '', '/accounts');
      window.dispatchEvent(new PopStateEvent('popstate'));
      setTimeout(function () { window.__lpSvApi.openDetail(id); }, 700);
    } else {
      window.__lpSvApi.openDetail(id);
    }
  }

  var BELL = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-bell size-4 text-primary" aria-hidden="true"><path d="M10.268 21a2 2 0 0 0 3.464 0"></path><path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"></path></svg>';

  function directText(n) {
    var t = '';
    for (var i = 0; i < n.childNodes.length; i++) {
      var c = n.childNodes[i];
      if (c.nodeType === 3) t += c.nodeValue;
    }
    return t;
  }

  function emptyOf(scope) {
    var nodes = scope.querySelectorAll('div,p,span');
    for (var i = 0; i < nodes.length; i++) {
      if (EMPTY_RE.test(directText(nodes[i]))) return nodes[i];
    }
    return null;
  }

  function isNativeRow(n) {
    var cls = typeof n.className === 'string' ? n.className : '';
    return /rounded-lg/.test(cls) && /muted/.test(cls) && !n.closest('.lp-sv-block');
  }

  function nativeRows(scope) {
    return [].slice.call(scope.querySelectorAll('div')).filter(isNativeRow);
  }

  /* 目标：{card 卡片本体, content 内容容器(可为 null 表示需要自建), head 头部} */
  function targets() {
    var out = [];
    function push(card, content, head) {
      if (!card) return;
      for (var i = 0; i < out.length; i++) if (out[i].card === card) return;
      out.push({ card: card, content: content || null, head: head || null });
    }

    // 1) 数据看板 widget（外层是 col-span 包裹层，真正的卡片是里面的 rounded-xl）
    var dash = document.querySelector('[data-lp-widget-id="reminder"]');
    if (dash) {
      var card = dash.querySelector(':scope > .rounded-xl') ||
        (dash.classList.contains('rounded-xl') ? dash : null);
      if (card) {
        var h = headIn(card);
        var c = h ? (h.parentElement && h.parentElement.nextElementSibling) : null;
        push(card, c, h);
      }
    }

    // 2) 任何带「待办提醒」头部的卡片
    [].slice.call(document.querySelectorAll(HEAD_SEL)).forEach(function (head) {
      if (!/待办提醒/.test(head.textContent || '')) return;
      if (head.closest('.lp-sv-headwrap')) return;
      var wrap = head.parentElement;
      var card = wrap && wrap.parentElement;
      var content = wrap && wrap.nextElementSibling;
      push(card, content || null, head);
    });
    return out;
  }

  function headIn(card) {
    if (!card) return null;
    return [].slice.call(card.querySelectorAll(HEAD_SEL)).filter(function (h) {
      return /待办提醒/.test(h.textContent || '') && !h.closest('.lp-sv-headwrap');
    })[0] || null;
  }

  /* 账户页 KPI 卡右上角有「隐藏」眼睛按钮（宽 48、距右 8），计数徽标要让开 */
  function eyeIn(card) {
    var wrap = card && card.parentElement;
    return wrap ? wrap.querySelector(':scope > .lp-metric-eye') : null;
  }

  /* 检查卡片里是否已经有我们自己搭的骨架 */
  function shellOf(card) {
    var wrap = card.querySelector(':scope > .lp-sv-headwrap');
    var body = card.querySelector(':scope > .lp-sv-body');
    if (!wrap || !body) return null;
    return { head: wrap.firstElementChild, content: body };
  }

  /* 原生空态不渲染头部：按原生头部/内容容器的类名补一套，保证两页长得一样 */
  function ensureShell(card) {
    var s = shellOf(card);
    if (s) return s;
    var wrap = card.querySelector(':scope > .lp-sv-headwrap');
    var body = card.querySelector(':scope > .lp-sv-body');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.className = 'flex flex-col space-y-1.5 p-6 pb-3 lp-sv-headwrap';
      wrap.innerHTML = '<div class="tracking-tight text-base font-medium flex items-center gap-2">' +
        BELL + '待办提醒</div>';
      card.insertBefore(wrap, card.firstChild);
    }
    if (!body) {
      body = document.createElement('div');
      body.className = 'p-6 pt-0 space-y-2 lp-sv-body';
      if (wrap.nextSibling) card.insertBefore(body, wrap.nextSibling);
      else card.appendChild(body);
    }
    return { head: wrap.firstElementChild, content: body };
  }

  function removeShell(card) {
    ['lp-sv-headwrap', 'lp-sv-body'].forEach(function (cls) {
      var n = card.querySelector(':scope > .' + cls);
      if (n) n.remove();
    });
  }

  function fixHeader(card, head, total) {
    if (!head) return;
    [].slice.call(head.children).forEach(function (n) {
      if (n.classList.contains('lp-sv-cnt')) return;
      if (/^[\d\s]*项$/.test((n.textContent || '').trim())) n.classList.add('lp-sv-badge-old-hidden');
    });
    var mine = head.querySelector('.lp-sv-cnt');
    if (!mine) {
      mine = document.createElement('div');
      mine.className = 'lp-sv-cnt';
      head.appendChild(mine);
    }
    if (mine.textContent !== total + ' 项') mine.textContent = total + ' 项';
    mine.style.marginRight = eyeIn(card) ? '60px' : '';
  }

  function clearHead(card, head) {
    if (head && !head.closest('.lp-sv-headwrap')) {
      var mine = head.querySelector('.lp-sv-cnt');
      if (mine) mine.remove();
      [].slice.call(head.querySelectorAll('.lp-sv-badge-old-hidden')).forEach(function (n) {
        n.classList.remove('lp-sv-badge-old-hidden');
      });
    }
    if (card) removeShell(card);
  }

  var lastSig = '', cleaned = false;

  function tick() {
    ensureStyle();
    if (!cleaned) {
      [].slice.call(document.querySelectorAll('.lp-sv-todo')).forEach(function (n) { n.remove(); });
      cleaned = true;
    }
    var list = items();
    var tg = targets();
    var sig = list.map(function (x) { return [x.id, x.kind, x.title, x.badge].join('~'); }).join('|');
    var dirty = sig !== lastSig;
    lastSig = sig;

    tg.forEach(function (t) {
      var card = t.card;
      var head = t.head || headIn(card);
      var content = t.content || (head && head.parentElement ? head.parentElement.nextElementSibling : null);
      var empty = emptyOf(card);

      if (!list.length) {
        var old = card.querySelector('.lp-sv-block');
        if (old) old.remove();
        if (empty) empty.classList.remove(HIDE);
        clearHead(card, head);
        return;
      }

      if (!content) {
        var sh = ensureShell(card);
        head = sh.head;
        content = sh.content;
      }

      var block = content.querySelector(':scope > .lp-sv-block');
      if (!block) {
        block = document.createElement('div');
        block.className = 'lp-sv-block';
        block.addEventListener('click', onBlockClick);
        block.innerHTML = rowsHtml(list);
        content.appendChild(block);
      } else if (dirty) {
        block.innerHTML = rowsHtml(list);
      }
      if (empty) empty.classList.add(HIDE);
      fixHeader(card, head, nativeRows(content).length + list.length);
    });
  }

  setInterval(tick, 800);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', tick);
  else tick();
  window.addEventListener('popstate', function () { setTimeout(tick, 260); });
})();