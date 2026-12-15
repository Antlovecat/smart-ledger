// 局域网同步服务：手机通过同一 WiFi 访问桌面端内置的轻量网页，实现记账同步
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json'
};

function lanAddresses() {
  const out = [];
  const nets = os.networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const ni of nets[name] || []) {
      if (ni.family === 'IPv4' && !ni.internal) out.push({ iface: name, address: ni.address });
    }
  }
  // 优先常见家用网段
  out.sort((a, b) => {
    const score = (ip) => (ip.startsWith('192.168.') ? 0 : ip.startsWith('10.') ? 1 : 2);
    return score(a.address) - score(b.address);
  });
  return out;
}

function createLanSync({ webDir, storePath, log, updateDir }) {
  let store = { data: '', updatedAt: 0, pending: [], token: '', phoneData: '', phoneAt: 0 };
  let server = null;
  let port = 0;
  let token = '';

  function load() {
    try {
      if (fs.existsSync(storePath)) {
        const s = JSON.parse(fs.readFileSync(storePath, 'utf8'));
        if (s && typeof s === 'object') {
          store.data = typeof s.data === 'string' ? s.data : '';
          store.updatedAt = s.updatedAt || 0;
          store.pending = Array.isArray(s.pending) ? s.pending : [];
          store.token = typeof s.token === 'string' ? s.token : '';
          store.phoneData = typeof s.phoneData === 'string' ? s.phoneData : '';
          store.phoneAt = s.phoneAt || 0;
        }
      }
    } catch (e) {
      log('WARN', `读取局域网同步数据失败: ${e && e.message ? e.message : e}`);
    }
  }

  function save() {
    try {
      fs.writeFileSync(storePath, JSON.stringify(store), 'utf8');
    } catch (e) {
      log('ERROR', `写局域网同步数据失败: ${e && e.message ? e.message : e}`);
    }
  }

  load();

  // 同步码固定下来，手机浏览器收藏的地址长期有效
  token = store.token || String(Math.floor(100000 + Math.random() * 900000));
  if (store.token !== token) {
    store.token = token;
    save();
  }

  const json = (res, code, obj) => {
    const body = JSON.stringify(obj);
    res.writeHead(code, {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'content-type',
      'Cache-Control': 'no-store'
    });
    res.end(body);
  };

  const readBody = (req, cb) => {
    let buf = '';
    req.on('data', (c) => {
      buf += c;
      if (buf.length > 20 * 1024 * 1024) req.destroy();
    });
    req.on('end', () => {
      try {
        cb(buf ? JSON.parse(buf) : {});
      } catch (e) {
        cb(null);
      }
    });
  };

  function serveStatic(req, res, urlPath) {
    let rel = urlPath;
    if (rel === '/' || rel === '/sync' || rel === '/sync/') rel = '/lan/index.html';
    const filePath = path.join(webDir, path.normalize(rel).replace(/^(\.\.[/\\])+/, ''));
    if (!filePath.startsWith(webDir)) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }
    fs.readFile(filePath, (err, data) => {
      if (err) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Not Found');
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, {
        'Content-Type': MIME[ext] || 'application/octet-stream',
        'Cache-Control': 'no-store'
      });
      res.end(data);
    });
  }

  // 手机端应用内更新：把本机缓存的 APK 直接通过局域网发出去（比公网快且不受网络环境影响）
  function latestApk() {
    if (!updateDir) return null;
    try {
      if (!fs.existsSync(updateDir)) return null;
      const files = fs.readdirSync(updateDir)
        .filter((n) => /\.apk$/i.test(n))
        .map((n) => {
          const full = path.join(updateDir, n);
          let st = null;
          try { st = fs.statSync(full); } catch (e) { return null; }
          return st && st.isFile() ? { name: n, full, size: st.size, mtime: st.mtimeMs } : null;
        })
        .filter(Boolean)
        .sort((a, b) => b.mtime - a.mtime);
      return files.length ? files[0] : null;
    } catch (e) {
      return null;
    }
  }

  function serveUpdate(req, res, urlPath) {
    const apk = latestApk();
    if (!apk) {
      res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: false, error: '电脑上还没有更新包' }));
      return;
    }
    if (urlPath === '/update.json') {
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        'Access-Control-Allow-Origin': '*'
      });
      res.end(JSON.stringify({ ok: true, file: apk.name, size: apk.size, mtime: apk.mtime }));
      return;
    }
    if (req.method === 'HEAD') {
      res.writeHead(200, {
        'Content-Type': 'application/vnd.android.package-archive',
        'Content-Length': apk.size,
        'Access-Control-Allow-Origin': '*'
      });
      res.end();
      return;
    }
    res.writeHead(200, {
      'Content-Type': 'application/vnd.android.package-archive',
      'Content-Length': apk.size,
      'Content-Disposition': 'attachment; filename="SmartLedger-latest.apk"',
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'no-store'
    });
    const stream = fs.createReadStream(apk.full);
    stream.on('error', () => { try { res.destroy(); } catch (e) { /* 忽略 */ } });
    stream.pipe(res);
    log('INFO', `手机端下载更新包 ${apk.name}（${Math.round(apk.size / 1024 / 1024)} MB）`);
  }

  function handler(req, res) {
    let urlPath = '/';
    let query = {};
    try {
      const u = new URL(req.url, 'http://127.0.0.1');
      urlPath = decodeURIComponent(u.pathname);
      query = Object.fromEntries(u.searchParams);
    } catch (e) {
      res.writeHead(400);
      res.end('Bad Request');
      return;
    }

    if (req.method === 'OPTIONS') {
      res.writeHead(204, {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'content-type',
        'Access-Control-Allow-Methods': 'GET,POST,OPTIONS'
      });
      res.end();
      return;
    }

    if (urlPath === '/update.apk' || urlPath === '/update.json') {
      serveUpdate(req, res, urlPath);
      return;
    }

    if (!urlPath.startsWith('/api/')) {
      serveStatic(req, res, urlPath);
      return;
    }

    if (query.t !== token) {
      json(res, 401, { ok: false, error: '同步码无效，请用电脑上显示的二维码重新打开' });
      return;
    }

    if (urlPath === '/api/state' && req.method === 'GET') {
      json(res, 200, { ok: true, updatedAt: store.updatedAt, data: store.data, pendingCount: store.pending.length });
      return;
    }

    if (urlPath === '/api/records' && req.method === 'POST') {
      readBody(req, (body) => {
        if (!body || !Array.isArray(body.records)) {
          json(res, 400, { ok: false, error: '参数错误' });
          return;
        }
        const ids = new Set(store.pending.map((r) => r.id));
        let added = 0;
        for (const r of body.records) {
          if (!r || !r.id || ids.has(r.id)) continue;
          store.pending.push(r);
          ids.add(r.id);
          added++;
        }
        store.updatedAt = Date.now();
        save();
        log('INFO', `手机端提交 ${added} 笔记录，待同步 ${store.pending.length} 笔`);
        json(res, 200, { ok: true, added, pendingCount: store.pending.length });
      });
      return;
    }

    // 手机把整本账本传上来：电脑误删后可以「以手机为准」把整本覆盖回去
    if (urlPath === '/api/phone-data' && req.method === 'POST') {
      readBody(req, (body) => {
        const raw = body && (typeof body.data === 'string' ? body.data : null);
        if (!raw || raw.length < 2) {
          json(res, 400, { ok: false, error: '参数错误' });
          return;
        }
        store.phoneData = raw;
        store.phoneAt = Date.now();
        save();
        json(res, 200, { ok: true, at: store.phoneAt });
      });
      return;
    }

    if (urlPath === '/api/phone-data' && req.method === 'GET') {
      json(res, 200, { ok: true, at: store.phoneAt, data: store.phoneData });
      return;
    }

    if (urlPath === '/api/pending' && req.method === 'GET') {
      json(res, 200, { ok: true, records: store.pending });
      return;
    }

    if (urlPath === '/api/ack' && req.method === 'POST') {
      readBody(req, (body) => {
        const ids = new Set((body && body.ids) || []);
        store.pending = store.pending.filter((r) => !ids.has(r.id));
        save();
        json(res, 200, { ok: true, pendingCount: store.pending.length });
      });
      return;
    }

    json(res, 404, { ok: false, error: 'not found' });
  }

  function listen(preferred) {
    return new Promise((resolve) => {
      const tryPort = (p) => {
        server = http.createServer(handler);
        server.once('error', (e) => {
          if (e && e.code === 'EADDRINUSE' && p < 8960) {
            tryPort(p + 1);
          } else {
            log('ERROR', `局域网同步服务启动失败: ${e && e.message ? e.message : e}`);
            resolve({ ok: false, error: e && e.message });
          }
        });
        server.listen(p, '0.0.0.0', () => {
          port = p;
          log('INFO', `局域网同步服务已启动 0.0.0.0:${p}`);
          resolve({ ok: true, port });
        });
      };
      tryPort(preferred || 8899);
    });
  }

  function info() {
    const addrs = lanAddresses();
    const ip = addrs.length ? addrs[0].address : '127.0.0.1';
    return {
      ok: !!port,
      ip,
      port,
      token,
      interfaces: addrs,
      url: `http://${ip}:${port}/?t=${token}`,
      shortUrl: `${ip}:${port}`
    };
  }

  function seed(dataString) {
    if (typeof dataString !== 'string' || !dataString.length) return false;
    store.data = dataString;
    store.updatedAt = Date.now();
    save();
    return true;
  }

  function pull() {
    return store.pending;
  }

  function ack(ids) {
    const s = new Set(ids || []);
    store.pending = store.pending.filter((r) => !s.has(r.id));
    save();
    return store.pending.length;
  }

  function phone() {
    return { data: store.phoneData, at: store.phoneAt };
  }

  function seedPhone(dataString) {
    if (typeof dataString !== 'string') return false;
    store.phoneData = dataString;
    store.phoneAt = Date.now();
    save();
    return true;
  }

  function close() {
    if (server) {
      try { server.close(); } catch (e) { /* 忽略 */ }
      server = null;
    }
  }

  return { listen, info, seed, pull, ack, phone, seedPhone, close, getPort: () => port };
}

module.exports = { createLanSync, lanAddresses };
