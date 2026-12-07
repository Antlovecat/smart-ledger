// 通用 HTTP 透传（坚果云 WebDAV 备份用）
// 渲染进程的 fetch 受同源策略限制，WebDAV 的自定义方法 / Basic 认证只能放主进程发。
// 只做透传：不落盘、不缓存，返回状态码、响应头与文本。
const http = require('http');
const https = require('https');

function httpRequest(opts) {
  return new Promise((resolve) => {
    let target;
    try {
      target = new URL(String((opts && opts.url) || ''));
    } catch (e) {
      resolve({ ok: false, error: '地址格式不正确' });
      return;
    }
    if (target.protocol !== 'http:' && target.protocol !== 'https:') {
      resolve({ ok: false, error: '仅支持 http / https 地址' });
      return;
    }
    const method = String(opts.method || 'GET').toUpperCase();
    const headers = Object.assign({ 'User-Agent': 'SmartLedger/WebDAV' }, opts.headers || {});
    const body = opts.body == null ? null : Buffer.from(String(opts.body), 'utf8');
    if (body) headers['Content-Length'] = body.length;
    const lib = target.protocol === 'https:' ? https : http;
    const req = lib.request(
      {
        protocol: target.protocol,
        hostname: target.hostname,
        port: target.port || undefined,
        path: target.pathname + target.search,
        method,
        headers,
        timeout: Math.max(3000, Math.min(60000, Number(opts.timeout) || 15000))
      },
      (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => {
          resolve({
            ok: true,
            status: res.statusCode || 0,
            headers: res.headers || {},
            body: Buffer.concat(chunks).toString('utf8')
          });
        });
      }
    );
    req.on('timeout', () => req.destroy(new Error('请求超时')));
    req.on('error', (err) => resolve({ ok: false, error: String(err && err.message ? err.message : err) }));
    if (body) req.write(body);
    req.end();
  });
}

module.exports = { httpRequest };
