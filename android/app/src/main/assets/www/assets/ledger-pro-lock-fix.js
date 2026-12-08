/* 密码输入可见性加固：
 * 1) 锁屏/隐私密码等所有密码输入框强制显示圆点（部分机器 -webkit-text-security 失效、或文字与底色同色时字符看不见）
 * 2) 输入框右侧加「眼睛」按钮，可临时明文查看已输入的密码
 * 3) 点击锁屏卡片任意空白处自动聚焦密码框，避免点了没聚焦、敲键盘没反应
 * 4) 输入框尺寸兜底，避免极端缩放下高度为 0 看不见
 */
(function () {
  'use strict';
  var STYLE_ID = 'lp-lock-fix-style';
  var CSS = [
    /* 圆点与光标强制可见 */
    'input.lp-pw-fix{',
    '  color:#1f2937 !important;',
    '  -webkit-text-security:disc !important;',
    '  caret-color:#111827 !important;',
    '  font-size:16px !important;',
    '  letter-spacing:.16em;',
    '  min-height:34px;',
    '  padding-right:40px !important;',
    '}',
    'input.lp-pw-fix.lp-pw-text{ -webkit-text-security:none !important; letter-spacing:0; font-size:15px !important; }',
    'input.lp-pw-fix::placeholder{ color:#9aa5b1 !important; -webkit-text-security:none; letter-spacing:0; }',
    /* 眼睛按钮 */
    '.lp-pw-eye{position:absolute;right:6px;top:50%;transform:translateY(-50%);width:30px;height:30px;',
    '  display:flex;align-items:center;justify-content:center;padding:0;border:0;border-radius:8px;',
    '  background:transparent;color:#64748b;cursor:pointer;z-index:3;-webkit-tap-highlight-color:transparent;}',
    '.lp-pw-eye:hover{background:#eef2f7;color:#334155;}',
    '.lp-pw-eye:active{background:#e2e8f0;}',
    '.lp-pw-eye svg{width:16px;height:16px;display:block;}',
    /* 锁屏卡片可点聚焦 */
    '.lp-lock-hit{cursor:text;}'
  ].join('\n');

  function ensureStyle() {
    if (document.getElementById(STYLE_ID)) return;
    var s = document.createElement('style');
    s.id = STYLE_ID;
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  function visible(el) {
    if (!el || !el.getClientRects().length) return false;
    var cs = getComputedStyle(el);
    return cs.display !== 'none' && cs.visibility !== 'hidden' && cs.opacity !== '0';
  }

  function eyeSvg(open) {
    if (open) {
      return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
        '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg>';
    }
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M2 12s3.6-7 10-7c1.6 0 3 .4 4.3 1.1"/><path d="M22 12s-3.6 7-10 7c-1.6 0-3-.4-4.3-1.1"/>' +
      '<path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/><path d="M3 3l18 18"/></svg>';
  }

  function targetInputs() {
    var list = [];
    var nodes = document.querySelectorAll('input[type="password"], input.lp-pw-fix');
    for (var i = 0; i < nodes.length; i++) {
      if (visible(nodes[i])) list.push(nodes[i]);
    }
    return list;
  }

  function parseRgb(s) {
    var m = /rgba?\(([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+))?/.exec(s || '');
    if (!m) return null;
    return { r: +m[1], g: +m[2], b: +m[3], a: m[4] === undefined ? 1 : +m[4] };
  }

  function effectiveBg(el) {
    var n = el;
    while (n && n !== document.documentElement) {
      var c = parseRgb(getComputedStyle(n).backgroundColor);
      if (c && c.a > 0.2) return c;
      n = n.parentElement;
    }
    var body = parseRgb(getComputedStyle(document.body).backgroundColor);
    return (body && body.a > 0.2) ? body : { r: 255, g: 255, b: 255, a: 1 };
  }

  // 深色底上强制深色字会让圆点看不见，这里按实际底色自动取深/浅字色
  function applyContrast(input) {
    var bg = effectiveBg(input);
    var L = (0.2126 * bg.r + 0.7152 * bg.g + 0.0722 * bg.b) / 255;
    var core = input.classList.contains('lp-pw-text') ? input : input;
    if (L < 0.55) {
      core.style.setProperty('color', '#f8fafc', 'important');
      core.style.setProperty('caret-color', '#ffffff', 'important');
    } else {
      core.style.setProperty('color', '#1f2937', 'important');
      core.style.setProperty('caret-color', '#111827', 'important');
    }
  }

  function decorate(input) {
    if (input.dataset.lpPwFix === '1') { applyContrast(input); return; }
    input.dataset.lpPwFix = '1';
    input.classList.add('lp-pw-fix');
    applyContrast(input);
    var wrap = input.parentElement;
    if (!wrap) return;
    if (getComputedStyle(wrap).position === 'static') wrap.style.position = 'relative';
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'lp-pw-eye';
    btn.setAttribute('aria-label', '显示密码');
    btn.setAttribute('title', '显示 / 隐藏密码');
    btn.innerHTML = eyeSvg(false);
    btn.addEventListener('mousedown', function (e) { e.preventDefault(); });
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      var show = !input.classList.contains('lp-pw-text');
      input.classList.toggle('lp-pw-text', show);
      // Chromium 对 type=password 强制圆点，只能切 type 才能明文（React 只在 props 变化时才重写 type）
      try { input.type = show ? 'text' : 'password'; } catch (err) { }
      try {
        input.style.setProperty('-webkit-text-security', show ? 'none' : 'disc', 'important');
      } catch (err) { }
      if (show) input.style.setProperty('letter-spacing', '0', 'important');
      else input.style.setProperty('letter-spacing', '.16em', 'important');
      btn.innerHTML = eyeSvg(show);
      btn.setAttribute('aria-label', show ? '隐藏密码' : '显示密码');
      try { input.focus({ preventScroll: true }); } catch (err) { input.focus(); }
      var len = input.value.length;
      try { input.setSelectionRange(len, len); } catch (err) { }
    });
    wrap.appendChild(btn);
  }

  function lockScreen() {
    return document.querySelector('#app-lock-password') || document.querySelector('input[placeholder="请输入登录密码"]');
  }

  function bindLockCard() {
    var input = lockScreen();
    if (!input) return;
    var card = input.closest('.bg-card') || input.closest('form') || input.parentElement;
    if (!card || card.dataset.lpHit === '1') return;
    card.dataset.lpHit = '1';
    card.classList.add('lp-lock-hit');
    card.addEventListener('mousedown', function (e) {
      var tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'BUTTON' || tag === 'A' || tag === 'SVG' || tag === 'PATH') return;
      e.preventDefault();
      try { input.focus({ preventScroll: true }); } catch (err) { input.focus(); }
    });
  }

  function autoFocus() {
    var input = lockScreen();
    if (!input) return;
    var active = document.activeElement;
    if (active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA')) return;
    if (input.dataset.lpAutoFocused === '1') return;
    input.dataset.lpAutoFocused = '1';
    try { input.focus({ preventScroll: true }); } catch (err) { input.focus(); }
  }

  function tick() {
    if (!document.body) return;
    ensureStyle();
    var list = targetInputs();
    for (var i = 0; i < list.length; i++) decorate(list[i]);
    bindLockCard();
    autoFocus();
  }

  setInterval(tick, 500);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', tick);
  else tick();
})();
