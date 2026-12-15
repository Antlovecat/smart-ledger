// 生成 latest.json：同时满足桌面端 updater.js（顶层 version/file/size/sha256/url）
// 与旧版 electron-updater 结构（platforms.*），发版前必须先跑这一步
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const root = path.join(__dirname, '..');
const assetsDir = path.join(root, 'release-assets');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'offline-desktop', 'package.json'), 'utf8'));
const version = pkg.version;

const exe = path.join(assetsDir, 'SmartLedger-' + version + '.exe');
const apk = path.join(assetsDir, 'SmartLedger-' + version + '.apk');
if (!fs.existsSync(exe)) { console.error('找不到 exe：' + exe); process.exit(1); }

const sha = (f) => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const exeSize = fs.statSync(exe).size;
const exeSha = sha(exe);
const apkSize = fs.existsSync(apk) ? fs.statSync(apk).size : 0;
const base = 'https://github.com/Antlovecat/smart-ledger/releases/download/v' + version + '/';

let notes = '';
const notesFile = path.join(assetsDir, 'v' + version + '-notes.md');
if (fs.existsSync(notesFile)) {
  const clean = (s) => s.replace(/`/g, '').replace(/\*\*/g, '').replace(/[「」"]/g, '').trim();
  const lines = fs.readFileSync(notesFile, 'utf8').split('\n').map((l) => clean(l.replace(/^\s*[-*]\s*/, '').replace(/^\s*#+\s*/, '')));
  const bullets = lines.filter((l) => l && !/^\d*\.?\s*$/.test(l) && !/更新说明$/.test(l) && !/^安装$/.test(l) && !/^修复/.test(l) && !/^优化/.test(l));
  notes = bullets.slice(0, 2).join('；').slice(0, 150);
}
const old = (() => {
  try { return JSON.parse(fs.readFileSync(path.join(assetsDir, 'latest.json'), 'utf8')) || {}; } catch (e) { return {}; }
})();

const out = {
  version,
  notes: notes || old.notes || '',
  pub_date: new Date().toISOString().replace(/\.\d+Z$/, 'Z'),
  // 桌面端 updater.js 直接读这几个字段
  file: 'SmartLedger-' + version + '.exe',
  size: exeSize,
  sha256: exeSha,
  url: base + 'SmartLedger-' + version + '.exe',
  platforms: {
    'windows-x86_64': {
      signature: '',
      url: base + 'SmartLedger-' + version + '.exe',
      size: exeSize
    },
    android: {
      signature: '',
      url: base + 'SmartLedger-' + version + '.apk',
      size: apkSize
    }
  }
};

fs.writeFileSync(path.join(assetsDir, 'latest.json'), JSON.stringify(out, null, 2) + '\n', 'utf8');
console.log('latest.json：v' + version + ' exe ' + (exeSize / 1024 / 1024).toFixed(1) + ' MB sha256 ' + exeSha.slice(0, 12) + '…');