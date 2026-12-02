(function() {
  "use strict";
  const KEY = "__miaoda___global____:__app_pac_all_data_v1";
  const CFG_KEY = "__app_ai_api_config__";
  const HIDDEN_KEY = "ledgerpro:hidden-nav";
  const CURVE_KEY = "ledgerpro:hide-invest-curve";
  const SPACE_KEY = "ledgerpro:ocr-space-key";
  const readData = () => {
    try {
      return JSON.parse(localStorage.getItem(KEY) || "{}") || {};
    } catch (e) {
      return {};
    }
  };
  const writeData = (d) => {
    try {
      localStorage.setItem(KEY, JSON.stringify(d));
      return true;
    } catch (e) {
      return false;
    }
  };
  const today = () => {
    const d = /* @__PURE__ */ new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };
  const nowTime = () => (/* @__PURE__ */ new Date()).toTimeString().slice(0, 8);
  const uid = (p) => (p || "x") + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const fmt = (n) => (Number(n) || 0).toLocaleString("zh-CN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[m]);
  function toast(msg) {
    let t = document.querySelector(".lp-toast");
    if (!t) {
      t = el("div", "lp-toast");
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(t._tm);
    t._tm = setTimeout(() => t.classList.remove("show"), 2600);
  }
  function reloadApp() {
    try {
      sessionStorage.setItem("ledgerpro:auto-login", "1");
    } catch (e) {
    }
    setTimeout(() => location.reload(), 400);
  }
  function readCfg() {
    try {
      return JSON.parse(localStorage.getItem(CFG_KEY) || "{}") || {};
    } catch (e) {
      return {};
    }
  }
  function hiddenNav() {
    try {
      const a = JSON.parse(localStorage.getItem(HIDDEN_KEY) || "[]");
      return Array.isArray(a) ? a : [];
    } catch (e) {
      return [];
    }
  }
  function saveHiddenNav(list) {
    try {
      localStorage.setItem(HIDDEN_KEY, JSON.stringify(list));
    } catch (e) {
    }
  }
  const NAV_ITEMS = [
    ["/", "数据看板"],
    ["/ocr", "账单识别"],
    ["/voice", "语音记账"],
    ["/transactions", "流水账"],
    ["/budget", "预算"],
    ["/renqing", "人情往来"],
    ["/accounts", "账户管理"],
    ["/investments", "投资管理"]
  ];
  function applyNav() {
    const hidden = hiddenNav();
    NAV_ITEMS.forEach(([href]) => {
      const a = document.querySelector(`a[href="${href}"]`);
      if (!a) return;
      a.style.display = hidden.indexOf(href) >= 0 ? "none" : "";
    });
    syncDock();
  }
  function openModal(title, bodyHtml, footHtml) {
    const mask = el("div", "lp-mask");
    mask.innerHTML = `<div class="lp-modal">
      <div class="lp-modal-head"><span>${title}</span><button class="lp-modal-close">×</button></div>
      <div class="lp-modal-body">${bodyHtml}</div>
      <div class="lp-modal-foot">${footHtml || ""}</div>
    </div>`;
    document.body.appendChild(mask);
    const close = () => mask.remove();
    mask.querySelector(".lp-modal-close").addEventListener("click", close);
    mask.addEventListener("click", (e) => {
      if (e.target === mask) close();
    });
    return mask;
  }
  function encodeWav(float32, sampleRate) {
    const len = float32.length;
    const buf = new ArrayBuffer(44 + len * 2);
    const view = new DataView(buf);
    const writeStr = (off2, s) => {
      for (let i = 0; i < s.length; i++) view.setUint8(off2 + i, s.charCodeAt(i));
    };
    writeStr(0, "RIFF");
    view.setUint32(4, 36 + len * 2, true);
    writeStr(8, "WAVE");
    writeStr(12, "fmt ");
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeStr(36, "data");
    view.setUint32(40, len * 2, true);
    let off = 44;
    for (let i = 0; i < len; i++, off += 2) {
      const s = Math.max(-1, Math.min(1, float32[i]));
      view.setInt16(off, s < 0 ? s * 32768 : s * 32767, true);
    }
    return new Blob([view], { type: "audio/wav" });
  }
  function blobToBase64(blob) {
    return new Promise((resolve, reject) => {
      const fr = new FileReader();
      fr.onload = () => resolve(String(fr.result).split(",")[1] || "");
      fr.onerror = reject;
      fr.readAsDataURL(blob);
    });
  }
  const CN_NUM = { "零": 0, "一": 1, "二": 2, "两": 2, "三": 3, "四": 4, "五": 5, "六": 6, "七": 7, "八": 8, "九": 9 };
  function cnToNum(s) {
    if (!s) return NaN;
    if (/^\d+(\.\d+)?$/.test(s)) return Number(s);
    let total = 0, section = 0, num = 0;
    for (const ch of s) {
      if (CN_NUM[ch] != null) num = CN_NUM[ch];
      else if (ch === "十") {
        section += (num || 1) * 10;
        num = 0;
      } else if (ch === "百") {
        section += (num || 1) * 100;
        num = 0;
      } else if (ch === "千") {
        section += (num || 1) * 1e3;
        num = 0;
      } else if (ch === "万") {
        total += (section + num) * 1e4;
        section = 0;
        num = 0;
      } else return NaN;
    }
    total += section + num;
    return total;
  }
  function parseSpoken(text) {
    const t = String(text || "").replace(/\s/g, "");
    let amount = 0;
    let m = t.match(/(\d+(?:\.\d+)?)\s*(?:块钱|块|元|人民币)?/);
    if (m) amount = Number(m[1]);
    if (!amount) {
      const cm = t.match(/([零一二两三四五六七八九十百千万]+)(?:块钱|块|元)/);
      if (cm) amount = cnToNum(cm[1]);
    }
    const income = /收入|工资|收到|进账|报销|退款|发红包/.test(t);
    let cat = "";
    if (income) cat = "cat_salary";
    else if (/吃|饭|餐|外卖|早点|午饭|晚饭|奶茶|咖啡|水果/.test(t)) cat = "cat_food";
    else if (/打车|地铁|公交|加油|高铁|车费|停车/.test(t)) cat = "cat_transport";
    else if (/买|购|超市|淘宝|京东|衣服|鞋/.test(t)) cat = "cat_shopping";
    else if (/药|医院|看病|体检/.test(t)) cat = "cat_medical";
    else if (/房租|水电|物业|话费|宽带/.test(t)) cat = "cat_housing";
    else if (/电影|游戏|唱歌|旅游|门票/.test(t)) cat = "cat_entertainment";
    else if (/红包|礼|份子|人情/.test(t)) cat = "renqing_gift";
    return { amount, income, cat, note: t };
  }
  function openVoice() {
    const cfg = readCfg();
    const useCustom = !!cfg.voiceEndpoint;
    const mask = openModal(
      "语音记账 · 内置识别",
      `
      <div class="lp-ai-hint">本机离线中文语音识别，不用联网、不用填 Key。${useCustom ? "已配置自定义语音接口，可在设置里选择优先使用。" : ""}</div>
      <div class="lp-voice-box">
        <button class="lp-voice-btn">🎤 点击开始说话</button>
        <div class="lp-voice-status">说一句话，例如“今天中午吃饭花了三十五块”</div>
      </div>
      <div class="lp-ai-field"><label>识别到的文字（可修改）</label>
        <textarea class="lp-voice-text" rows="2" placeholder="说完后这里会显示识别结果"></textarea></div>
      <div class="lp-ai-grid">
        <label class="lp-ai-mini">类型<select class="lp-voice-type"><option value="expense">支出</option><option value="income">收入</option></select></label>
        <label class="lp-ai-mini">金额<input class="lp-voice-amount" type="number" step="0.01" placeholder="0.00" /></label>
        <label class="lp-ai-mini">分类<select class="lp-voice-cat"></select></label>
        <label class="lp-ai-mini">账户<select class="lp-voice-acc"></select></label>
      </div>
      <div class="lp-ai-hint">没听清可以重说；识别不准时直接改文字和金额，再点保存。</div>`,
      `<span class="lp-ai-foot-note"></span><div style="display:flex;gap:8px">
        <button class="lp-btn ghost lp-voice-cancel">取消</button>
        <button class="lp-btn lp-voice-save">保存这一笔</button></div>`
    );
    const d = readData();
    const expCats = (d.categories || []).filter((c) => c.type === "expense");
    const incCats = (d.categories || []).filter((c) => c.type === "income");
    const accs = (d.accounts || []).filter((a) => !a.archived);
    const selType = mask.querySelector(".lp-voice-type");
    const selCat = mask.querySelector(".lp-voice-cat");
    const selAcc = mask.querySelector(".lp-voice-acc");
    const btn = mask.querySelector(".lp-voice-btn");
    const status = mask.querySelector(".lp-voice-status");
    const textEl = mask.querySelector(".lp-voice-text");
    const amountEl = mask.querySelector(".lp-voice-amount");
    const footNote = mask.querySelector(".lp-ai-foot-note");
    const fillCat = (type) => {
      const list = type === "income" ? incCats : expCats;
      selCat.innerHTML = list.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join("") || '<option value="">未分类</option>';
    };
    fillCat("expense");
    selAcc.innerHTML = accs.map((a) => `<option value="${a.id}">${esc(a.name)}</option>`).join("");
    selType.addEventListener("change", () => fillCat(selType.value));
    let rec = null;
    const resetBtn = () => {
      btn.classList.remove("on");
      btn.textContent = "🎤 点击开始说话";
    };
    async function transcribe(blob, b64In) {
      if (useCustom && cfg.voiceEndpoint && localStorage.getItem("ledgerpro:prefer-custom") !== "0" && blob) {
        try {
          const fd = new FormData();
          fd.append("audio", blob, "voice_recording.wav");
          fd.append("language", "zh");
          const headers = {};
          if (cfg.voiceKey) headers.Authorization = `Bearer ${cfg.voiceKey}`;
          const r2 = await fetch(cfg.voiceEndpoint, { method: "POST", headers, body: fd });
          if (!r2.ok) throw new Error(`语音转写接口返回 ${r2.status}`);
          const j = await r2.json();
          const t = (j.text || j.transcript || "").trim();
          if (t) return t;
        } catch (e) {
          footNote.textContent = "自定义接口不可用，已改用内置识别";
        }
      }
      const b64 = b64In || await blobToBase64(blob);
      const r = await window.ledgerPro.stt(b64);
      if (!r || !r.ok) throw new Error(r && r.error || "识别失败");
      return r.text;
    }
    const nativeRec = !!(window.ledgerPro && typeof window.ledgerPro.recStart === "function");
    function explainMicError(e) {
      const name = (e && (e.name || e.message)) || "";
      if (/notreadable/i.test(name)) {
        return "麦克风被占用或系统没放开录音：请关闭微信通话、录音机、屏幕录制等应用，并确认应用麦克风权限为「使用时允许」";
      }
      if (/notallowed/i.test(name)) {
        return "麦克风权限未开启：请到系统设置 → 应用 → 智能记账本 → 权限 → 麦克风，选择「使用时允许」";
      }
      return "无法使用麦克风：" + (e && e.message ? e.message : "请检查系统麦克风权限");
    }
    btn.addEventListener("click", async () => {
      if (rec) {
        const active = rec;
        rec = null;
        resetBtn();
        let b64 = "";
        let blob = null;
        if (active.native) {
          const r = await active.stop();
          if (!r || !r.ok) {
            status.textContent = (r && r.error) || "录音失败，请重试";
            return;
          }
          b64 = r.wav || "";
        } else {
          const pcm = active.stop();
          if (!pcm || pcm.length < 8e3) {
            status.textContent = "录音太短，再说久一点";
            return;
          }
          blob = encodeWav(pcm, 16e3);
        }
        if (active.native && !b64) {
          status.textContent = "录音数据为空，请重试";
          return;
        }
        status.textContent = "识别中…";
        btn.disabled = true;
        try {
          const text = await transcribe(blob, b64);
          if (!text) {
            status.textContent = "没有听清，请再说一遍";
            return;
          }
          textEl.value = text;
          const p = parseSpoken(text);
          if (p.amount > 0) amountEl.value = p.amount.toFixed(2);
          selType.value = p.income ? "income" : "expense";
          fillCat(selType.value);
          if (p.cat && Array.from(selCat.options).some((o) => o.value === p.cat)) selCat.value = p.cat;
          status.textContent = "识别完成，可修改后保存";
        } catch (e) {
          status.textContent = e.message || "识别失败";
        } finally {
          btn.disabled = false;
          resetBtn();
        }
        return;
      }
      if (nativeRec) {
        try {
          const r = await window.ledgerPro.recStart();
          if (!r || !r.ok) {
            status.textContent = (r && r.error) || "无法启动录音";
            return;
          }
          const started = Date.now();
          const timer = setInterval(() => {
            status.textContent = `录音中… ${Math.round((Date.now() - started) / 1e3)} 秒，说完点停止`;
          }, 300);
          rec = {
            native: true,
            stop: async () => {
              clearInterval(timer);
              return await window.ledgerPro.recStop();
            }
          };
          btn.classList.add("on");
          btn.textContent = "⏹ 停止并识别";
          status.textContent = "录音中… 说完点停止";
          return;
        } catch (e) {
          status.textContent = explainMicError(e);
          return;
        }
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const ctx = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 16e3 });
        const source = ctx.createMediaStreamSource(stream);
        const processor = ctx.createScriptProcessor(4096, 1, 1);
        const chunks = [];
        const started = Date.now();
        processor.onaudioprocess = (e) => {
          chunks.push(new Float32Array(e.inputBuffer.getChannelData(0)));
        };
        source.connect(processor);
        processor.connect(ctx.destination);
        const timer = setInterval(() => {
          status.textContent = `录音中… ${Math.round((Date.now() - started) / 1e3)} 秒，说完点停止`;
        }, 300);
        rec = {
          stop: () => {
            clearInterval(timer);
            try {
              processor.disconnect();
            } catch (e) {
            }
            try {
              source.disconnect();
            } catch (e) {
            }
            try {
              stream.getTracks().forEach((t) => t.stop());
            } catch (e) {
            }
            try {
              ctx.close();
            } catch (e) {
            }
            const total = chunks.reduce((s, c) => s + c.length, 0);
            const all = new Float32Array(total);
            let off = 0;
            chunks.forEach((c) => {
              all.set(c, off);
              off += c.length;
            });
            return all;
          }
        };
        btn.classList.add("on");
        btn.textContent = "⏹ 停止并识别";
        status.textContent = "录音中… 说完点停止";
      } catch (e) {
        status.textContent = explainMicError(e);
      }
    });
    mask.querySelector(".lp-voice-cancel").addEventListener("click", () => {
      if (rec) {
        if (rec.native && window.ledgerPro && typeof window.ledgerPro.recCancel === "function") {
          window.ledgerPro.recCancel();
        } else {
          try { rec.stop(); } catch (e) { /* 忽略 */ }
        }
        rec = null;
      }
      mask.remove();
    });
    mask.querySelector(".lp-voice-save").addEventListener("click", () => {
      const amount = Number(amountEl.value);
      if (!(amount > 0)) {
        status.textContent = "请先填写金额";
        return;
      }
      const d2 = readData();
      d2.transactions = d2.transactions || [];
      const type = selType.value;
      const item = {
        id: uid("voice"),
        date: today(),
        time: nowTime(),
        type,
        category: selCat.value,
        amount: +amount.toFixed(2),
        accountId: selAcc.value,
        merchant: textEl.value.trim().slice(0, 30) || "语音记账",
        item: textEl.value.trim(),
        source: "voice",
        createdAt: today(),
        updatedAt: today()
      };
      d2.transactions.push(item);
      const acc = (d2.accounts || []).find((a) => a.id === selAcc.value);
      if (acc) acc.balance = +((Number(acc.balance) || 0) + (type === "income" ? item.amount : -item.amount)).toFixed(2);
      d2.updatedAt = today();
      if (!writeData(d2)) {
        toast("写入失败");
        return;
      }
      mask.remove();
      toast("已记下这一笔，正在刷新…");
      reloadApp();
    });
  }
  function openOcr() {
    const cfg = readCfg();
    const useCustom = !!cfg.ocrEndpoint;
    const mask = openModal(
      "账单识别 · 内置 OCR",
      `
      <div class="lp-ai-hint">内置通用文字识别（免 Key，需联网）；截图里的日期、金额、商家会被尽量提取，导入前可逐行修改。${useCustom ? "你已配置自定义 OCR 接口。" : ""}</div>
      <div class="lp-ocr-drop">
        <input type="file" class="lp-ocr-input" accept="image/*" multiple hidden />
        <button class="lp-btn ghost lp-ocr-pick">选择账单截图（可多张）</button>
        <div class="lp-ocr-files"></div>
      </div>
      <div class="lp-ocr-result"></div>
      <div class="lp-ai-hint lp-ocr-note">提示：内置 OCR 是通用文字识别，复杂表格或手写小票可能识别不准，可在设置里配置更专业的自定义接口。</div>`,
      `<span class="lp-ai-foot-note"></span><div style="display:flex;gap:8px">
        <button class="lp-btn ghost lp-ocr-cancel">取消</button>
        <button class="lp-btn lp-ocr-run" disabled>开始识别</button>
        <button class="lp-btn lp-ocr-save" disabled>导入选中</button></div>`
    );
    const input = mask.querySelector(".lp-ocr-input");
    const filesBox = mask.querySelector(".lp-ocr-files");
    const resultBox = mask.querySelector(".lp-ocr-result");
    const runBtn = mask.querySelector(".lp-ocr-run");
    const saveBtn = mask.querySelector(".lp-ocr-save");
    let files = [];
    const d = readData();
    const cats = d.categories || [];
    const accs = (d.accounts || []).filter((a) => !a.archived);
    function renderFiles() {
      filesBox.innerHTML = files.map((f, i) => `<span class="lp-ocr-file">${esc(f.name)} <b data-i="${i}">×</b></span>`).join("");
      filesBox.querySelectorAll("b").forEach((b) => b.addEventListener("click", () => {
        files.splice(Number(b.dataset.i), 1);
        renderFiles();
      }));
      runBtn.disabled = !files.length;
    }
    mask.querySelector(".lp-ocr-pick").addEventListener("click", () => input.click());
    input.addEventListener("change", () => {
      files = files.concat(Array.from(input.files || []));
      input.value = "";
      renderFiles();
    });
    async function toImagePayload(file) {
      const dataUrl = await new Promise((resolve, reject) => {
        const fr = new FileReader();
        fr.onload = () => resolve(String(fr.result));
        fr.onerror = reject;
        fr.readAsDataURL(file);
      });
      const img = new Image();
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
        img.src = dataUrl;
      });
      const max = 1800;
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      const jpg = canvas.toDataURL("image/jpeg", 0.85);
      return { base64: jpg.split(",")[1], type: "image/jpeg", name: file.name.replace(/\.[^.]+$/, "") + ".jpg" };
    }
    runBtn.addEventListener("click", async () => {
      if (!files.length) return;
      runBtn.disabled = true;
      runBtn.textContent = "识别中…";
      resultBox.innerHTML = '<div class="lp-ai-hint">正在识别，可能需要十几秒…</div>';
      try {
        const payloads = [];
        for (const f of files.slice(0, 6)) payloads.push(await toImagePayload(f));
        let rows = [];
        let raw = "";
        if (useCustom && cfg.ocrEndpoint && localStorage.getItem("ledgerpro:prefer-custom") !== "0") {
          try {
            const fd = new FormData();
            files.slice(0, 6).forEach((f) => fd.append("images", f, f.name));
            const headers = {};
            if (cfg.ocrKey) headers.Authorization = `Bearer ${cfg.ocrKey}`;
            const r = await fetch(cfg.ocrEndpoint, { method: "POST", headers, body: fd });
            if (!r.ok) throw new Error(`票据识别接口返回 ${r.status}`);
            const j = await r.json();
            rows = (j.transactions || []).map((t) => ({
              date: t.date || today(),
              counterparty: t.counterparty || t.product || "",
              amount: Number(t.amount) || 0,
              direction: t.direction === "收入" ? "income" : "expense"
            }));
            raw = "";
          } catch (e) {
            mask.querySelector(".lp-ai-foot-note").textContent = "自定义接口失败，已用内置识别";
          }
        }
        if (!rows.length) {
          const spaceKey = (localStorage.getItem(SPACE_KEY) || "").trim();
          const r = await window.ledgerPro.ocr(payloads, spaceKey || void 0);
          if (!r || !r.ok) throw new Error(r && r.error || "识别失败");
          rows = (r.transactions || []).map((t) => ({
            date: t.date || today(),
            counterparty: t.counterparty || "",
            amount: Number(t.amount) || 0,
            direction: t.direction === "收入" ? "income" : "expense"
          }));
          raw = r.text || "";
        }
        if (!rows.length) {
          resultBox.innerHTML = `<div class="lp-ai-hint">没从图片里提取到“日期+金额”形式的记录，下面是识别到的文字，可据此手动记账。</div>
            <pre class="lp-ocr-raw">${esc(raw.slice(0, 1200))}</pre>`;
          saveBtn.disabled = true;
          return;
        }
        resultBox.innerHTML = `<div class="lp-ocr-table"><table class="lp-preview"><thead><tr>
          <th><input type="checkbox" class="lp-ocr-all" checked /></th><th>日期</th><th>商家/摘要</th><th>金额</th><th>类型</th><th>分类</th><th>账户</th></tr></thead>
          <tbody>${rows.map((r) => `<tr>
            <td><input type="checkbox" class="lp-ocr-ck" checked /></td>
            <td><input class="lp-ocr-date" type="date" value="${r.date}" /></td>
            <td><input class="lp-ocr-name" value="${esc(r.counterparty)}" /></td>
            <td><input class="lp-ocr-amt" type="number" step="0.01" value="${r.amount.toFixed(2)}" /></td>
            <td><select class="lp-ocr-dir"><option value="expense"${r.direction === "expense" ? " selected" : ""}>支出</option><option value="income"${r.direction === "income" ? " selected" : ""}>收入</option></select></td>
            <td><select class="lp-ocr-cat">${cats.filter((c) => c.type === r.direction).map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join("")}</select></td>
            <td><select class="lp-ocr-acc">${accs.map((a) => `<option value="${a.id}">${esc(a.name)}</option>`).join("")}</select></td>
          </tr>`).join("")}</tbody></table></div>
          ${raw ? `<details style="margin-top:8px"><summary style="font-size:12px;color:#8a94a6;cursor:pointer">查看识别原文</summary><pre class="lp-ocr-raw">${esc(raw.slice(0, 2e3))}</pre></details>` : ""}`;
        resultBox.querySelector(".lp-ocr-all").addEventListener("change", (e) => {
          resultBox.querySelectorAll(".lp-ocr-ck").forEach((c) => {
            c.checked = e.target.checked;
          });
        });
        saveBtn.disabled = false;
        saveBtn.textContent = `导入选中（${rows.length}）`;
      } catch (e) {
        resultBox.innerHTML = `<div class="lp-ai-hint">识别失败：${esc(e.message || "请稍后重试")}</div>`;
      } finally {
        runBtn.disabled = false;
        runBtn.textContent = "重新识别";
      }
    });
    saveBtn.addEventListener("click", () => {
      const d2 = readData();
      const picked = [];
      resultBox.querySelectorAll(".lp-ocr-table tbody tr").forEach((tr) => {
        if (!tr.querySelector(".lp-ocr-ck").checked) return;
        const amount = Number(tr.querySelector(".lp-ocr-amt").value);
        if (!(amount > 0)) return;
        picked.push({
          date: tr.querySelector(".lp-ocr-date").value || today(),
          name: tr.querySelector(".lp-ocr-name").value.trim(),
          amount: +amount.toFixed(2),
          type: tr.querySelector(".lp-ocr-dir").value,
          category: tr.querySelector(".lp-ocr-cat").value,
          accountId: tr.querySelector(".lp-ocr-acc").value
        });
      });
      if (!picked.length) {
        toast("没有选中可导入的记录");
        return;
      }
      d2.transactions = d2.transactions || [];
      picked.forEach((p) => {
        d2.transactions.push({
          id: uid("ocr"),
          date: p.date,
          time: nowTime(),
          type: p.type,
          category: p.category,
          amount: p.amount,
          accountId: p.accountId,
          merchant: p.name || "账单识别",
          item: p.name,
          source: "ocr",
          createdAt: today(),
          updatedAt: today()
        });
        const acc = (d2.accounts || []).find((a) => a.id === p.accountId);
        if (acc) acc.balance = +((Number(acc.balance) || 0) + (p.type === "income" ? p.amount : -p.amount)).toFixed(2);
      });
      d2.updatedAt = today();
      if (!writeData(d2)) {
        toast("写入失败");
        return;
      }
      mask.remove();
      toast(`已导入 ${picked.length} 笔，正在刷新…`);
      reloadApp();
    });
    mask.querySelector(".lp-ocr-cancel").addEventListener("click", () => mask.remove());
  }
  const SWITCH_STYLE = "display:flex;align-items:center;justify-content:space-between;padding:10px 0;border-bottom:1px dashed #eef2f8;gap:12px";
  function buildSettingsCard() {
    const card = el("div", "lp-set-card");
    card.style.cssText = "background:#fff;border-radius:12px;padding:20px;box-shadow:0 1px 3px rgba(16,24,40,.06);border:1px solid #e9edf5";
    const hidden = hiddenNav();
    const curveHidden = localStorage.getItem(CURVE_KEY) === "1";
    card.innerHTML = `
      <div style="display:flex;align-items:center;gap:8px;font-size:16px;font-weight:600;color:#1c2432">
        <span>界面与功能入口</span><span style="font-size:12px;font-weight:400;color:#8a94a6">页面入口显隐 · 投资曲线开关 · 识别 Key</span>
      </div>
      <div style="font-size:12px;color:#6b7688;margin:6px 0 10px">关掉的入口会同时从顶部导航和右下角浮动按钮隐藏（功能仍可通过地址访问），适合只用记账、不想被其他功能打扰的人。</div>
      <div style="display:flex;justify-content:flex-end;margin:-4px 0 6px">
        <button class="lp-set-reset" style="border:1px solid #dce6f6;background:#f4f8ff;color:#2563eb;font-size:12px;padding:5px 12px;border-radius:8px;cursor:pointer;font-family:inherit">全部显示</button>
      </div>
      <div class="lp-set-list"></div>
      <div style="margin-top:14px;padding-top:12px;border-top:1px solid #f1f4f9">
        <div style="font-size:13px;font-weight:600;color:#34435c;margin-bottom:6px">投资总额曲线卡片</div>
        <label style="${SWITCH_STYLE};border-bottom:0">
          <span style="font-size:13px;color:#34435c">在“投资管理”页显示投资总额走势图</span>
          <input type="checkbox" class="lp-set-curve" ${curveHidden ? "" : "checked"} />
        </label>
      </div>
      <div style="margin-top:14px;padding:12px;background:#f7f9fd;border-radius:9px;font-size:12px;color:#6b7688;line-height:1.8">
        <b style="color:#34435c">内置识别</b><br/>
        · 语音记账：用本机 Windows 中文语音识别，免联网、免 Key（右下角“🎤 语音记账”）<br/>
        · 账单识别：内置通用 OCR（需联网，右下角“📷 账单识别”）；默认用公共演示额度，偶尔会排队/限流<br/>
        · 额度不够时自动改用本机 Windows 文字识别（离线，精度一般）；想更准：去 ocr.space/ocrapi/freekey 免费申请 Key 填到下面（只存在本机）<br/>
        · 想用自己的接口：见下方“AI 识别接口”卡片，填写后内置入口会优先调用你的接口。
        <div style="display:flex;gap:8px;margin-top:10px">
          <input class="lp-set-space" placeholder="OCR.Space Key（可留空）" value="${esc(localStorage.getItem(SPACE_KEY) || "")}"
            style="flex:1;border:1px solid #e2e9f4;border-radius:8px;padding:7px 10px;font-size:12px;font-family:inherit" />
          <button class="lp-set-space-save" style="border:1px solid #dce6f6;background:#fff;color:#2563eb;font-size:12px;padding:6px 14px;border-radius:8px;cursor:pointer;font-family:inherit">保存</button>
        </div>
      </div>`;
    const list = card.querySelector(".lp-set-list");
    NAV_ITEMS.forEach(([href, name]) => {
      const row = el("label");
      row.style.cssText = SWITCH_STYLE;
      row.innerHTML = `<span style="font-size:13px;color:#34435c">${name}</span>`;
      const cb = el("input");
      cb.type = "checkbox";
      cb.checked = hidden.indexOf(href) < 0;
      cb.addEventListener("change", () => {
        const cur = hiddenNav().filter((h) => h !== href);
        if (!cb.checked) cur.push(href);
        saveHiddenNav(cur);
        applyNav();
      });
      row.appendChild(cb);
      list.appendChild(row);
    });
    card.querySelector(".lp-set-reset").addEventListener("click", () => {
      saveHiddenNav([]);
      card.querySelectorAll(".lp-set-list input[type=checkbox]").forEach((cb) => {
        cb.checked = true;
      });
      applyNav();
      toast("已恢复显示全部入口");
    });
    card.querySelector(".lp-set-space-save").addEventListener("click", () => {
      const v = (card.querySelector(".lp-set-space").value || "").trim();
      try {
        localStorage.setItem(SPACE_KEY, v);
      } catch (e) {
      }
      toast(v ? "已保存 OCR Key，账单识别会用你自己的额度" : "已清空 OCR Key，改用公共演示额度");
    });
    card.querySelector(".lp-set-curve").addEventListener("change", (e) => {
      try {
        localStorage.setItem(CURVE_KEY, e.target.checked ? "0" : "1");
      } catch (err) {
      }
      toast(e.target.checked ? "已显示投资总额曲线" : "已隐藏投资总额曲线，切到投资管理生效");
    });
    return card;
  }
  function injectSettings() {
    if (location.pathname !== "/settings") return;
    const existing = document.querySelector(".lp-set-card");
    if (existing) {
      syncSettingsCard(existing);
      return;
    }
    const anchor = Array.from(document.querySelectorAll(".rounded-xl")).find((c) => c.textContent.includes("数据概况"));
    if (!anchor || !anchor.parentElement) return;
    const card = buildSettingsCard();
    anchor.parentElement.insertBefore(card, anchor);
  }
  function syncSettingsCard(card) {
    const hidden = hiddenNav();
    const cbs = card.querySelectorAll(".lp-set-list input[type=checkbox]");
    NAV_ITEMS.forEach(([href], i) => {
      if (cbs[i]) cbs[i].checked = hidden.indexOf(href) < 0;
    });
    const curve = card.querySelector(".lp-set-curve");
    if (curve) curve.checked = localStorage.getItem(CURVE_KEY) !== "1";
    const space = card.querySelector(".lp-set-space");
    if (space && document.activeElement !== space) space.value = localStorage.getItem(SPACE_KEY) || "";
  }
  const ACC_OPEN_KEY = "ledgerpro:settings-open";
  const ACC_CSS = `
.lp-acc-chev{display:inline-block;margin-right:6px;color:#9aa4b8;font-size:11px;line-height:1;transition:transform .15s ease;font-weight:400;}
.lp-acc-card.lp-acc-open .lp-acc-chev{transform:rotate(90deg);color:#2563eb;}
.lp-acc-card .lp-acc-head{cursor:pointer;}
.lp-acc-card.lp-acc-closed{transition:box-shadow .15s ease;}
.lp-acc-card.lp-acc-closed:hover{box-shadow:0 2px 10px rgba(23,43,77,.08);}
.lp-acc-card.lp-acc-closed:hover .lp-acc-chev{color:#2563eb;}
.lp-acc-tip{font-size:11px;color:#a9b2c3;margin-left:8px;font-weight:400;}
`;
  function accOpenSet() {
    try {
      const a = JSON.parse(localStorage.getItem(ACC_OPEN_KEY) || "[]");
      return new Set(Array.isArray(a) ? a : []);
    } catch (e) {
      return /* @__PURE__ */ new Set();
    }
  }
  function accSaveOpen(s) {
    try {
      localStorage.setItem(ACC_OPEN_KEY, JSON.stringify([...s]));
    } catch (e) {
    }
  }
  function hookSettingsAccordion() {
    if (location.pathname !== "/settings") return;
    if (!document.getElementById("lp-acc-style")) {
      const s = document.createElement("style");
      s.id = "lp-acc-style";
      s.textContent = ACC_CSS;
      document.head.appendChild(s);
    }
    const main = document.querySelector("main");
    const box = main && main.firstElementChild;
    if (!box) return;
    const cards = Array.from(box.querySelectorAll(".rounded-xl, .lp-set-card")).filter((c) => {
      const p = c.parentElement;
      return p && !p.closest(".rounded-xl, .lp-set-card");
    });
    const open = accOpenSet();
    cards.forEach((card) => {
      const head = card.firstElementChild;
      if (!head || !head.children.length) return;
      let titleEl = head.querySelector(".tracking-tight") || head.firstElementChild;
      if (!card.dataset.accId) {
        const name = (titleEl.textContent || "").replace(/\s+/g, " ").trim().slice(0, 20);
        card.dataset.accId = name || "card" + cards.indexOf(card);
        card.classList.add("lp-acc-card");
        head.classList.add("lp-acc-head");
        const chev = el("span", "lp-acc-chev");
        chev.textContent = "▸";
        titleEl.insertBefore(chev, titleEl.firstChild);
        head.addEventListener("click", (e) => {
          if (e.target.closest("button, a, input, label, select, textarea")) return;
          const cur = accOpenSet();
          const id = card.dataset.accId;
          if (cur.has(id)) cur.delete(id);
          else cur.add(id);
          accSaveOpen(cur);
          accApply(card, head, cur);
        });
      }
      accApply(card, head, open);
    });
  }
  function accApply(card, head, open) {
    const id = card.dataset.accId;
    if (!id) return;
    const isOpen = open.has(id);
    Array.from(card.children).forEach((c) => {
      if (c === head) return;
      c.style.display = isOpen ? "" : "none";
    });
    card.classList.toggle("lp-acc-open", isOpen);
    card.classList.toggle("lp-acc-closed", !isOpen);
    const chev = head.querySelector(".lp-acc-chev");
    if (chev) chev.textContent = "▸";
    Array.from(head.querySelectorAll("button, label, input")).forEach((a) => {
      const t = (a.textContent || "").replace(/\s+/g, "");
      if (/新建|新增|添加|全部显示/.test(t)) a.style.display = isOpen ? "" : "none";
    });
  }
  function addAiDockButtons() {
    const dock = document.querySelector(".lp-dock");
    if (!dock || dock.querySelector(".lp-dock-voice")) return;
    const voice = el("div", "lp-dock-btn lp-dock-voice");
    voice.innerHTML = "🎤 语音记账";
    voice.addEventListener("click", openVoice);
    const ocr = el("div", "lp-dock-btn lp-dock-ocr");
    ocr.innerHTML = "📷 账单识别";
    ocr.addEventListener("click", openOcr);
    dock.insertBefore(voice, dock.firstChild);
    dock.insertBefore(ocr, dock.children[1] || null);
    syncDock();
  }
  function syncDock() {
    const hidden = hiddenNav();
    const v = document.querySelector(".lp-dock-voice");
    const o = document.querySelector(".lp-dock-ocr");
    if (v) v.style.display = hidden.indexOf("/voice") >= 0 ? "none" : "";
    if (o) o.style.display = hidden.indexOf("/ocr") >= 0 ? "none" : "";
  }
  setInterval(() => {
    applyNav();
    addAiDockButtons();
    injectSettings();
    hookSettingsAccordion();
  }, 700);
  applyNav();
})();
