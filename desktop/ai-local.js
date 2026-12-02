// 内置识别服务：本机语音识别（Windows SAPI）+ 在线通用 OCR（OCR.Space 免 Key）
// 仅由主进程调用，避免前端跨域与密钥暴露。
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');

const PS = 'C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe';

const STT_SCRIPT = `[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Speech
$wav = $args[0]
$engine = New-Object System.Speech.Recognition.SpeechRecognitionEngine
$engine.SetInputToWaveFile($wav)
$engine.LoadGrammar((New-Object System.Speech.Recognition.DictationGrammar))
$text = ''
$conf = 0
for ($i = 0; $i -lt 3; $i++) {
  $res = $engine.Recognize()
  if ($res -and $res.Text) { $text = $res.Text; $conf = $res.Confidence; break }
}
$engine.Dispose()
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
@{ text = $text; confidence = $conf } | ConvertTo-Json -Compress
`;

function tmpFile(ext) {
  return path.join(os.tmpdir(), `ledgerpro-${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`);
}

function writeAsciiScript() {
  const f = tmpFile('.ps1');
  fs.writeFileSync(f, STT_SCRIPT, { encoding: 'utf8' }); // 带中文注释需 BOM？脚本本身全英文，无需 BOM
  return f;
}

function runPowerShell(scriptPath, arg) {
  return new Promise((resolve) => {
    const child = spawn(PS, ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', scriptPath, arg], {
      windowsHide: true,
      timeout: 25000
    });
    let out = '';
    let err = '';
    child.stdout.on('data', (d) => { out += d.toString('utf8'); });
    child.stderr.on('data', (d) => { err += d.toString('utf8'); });
    child.on('error', (e) => resolve({ ok: false, error: e.message }));
    child.on('close', (code) => {
      if (code !== 0) {
        const clean = (err || '').replace(/[\uFFFD\u0000-\u001f]/g, ' ').trim();
        const hint = /SetInputToWaveFile/.test(clean)
          ? '录音格式不被识别，请重新录一次'
          : '本机语音识别调用失败，请确认系统已安装 Windows 中文语音识别组件';
        return resolve({ ok: false, error: hint });
      }
      try {
        const j = JSON.parse(out.trim().split('\n').pop());
        resolve({ ok: true, text: (j.text || '').trim(), confidence: j.confidence || 0 });
      } catch (e) {
        resolve({ ok: false, error: '识别结果解析失败' });
      }
    });
  });
}

async function transcribeWav(base64) {
  if (!base64 || typeof base64 !== 'string') return { ok: false, error: '没有音频数据' };
  const buf = Buffer.from(base64.replace(/^data:audio\/\w+;base64,/, ''), 'base64');
  if (!buf.length) return { ok: false, error: '音频为空' };
  const wav = tmpFile('.wav');
  const ps1 = writeAsciiScript();
  try {
    fs.writeFileSync(wav, buf);
    const r = await runPowerShell(ps1, wav);
    if (!r.ok) return r;
    if (!r.text) return { ok: false, error: '没有听清，请靠近麦克风、放慢语速再说一遍' };
    return { ok: true, text: r.text, confidence: r.confidence };
  } finally {
    try { fs.unlinkSync(wav); } catch (e) { /* 忽略 */ }
    try { fs.unlinkSync(ps1); } catch (e) { /* 忽略 */ }
  }
}

// ---------- OCR ----------
function parseBillText(text) {
  const noiseRe = /余额|剩余|可用|额度|共\s*\d|条记录|合计|总计|小计|收入\+|支出-|优惠|积分|当前|本期|上期|搜索/;
  const lines = String(text || '').split(/\r?\n/)
    .map((s) => s.replace(/\s+/g, ' ').trim())
    .filter((s) => s && !noiseRe.test(s));

  const dateRe = /(20\d{2})[-/.年](\d{1,2})[-/.月](\d{1,2})/;
  const fmtDate = (m) => `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  const dateOnly = (s) => {
    const m = s.match(dateRe);
    if (!m) return '';
    return s.replace(dateRe, '').replace(/[\s:：\-]/g, '').length <= 6 ? fmtDate(m) : '';
  };
  const money = (s) => {
    const clean = s.replace(dateRe, ' ').replace(/\d{1,2}:\d{2}(:\d{2})?/g, ' ');
    const m = clean.match(/([-+])?\s*(?:¥|￥)?\s*(\d{1,3}(?:,\d{3})*(?:\.\d{1,2})|(?<=[¥￥]\s*)\d+|(?<![\d.:/-])\d+\.\d{1,2})/);
    if (!m) return null;
    const v = Number(String(m[2]).replace(/,/g, ''));
    if (!v || v > 100000000) return null;
    const sign = m[1] || '';
    const dir = sign === '+' || /收入|退款|转入|收款|到账|报销|工资|红包/.test(s) ? '收入'
      : sign === '-' ? '支出' : '';
    return { v, dir };
  };
  const hasChinese = (s) => /[\u4e00-\u9fa5]{2,}/.test(s);
  const cleanName = (s) => String(s || '')
    .replace(dateRe, ' ')
    .replace(/\d{1,2}:\d{2}(:\d{2})?/g, ' ')
    .replace(/[-+]?\s*(?:¥|￥)?\s*\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?/g, ' ')
    .replace(/支出|收入|消费|交易|订单|付款|收款|成功|失败|关闭|元|余额/g, ' ')
    .replace(/[¥￥|·•]/g, ' ')
    .replace(/[（(][^）)]*[）)]/g, (m) => m) // 保留门店名括号
    .replace(/[,，。:：]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const rows = [];
  const push = (date, name, v, dir) => {
    const n = cleanName(name);
    if (!hasChinese(n) || !v) return;
    rows.push({
      date: date || '',
      counterparty: n.slice(0, 30),
      product: '',
      amount: Number(v).toFixed(2),
      direction: dir || '支出',
      paymentMethod: ''
    });
  };

  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const d = dateOnly(line);
    const inline = line.match(dateRe);
    // 1. 日期行（含同一行说明文字）
    if (d || inline) {
      const date = d || fmtDate(inline);
      const rest = line.replace(dateRe, ' ');
      const m0 = money(rest);
      if (m0) { push(date, cleanName(rest.replace(/([-+])?\s*(?:¥|￥)?\s*\d[\d,]*(\.\d+)?/, ' ')), m0.v, m0.dir); i++; continue; }
      let name = '';
      let hit = -1;
      for (let j = i + 1; j < Math.min(lines.length, i + 7); j++) {
        if (dateOnly(lines[j])) break;
        const mj = money(lines[j]);
        if (mj) { hit = j; push(date, name, mj.v, mj.dir); break; }
        if (!name && hasChinese(lines[j]) && !lines[j].match(/\d+\.\d{1,2}/)) name = lines[j];
      }
      if (hit >= 0) { i = hit + 1; continue; }
      i++;
      continue;
    }
    // 2. 商家行 + 下一行金额（常见于微信/银行 App）
    if (hasChinese(line) && !money(line) && lines[i + 1] && !dateOnly(lines[i + 1])) {
      const m1 = money(lines[i + 1]);
      if (m1) { push('', line, m1.v, m1.dir); i += 2; continue; }
    }
    i++;
  }

  const seen = new Set();
  let out = rows.filter((t) => {
    const k = `${t.date}|${t.amount}|${t.counterparty.slice(0, 4)}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  // 兜底：OCR 按列输出（日期块 / 摘要块 / 金额块），按顺序对齐
  if (!out.length) {
    const dates = lines.map(dateOnly).filter(Boolean);
    const names = lines.filter((s) => hasChinese(s) && !money(s) && !dateOnly(s) && s.length <= 24
      && !/^(日期|摘要|账户|收支方向|全部账户|全部分类|分类|金额|类型|备注|记|流水)/.test(s));
    const vals = lines.map((s) => { const m = money(s); return m ? m.v : 0; }).filter((v) => v > 0);
    const n = Math.min(names.length, vals.length);
    for (let k = 0; k < n; k++) {
      out.push({ date: dates[k] || '', counterparty: names[k].slice(0, 30), product: '', amount: vals[k].toFixed(2), direction: '支出', paymentMethod: '' });
    }
  }
  return out;
}

// ---------- 本机 Windows OCR（离线兜底） ----------
const WIN_OCR_SCRIPT = `[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$ErrorActionPreference = 'Stop'
$path = $args[0]
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.Storage.StorageFile, Windows.Storage, ContentType = WindowsRuntime]
$null = [Windows.Storage.FileAccessMode, Windows.Storage, ContentType = WindowsRuntime]
$null = [Windows.Graphics.Imaging.BitmapDecoder, Windows.Graphics.Imaging, ContentType = WindowsRuntime]
$null = [Windows.Media.Ocr.OcrEngine, Windows.Foundation, ContentType = WindowsRuntime]
$null = [Windows.Globalization.Language, Windows.Globalization, ContentType = WindowsRuntime]
function Await($task, $type) {
  $gen = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
    $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation\`1'
  } | Select-Object -First 1
  $m = $gen.MakeGenericMethod($type)
  $net = $m.Invoke($null, @($task))
  $net.Wait(-1) | Out-Null
  $net.Result
}
$file = Await ([Windows.Storage.StorageFile]::GetFileFromPathAsync($path)) ([Windows.Storage.StorageFile])
$stream = Await ($file.OpenAsync(0)) ([Windows.Storage.Streams.IRandomAccessStream])
$decoder = Await ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($stream)) ([Windows.Graphics.Imaging.BitmapDecoder])
$bitmap = Await ($decoder.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
$engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromLanguage((New-Object Windows.Globalization.Language 'zh-Hans'))
if (-not $engine) { $engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromUserProfileLanguages() }
if (-not $engine) { Write-Output '{"error":"no-engine"}'; exit 2 }
$result = Await ($engine.RecognizeAsync($bitmap)) ([Windows.Media.Ocr.OcrResult])
@{ text = $result.Text } | ConvertTo-Json -Compress
`;

function normalizeOcrText(t) {
  let s = String(t || '');
  s = s.replace(/．/g, '.').replace(/[：]/g, ':').replace(/，/g, ',');
  // OCR 常在汉字之间插空格，压缩掉
  for (let i = 0; i < 3; i++) s = s.replace(/([\u4e00-\u9fa5])\s+([\u4e00-\u9fa5])/g, '$1$2');
  // 日期里的“一”被识别成连字符
  s = s.replace(/(\d)\s*一\s*(?=\d)/g, '$1-');
  s = s.replace(/(20\d{2})\s*[-—]\s*(\d{1,2})\s*[-—]\s*(\d{1,2})/g, '$1-$2-$3');
  s = s.replace(/(\d)\s*[-—]\s*(\d{1,2})\s+(\d{1,2})/g, '$1-$2-$3');
  // 本机 OCR 常把整页压成一行，这里在日期和金额前断行，便于按行配对
  s = s.replace(/(20\d{2}-\d{1,2}-\d{1,2})/g, '\n$1 ');
  s = s.replace(/(?:¥|￥)\s*/g, '\n¥');
  s = s.replace(/[ \t]{2,}/g, ' ');
  return s;
}

function winOcrImage(buf) {
  return new Promise((resolve) => {
    const png = tmpFile('.png');
    const ps1 = tmpFile('.ps1');
    try {
      fs.writeFileSync(png, buf);
      fs.writeFileSync(ps1, WIN_OCR_SCRIPT, 'utf8');
    } catch (e) {
      return resolve({ ok: false, error: '本机 OCR 准备失败' });
    }
    const child = spawn(PS, ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', ps1, png], { windowsHide: true, timeout: 40000 });
    let out = '';
    child.stdout.on('data', (d) => { out += d.toString('utf8'); });
    child.on('error', () => resolve({ ok: false, error: '本机 OCR 启动失败' }));
    child.on('close', (code) => {
      try { fs.unlinkSync(png); } catch (e) { /* 忽略 */ }
      try { fs.unlinkSync(ps1); } catch (e) { /* 忽略 */ }
      if (code !== 0) return resolve({ ok: false, error: '本机 OCR 不可用（系统缺少文字识别组件）' });
      try {
        const j = JSON.parse(out.trim().split('\n').pop());
        if (j.error) return resolve({ ok: false, error: '本机 OCR 不可用（系统缺少中文识别组件）' });
        const text = normalizeOcrText(j.text);
        return resolve(text ? { ok: true, text } : { ok: false, error: '本机 OCR 没识别到文字' });
      } catch (e) {
        return resolve({ ok: false, error: '本机 OCR 结果解析失败' });
      }
    });
  });
}

// 单张图片调用 OCR.Space（免注册演示 Key；用户可在设置里填自己的免费 Key）
async function ocrOne(img, idx, spaceKey) {
  const apiKey = spaceKey || process.env.LEDGERPRO_OCR_KEY || 'helloworld';
  const buf = Buffer.from(String(img.base64 || '').replace(/^data:image\/\w+;base64,/, ''), 'base64');
  if (!buf.length) return { ok: false, error: `第 ${idx + 1} 张图片读取失败` };
  const ext = /png/i.test(img.type || '') ? 'png' : 'jpg';
  const fd = new FormData();
  fd.append('apikey', apiKey);
  fd.append('language', 'chs');
  fd.append('OCREngine', '2');
  fd.append('scale', 'true');
  fd.append('isTable', 'false');
  fd.append('file', new Blob([buf], { type: img.type || 'image/jpeg' }), `bill-${idx + 1}.${ext}`);
  let spaceErr = '';
  try {
    const resp = await fetch('https://api.ocr.space/parse/image', { method: 'POST', body: fd, signal: AbortSignal.timeout(30000) });
    const json = await resp.json().catch(() => ({}));
    if (resp.status === 429 || /Rate limit/i.test(String(json.error || ''))) {
      spaceErr = '额度已满';
    } else if (json.IsErroredOnProcessing) {
      const msg = Array.isArray(json.ErrorMessage) ? json.ErrorMessage.join(' ') : String(json.ErrorMessage || '');
      spaceErr = msg ? `OCR 服务返回：${msg.slice(0, 120)}` : 'OCR 服务处理失败';
    } else {
      const text = (json.ParsedResults || []).map((r) => r.ParsedText || '').join('\n').trim();
      if (text) return { ok: true, text, via: 'ocr.space' };
      spaceErr = `第 ${idx + 1} 张图片没识别出文字`;
    }
  } catch (e) {
    spaceErr = `联网识别失败：${(e && e.message) || '网络不可用'}`;
  }
  // 联网识别不可用时，退回本机 Windows OCR（离线）
  const local = await winOcrImage(buf);
  if (local.ok) return { ok: true, text: local.text, via: 'windows' };
  return { ok: false, error: `${spaceErr}；${local.error}` };
}

async function ocrImages(images, spaceKey) {
  const list = Array.isArray(images) ? images : [];
  if (!list.length) return { ok: false, error: '没有图片' };
  const texts = [];
  const transactions = [];
  const seen = new Set();
  let lastErr = '';
  for (let i = 0; i < list.length && i < 6; i++) {
    const r = await ocrOne(list[i], i, spaceKey);
    if (!r.ok) { lastErr = r.error; continue; }
    texts.push(r.text);
    parseBillText(r.text).forEach((t) => {
      const key = `${t.date}|${t.direction}|${t.amount}|${t.counterparty.slice(0, 6)}`;
      if (seen.has(key)) return;
      seen.add(key);
      transactions.push(t);
    });
  }
  const text = texts.join('\n').trim();
  if (!text) return { ok: false, error: lastErr || '没识别到文字，请上传清晰的账单截图' };
  return { ok: true, text, transactions };
}

module.exports = { transcribeWav, ocrImages, parseBillText };
