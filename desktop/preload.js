const { contextBridge, ipcRenderer, webFrame } = require('electron');

// 首屏底色：同步后的整页重载会短暂白屏，页面一渲染就把底色铺上（早于样式表生效）
try {
  webFrame.insertCSS('html,body{background-color:#f9f8f6 !important;}');
} catch (e) { /* 忽略 */ }

// 预加载脚本运行在渲染进程，不能直接访问主进程 app 模块。
let appVersion = '0.0.0';
try { appVersion = ipcRenderer.sendSync('app:version') || appVersion; } catch (e) { /* 忽略 */ }

// 启动阶段：主进程同步返回本地快照，在页面业务脚本执行前补回 localStorage。
// 仅当本地存储中对应键为空时才写入，避免覆盖业务最新内存数据。
let snapshot = {};
try {
  snapshot = ipcRenderer.sendSync('storage:get-snapshot') || {};
  Object.keys(snapshot).forEach((k) => {
    try {
      if (!localStorage.getItem(k)) localStorage.setItem(k, snapshot[k]);
    } catch (e) { /* 单键失败不阻断 */ }
  });
} catch (e) { /* 主进程不可用时忽略 */ }

// 只向前端暴露只读的本地信息与存储快照桥接，不开放 Node 能力
contextBridge.exposeInMainWorld('appNative', {
  platform: process.platform,
  version: appVersion,
  isOffline: true,
  // 需要时请主进程把窗口重新聚焦（同步重载后键盘输入失效的兜底）
  focusWindow: () => {
    try { return ipcRenderer.invoke('app:focus').catch(() => false); } catch (e) { return Promise.resolve(false); }
  },
  // 强制“释放激活 → 重新激活”一次：同步、原生确认框之后键盘打不进字时用
  refocus: () => {
    try { return ipcRenderer.invoke('app:refocus').catch(() => false); } catch (e) { return Promise.resolve(false); }
  },
  // 由主进程盖一层同色遮罩再重载，规避重载瞬间白屏
  reloadApp: () => {
    try { return ipcRenderer.invoke('app:reload').catch(() => false); } catch (e) { return Promise.resolve(false); }
  },
  // 新界面渲染好了，可以让主进程把遮罩撤掉
  coverDone: () => {
    try { ipcRenderer.send('app:cover-done'); } catch (e) { /* 忽略 */ }
  },
  // 采集当前 localStorage 全量快照（由主进程定时/退出前写盘）
  getStorageSnapshot: () => {
    const out = {};
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        out[k] = localStorage.getItem(k);
      }
    } catch (e) { /* 忽略 */ }
    return out;
  }
});

// ===== 增强能力桥接（局域网同步 / 指数行情）=====
contextBridge.exposeInMainWorld('ledgerPro', {
  lanInfo: () => ipcRenderer.invoke('lan:info'),
  lanSeed: (data) => ipcRenderer.invoke('lan:seed', data),
  lanPull: () => ipcRenderer.invoke('lan:pull'),
  lanAck: (ids) => ipcRenderer.invoke('lan:ack', ids),
    lanPhone: () => ipcRenderer.invoke('lan:phone'),
  indexHistory: (key) => ipcRenderer.invoke('pro:index-history', key),
  altHistory: (key) => ipcRenderer.invoke('pro:alt-history', key),
  stockQuote: (code) => ipcRenderer.invoke('pro:stock-quote', code),
  metals: () => ipcRenderer.invoke('pro:metals'),
  futures: () => ipcRenderer.invoke('pro:futures'),
  fundNav: (code) => ipcRenderer.invoke('pro:fund-nav', code),
  assetHistory: (kind, symbol) => ipcRenderer.invoke('pro:asset-history', kind, symbol),
  stt: (base64) => ipcRenderer.invoke('ai:stt', base64),
  ocr: (images) => ipcRenderer.invoke('ai:ocr', images),
  updates: {
    check: () => ipcRenderer.invoke('update:check'),
    install: () => ipcRenderer.invoke('update:install'),
    onProgress: (cb) => {
      if (typeof cb !== 'function') return () => {};
      const listener = (_event, payload) => cb(payload);
      ipcRenderer.on('update:progress', listener);
      return () => ipcRenderer.removeListener('update:progress', listener);
    },
    openExternal: (url) => ipcRenderer.invoke('app:openExternal', url)
  }
});

// 跨域 / 自定义方法的 HTTP 透传（坚果云 WebDAV 备份用）
contextBridge.exposeInMainWorld('ledgerProNet', {
  request: (opts) => ipcRenderer.invoke('net:http', opts || {})
});
