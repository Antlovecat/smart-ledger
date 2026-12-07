/* 指纹解锁（安卓端）
 * 锁屏界面加一个「用指纹解锁」按钮，验证通过后走既有的自动登录通道进入应用，
 * 不需要把密码写进任何地方；指纹不可用（没录入 / 设备不支持）时不显示按钮。
 */
(function () {
  "use strict";
  var KEY = "__miaoda___global____:__app_pac_all_data_v1";
  var ENABLE_KEY = "ledgerpro:bio-enabled";
  var avail = null;   // true/false：系统是否支持并已录入指纹
  var checking = false;
  var lastCheck = 0;

  function bridge() {
    var lp = window.ledgerPro;
    if (lp && typeof lp.bioStatus === "function" && typeof lp.bioPrompt === "function") return lp;
    return null;
  }
  function readData() {
    try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { return {}; }
  }
  function enabled() {
    var v = localStorage.getItem(ENABLE_KEY);
    return v === null ? true : v === "1";
  }
  function lockInput() {
    var list = document.querySelectorAll('input#app-lock-password, input[placeholder="请输入登录密码"]');
    for (var i = 0; i < list.length; i++) {
      var el = list[i];
      if (el.offsetParent !== null && el.getClientRects().length) return el;
    }
    return null;
  }
  function toast(msg) {
    var t = document.querySelector(".lp-toast");
    if (!t) { t = document.createElement("div"); t.className = "lp-toast"; document.body.appendChild(t); }
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(t._tm);
    t._tm = setTimeout(function () { t.classList.remove("show"); }, 2400);
  }

  function setNativeValue(input, value) {
    var desc = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value");
    if (desc && desc.set) desc.set.call(input, value); else input.value = value;
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new Event("change", { bubbles: true }));
  }

  function enterApp() {
    var data = readData();
    var pw = data && data.loginPassword;
    var input = lockInput();
    if (!pw || !input) return false;
    if (input.value !== pw) setNativeValue(input, pw);
    var btn = Array.prototype.find.call(document.querySelectorAll("button"), function (b) {
      return (b.textContent || "").trim() === "进入应用" && !b.disabled;
    });
    if (btn) { btn.click(); return true; }
    return false;
  }

  function styleOnce() {
    if (document.getElementById("lp-bio-style")) return;
    var s = document.createElement("style");
    s.id = "lp-bio-style";
    s.textContent = [
      ".lp-bio-btn{display:flex;align-items:center;justify-content:center;gap:6px;width:100%;margin-top:12px;padding:10px 12px;",
      "border:1px solid #d7e2f2;border-radius:10px;background:#f6f9ff;color:#1d4ed8;font-size:14px;font-weight:600;",
      "cursor:pointer;-webkit-tap-highlight-color:transparent;}",
      ".lp-bio-btn:active{background:#e8f0ff;}",
      ".lp-bio-btn svg{width:18px;height:18px;}",
      ".lp-bio-tip{margin-top:6px;font-size:11px;color:#94a3b8;text-align:center;}"
    ].join("");
    document.head.appendChild(s);
  }

  function mount() {
    if (!enabled()) return;
    var lp = bridge();
    if (!lp) return;
    var input = lockInput();
    if (!input) return;
    if (document.getElementById("lp-bio-btn")) return;
    // 先问一次系统有没有可用指纹；没录入就不显示按钮，避免点了报错
    if (avail !== true) {
      // 用户可能刚在系统设置里录入指纹，所以每隔一会儿再问一次
      if (checking || Date.now() - lastCheck < (avail === false ? 10000 : 4000)) return;
      checking = true;
      lastCheck = Date.now();
      var done = function (v) {
        avail = v;
        checking = false;
        if (avail) mount();
      };
      try {
        lp.bioStatus().then(function (r) { done(!!(r && r.available)); }).catch(function () { done(false); });
      } catch (e) { done(false); }
      return;
    }
    if (!avail) return;
    // 插到密码框外层容器的后面：直接塞进密码框父级会把输入框里的小锁图标挤出来
    var wrap = input.parentElement;
    var host = wrap && wrap.parentElement ? wrap.parentElement : (input.closest("form") || input.parentElement);
    var anchor = wrap && wrap.parentElement ? wrap : null;
    if (!host) return;
    styleOnce();
    var btn = document.createElement("button");
    btn.type = "button";
    btn.id = "lp-bio-btn";
    btn.className = "lp-bio-btn";
    btn.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M12 3c-2.6 0-4.9 1.3-6.3 3.2"/><path d="M4 12a8 8 0 0 1 1.6-4.8"/>' +
      '<path d="M12 8a4 4 0 0 0-4 4v3"/><path d="M16 12a4 4 0 0 0-4-4"/>' +
      '<path d="M12 12v4a3 3 0 0 0 3 3"/><path d="M7 15v2a2 2 0 0 0 2 2"/><path d="M20 12a8 8 0 0 0-2-5.3"/></svg>' +
      '<span>指纹解锁</span>';
    btn.addEventListener("click", function () {
      btn.disabled = true;
      btn.style.opacity = "0.7";
      lp.bioPrompt().then(function (r) {
        btn.disabled = false;
        btn.style.opacity = "";
        if (!r || !r.ok) {
          if (r && r.error && /取消|Cancel|cancel/.test(r.error)) return;
          toast((r && r.error) || "指纹验证未通过");
          return;
        }
        try {
          sessionStorage.setItem("ledgerpro:auto-login", "1");
          sessionStorage.setItem("ledgerpro:unlocked", "1");
        } catch (e) {}
        if (!enterApp()) toast("没有读到登录密码，请手动输入");
      });
    });
    if (anchor) host.insertBefore(btn, anchor.nextSibling); else host.appendChild(btn);
  }

  if (!bridge()) return;
  setInterval(mount, 700);
  setTimeout(mount, 300);

  /* 设置页开关：支持指纹的机器上可以在「设置」里关掉指纹解锁 */
  function ensureSettingsCard() {
    if (location.pathname !== "/settings") return;
    var card = document.getElementById("lp-bio-card");
    var on = enabled();
    var subText = on ? "已开启：锁屏页面可直接用指纹进入" : "已关闭，锁屏仍用登录密码";
    if (card) {
      var sub0 = card.querySelector(".lp-bio-sub");
      if (sub0 && sub0.textContent !== subText) sub0.textContent = subText;
      var btn0 = card.querySelector(".lp-bio-toggle");
      if (btn0 && btn0.textContent !== (on ? "关闭" : "开启")) btn0.textContent = on ? "关闭" : "开启";
      return;
    }
    var main = document.querySelector("main");
    var box = main && main.firstElementChild;
    if (!box) return;
    // 让设置页把这卡片默认展开（应用的折叠状态存在这个列表里）
    try {
      var key = "ledgerpro:settings-open";
      var list = JSON.parse(localStorage.getItem(key) || "[]");
      if (!Array.isArray(list)) list = [];
      if (list.indexOf("bio-unlock") < 0) { list.push("bio-unlock"); localStorage.setItem(key, JSON.stringify(list)); }
    } catch (e) {}
    card = document.createElement("div");
    card.id = "lp-bio-card";
    card.className = "lp-about-card rounded-xl border border-border bg-card p-6 lp-acc-open";
    card.dataset.accId = "bio-unlock";
    card.innerHTML =
      '<div class="lp-about-head"><div class="lp-about-title">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="width:18px;height:18px"><path d="M12 3c-2.6 0-4.9 1.3-6.3 3.2"/><path d="M4 12a8 8 0 0 1 1.6-4.8"/><path d="M12 8a4 4 0 0 0-4 4v3"/><path d="M16 12a4 4 0 0 0-4-4"/><path d="M12 12v4a3 3 0 0 0 3 3"/><path d="M7 15v2a2 2 0 0 0 2 2"/><path d="M20 12a8 8 0 0 0-2-5.3"/></svg>' +
      '<span>指纹解锁</span></div></div>' +
      '<div class="lp-about-row"><div class="lp-about-row-main">' +
      '<div class="lp-about-row-title">锁屏用指纹进入</div>' +
      '<div class="lp-about-row-sub lp-bio-sub">' + subText + '</div></div>' +
      '<button type="button" class="lp-about-check lp-bio-toggle">' + (on ? "关闭" : "开启") + '</button></div>';
    card.querySelector(".lp-bio-toggle").addEventListener("click", function () {
      var next = !enabled();
      try { localStorage.setItem(ENABLE_KEY, next ? "1" : "0"); } catch (e) {}
      var b = document.getElementById("lp-bio-btn");
      if (!next && b) b.remove();
      ensureSettingsCard();
    });
    box.appendChild(card);
  }
  setInterval(ensureSettingsCard, 900);
})();
