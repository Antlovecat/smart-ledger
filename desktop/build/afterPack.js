// electron-builder afterPack：精简 Electron 运行时里用不到的多语言资源
const fs = require('fs');
const path = require('path');

exports.default = async function (context) {
  const outDir = context.appOutDir;
  const localesDir = path.join(outDir, 'locales');
  if (fs.existsSync(localesDir)) {
    const keep = new Set(['zh-CN.pak', 'en-US.pak']);
    let removed = 0;
    for (const f of fs.readdirSync(localesDir)) {
      if (!keep.has(f)) {
        fs.unlinkSync(path.join(localesDir, f));
        removed++;
      }
    }
    console.log('[afterPack] locales 精简：删除 ' + removed + ' 个语言包');
  }
};
