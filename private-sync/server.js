/*
 * 智能记账本 · 私有云同步服务（单文件，零依赖）
 * 用法：
 *   node server.js                     # 默认 0.0.0.0:8787，数据存 ./data
 *   PORT=9000 SYNC_TOKEN=mycode node server.js
 *   SYNC_TOKEN 不填则「任何同步码都接受，但各自独立存一份账本」
 * 接口：
 *   GET  /api/health                    探活：{ok,name,records,updatedAt}
 *   GET  /api/ledger                    取账本：{ok,data,updatedAt}
 *   PUT  /api/ledger   body {data:{}}   写账本
 *   请求头：X-Sync-Token: <同步码>
 * 数据保存在 DATA_DIR/<同步码哈希>.json，每次写入前保留 .bak 一份。
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const os = require('os');

const PORT = parseInt(process.env.PORT || '8787', 10);
const HOST = process.env.HOST || '0.0.0.0';
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const FIXED_TOKEN = (process.env.SYNC_TOKEN || '').trim();
const MAX_BODY = 64 * 1024 * 1024;

fs.mkdirSync(DATA_DIR, { recursive: true });

function keyOf(token) {
  const t = String(token || '').trim();
  if (!t) return '';
  return crypto.createHash('sha256').update(t).digest('hex').slice(0, 32);
}

function fileOf(token) {
  const k = keyOf(token);
  if (!k) return null;
  return path.join(DATA_DIR, k + '.json');
}

function readLedger(token) {
  const f = fileOf(token);
  if (!f || !fs.existsSync(f)) return null;
  try {
    const raw = fs.readFileSync(f, 'utf8');
    return JSON.parse(raw);
  } catch (e) {
    return null;
  }
}

function writeLedger(token, data) {
  const f = fileOf(token);
  if (!f) throw new Error('缺少同步码');
  const tmp = f + '.tmp';
  if (fs.existsSync(f)) {
    try { fs.copyFileSync(f, f + '.bak'); } catch (e) {}
  }
  fs.writeFileSync(tmp, JSON.stringify(data), 'utf8');
  fs.renameSync(tmp, f);
}

function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,PUT,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Sync-Token');
  res.setHeader('Access-Control-Max-Age', '86400');
}

function send(res, code, obj) {
  const body = Buffer.from(JSON.stringify(obj), 'utf8');
  cors(res);
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': body.length });
  res.end(body);
}

function tokenOf(req) {
  const h = req.headers['x-sync-token'];
  if (h) return String(h).trim();
  const u = new URL(req.url, 'http://x');
  return String(u.searchParams.get('token') || '').trim();
}

function authOk(token) {
  if (!FIXED_TOKEN) return !!token;
  return token === FIXED_TOKEN;
}

const server = http.createServer((req, res) => {
  cors(res);
  if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return; }

  const u = new URL(req.url, 'http://x');
  const p = u.pathname.replace(/\/+$/, '') || '/';
  const token = tokenOf(req);

  if (p === '/' || p === '/index.html') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end('<meta charset="utf-8"><h3>智能记账本 · 私有云同步服务</h3><p>运行正常。请在记账本「私有云同步」里填写本机地址和同步码。</p>');
    return;
  }

  if (p === '/api/health') {
    if (!authOk(token)) return send(res, 401, { ok: false, error: '同步码不正确' });
    const data = readLedger(token);
    return send(res, 200, {
      ok: true,
      name: 'smart-ledger-sync',
      records: data && Array.isArray(data.transactions) ? data.transactions.length : 0,
      updatedAt: (data && data.updatedAt) || null,
      host: os.hostname()
    });
  }

  if (p === '/api/ledger') {
    if (!authOk(token)) return send(res, 401, { ok: false, error: '同步码不正确' });
    if (req.method === 'GET') {
      const data = readLedger(token);
      return send(res, 200, { ok: true, data: data, updatedAt: (data && data.updatedAt) || null });
    }
    if (req.method === 'PUT' || req.method === 'POST') {
      let size = 0;
      const chunks = [];
      req.on('data', (c) => {
        size += c.length;
        if (size > MAX_BODY) { req.destroy(); return; }
        chunks.push(c);
      });
      req.on('end', () => {
        try {
          const body = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
          const data = body && body.data ? body.data : body;
          if (!data || typeof data !== 'object') throw new Error('数据格式不对');
          writeLedger(token, data);
          send(res, 200, { ok: true, savedAt: new Date().toISOString() });
        } catch (e) {
          send(res, 400, { ok: false, error: String(e.message || e) });
        }
      });
      return;
    }
    return send(res, 405, { ok: false, error: 'method not allowed' });
  }

  send(res, 404, { ok: false, error: 'not found' });
});

server.listen(PORT, HOST, () => {
  console.log('智能记账本 私有云同步服务已启动');
  console.log('  监听：http://' + HOST + ':' + PORT);
  console.log('  数据目录：' + DATA_DIR);
  console.log('  同步码：' + (FIXED_TOKEN ? '已固定为环境变量 SYNC_TOKEN' : '未固定（每个同步码各自独立存一份）'));
});
