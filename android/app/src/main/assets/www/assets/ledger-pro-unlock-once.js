/* 账户管理：隐私密码只需输入一次，本次运行内其他隐藏账户可直接点眼睛查看 */
(function () {
  var savedPassword = '';
  var pendingPassword = '';
  var toastShown = false;
  var TOAST_ID = 'lp-unlock-memory-tip';
  var CSS = [
    '.lp-unlock-memory-tip{position:fixed;left:50%;bottom:26px;transform:translateX(-50%);z-index:9998;max-width:calc(100vw - 32px);padding:9px 13px;border:1px solid rgba(37,99,235,.22);border-radius:10px;background:rgba(255,255,255,.98);box-shadow:0 8px 24px rgba(15,23,42,.16);font-size:12px;line-height:18px;color:#334155;white-space:nowrap;}',
    '.lp-unlock-memory-tip b{color:#2563eb;}',
    '@media(max-width:640px){.lp-unlock-memory-tip{white-space:normal;text-align:center;bottom:88px;}}'
  ].join('\n');

  function ensureStyle() {
    if (document.getElementById('lp-unlock-memory-style')) return;
    var s = document.createElement('style');
    s.id = 'lp-unlock-memory-style';
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  function visible(el) {
    if (!el) return false;
    if (el.offsetParent === null && getComputedStyle(el).position !== 'fixed') return false;
    return !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length);
  }

  function unlockInput() {
    var list = document.querySelectorAll('input[placeholder="请输入隐私密码"]');
    for (var i = 0; i < list.length; i++) {
      if (visible(list[i])) return list[i];
    }
    return null;
  }

  function dialogOf(input) {
    return input.closest('[role="dialog"]') || input.closest('[data-slot="dialog-content"]') ||
      input.closest('.fixed.inset-0') || input.parentElement;
  }

  function confirmButton(dialog) {
    if (!dialog) return null;
    var buttons = dialog.querySelectorAll('button');
    for (var i = 0; i < buttons.length; i++) {
      if ((buttons[i].textContent || '').trim() === '解锁') return buttons[i];
    }
    return null;
  }

  function setNativeValue(input, value) {
    var desc = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
    if (desc && desc.set) desc.set.call(input, value);
    else input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function showMemoryTip() {
    if (toastShown || !document.body) return;
    toastShown = true;
    ensureStyle();
    var tip = document.createElement('div');
    tip.id = TOAST_ID;
    tip.className = 'lp-unlock-memory-tip';
    tip.innerHTML = '已记住本次隐私密码，其他隐藏账户点 <b>眼睛</b> 可直接查看';
    document.body.appendChild(tip);
    setTimeout(function () { if (tip) tip.remove(); }, 3600);
  }

  function rememberSubmittedPassword() {
    var input = unlockInput();
    if (!input) return;
    var value = String(input.value || '');
    if (!value) return;
    pendingPassword = value;
  }

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter') return;
    var input = e.target;
    if (!input || input.tagName !== 'INPUT') return;
    if (input.getAttribute('placeholder') !== '请输入隐私密码') return;
    rememberSubmittedPassword();
  }, true);

  document.addEventListener('click', function (e) {
    var btn = e.target && e.target.closest && e.target.closest('button');
    if (!btn || (btn.textContent || '').trim() !== '解锁') return;
    var input = unlockInput();
    if (!input) return;
    var dialog = dialogOf(input);
    if (!dialog || !dialog.contains(btn)) return;
    rememberSubmittedPassword();
  }, true);

  function tick() {
    if (location.pathname !== '/accounts') return;
    var input = unlockInput();
    if (!input) {
      // 弹窗关闭：说明上一次提交已完成。只有提交过密码才记住，取消不会记住。
      if (pendingPassword) {
        savedPassword = pendingPassword;
        pendingPassword = '';
        showMemoryTip();
      }
      return;
    }

    var dialog = dialogOf(input);
    var hasError = dialog && (/密码错误/.test(dialog.textContent || ''));

    // 密码错误：清掉缓存，避免后续账户反复自动提交错误密码。
    if (hasError) {
      if (pendingPassword) pendingPassword = '';
      if (savedPassword) savedPassword = '';
      return;
    }

    if (!savedPassword || input.dataset.lpAutoFilled === '1') return;

    input.dataset.lpAutoFilled = '1';
    input.focus();
    setNativeValue(input, savedPassword);
    setTimeout(function () {
      var btn = confirmButton(dialogOf(input));
      if (!btn) {
        // 弹窗已关闭，说明解锁成功。
        pendingPassword = savedPassword;
        return;
      }
      pendingPassword = savedPassword;
      btn.click();
    }, 40);
  }

  setInterval(tick, 80);
  tick();
})();
