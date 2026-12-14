/* 本地皮肤：天蓝色 / 鎏金色 / 淡粉色 / 暗黑色 / 自定义（拾色器 + 透明度 + 渐变） */
(function () {
  'use strict';
  if (window.__lpThemeReady) return;
  window.__lpThemeReady = true;

  var KEY = 'ledgerpro:theme-v1';

  var PRESETS = {
    blue: {
      label: '天蓝色',
      bg: '#f2f7fd', card: '#ffffff', fg: '#1b2430', border: '#d6e2f3',
      muted: '#eef3fa', mutedFg: '#66748a', secondary: '#e6f0fb', secondaryFg: '#1f5fb5',
      primary: '#2f6fd0', primaryFg: '#ffffff', sidebar: '#eef4fc'
    },
    gold: {
      label: '鎏金色',
      bg: '#fbf6ea', card: '#fffdf6', fg: '#2f2718', border: '#e7d8b4',
      muted: '#f5eeda', mutedFg: '#7a6d50', secondary: '#f7edd2', secondaryFg: '#8a6516',
      primary: '#b3852a', primaryFg: '#ffffff', sidebar: '#f7f1e1'
    },
    pink: {
      label: '淡粉色',
      bg: '#fdf4f7', card: '#fffdfe', fg: '#33252c', border: '#f2d5e0',
      muted: '#fbeaf0', mutedFg: '#8a6f79', secondary: '#fbe6ee', secondaryFg: '#a3476a',
      primary: '#d1718f', primaryFg: '#ffffff', sidebar: '#fbeef3'
    },
    dark: {
      label: '暗黑色',
      bg: '#14161a', card: '#1b1e24', fg: '#e7eaf0', border: '#2b303a',
      muted: '#23272f', mutedFg: '#98a2b3', secondary: '#22303a', secondaryFg: '#7fd0d8',
      primary: '#2f8f99', primaryFg: '#f7ffff', sidebar: '#171a20'
    },
    custom: {
      label: '自定义',
      bg: '#f5f8ff', card: '#ffffff', fg: '#1f2733', border: '#d8e0ec',
      muted: '#eef2f9', mutedFg: '#6b7688', secondary: '#e9f0fb', secondaryFg: '#2a5ea8',
      primary: '#2a6fe0', primaryFg: '#ffffff', sidebar: '#eff4fc'
    }
  };

  var DEF = {
    preset: 'blue',
    mode: 'light',           // light | dark | auto
    custom: {
      bg: '#f5f8ff', card: '#ffffff', border: '#d8e0ec', fg: '#1f2733', primary: '#2a6fe0',
      alpha: 100, gradOn: false, grad1: '#eaf2ff', grad2: '#fdf6ff', angle: 135
    }
  };

  function read() {
    var s = null;
    try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { s = null; }
    if (!s || typeof s !== 'object') s = {};
    var out = {
      preset: PRESETS[s.preset] ? s.preset : DEF.preset,
      mode: s.mode === 'dark' || s.mode === 'auto' ? s.mode : 'light',
      custom: Object.assign({}, DEF.custom, s.custom || {})
    };
    return out;
  }
  function save(s) {
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { }
  }

  function sysDark() {
    try { return !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches); } catch (e) { return false; }
  }
  function isDark(s) {
    if (s.preset === 'dark') return true;
    if (s.mode === 'dark') return true;
    if (s.mode === 'auto') return sysDark();
    return false;
  }

  function hex2rgb(h) {
    var v = String(h || '').replace('#', '');
    if (v.length === 3) v = v[0] + v[0] + v[1] + v[1] + v[2] + v[2];
    if (v.length !== 6) return [255, 255, 255];
    return [parseInt(v.slice(0, 2), 16) || 0, parseInt(v.slice(2, 4), 16) || 0, parseInt(v.slice(4, 6), 16) || 0];
  }
  function rgba(h, a) {
    var c = hex2rgb(h);
    return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + (Math.round(a * 100) / 100) + ')';
  }

  function palette(s) {
    var base;
    var dark = isDark(s);
    if (s.preset === 'custom') {
      var c = s.custom;
      base = {
        bg: c.bg, card: c.card, fg: c.fg, border: c.border,
        muted: c.bg, mutedFg: c.fg, secondary: c.bg, secondaryFg: c.primary,
        primary: c.primary, primaryFg: '#ffffff', sidebar: c.bg
      };
      // 暗色覆盖时，背景/卡片仍然尊重用户选的颜色，只把文字自动提亮，避免看不清
      if (dark) {
        var lum = (hex2rgb(c.bg)[0] * 0.299 + hex2rgb(c.bg)[1] * 0.587 + hex2rgb(c.bg)[2] * 0.114);
        if (lum > 150) base.fg = c.fg;
      }
    } else if (dark) {
      base = Object.assign({}, PRESETS.dark);
      // 天蓝 / 鎏金 / 淡粉 在暗色下保留一点各自的色相
      if (s.preset === 'blue') { base.primary = '#4f93e8'; base.secondaryFg = '#8fbdf2'; }
      if (s.preset === 'gold') { base.primary = '#d3a84a'; base.secondaryFg = '#e5c880'; }
      if (s.preset === 'pink') { base.primary = '#e091ac'; base.secondaryFg = '#f0b7c9'; }
    } else {
      base = Object.assign({}, PRESETS[s.preset] || PRESETS.blue);
    }
    return { p: base, dark: dark };
  }

  function apply() {
    var s = read();
    var r = palette(s);
    var p = r.p;
    var alpha = s.preset === 'custom' ? Math.max(0.3, Math.min(1, Number(s.custom.alpha || 100) / 100)) : 1;
    var cardBg = alpha < 1 ? rgba(p.card, alpha) : p.card;
    var bodyBg = alpha < 1 ? rgba(p.bg, alpha) : p.bg;

    var css = [
      'html.lp-skin{--background:' + bodyBg + ';--foreground:' + p.fg + ';--card:' + cardBg + ';--card-foreground:' + p.fg + ';',
      '--popover:' + cardBg + ';--popover-foreground:' + p.fg + ';--primary:' + p.primary + ';--primary-foreground:' + p.primaryFg + ';',
      '--secondary:' + p.secondary + ';--secondary-foreground:' + p.secondaryFg + ';--muted:' + p.muted + ';--muted-foreground:' + p.mutedFg + ';',
      '--accent:' + p.secondary + ';--accent-foreground:' + p.secondaryFg + ';--border:' + p.border + ';--input:' + p.border + ';',
      '--ring:' + p.primary + ';--chart-1:' + p.primary + ';--sidebar:' + p.sidebar + ';--sidebar-foreground:' + p.fg + ';',
      '--sidebar-accent:' + p.secondary + ';--sidebar-accent-foreground:' + p.secondaryFg + ';--sidebar-border:' + p.border + ';',
      'color-scheme:' + (r.dark ? 'dark' : 'light') + ';}',
      'html.lp-skin,html.lp-skin body{background-color:' + bodyBg + ';}'
    ];
    if (s.preset === 'custom' && s.custom.gradOn) {
      css.push('html.lp-skin body{background-image:linear-gradient(' + Number(s.custom.angle || 135) + 'deg,' +
        s.custom.grad1 + ',' + s.custom.grad2 + ')!important;background-attachment:fixed!important;background-repeat:no-repeat!important;}');
      css.push('html.lp-skin #root{background:transparent!important;}');
    }
    if (r.dark) {
      css.push([
        'html.lp-dark .bg-card,html.lp-dark [class*="bg-card"]{background-color:var(--card)!important;border-color:var(--border)!important;}',
        'html.lp-dark .bg-white,html.lp-dark [class*="bg-white"]{background-color:var(--card)!important;}',
        'html.lp-dark .lp-set-card,html.lp-dark .lp-acc-card,html.lp-dark .lp-acc-head{background-color:var(--card)!important;border-color:var(--border)!important;color:var(--foreground)!important;}',
        'html.lp-dark .lp-nest-row,html.lp-dark .lp-nest-input,html.lp-dark .lp-modal,html.lp-dark .lp-undo-sheet,html.lp-dark .lp-cf-card,html.lp-dark .lp-sheet{background-color:var(--card)!important;border-color:var(--border)!important;color:var(--foreground)!important;}',
        'html.lp-dark .lp-nest-t,html.lp-dark .lp-nest-input{color:var(--foreground)!important;}',
        'html.lp-dark .lp-nest-s,html.lp-dark .lp-nest-hint{color:var(--muted-foreground)!important;}',
        'html.lp-dark .min-h-screen.bg-background{background-color:#101216!important;background-blend-mode:multiply;}',
        'html.lp-dark table tr{border-color:var(--border)!important;}',
        'html.lp-dark img{filter:brightness(.92);}'
      ].join('\n'));
    }

    var st = document.getElementById('lp-theme-css');
    if (!st) {
      st = document.createElement('style');
      st.id = 'lp-theme-css';
      document.head.appendChild(st);
    }
    st.textContent = css.join('\n');
    document.documentElement.classList.add('lp-skin');
    document.documentElement.classList.toggle('lp-dark', !!r.dark);
    if (r.dark) startSweep();
    else stopSweep();
    try {
      var meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute('content', r.dark ? '#14161a' : bodyBg);
    } catch (e) { }
    return s;
  }

  /* ---------------- 暗色清扫 ----------------
   应用里不少卡片/弹层是硬编码白底（含内联样式），单靠 CSS 变量盖不住，
   这里按“近白背景 / 近黑文字”统一刷成暗色，切回浅色时再把我们加的内联样式撤掉 */
  var sweepTimer = null;

  function rgbOf(s) {
    var m = /rgba?\(([^)]+)\)/.exec(s || '');
    if (!m) return null;
    var a = m[1].split(',').map(function (x) { return parseFloat(x); });
    return { r: a[0], g: a[1], b: a[2], a: a.length > 3 ? a[3] : 1 };
  }

  function sweep() {
    if (!document.documentElement.classList.contains('lp-dark')) return;
    var nodes = document.body.querySelectorAll('*');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (el.id === 'lp-theme-css' || el.tagName === 'SCRIPT' || el.tagName === 'STYLE') continue;
      var cs;
      try { cs = getComputedStyle(el); } catch (e) { continue; }
      var bg = rgbOf(cs.backgroundColor);
      if (bg && bg.a > 0.25 && bg.r > 233 && bg.g > 233 && bg.b > 233) {
        if (el.dataset.lpBg !== '1') {
          el.style.setProperty('background-color', 'rgba(28,31,38,' + Math.max(0.9, bg.a) + ')', 'important');
          el.dataset.lpBg = '1';
        }
      }
      var fg = rgbOf(cs.color);
      if (fg && fg.a > 0.5 && fg.r < 90 && fg.g < 95 && fg.b < 105) {
        if (el.dataset.lpFg !== '1') {
          el.style.setProperty('color', '#e7eaf0', 'important');
          el.dataset.lpFg = '1';
        }
      }
    }
  }

  function startSweep() {
    if (sweepTimer) return;
    sweep();
    sweepTimer = setInterval(sweep, 700);
  }

  function stopSweep() {
    if (sweepTimer) { clearInterval(sweepTimer); sweepTimer = null; }
    var nodes = document.body ? document.body.querySelectorAll('[data-lp-bg="1"],[data-lp-fg="1"]') : [];
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      try { el.style.removeProperty('background-color'); el.style.removeProperty('color'); } catch (e) { }
      delete el.dataset.lpBg;
      delete el.dataset.lpFg;
    }
  }

  /* ---------------- 设置页 UI ---------------- */
  function ensureCss() {
    if (document.getElementById('lp-theme-ui-css')) return;
    var s = document.createElement('style');
    s.id = 'lp-theme-ui-css';
    s.textContent = [
      '.lp-th{margin:0 0 14px;display:flex;flex-direction:column;gap:9px}',
      '.lp-th-title{font-size:12px;font-weight:700;color:var(--foreground);opacity:.85}',
      '.lp-th-chips{display:flex;flex-wrap:wrap;gap:7px}',
      '.lp-th-chip{display:inline-flex;align-items:center;gap:5px;height:27px;padding:0 10px;border-radius:999px;border:1px solid var(--border);background:var(--card);color:var(--foreground);font-size:11.5px;cursor:pointer;white-space:nowrap}',
      '.lp-th-chip.on{border-color:var(--primary);box-shadow:0 0 0 1px var(--primary) inset;font-weight:700}',
      '.lp-th-dot{width:11px;height:11px;border-radius:50%;flex:none;border:1px solid rgba(0,0,0,.12)}',
      '.lp-th-seg{display:flex;gap:6px}',
      '.lp-th-seg button{flex:1;height:27px;border-radius:8px;border:1px solid var(--border);background:var(--card);color:var(--muted-foreground);font-size:11.5px;cursor:pointer}',
      '.lp-th-seg button.on{background:var(--primary);border-color:var(--primary);color:var(--primary-foreground);font-weight:700}',
      '.lp-th-cust{display:none;gap:9px;flex-direction:column;padding:10px;border:1px dashed var(--border);border-radius:10px;background:var(--muted)}',
      '.lp-th-cust.show{display:flex}',
      '.lp-th-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}',
      '.lp-th-field{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:11.5px;color:var(--foreground)}',
      '.lp-th-field input[type=color]{width:34px;height:24px;padding:0;border:1px solid var(--border);border-radius:6px;background:none}',
      '.lp-th-range{width:100%;accent-color:var(--primary)}',
      '.lp-th-hint{font-size:11px;line-height:1.6;color:var(--muted-foreground)}',
      '.lp-th-acts{display:none;gap:7px}',
      '.lp-th-cust.show~.lp-th-acts{display:flex}',
      '.lp-th-acts button{flex:1;height:30px;border-radius:8px;border:1px solid var(--border);background:var(--card);color:var(--foreground);font-size:12px;cursor:pointer}',
      '.lp-th-acts button.primary{background:var(--primary);border-color:var(--primary);color:var(--primary-foreground);font-weight:700}'
    ].join('\n');
    document.head.appendChild(s);
  }

  function cardByTitle(t) { return document.querySelector('.lp-acc-card[data-acc-id="' + t + '"]'); }
  function bodyOf(card) {
    if (!card) return null;
    var kids = card.children;
    for (var i = kids.length - 1; i >= 1; i--) {
      var k = kids[i];
      if (k.classList && (k.classList.contains('p-6') || String(k.className).indexOf('p-6') > -1)) return k;
    }
    return kids.length > 1 ? kids[kids.length - 1] : null;
  }

  var ORDER = ['blue', 'gold', 'pink', 'dark', 'custom'];

  function build() {
    if (location.pathname.indexOf('/settings') !== 0) return;
    var body = bodyOf(cardByTitle('背景皮肤'));
    if (!body || body.querySelector('.lp-th')) return;
    ensureCss();
    var s = read();
    var wrap = document.createElement('div');
    wrap.className = 'lp-th';
    var chips = ORDER.map(function (k) {
      var p = PRESETS[k];
      var dot = k === 'custom'
        ? 'background:conic-gradient(#f87171,#fbbf24,#34d399,#60a5fa,#a78bfa,#f87171)'
        : 'background:' + (k === 'dark' ? '#1b1e24' : p.primary);
      return '<button type="button" class="lp-th-chip' + (s.preset === k ? ' on' : '') + '" data-p="' + k + '">' +
        '<i class="lp-th-dot" style="' + dot + '"></i>' + p.label + '</button>';
    }).join('');

    wrap.innerHTML =
      '<div class="lp-th-title">本地皮肤</div>' +
      '<div class="lp-th-chips">' + chips + '</div>' +
      '<div class="lp-th-seg">' +
      '<button type="button" data-m="light">浅色</button>' +
      '<button type="button" data-m="dark">深色</button>' +
      '<button type="button" data-m="auto">跟随系统</button>' +
      '</div>' +
      '<div class="lp-th-cust">' +
      '<div class="lp-th-grid">' +
      '<label class="lp-th-field">背景色<input type="color" data-c="bg"></label>' +
      '<label class="lp-th-field">卡片色<input type="color" data-c="card"></label>' +
      '<label class="lp-th-field">边框色<input type="color" data-c="border"></label>' +
      '<label class="lp-th-field">文字色<input type="color" data-c="fg"></label>' +
      '<label class="lp-th-field">主色<input type="color" data-c="primary"></label>' +
      '</div>' +
      '<div class="lp-th-field" style="flex-direction:column;align-items:stretch;gap:4px">' +
      '<span>卡片透明度 <b data-v="alpha">100%</b></span>' +
      '<input class="lp-th-range" type="range" min="30" max="100" step="5" data-c="alpha">' +
      '</div>' +
      '<label class="lp-th-field">背景渐变<input type="checkbox" data-c="gradOn"></label>' +
      '<div class="lp-th-grid">' +
      '<label class="lp-th-field">起色<input type="color" data-c="grad1"></label>' +
      '<label class="lp-th-field">止色<input type="color" data-c="grad2"></label>' +
      '</div>' +
      '<div class="lp-th-field" style="flex-direction:column;align-items:stretch;gap:4px">' +
      '<span>渐变角度 <b data-v="angle">135°</b></span>' +
      '<input class="lp-th-range" type="range" min="0" max="360" step="15" data-c="angle">' +
      '</div>' +
      '<div class="lp-th-hint">自定义模式下可单独调背景、卡片、边框、文字与主色；透明度与渐变会实时预览。</div>' +
      '</div>' +
      '<div class="lp-th-acts"><button type="button" class="primary" data-a="done">完成</button>' +
      '<button type="button" data-a="reset">恢复默认</button></div>';

    body.insertBefore(wrap, body.firstChild);

    var cust = wrap.querySelector('.lp-th-cust');

    function paint() {
      var cur = read();
      [].forEach.call(wrap.querySelectorAll('.lp-th-chip'), function (b) {
        b.classList.toggle('on', b.getAttribute('data-p') === cur.preset);
      });
      [].forEach.call(wrap.querySelectorAll('.lp-th-seg button'), function (b) {
        b.classList.toggle('on', b.getAttribute('data-m') === cur.mode);
      });
      cust.classList.toggle('show', cur.preset === 'custom');
      ['bg', 'card', 'border', 'fg', 'primary', 'grad1', 'grad2'].forEach(function (k) {
        var inp = wrap.querySelector('[data-c="' + k + '"]');
        if (inp) inp.value = cur.custom[k] || '#ffffff';
      });
      var a = wrap.querySelector('[data-c="alpha"]');
      if (a) a.value = String(cur.custom.alpha || 100);
      var g = wrap.querySelector('[data-c="gradOn"]');
      if (g) g.checked = !!cur.custom.gradOn;
      var ang = wrap.querySelector('[data-c="angle"]');
      if (ang) ang.value = String(cur.custom.angle || 135);
      var av = wrap.querySelector('[data-v="alpha"]');
      if (av) av.textContent = (cur.custom.alpha || 100) + '%';
      var gv = wrap.querySelector('[data-v="angle"]');
      if (gv) gv.textContent = (cur.custom.angle || 135) + '°';
    }

    wrap.addEventListener('click', function (e) {
      var chip = e.target.closest('.lp-th-chip');
      if (chip) {
        var cur = read();
        cur.preset = chip.getAttribute('data-p');
        save(cur);
        apply(); paint();
        return;
      }
      var seg = e.target.closest('.lp-th-seg button');
      if (seg) {
        var c2 = read();
        c2.mode = seg.getAttribute('data-m');
        save(c2);
        apply(); paint();
        return;
      }
      var act = e.target.closest('[data-a]');
      if (!act) return;
      var a = act.getAttribute('data-a');
      if (a === 'reset') {
        save(JSON.parse(JSON.stringify(DEF)));
        apply(); paint();
      }
      if (a === 'done') {
        try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e2) { }
      }
    });

    wrap.addEventListener('input', function (e) {
      var t = e.target;
      if (!t || !t.getAttribute) return;
      var k = t.getAttribute('data-c');
      if (!k) return;
      var cur = read();
      if (k === 'alpha') cur.custom.alpha = Number(t.value);
      else if (k === 'angle') cur.custom.angle = Number(t.value);
      else if (k === 'gradOn') cur.custom.gradOn = !!t.checked;
      else cur.custom[k] = t.value;
      save(cur);
      apply();
      paint();
    });

    paint();
  }

  function start() {
    apply();
    try {
      var mq = window.matchMedia('(prefers-color-scheme: dark)');
      var onChange = function () { var s = read(); if (s.mode === 'auto') apply(); };
      if (mq.addEventListener) mq.addEventListener('change', onChange);
      else if (mq.addListener) mq.addListener(onChange);
    } catch (e) { }
    build();
    setInterval(build, 1200);
  }

  window.ledgerProTheme = { apply: apply, read: read, save: save };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();