const { contextBridge, ipcRenderer } = require('electron');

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
