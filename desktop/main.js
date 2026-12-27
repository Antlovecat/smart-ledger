const { app, BrowserWindow, Menu, shell, ipcMain, session, dialog } = require('electron');
const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const { createLanSync } = require('./lan-sync');
const aiLocal = require('./ai-local');
const { createUpdater } = require('./updater');
// 网络模块可选加载：万一打包漏了文件，也只影响坚果云备份，不能让整个程序起不来
let httpRequest = null;
try { httpRequest = require('./net-http').httpRequest; } catch (e) { /* 忽略 */ }

// 静态资源目录（打包后位于 app 内）
const WEB_DIR = path.join(__dirname, 'web');

let mainWindow = null;
let logDir = null;
let server = null;
let lanSync = null;

// ===== 本地存储快照兜底 =====
// 业务数据写入 localStorage 后，Chromium 退出时偶发未及时 flush 到 leveldb，
// 导致关闭软件后记录丢失。这里在主进程维护一份 JSON 快照：定时与退出前落盘，
// 启动时由 preload 补回 localStorage。
let snapshotPath = null;
let snapshotCache = {};
let finalizing = false;

function loadSnapshot() {
  try {
    if (!snapshotPath || !fs.existsSync(snapshotPath)) return {};
    const parsed = JSON.parse(fs.readFileSync(snapshotPath, 'utf8'));
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (e) {
    writeLog('WARN', `读取存储快照失败: ${e && e.message ? e.message : e}`);
    return {};
  }
}

function saveSnapshot(snap) {
  try {
    if (!snapshotPath || !snap || typeof snap !== 'object') return;
    snapshotCache = snap;
    fs.writeFileSync(snapshotPath, JSON.stringify(snap), { encoding: 'utf8' });
  } catch (e) {
    writeLog('ERROR', `写存储快照失败: ${e && e.stack ? e.stack : e}`);
  }
}

function collectSnapshot() {
  return new Promise((resolve) => {
    if (!mainWindow || mainWindow.isDestroyed()) return resolve();
    mainWindow.webContents
      .executeJavaScript(
        'try{window.__lpSyncAccountVisibility&&window.__lpSyncAccountVisibility()}catch(e){}; window.appNative && window.appNative.getStorageSnapshot ? window.appNative.getStorageSnapshot() : {}',
        true
      )
      .then((snap) => {
        if (snap && typeof snap === 'object') saveSnapshot(snap);
        resolve();
      })
      .catch(() => resolve());
  });
}

ipcMain.on('storage:get-snapshot', (event) => {
  event.returnValue = snapshotCache;
});

ipcMain.on('app:version', (event) => {
  event.returnValue = app.getVersion();
});

// ===== 增强功能桥接：指数历史行情 =====
const INDEX_MAP = {
  sse: { secid: '1.000001', name: '上证指数' },
  spx: { secid: '100.SPX', name: '标普500' },
  ndx: { secid: '100.NDX', name: '纳斯达克100' }
};
const indexCache = new Map();

function httpsGetJson(target) {
  return new Promise((resolve, reject) => {
    const req = https.get(
      target,
      {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36',
          Referer: 'https://quote.eastmoney.com/'
        },
        timeout: 12000
      },
      (res) => {
        let buf = '';
        res.setEncoding('utf8');
        res.on('data', (c) => (buf += c));
        res.on('end', () => {
          try {
            resolve(JSON.parse(buf));
          } catch (e) {
            reject(e);
          }
        });
      }
    );
    req.on('timeout', () => req.destroy(new Error('timeout')));
    req.on('error', reject);
  });
}

async function fetchIndexHistory(key) {
  const meta = INDEX_MAP[key] || INDEX_MAP.sse;
  const cached = indexCache.get(meta.secid);
  if (cached && Date.now() - cached.at < 30 * 60 * 1000) return cached.payload;

  const url =
    'https://push2his.eastmoney.com/api/qt/stock/kline/get?secid=' +
    meta.secid +
    '&fields1=f1,f2,f3&fields2=f51,f52,f53&klt=101&fqt=1&beg=20240101&end=20500101&lmt=800';
  const r = await httpsGetJson(url);
  const klines = (r && r.data && r.data.klines) || [];
  const points = klines
    .map((line) => {
      const parts = String(line).split(',');
      return { date: parts[0], close: Number(parts[2]) };
    })
    .filter((p) => p.date && Number.isFinite(p.close));
  const payload = { ok: true, key, name: (r && r.data && r.data.name) || meta.name, points, at: Date.now() };
  indexCache.set(meta.secid, { at: Date.now(), payload });
  return payload;
}

ipcMain.handle('pro:index-history', async (event, key) => {
  try {
    return await fetchIndexHistory(key);
  } catch (e) {
    writeLog('WARN', `指数行情获取失败 ${key}: ${e && e.message ? e.message : e}`);
    const cached = indexCache.get((INDEX_MAP[key] || INDEX_MAP.sse).secid);
    if (cached) return Object.assign({}, cached.payload, { stale: true });
    return { ok: false, error: e && e.message ? e.message : '网络不可用' };
  }
});

// 基金历史净值（用于投资总额曲线回溯估算）
const fundCache = new Map();

function httpGetText(target, referer) {
  return new Promise((resolve, reject) => {
    const req = https.get(
      target,
      {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36',
          Referer: referer || 'https://fund.eastmoney.com/'
        },
        timeout: 15000
      },
      (res) => {
        let buf = '';
        res.setEncoding('utf8');
        res.on('data', (c) => (buf += c));
        res.on('end', () => resolve(buf));
      }
    );
    req.on('timeout', () => req.destroy(new Error('timeout')));
    req.on('error', reject);
  });
}

// 股票/ETF 行情：新浪财经，按 GB18030 解码，避免中文股票名乱码
const stockCache = new Map();

function httpGetBuffer(target, referer) {
  return new Promise((resolve, reject) => {
    const req = https.get(
      target,
      {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36',
          Referer: referer || 'https://finance.sina.com.cn'
        },
        timeout: 15000
      },
      (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => resolve(Buffer.concat(chunks)));
      }
    );
    req.on('timeout', () => req.destroy(new Error('timeout')));
    req.on('error', reject);
  });
}

function normalizeStockCode(code) {
  let c = String(code || '').trim().toLowerCase().replace(/\s/g, '');
  if (/^\d{6}$/.test(c)) {
    if (/^[569]/.test(c)) c = 'sh' + c;
    else if (/^[03]/.test(c)) c = 'sz' + c;
    else if (/^[48]/.test(c)) c = 'bj' + c;
    else c = 'sh' + c;
  }
  return c;
}

async function fetchStockQuote(code) {
  const c = normalizeStockCode(code);
  if (!/^(sh|sz|bj)\d{6}$/.test(c)) throw new Error('股票代码无效');
  const cached = stockCache.get(c);
  if (cached && Date.now() - cached.at < 30 * 1000) return cached.payload;
  const buf = await httpGetBuffer('https://hq.sinajs.cn/list=' + c, 'https://finance.sina.com.cn');
  const text = new TextDecoder('gb18030').decode(buf);
  const m = text.match(/hq_str_([a-z0-9]+)="([^"]*)"/i);
  if (!m) throw new Error('未获取到股票报价');
  const f = m[2].split(',');
  const price = Number(f[3]);
  const prev = Number(f[2]);
  if (!(price > 0)) throw new Error('股票报价无效');
  const date = f[30] || '';
  const time = f[31] || '';
  const payload = {
    ok: true,
    code: c,
    name: f[0] || c,
    price,
    prev: prev > 0 ? prev : null,
    changePct: prev > 0 ? ((price - prev) / prev) * 100 : null,
    date,
    time,
    text: '最新股价 ' + price + (date ? ' ' + date : ''),
    at: Date.now()
  };
  stockCache.set(c, { at: Date.now(), payload });
  return payload;
}

ipcMain.handle('pro:stock-quote', async (event, code) => {
  try {
    return await fetchStockQuote(code);
  } catch (e) {
    writeLog('WARN', `股票行情获取失败 ${code}: ${e && e.message ? e.message : e}`);
    const cached = stockCache.get(normalizeStockCode(code));
    if (cached) return Object.assign({}, cached.payload, { stale: true });
    return { ok: false, error: e && e.message ? e.message : '网络不可用' };
  }
});

// 期货/贵金属历史走势：新浪日 K，聚合成一条“综合指数”，只表达大体趋势
const altHistoryCache = new Map();
const FUTURE_HISTORY_SYMBOLS = ['AU0', 'AG0', 'RB0', 'SC0', 'CU0', 'M0', 'IF0'];
const METAL_HISTORY_SYMBOLS = ['XAU', 'XAG', 'XPT'];

async function fetchSinaDaily(symbol, global) {
  const url = global
    ? 'https://stock.finance.sina.com.cn/futures/api/jsonp.php/var%20_' +
      symbol +
      '=/GlobalFuturesService.getGlobalFuturesDailyKLine?symbol=' +
      symbol
    : 'https://stock.finance.sina.com.cn/futures/api/jsonp.php/var%20_' +
      symbol +
      '=/InnerFuturesNewService.getDailyKLine?symbol=' +
      symbol;
  const text = await httpGetText(url, 'https://finance.sina.com.cn');
  const m = text.match(/=\s*\(\s*(\[[\s\S]*?\])\s*\)/);
  if (!m) return [];
  const arr = JSON.parse(m[1]);
  return arr
    .map((x) => ({
      date: x.d || x.date,
      close: Number(x.c || x.close)
    }))
    .filter((p) => p.date && Number.isFinite(p.close) && p.close > 0);
}

function compositeDaily(seriesList) {
  const valid = seriesList.filter((s) => s && s.length >= 2);
  if (!valid.length) return [];
  const starts = valid.map((s) => s[0].date);
  const start = starts.sort().slice(-1)[0];
  const bases = valid.map((s) => {
    const first = s.find((p) => p.date >= start);
    return first ? first.close : null;
  });
  const allDates = Array.from(new Set(valid.flatMap((s) => s.filter((p) => p.date >= start).map((p) => p.date)))).sort();
  return allDates
    .map((date) => {
      const vals = [];
      valid.forEach((s, i) => {
        if (!bases[i]) return;
        let last = null;
        for (const p of s) {
          if (p.date <= date) last = p;
          else break;
        }
        if (last) vals.push((last.close / bases[i]) * 100);
      });
      if (!vals.length) return null;
      return { date, close: vals.reduce((a, b) => a + b, 0) / vals.length };
    })
    .filter(Boolean);
}

async function fetchAltHistory(key) {
  const cacheKey = key === 'metal' ? 'metal' : 'future';
  const cached = altHistoryCache.get(cacheKey);
  if (cached && Date.now() - cached.at < 6 * 60 * 60 * 1000) return cached.payload;
  const symbols = cacheKey === 'metal' ? METAL_HISTORY_SYMBOLS : FUTURE_HISTORY_SYMBOLS;
  const global = cacheKey === 'metal';
  const series = [];
  for (const s of symbols) {
    try {
      series.push(await fetchSinaDaily(s, global));
    } catch (e) {
      writeLog('WARN', `历史行情获取失败 ${s}: ${e && e.message ? e.message : e}`);
    }
  }
  const points = compositeDaily(series);
  if (!points.length) throw new Error('未获取到历史走势');
  const payload = {
    ok: true,
    key: cacheKey,
    name: cacheKey === 'metal' ? '贵金属综合' : '期货综合',
    points: points.slice(-800),
    at: Date.now()
  };
  altHistoryCache.set(cacheKey, { at: Date.now(), payload });
  return payload;
}

ipcMain.handle('pro:alt-history', async (event, key) => {
  try {
    return await fetchAltHistory(key);
  } catch (e) {
    writeLog('WARN', `综合历史行情获取失败 ${key}: ${e && e.message ? e.message : e}`);
    const cached = altHistoryCache.get(key === 'metal' ? 'metal' : 'future');
    if (cached) return Object.assign({}, cached.payload, { stale: true });
    return { ok: false, error: e && e.message ? e.message : '网络不可用' };
  }
});


// ===== 贵金属行情（新浪财经：伦敦金/银、纽约铂金 + 国内 T+D）=====
const metalCache = new Map();

function parseSinaQuotes(text) {
  const out = {};
  String(text || '')
    .split(';')
    .forEach((seg) => {
      const m = seg.match(/hq_str_([A-Za-z0-9_]+)="([^"]*)"/);
      if (!m) return;
      out[m[1]] = m[2] ? m[2].split(',') : [];
    });
  return out;
}

function quoteObj(f, prevIdx) {
  if (!f || f.length < 3) return null;
  const price = Number(f[0]);
  let prev = Number(f[prevIdx]);
  if (!(prev > 0)) prev = Number(f[7]);
  if (!(prev > 0)) prev = Number(f[1]);
  if (!Number.isFinite(price) || price <= 0) return null;
  const changePct = Number.isFinite(prev) && prev > 0 ? ((price - prev) / prev) * 100 : null;
  return { price, prev: Number.isFinite(prev) ? prev : 0, changePct };
}

async function fetchMetals() {
  const cached = metalCache.get('all');
  if (cached && Date.now() - cached.at < 30 * 1000) return cached.payload;
  const url = 'https://hq.sinajs.cn/list=hf_XAU,hf_XAG,hf_XPT,gds_AUTD,gds_AGTD,fx_susdcny';
  const text = await httpGetText(url, 'https://finance.sina.com.cn');
  const q = parseSinaQuotes(text);
  const intlGold = quoteObj(q.hf_XAU, 1);
  const intlSilver = quoteObj(q.hf_XAG, 1);
  const intlPlatinum = quoteObj(q.hf_XPT, 1);
  const cnyGold = quoteObj(q.gds_AUTD, 8);
  const cnySilver = quoteObj(q.gds_AGTD, 8);
  const items = [
    {
      key: 'gold',
      name: '黄金',
      intl: intlGold
        ? Object.assign({ name: '伦敦金（现货）', unit: '美元/盎司' }, intlGold)
        : null,
      cny: cnyGold
        ? Object.assign({ name: '黄金 T+D', unit: '元/克' }, cnyGold)
        : null
    },
    {
      key: 'silver',
      name: '白银',
      intl: intlSilver
        ? Object.assign({ name: '伦敦银（现货）', unit: '美元/盎司' }, intlSilver)
        : null,
      cny: cnySilver
        ? Object.assign({ name: '白银 T+D', unit: '元/千克' }, cnySilver)
        : null
    },
    {
      key: 'platinum',
      name: '铂金',
      intl: intlPlatinum
        ? Object.assign({ name: '纽约铂金', unit: '美元/盎司' }, intlPlatinum)
        : null,
      cny: null
    }
  ];
  if (!intlGold && !intlSilver && !intlPlatinum) throw new Error('未获取到贵金属报价');
  const usdCny = Number(q.fx_susdcny && q.fx_susdcny[1]);
  const payload = { ok: true, at: Date.now(), source: '新浪财经', usdCny: usdCny > 0 ? usdCny : null, items };
  metalCache.set('all', { at: Date.now(), payload });
  return payload;
}

// ===== 期货持仓行情（新浪主连）=====
const FUTURES = [
  { key: 'AU', name: '沪金主连', code: 'nf_AU0', unit: '元/克', mult: 1000 },
  { key: 'AG', name: '沪银主连', code: 'nf_AG0', unit: '元/千克', mult: 15 },
  { key: 'RB', name: '螺纹钢主连', code: 'nf_RB0', unit: '元/吨', mult: 10 },
  { key: 'SC', name: '原油主连', code: 'nf_SC0', unit: '元/桶', mult: 1000 },
  { key: 'CU', name: '沪铜主连', code: 'nf_CU0', unit: '元/吨', mult: 5 },
  { key: 'M', name: '豆粕主连', code: 'nf_M0', unit: '元/吨', mult: 10 },
  { key: 'IF', name: '沪深300主连', code: 'nf_IF0', unit: '点', mult: 300 }
];
const futuresCache = new Map();

async function fetchFutures() {
  const cached = futuresCache.get('all');
  if (cached && Date.now() - cached.at < 30 * 1000) return cached.payload;
  const url = 'https://hq.sinajs.cn/list=' + FUTURES.map((f) => f.code).join(',');
  const text = await httpGetText(url, 'https://finance.sina.com.cn');
  const q = parseSinaQuotes(text);
  const items = FUTURES.map((f) => {
    const a = q[f.code] || [];
    const price = Number(a[8]);
    const prev = Number(a[10]);
    if (!(price > 0)) return null;
    return {
      key: f.key,
      name: f.name,
      unit: f.unit,
      mult: f.mult,
      price,
      prev: prev > 0 ? prev : null,
      changePct: prev > 0 ? ((price - prev) / prev) * 100 : null
    };
  }).filter(Boolean);
  if (!items.length) throw new Error('未获取到期货行情');
  const payload = { ok: true, at: Date.now(), source: '新浪财经', items };
  futuresCache.set('all', { at: Date.now(), payload });
  return payload;
}

ipcMain.handle('pro:futures', async () => {
  try {
    return await fetchFutures();
  } catch (e) {
    writeLog('WARN', `期货行情获取失败: ${e && e.message ? e.message : e}`);
    const cached = futuresCache.get('all');
    if (cached) return Object.assign({}, cached.payload, { stale: true });
    return { ok: false, error: e && e.message ? e.message : '网络不可用' };
  }
});

ipcMain.handle('pro:metals', async () => {
  try {
    return await fetchMetals();
  } catch (e) {
    writeLog('WARN', `贵金属行情获取失败: ${e && e.message ? e.message : e}`);
    const cached = metalCache.get('all');
    if (cached) return Object.assign({}, cached.payload, { stale: true });
    return { ok: false, error: e && e.message ? e.message : '网络不可用' };
  }
});

ipcMain.handle('pro:fund-nav', async (event, code) => {
  const c = String(code || '').trim();
  if (!/^\d{6}$/.test(c)) return { ok: false, error: '基金代码无效' };
  const cached = fundCache.get(c);
  if (cached && Date.now() - cached.at < 6 * 60 * 60 * 1000) return cached.payload;
  try {
    const text = await httpGetText(`https://fund.eastmoney.com/pingzhongdata/${c}.js`);
    const m = text.match(/Data_netWorthTrend\s*=\s*(\[[\s\S]*?\])\s*;/);
    if (!m) return { ok: false, error: '未获取到净值数据' };
    const arr = JSON.parse(m[1]);
    const points = arr
      .map((x) => {
        const date = new Date(Number(x.x));
        return {
          date:
            date.getFullYear() +
            '-' +
            String(date.getMonth() + 1).padStart(2, '0') +
            '-' +
            String(date.getDate()).padStart(2, '0'),
          nav: Number(x.y)
        };
      })
      .filter((p) => p.date && Number.isFinite(p.nav));
    const payload = { ok: true, code: c, points };
    fundCache.set(c, { at: Date.now(), payload });
    return payload;
  } catch (e) {
    writeLog('WARN', `基金净值获取失败 ${c}: ${e && e.message ? e.message : e}`);
    if (cached) return Object.assign({}, cached.payload, { stale: true });
    return { ok: false, error: e && e.message ? e.message : '网络不可用' };
  }
});

// ===== 个股 / 期货 / 贵金属 历史走势（投资页多标的曲线）=====
const assetHistCache = new Map();

async function fetchStockHistory(symbol) {
  const sym = String(symbol || '').trim().toLowerCase();
  if (!/^(sh|sz|bj)\d{6}$/.test(sym)) return { ok: false, error: '股票代码无效' };
  const text = await httpGetText(
    `https://money.finance.sina.com.cn/quotes_service/api/json_v2.php/CN_MarketData.getKLineData?symbol=${sym}&scale=240&ma=no&datalen=300`,
    'https://finance.sina.com.cn'
  );
  const arr = JSON.parse(text);
  const points = (Array.isArray(arr) ? arr : [])
    .map((x) => ({ date: x.day, close: Number(x.close) }))
    .filter((p) => p.date && Number.isFinite(p.close) && p.close > 0);
  return { ok: points.length > 0, symbol: sym, points, error: points.length ? undefined : '未获取到日线数据' };
}

async function fetchAssetHistory(kind, symbol) {
  const key = kind + ':' + symbol;
  const cached = assetHistCache.get(key);
  if (cached && Date.now() - cached.at < 30 * 60 * 1000) return cached.payload;
  let payload;
  if (kind === 'stock') {
    payload = await fetchStockHistory(symbol);
  } else if (kind === 'index') {
    // 指数兜底：东方财富不可用时用新浪日线
    const sym = String(symbol || '').trim().toLowerCase();
    let text;
    let points = [];
    if (sym === 'spx') {
      text = await httpGetText(
        'https://stock.finance.sina.com.cn/usstock/api/jsonp_v2.php/var%20_SPX=/US_MinKService.getDailyK?symbol=.INX',
        'https://finance.sina.com.cn'
      );
      const m = text.match(/\(\s*(\[[\s\S]*?\])\s*\)/);
      if (m) {
        points = JSON.parse(m[1])
          .map((x) => ({ date: x.d, close: Number(x.c || x.close) }))
          .filter((p) => p.date && Number.isFinite(p.close) && p.close > 0);
      }
    } else {
      text = await httpGetText(
        'https://money.finance.sina.com.cn/quotes_service/api/json_v2.php/CN_MarketData.getKLineData?symbol=sh000001&scale=240&ma=no&datalen=500',
        'https://finance.sina.com.cn'
      );
      const arr = JSON.parse(text);
      points = (Array.isArray(arr) ? arr : [])
        .map((x) => ({ date: x.day, close: Number(x.close) }))
        .filter((p) => p.date && Number.isFinite(p.close) && p.close > 0);
    }
    payload = { ok: points.length > 0, symbol: sym, points, error: points.length ? undefined : '未获取到指数日线' };
  } else if (kind === 'futures' || kind === 'metal') {
    const sym = String(symbol || '').trim().toUpperCase();
    if (!/^[A-Z]{1,3}\d{0,4}$/.test(sym)) return { ok: false, error: '合约代码无效' };
    const daily = await fetchSinaDaily(sym, kind === 'metal');
    const points = daily.slice(-800).map((p) => ({ date: p.date, close: p.close }));
    payload = { ok: points.length > 0, symbol: sym, points, error: points.length ? undefined : '未获取到日线数据' };
  } else {
    return { ok: false, error: '不支持的行情类型' };
  }
  if (payload.ok) assetHistCache.set(key, { at: Date.now(), payload });
  return payload;
}

ipcMain.handle('pro:asset-history', async (event, kind, symbol) => {
  try {
    return await fetchAssetHistory(kind, symbol);
  } catch (e) {
    writeLog('WARN', `历史行情获取失败 ${kind}:${symbol}: ${e && e.message ? e.message : e}`);
    const cached = assetHistCache.get(kind + ':' + symbol);
    if (cached) return Object.assign({}, cached.payload, { stale: true });
    return { ok: false, error: e && e.message ? e.message : '网络不可用' };
  }
});

// ===== 局域网同步桥接 =====
ipcMain.handle('lan:info', () => (lanSync ? lanSync.info() : { ok: false }));
ipcMain.handle('lan:seed', (event, data) => (lanSync ? lanSync.seed(data) : false));
ipcMain.handle('lan:pull', () => (lanSync ? lanSync.pull() : []));
ipcMain.handle('lan:ack', (event, ids) => (lanSync ? lanSync.ack(ids) : 0));
    ipcMain.handle('lan:phone', () => (lanSync ? lanSync.phone() : { data: '', at: 0 }));

// ===== 内置识别（本机语音 + 通用 OCR）=====
ipcMain.handle('ai:stt', async (event, base64) => {
  try {
    const r = await aiLocal.transcribeWav(base64);
    writeLog(r.ok ? 'INFO' : 'WARN', `内置语音识别：${r.ok ? r.text : r.error}`);
    return r;
  } catch (e) {
    return { ok: false, error: e && e.message ? e.message : '识别失败' };
  }
});
ipcMain.handle('ai:ocr', async (event, images, spaceKey) => {
  try {
    const r = await aiLocal.ocrImages(images, spaceKey);
    writeLog(r.ok ? 'INFO' : 'WARN', `内置账单识别：${r.ok ? (r.transactions || []).length + ' 条' : r.error}`);
    return r;
  } catch (e) {
    return { ok: false, error: e && e.message ? e.message : '识别失败' };
  }
});

function pad(n) {
  return String(n).padStart(2, '0');
}

function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function nowStr() {
  const d = new Date();
  return `${todayStr()} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}.${String(d.getMilliseconds()).padStart(3, '0')}`;
}

function writeLog(level, message) {
  try {
    if (!logDir) return;
    if (!fs.existsSync(logDir)) fs.mkdirSync(logDir, { recursive: true });
    const file = path.join(logDir, `ledger-${todayStr()}.log`);
    const line = `[${nowStr()}] [${level}] ${String(message).replace(/\s*\n\s*/g, ' ')}\n`;
    fs.appendFileSync(file, line, { encoding: 'utf8' });
  } catch (e) {
    // 日志失败不能影响主流程
  }
}

const CONSOLE_LEVELS = ['VERBOSE', 'INFO', 'WARNING', 'ERROR'];

// 启动时备份本地存储目录，防止数据目录被异常重建/清理导致账本丢失
const BACKUP_KEEP = 5;

function backupLocalStorageDir() {
  try {
    const userData = app.getPath('userData');
    const src = path.join(userData, 'Local Storage');
    if (!fs.existsSync(src)) {
      writeLog('WARN', '本地存储目录不存在，跳过本次备份');
      return;
    }
    const backupRoot = path.join(userData, 'backups');
    fs.mkdirSync(backupRoot, { recursive: true });
    const d = new Date();
    const stamp = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
    const dest = path.join(backupRoot, `storage-${stamp}`);
    fs.cpSync(src, dest, { recursive: true, force: true });

    const leveldb = path.join(dest, 'leveldb');
    if (!fs.existsSync(leveldb)) {
      writeLog('WARN', `备份可能不完整，未找到 leveldb: ${dest}`);
    } else {
      writeLog('INFO', `本地存储已备份: ${dest}`);
    }

    const entries = fs
      .readdirSync(backupRoot)
      .filter((n) => n.startsWith('storage-'))
      .sort()
      .reverse();
    for (const old of entries.slice(BACKUP_KEEP)) {
      try {
        fs.rmSync(path.join(backupRoot, old), { recursive: true, force: true });
        writeLog('INFO', `清理旧备份: ${old}`);
      } catch (e) {
        writeLog('WARN', `清理旧备份失败 ${old}: ${e && e.message ? e.message : e}`);
      }
    }
  } catch (e) {
    writeLog('ERROR', `本地存储备份失败: ${e && e.stack ? e.stack : e}`);
  }
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json'
};

// 内置本地静态服务器：避免 file:// 下 ES Module 的跨域限制，全部数据只在本机
function startStaticServer() {
  return new Promise((resolve, reject) => {
    server = http.createServer((req, res) => {
      try {
        let urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
        if (urlPath === '/') urlPath = '/index.html';
        // 归一化并防止路径穿越
        const safe = path.normalize(urlPath).replace(/^(\.\.[/\\])+/, '');
        const filePath = path.join(WEB_DIR, safe);
        if (!filePath.startsWith(WEB_DIR)) {
          res.writeHead(403);
          res.end('Forbidden');
          return;
        }
        fs.readFile(filePath, (err, data) => {
          if (err) {
            // SPA 路由回退：非资源请求（无扩展名）一律回 index.html，避免刷新后 404
            if (!path.extname(urlPath)) {
              fs.readFile(path.join(WEB_DIR, 'index.html'), (e2, html) => {
                if (e2) {
                  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
                  res.end('Not Found: ' + urlPath);
                  return;
                }
                res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
                res.end(html);
              });
              return;
            }
            res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
            res.end('Not Found: ' + urlPath);
            return;
          }
          const ext = path.extname(filePath).toLowerCase();
          res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
          res.end(data);
        });
      } catch (e) {
        writeLog('ERROR', `静态服务异常: ${e && e.stack ? e.stack : e}`);
        res.writeHead(500);
        res.end('Internal Error');
      }
    });
    server.listen(0, '127.0.0.1', () => {
      const port = server.address().port;
      resolve(port);
    });
    server.on('error', reject);
  });
}

let coverWin = null;
let coverTimer = null;

// 覆盖层：纯色、无边框、不可聚焦，跟着主窗口内容区走动
function ensureCoverWin() {
  if (coverWin && !coverWin.isDestroyed()) return coverWin;
  coverWin = new BrowserWindow({
    show: false,
    frame: false,
    transparent: false,
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    skipTaskbar: true,
    focusable: false,
    hasShadow: false,
    backgroundColor: '#f9f8f6',
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true }
  });
  const html = '<html style="background:#f9f8f6"><body style="margin:0;width:100%;height:100%;background:#f9f8f6"></body></html>';
  coverWin.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html)).catch(() => {});
  coverWin.on('closed', () => { coverWin = null; });
  return coverWin;
}

function coverBounds() {
  try {
    if (mainWindow && !mainWindow.isDestroyed() && typeof mainWindow.getContentBounds === 'function') return mainWindow.getContentBounds();
  } catch (e) { /* 忽略 */ }
  return null;
}

function showCover(shotDataUrl) {
  try {
    const win = ensureCoverWin();
    const b = coverBounds();
    if (b) win.setBounds(b);
    // 有截图就把旧界面“定住”显示，没有就退化成同色底
    const body = shotDataUrl
      ? '<html style="background:#f9f8f6"><body style="margin:0;width:100%;height:100%;overflow:hidden;background:#f9f8f6">' +
        '<img src="' + shotDataUrl + '" style="width:100%;height:100%;object-fit:cover;display:block">' +
        '</body></html>'
      : null;
    if (body) {
      win.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(body)).catch(() => {});
      win.webContents.once('did-finish-load', () => {
        try { win.setBounds(b || win.getBounds()); win.showInactive(); } catch (e) { /* 忽略 */ }
      });
    } else {
      win.showInactive();
    }
    try { win.setParentWindow(mainWindow); } catch (e) { /* 忽略 */ }
  } catch (e) { /* 忽略 */ }
}

function hideCover() {
  try {
    if (coverTimer) { clearTimeout(coverTimer); coverTimer = null; }
    if (coverWin && !coverWin.isDestroyed() && coverWin.isVisible()) coverWin.hide();
  } catch (e) { /* 忽略 */ }
}

function syncCoverBounds() {
  try {
    if (!coverWin || coverWin.isDestroyed() || !coverWin.isVisible()) return;
    const b = coverBounds();
    if (b) coverWin.setBounds(b);
  } catch (e) { /* 忽略 */ }
}

function createWindow() {
  finalizing = false;
  let firstLoadDone = false;
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 700,
    title: '智能记账本 Electron 版',
    autoHideMenuBar: true,
    backgroundColor: '#f9f8f6',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      preload: path.join(__dirname, 'preload.js'),
      // 本地静态资源，关闭沙箱对本地模块的额外限制
      sandbox: false
    }
  });

  mainWindow.webContents.on('did-finish-load', () => {
    writeLog('INFO', `页面加载完成 url=${mainWindow.webContents.getURL()}`);
    // 页面会自己在渲染完成后回报 app:cover-done；这里只做兜底，别撤太早露出空白
    setTimeout(hideCover, 2500);
    // 首次加载由系统自带聚焦；后续（同步后的重载）需要主动把焦点还给窗口，否则键盘输入失效
    if (!firstLoadDone) {
      firstLoadDone = true;
      return;
    }
    setTimeout(() => {
      try {
        if (!mainWindow || mainWindow.isDestroyed()) return;
        if (mainWindow.isMinimized()) return;
        // 重载后 Windows 上窗口会“看着在前台”，但页面激活状态丢了：点输入框不出光标、键盘进不去，
        // 手动 Alt+Tab 切走再切回就能好。这里用同样的“释放激活 → 重新激活”动作自动做一遍。
        try { mainWindow.blur(); } catch (e1) { /* 忽略 */ }
        setTimeout(() => {
          try {
            if (!mainWindow || mainWindow.isDestroyed()) return;
            mainWindow.focus();
            mainWindow.webContents.focus();
            try { app.focus({ steal: true }); } catch (e2) { /* 忽略 */ }
            mainWindow.focus();
            mainWindow.webContents.focus();
            writeLog('INFO', '重载后已重新激活窗口');
          } catch (e3) { /* 忽略 */ }
        }, 100);
      } catch (e) { /* 忽略 */ }
    }, 150);
  });

  mainWindow.webContents.on('console-message', (event, level, message) => {
    const tag = CONSOLE_LEVELS[level] || 'LOG';
    writeLog(tag, message);
  });

  mainWindow.webContents.on('render-process-gone', (event, details) => {
    writeLog('ERROR', `渲染进程崩溃或退出: ${JSON.stringify(details)}`);
  });

  mainWindow.webContents.on('preload-error', (event, preloadPath, error) => {
    writeLog('ERROR', `预加载脚本错误 ${preloadPath}: ${error && error.stack ? error.stack : error}`);
  });

  mainWindow.webContents.on('unresponsive', () => {
    writeLog('WARNING', '页面无响应');
  });

  mainWindow.webContents.on('responsive', () => {
    writeLog('INFO', '页面恢复响应');
  });

  mainWindow.webContents.on('did-fail-load', (event, errorCode, errorDescription, validatedURL) => {
    writeLog('WARNING', `页面加载失败 code=${errorCode} desc=${errorDescription} url=${validatedURL}`);
    hideCover();
  });

  // 覆盖层跟着主窗口挪动/缩放，避免露边
  mainWindow.on('move', syncCoverBounds);
  mainWindow.on('resize', syncCoverBounds);
  mainWindow.on('minimize', hideCover);

  // 仅对外链在系统浏览器打开；页面内导航与本地资源一律允许
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//.test(url)) {
      shell.openExternal(url);
      return { action: 'deny' };
    }
    return { action: 'allow' };
  });

  // 关闭窗口时窗口仍存在，此时先做一次终态入库，再真正销毁。
  // 否则 window-all-closed → app.quit() 时窗口已销毁，collectSnapshot 直接跳过，
  // 最后一次改动（如刚取消隐藏账户）只能依赖 3 秒定时快照，容易丢。
  mainWindow.on('close', (e) => {
    if (finalizing) return;
    e.preventDefault();
    finalizing = true;
    writeLog('INFO', '窗口关闭前保存本地数据快照');
    collectSnapshot()
      .catch(() => {})
      .then(() => {
        try { mainWindow && mainWindow.destroy(); } catch (err) { /* 忽略 */ }
      });
  });

  mainWindow.on('closed', () => {
    hideCover();
    try { if (coverWin && !coverWin.isDestroyed()) coverWin.destroy(); } catch (e) { /* 忽略 */ }
    coverWin = null;
    mainWindow = null;
  });
}

// 单实例：重复点快捷方式时不再开第二个进程，而是把已有窗口叫到前面
const gotSingleLock = app.requestSingleInstanceLock();
if (!gotSingleLock) {
  app.exit(0);
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
    }
  });
}

if (gotSingleLock) app.whenReady().then(async () => {
  Menu.setApplicationMenu(null);

  logDir = path.join(app.getPath('userData'), 'logs');
  snapshotPath = path.join(app.getPath('userData'), 'storage-snapshot.json');
  snapshotCache = loadSnapshot();
  writeLog('INFO', `应用启动 version=${app.getVersion()} electron=${process.versions.electron} platform=${process.platform} logDir=${logDir}`);

  const updater = createUpdater({
    app,
    log: writeLog,
    onProgress: (payload) => {
      try {
        BrowserWindow.getAllWindows().forEach((win) => {
          if (!win.isDestroyed()) win.webContents.send('update:progress', payload);
        });
      } catch (e) { /* 忽略进度推送失败 */ }
    }
  });
  ipcMain.handle('update:check', () => updater.check());
  ipcMain.handle('update:install', async () => {
    await collectSnapshot();
    return updater.install();
  });
  ipcMain.handle('app:openExternal', (event, url) => {
    const target = String(url || '').trim();
    if (!/^https:\/\//i.test(target)) return { ok: false, error: '仅支持打开 https 链接' };
    shell.openExternal(target).catch(() => {});
    return { ok: true };
  });

  // 同步后要整页重载，重载的瞬间 Chromium 会把页面清成白底，看着就是一秒白屏。
  // 做法：重载前先把当前界面截一张图，用它盖住内容区，重载完成、新界面渲染好再撤掉，
  // 这样用户看到的是“画面定住一下”，而不是白屏。
  ipcMain.handle('app:reload', async () => {
    try {
      if (!mainWindow || mainWindow.isDestroyed()) return false;
      let shot = '';
      try {
        const img = await mainWindow.webContents.capturePage();
        if (img && !img.isEmpty()) shot = img.toDataURL();
      } catch (e) { /* 截图失败就退化成纯色遮罩 */ }
      showCover(shot);
      setTimeout(() => {
        try { if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.reload(); } catch (e) { /* 忽略 */ }
      }, 80);
      if (coverTimer) clearTimeout(coverTimer);
      coverTimer = setTimeout(hideCover, 9000); // 兜底：万一页面没回报就绪也不至于一直盖着
      return true;
    } catch (e) {
      return false;
    }
  });

  // 页面渲染完成（而不是 HTML 加载完成）后才撤掉遮罩，避免露出半截空白
  ipcMain.on('app:cover-done', () => hideCover());

  // 同步/弹窗之后页面可能“看着在前台但激活状态丢了”：点输入框不出光标、键盘进不去，
  // 手动 Alt+Tab 切走再切回才能好。这里用同样的“释放激活 → 重新激活”动作自动做一遍。
  ipcMain.handle('app:refocus', () => {
    try {
      if (!mainWindow || mainWindow.isDestroyed()) return false;
      if (mainWindow.isMinimized()) mainWindow.restore();
      try { mainWindow.blur(); } catch (e1) { /* 忽略 */ }
      setTimeout(() => {
        try {
          if (!mainWindow || mainWindow.isDestroyed()) return;
          mainWindow.focus();
          if (mainWindow.webContents && !mainWindow.webContents.isDestroyed()) mainWindow.webContents.focus();
          try { app.focus({ steal: true }); } catch (e2) { /* 忽略 */ }
          mainWindow.focus();
        } catch (e3) { /* 忽略 */ }
      }, 80);
      return true;
    } catch (e) {
      return false;
    }
  });

  // 同步后会整页重载，Windows 上重载后窗口可能丢失激活状态：
  // 界面能点、面板能开，但键盘打不进字（点输入框也不出光标）。页面可通过本通道补一次聚焦。
  ipcMain.handle('app:focus', () => {
    try {
      if (!mainWindow || mainWindow.isDestroyed()) return false;
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
      if (mainWindow.webContents && !mainWindow.webContents.isDestroyed()) mainWindow.webContents.focus();
      if (typeof mainWindow.moveTop === 'function') mainWindow.moveTop();
      return true;
    } catch (e) {
      return false;
    }
  });

  // 通用 HTTP（WebDAV 等浏览器发不了的请求：自定义方法、Basic 认证、跨域）
  ipcMain.handle('net:http', (event, opts) => (httpRequest ? httpRequest(opts || {}) : { ok: false, error: '当前版本缺少网络模块，请更新到最新版' }));

  // 定时把 localStorage 快照落盘，避免异常退出时数据未落盘
  setInterval(collectSnapshot, 3000);

  // 语音记账需要麦克风：本机页面默认放行
  session.defaultSession.setPermissionRequestHandler((wc, permission, cb) => {
    cb(permission === 'media' || permission === 'audioCapture');
  });
  session.defaultSession.setPermissionCheckHandler((wc, permission) => permission === 'media' || permission === 'audioCapture');

  // 打开窗口（Chromium 初始化 localStorage）之前先做一次目录级备份
  backupLocalStorageDir();

  try {
    const port = await startStaticServer();
    createWindow();
    // 加载根路径（静态服务映射到 index.html），避免 SPA 把 /index.html 当成未知路由
    mainWindow.loadURL(`http://127.0.0.1:${port}/`);
    writeLog('INFO', `本地静态服务已启动 127.0.0.1:${port}`);

    // 局域网同步服务（手机端访问）
    lanSync = createLanSync({
      webDir: WEB_DIR,
      storePath: path.join(app.getPath('userData'), 'lan-sync.json'),
      updateDir: path.join(app.getPath('userData'), 'updates'),
      log: writeLog
    });
    await lanSync.listen(8899);
  } catch (e) {
    writeLog('ERROR', `启动本地静态服务失败: ${e && e.stack ? e.stack : e}`);
    try {
      dialog.showErrorBox(
        '智能记账本启动失败',
        `本地服务启动失败：${e && e.message ? e.message : e}\n\n日志目录：${logDir}\n请把该目录下的日志发给开发者。`
      );
    } catch (err) { /* 忽略 */ }
    app.exit(1);
  }

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

let quitting = false;

app.on('before-quit', (event) => {
  if (quitting) return;
  event.preventDefault();
  writeLog('INFO', '退出前保存本地数据快照');
  collectSnapshot().then(() => {
    quitting = true;
    app.quit();
  });
});

app.on('window-all-closed', () => {
  writeLog('INFO', '所有窗口关闭，应用退出');
  if (server) {
    try { server.close(); } catch (e) { /* 忽略 */ }
  }
  if (lanSync) lanSync.close();
  if (process.platform !== 'darwin') app.quit();
});

process.on('uncaughtException', (err) => {
  writeLog('ERROR', `主进程未捕获异常: ${err && err.stack ? err.stack : err}`);
});

process.on('unhandledRejection', (reason) => {
  writeLog('ERROR', `主进程未处理的Promise拒绝: ${reason}`);
});